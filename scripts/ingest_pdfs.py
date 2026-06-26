#!/usr/bin/env python3
"""
Field AI — PDF Knowledge Base Ingestion Pipeline
=================================================
Converts PDF manuals → text chunks → embeddings → SQLite-vss vector DB

Usage:
  python3 scripts/ingest_pdfs.py --mode technician --input ./manuals/hvac/
  python3 scripts/ingest_pdfs.py --mode adventure  --input ./manuals/adventure/
  python3 scripts/ingest_pdfs.py --generate-synthetic  # Create demo DB

Requirements:
  pip install pymupdf sentence-transformers sqlite-vss numpy tqdm
"""

import argparse
import sqlite3
import json
import struct
import hashlib
from pathlib import Path
from typing import Generator
import numpy as np

try:
    import fitz  # PyMuPDF
    HAS_PYMUPDF = True
except ImportError:
    HAS_PYMUPDF = False
    print("[WARN] PyMuPDF not installed. Run: pip install pymupdf")

try:
    from sentence_transformers import SentenceTransformer
    HAS_ST = True
except ImportError:
    HAS_ST = False
    print("[WARN] sentence-transformers not installed. Run: pip install sentence-transformers")

try:
    from tqdm import tqdm
    HAS_TQDM = True
except ImportError:
    HAS_TQDM = False

CHUNK_SIZE = 500      # Characters per chunk
CHUNK_OVERLAP = 50    # Overlap between chunks
EMBEDDING_DIM = 384   # all-MiniLM-L6-v2 output dimensions
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"


# ─── Text Chunking ────────────────────────────────────────────────────────────

def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    """Split text into overlapping chunks at sentence boundaries."""
    chunks = []
    start = 0
    text = " ".join(text.split())  # Normalize whitespace

    while start < len(text):
        end = start + chunk_size
        if end >= len(text):
            chunks.append(text[start:])
            break

        # Find nearest sentence boundary (. ! ? followed by space)
        boundary = end
        for i in range(end, max(start + chunk_size // 2, start), -1):
            if text[i] in '.!?' and i + 1 < len(text) and text[i + 1] == ' ':
                boundary = i + 1
                break

        chunks.append(text[start:boundary].strip())
        start = boundary - overlap

    return [c for c in chunks if len(c) > 50]  # Filter tiny chunks


# ─── PDF Extraction ───────────────────────────────────────────────────────────

def extract_pdf_chunks(pdf_path: Path, source_name: str) -> list[dict]:
    """Extract text from PDF and chunk it."""
    if not HAS_PYMUPDF:
        raise ImportError("PyMuPDF required for PDF extraction")

    doc = fitz.open(str(pdf_path))
    all_chunks = []

    for page_num, page in enumerate(doc):
        text = page.get_text("text")
        if not text.strip():
            continue

        for i, chunk in enumerate(chunk_text(text)):
            chunk_id = hashlib.md5(
                f"{pdf_path.name}:{page_num}:{i}".encode()
            ).hexdigest()[:12]

            all_chunks.append({
                "id": f"{pdf_path.stem}_{chunk_id}",
                "text": chunk,
                "source": source_name,
                "section": f"Page {page_num + 1}",
                "page": page_num + 1,
                "file": pdf_path.name,
            })

    doc.close()
    return all_chunks


# ─── SQLite-vss Database ──────────────────────────────────────────────────────

def setup_database(db_path: Path, mode: str) -> sqlite3.Connection:
    """Create SQLite database with vector search tables."""
    conn = sqlite3.connect(str(db_path))

    # Try to load sqlite-vss extension
    try:
        conn.enable_load_extension(True)
        conn.load_extension("vector0")  # sqlite-vss extension
        conn.load_extension("vss0")
        print("[DB] SQLite-vss loaded successfully")
    except Exception as e:
        print(f"[WARN] sqlite-vss not available: {e}")
        print("[WARN] Falling back to pure SQLite (slower similarity search)")

    # Create tables
    conn.executescript(f"""
        CREATE TABLE IF NOT EXISTS chunks (
            id TEXT PRIMARY KEY,
            text TEXT NOT NULL,
            source TEXT NOT NULL,
            section TEXT,
            page INTEGER,
            file TEXT,
            mode TEXT DEFAULT '{mode}',
            embedding BLOB,
            created_at TEXT DEFAULT (datetime('now'))
        );

        CREATE INDEX IF NOT EXISTS idx_chunks_mode ON chunks(mode);
        CREATE INDEX IF NOT EXISTS idx_chunks_source ON chunks(source);

        -- BM25 full-text search
        CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
            text, source, section,
            content=chunks,
            content_rowid=rowid
        );

        CREATE TABLE IF NOT EXISTS metadata (
            key TEXT PRIMARY KEY,
            value TEXT
        );
    """)

    # Attempt VSS table
    try:
        conn.execute(f"""
            CREATE VIRTUAL TABLE IF NOT EXISTS chunks_vss USING vss0(
                embedding({EMBEDDING_DIM})
            );
        """)
        print("[DB] VSS vector table created")
    except Exception:
        print("[DB] VSS table skipped (extension not loaded)")

    conn.commit()
    return conn


def insert_chunk(
    conn: sqlite3.Connection,
    chunk: dict,
    embedding: list[float],
    has_vss: bool = False,
) -> None:
    """Insert a chunk with its embedding."""
    embedding_blob = struct.pack(f"{EMBEDDING_DIM}f", *embedding)

    conn.execute(
        """
        INSERT OR REPLACE INTO chunks (id, text, source, section, page, file, mode, embedding)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            chunk["id"], chunk["text"], chunk["source"], chunk.get("section"),
            chunk.get("page"), chunk.get("file"), chunk.get("mode", "technician"),
            embedding_blob,
        ),
    )

    # Also insert into FTS
    conn.execute(
        "INSERT OR REPLACE INTO chunks_fts(rowid, text, source, section) "
        "SELECT rowid, text, source, section FROM chunks WHERE id = ?",
        (chunk["id"],),
    )


# ─── Embedding Generation ─────────────────────────────────────────────────────

def generate_embeddings(
    chunks: list[dict],
    model_name: str = EMBEDDING_MODEL,
) -> Generator[tuple[dict, list[float]], None, None]:
    """Embed chunks in batches and yield (chunk, embedding) pairs."""
    if not HAS_ST:
        # Return zero embeddings as fallback
        for chunk in chunks:
            yield chunk, [0.0] * EMBEDDING_DIM
        return

    print(f"[EMBED] Loading {model_name}...")
    model = SentenceTransformer(model_name)

    batch_size = 32
    iterator = tqdm(range(0, len(chunks), batch_size)) if HAS_TQDM else range(0, len(chunks), batch_size)

    for i in iterator:
        batch = chunks[i:i + batch_size]
        texts = [c["text"] for c in batch]
        embeddings = model.encode(texts, normalize_embeddings=True).tolist()
        for chunk, emb in zip(batch, embeddings):
            yield chunk, emb


# ─── Synthetic Data Generator ─────────────────────────────────────────────────

SYNTHETIC_HVAC = [
    {"source": "Carrier Service Manual SM-HVAC-2024", "section": "Section 4.3", "page": 87,
     "text": "Error Code E1 refrigerant low pressure fault. Check suction pressure at service port. R-410A normal operating pressure 68-80 PSI at 70F ambient. Low suction below 60 PSI indicates refrigerant loss or TXV restriction. Check for iced evaporator coil indicating airflow problem."},
    {"source": "Trane Service Manual XR15", "section": "Chapter 2", "page": 34,
     "text": "AC unit not cooling systematic diagnosis. Step 1 check disconnect box fuses 240V L1-L2. Step 2 verify air handler blower operation. Step 3 check outdoor unit fan and compressor. Step 4 measure temperature split return minus supply should be 14-20F. Dirty filter causes high static pressure and reduces airflow."},
    {"source": "Lennox Technical Manual G51MP", "section": "Section 7", "page": 112,
     "text": "Capacitor failure symptoms compressor humming but not starting fan running slow unit trips breaker. Test capacitor with multimeter in capacitance mode. Run capacitor 5-10uF typical. Start capacitor 45-70uF typical. Replace if reading 10 percent below rated value. Dual capacitors test each side independently."},
    {"source": "Goodman Service Manual GMVC96", "section": "Appendix B", "page": 145,
     "text": "GMVC96 furnace error codes via LED flashes. 1 flash low pressure switch stuck open check inducer motor. 2 flashes pressure switch stuck open check for blocked flue or condensate drain. 3 flashes ignition failure check igniter resistance 40-80 ohms cold. 4 flashes high limit switch open check for restricted airflow. 5 flashes flame sensed without call for heat check gas valve."},
    {"source": "EPA Section 608 Refrigerant Guide", "section": "Chapter 3", "page": 22,
     "text": "R-410A refrigerant handling always use recovery machine before opening refrigerant circuit. EPA Section 608 certification required for purchase and handling. Target superheat 8-12F subcooling 10-15F for fixed orifice systems. TXV systems target 8-12F superheat 10-15F subcooling. Never mix refrigerant types. R-410A operates at higher pressures than R-22."},
    {"source": "SolarEdge Installation Guide SE3800H", "section": "Chapter 6", "page": 78,
     "text": "SolarEdge inverter error No Grid check AC circuit breaker at main panel. Verify utility voltage 120V 240V single phase or 208V three phase. Ground fault alarm requires megohm test isolate strings measure resistance to ground minimum 1 megaohm acceptable. Arc fault protection reset press button on inverter front panel and check DC wiring for damage."},
    {"source": "Enphase IQ8 Service Manual", "section": "Section 4", "page": 45,
     "text": "Enphase microinverter offline troubleshooting check Envoy LED green blink every 5 seconds means active red means fault. Verify AC coupling voltage at junction box 240V. Individual microinverter offline check module DC voltage Vmpp 28-35V typical. GFDI fault isolate AC measure DC to ground. Microinverter overtemperature check for shading or insufficient ventilation."},
]

SYNTHETIC_ADVENTURE = [
    {"source": "Wilderness Medical Society Guidelines 2023", "section": "Chapter 4", "page": 67,
     "text": "Ankle sprain wilderness treatment RICE protocol Rest stop hiking Ice cold water 15-20 minutes Compression figure-8 elastic bandage toe to mid-calf Elevation above heart level. Grade assessment can bear weight grade 1-2 heard pop severe swelling possible fracture splint and evacuate. Buddy tape to adjacent toe for grade 1-2. Use trekking pole on affected side."},
    {"source": "USDA Bear Safety Handbook", "section": "Chapter 3", "page": 28,
     "text": "Bear encounter protocol never run bears sprint 35 mph. Stand tall speak calmly deep voice. Group together raise arms appear larger. Deploy bear spray at 20-30 feet aim slightly downward create cloud. Grizzly surprise attack play dead face down protect neck with hands. Grizzly predatory attack or any black bear fight back aggressively target nose and eyes."},
    {"source": "USGS Wilderness Navigation Guide", "section": "Section 2", "page": 15,
     "text": "Lost hiker protocol STOP Stop Think Observe Plan. Determine direction using sun shadow method place stick mark shadow tip wait 15 minutes mark new tip A to B direction is west to east. Find Polaris at night big dipper pointer stars to north star always true north. Follow water downstream to civilization signal 3 whistle blasts ground SOS 30 foot letters for air search."},
    {"source": "Red Cross First Aid Manual 2023", "section": "Chapter 8", "page": 134,
     "text": "Hypothermia recognition mild shivering confusion moderate muscle stiffness sleepiness stops shivering severe unconscious no detectable pulse. Treatment remove wet clothing insulate from cold ground warm core first armpits groin neck warm liquids only if fully conscious. Do not rub extremities causes cold blood to rush to core. Evacuate immediately for moderate or severe hypothermia."},
    {"source": "NOAA Survival Guide", "section": "Section 5", "page": 89,
     "text": "Water purification in wilderness boiling 1 minute at elevation below 6500 feet 3 minutes above kills all pathogens. Chemical treatment iodine tablets 4 drops per liter wait 30 minutes. Chlorine dioxide most effective covers Cryptosporidium. Pump filter removes bacteria and protozoa but not viruses. UV SteriPen effective for clear water not turbid water."},
    {"source": "NOAA Wildfire Safety Guide", "section": "Chapter 2", "page": 41,
     "text": "Wildfire escape identify escape routes before setting up camp. Signs of incoming fire smoke smell ash falling orange glow on horizon crackling sounds. If trapped abandon gear run to rocky area or water body lie face-down in ditch cover with non-synthetic clothing. Never shelter inside a vehicle. Signal aircraft with mirror flash or bright colored gear in open clearing."},
]


def generate_synthetic_db(output_dir: Path) -> None:
    """Generate demo SQLite databases with synthetic embeddings."""
    print("[SYNTHETIC] Generating demo knowledge bases...")

    for mode, data in [("technician", SYNTHETIC_HVAC), ("adventure", SYNTHETIC_ADVENTURE)]:
        db_path = output_dir / f"{mode}_knowledge.db"
        conn = setup_database(db_path, mode)

        for i, entry in enumerate(data):
            chunk = {
                "id": f"{mode}_{i:04d}",
                "text": entry["text"],
                "source": entry["source"],
                "section": entry["section"],
                "page": entry["page"],
                "mode": mode,
            }
            # Use random normalized vector for demo (replace with real embeddings)
            embedding = list(np.random.randn(EMBEDDING_DIM).astype(np.float32))
            embedding_norm = np.linalg.norm(embedding)
            embedding = [x / embedding_norm for x in embedding]

            insert_chunk(conn, chunk, embedding)

        conn.execute(
            "INSERT OR REPLACE INTO metadata VALUES ('total_chunks', ?)",
            (str(len(data)),)
        )
        conn.commit()
        conn.close()
        print(f"[SYNTHETIC] {mode} DB: {db_path} ({len(data)} chunks)")

    print("[SYNTHETIC] Done! Copy DB files to mobile/assets/db/")


# ─── Main ─────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Field AI PDF Knowledge Base Ingestion")
    parser.add_argument("--mode", choices=["technician", "adventure"], help="Knowledge base mode")
    parser.add_argument("--input", type=Path, help="Directory of PDF files")
    parser.add_argument("--output", type=Path, default=Path("./mobile/assets/db"), help="Output DB directory")
    parser.add_argument("--generate-synthetic", action="store_true", help="Generate demo DB")
    args = parser.parse_args()

    args.output.mkdir(parents=True, exist_ok=True)

    if args.generate_synthetic:
        generate_synthetic_db(args.output)
        return

    if not args.mode or not args.input:
        parser.print_help()
        return

    if not args.input.exists():
        print(f"[ERROR] Input directory not found: {args.input}")
        return

    db_path = args.output / f"{args.mode}_knowledge.db"
    print(f"\n⚡ Field AI — PDF Ingestion Pipeline")
    print(f"  Mode:   {args.mode}")
    print(f"  Input:  {args.input}")
    print(f"  Output: {db_path}")
    print()

    conn = setup_database(db_path, args.mode)

    # Process all PDFs
    pdf_files = list(args.input.glob("**/*.pdf"))
    print(f"[PDF] Found {len(pdf_files)} PDF files")

    all_chunks = []
    for pdf_path in pdf_files:
        source_name = pdf_path.stem.replace("_", " ").replace("-", " ").title()
        print(f"[PDF] Processing: {pdf_path.name}")
        try:
            chunks = extract_pdf_chunks(pdf_path, source_name)
            for chunk in chunks:
                chunk["mode"] = args.mode
            all_chunks.extend(chunks)
            print(f"  → {len(chunks)} chunks")
        except Exception as e:
            print(f"  [ERROR] {e}")

    print(f"\n[EMBED] Embedding {len(all_chunks)} chunks...")
    has_vss = False
    try:
        conn.execute("SELECT count(*) FROM chunks_vss")
        has_vss = True
    except Exception:
        pass

    count = 0
    for chunk, embedding in generate_embeddings(all_chunks):
        insert_chunk(conn, chunk, embedding, has_vss)
        count += 1
        if count % 100 == 0:
            conn.commit()
            print(f"  [{count}/{len(all_chunks)}] committed")

    conn.execute("INSERT OR REPLACE INTO metadata VALUES ('total_chunks', ?)", (str(count),))
    conn.commit()
    conn.close()

    print(f"\n✅ Done! {count} chunks stored in {db_path}")
    print(f"   Copy to mobile/assets/db/{args.mode}_knowledge.db")


if __name__ == "__main__":
    main()
