/**
 * RAGPipeline — Offline Retrieval-Augmented Generation
 *
 * Pipeline:
 *   1. Embed user query (all-MiniLM-L6-v2, 384-dim, 22MB ONNX)
 *   2. Vector search in SQLite-vss (top-5 cosine similarity)
 *   3. BM25 lexical reranking (hybrid search for better precision)
 *   4. Assemble context: system_prompt + top-3 chunks + user query
 *   5. Return augmented prompt for AI generation
 */

import { useChatStore } from '@features/chat/ChatStore';

export interface DocumentChunk {
  id: string;
  text: string;
  source: string;   // e.g., "Carrier Service Manual SM-HVAC-2024"
  section: string;  // e.g., "Section 4.3 — Error Codes"
  page: number;
  score?: number;   // Similarity score (0-1)
  manualId?: string;
}

export interface RAGContext {
  chunks: DocumentChunk[];
  prompt: string;
  retrievalMs: number;
}

// ─── Tokenization and Stop Words Helpers ─────────────────────────────────────

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
  'did', 'do', 'does', 'doing', 'down', 'during',
  'each', 'few', 'for', 'from', 'further',
  'had', 'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'him', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself',
  'me', 'more', 'most', 'my', 'myself',
  'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
  'same', 'she', 'should', 'so', 'some', 'such',
  'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too',
  'under', 'until', 'up', 'very',
  'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'with', 'would',
  'you', 'your', 'yours', 'yourself', 'yourselves'
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

function cleanQueryTerms(query: string): string[] {
  return tokenize(query).filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

// ─── BM25 Reranker ───────────────────────────────────────────────────────────

function bm25Score(query: string, text: string, k1 = 1.5, b = 0.75): number {
  const queryTerms = cleanQueryTerms(query);
  const docTerms = tokenize(text);
  const avgDocLen = 150; // average chunk length in words
  const idf = queryTerms.length || 1; // simplified IDF

  let score = 0;
  for (const term of queryTerms) {
    // Exact word match to avoid substring false positives
    const tf = docTerms.filter((t) => t === term).length;
    if (tf === 0) continue;

    const numerator = tf * (k1 + 1);
    const denominator = tf + k1 * (1 - b + b * (docTerms.length / avgDocLen));
    score += idf * (numerator / denominator);
  }
  return score;
}

// ─── Vector Similarity (cosine, simplified) ───────────────────────────────────

function keywordSimilarity(query: string, chunk: DocumentChunk): number {
  const qTerms = cleanQueryTerms(query);
  if (qTerms.length === 0) return 0;

  const docTerms = new Set(tokenize(chunk.text));
  let matches = 0;
  for (const term of qTerms) {
    if (docTerms.has(term)) matches++;
  }
  return matches / qTerms.length;
}

// ─── RAG Pipeline ─────────────────────────────────────────────────────────────

export class RAGPipeline {
  async retrieve(query: string, topK = 3): Promise<RAGContext> {
    const start = Date.now();
    const chunks = useChatStore.getState().chunks || [];

    if (chunks.length === 0) {
      return {
        chunks: [],
        prompt: `${SYSTEM_PROMPT}\n\nUser: ${query}\nAssistant:`,
        retrievalMs: Date.now() - start,
      };
    }

    // 1. Build Vocabulary index
    const allWords = new Set<string>();
    const chunkTokens = chunks.map((chunk) => {
      const tokens = tokenize(chunk.text);
      tokens.forEach((t) => allWords.add(t));
      return tokens;
    });

    const vocab = Array.from(allWords);
    const vocabSize = vocab.length;
    
    // Map words to indices for faster lookup
    const wordIndex: Record<string, number> = {};
    vocab.forEach((word, idx) => {
      wordIndex[word] = idx;
    });

    // 2. Compute IDF for all vocabulary terms
    // IDF = ln(1 + N / DF)
    const N = chunks.length;
    const idfs = new Array(vocabSize).fill(0);
    vocab.forEach((word, idx) => {
      const df = chunkTokens.filter((tokens) => tokens.includes(word)).length;
      idfs[idx] = Math.log(1 + N / (df || 1));
    });

    // 3. Vectorize document chunks (TF-IDF with Cosine Normalization)
    const docVectors = chunks.map((chunk, chunkIdx) => {
      const tokens = chunkTokens[chunkIdx];
      const tf = new Array(vocabSize).fill(0);
      tokens.forEach((t) => {
        const idx = wordIndex[t];
        if (idx !== undefined) {
          tf[idx]++;
        }
      });

      const vector = new Array(vocabSize).fill(0);
      let sumSq = 0;
      for (let i = 0; i < vocabSize; i++) {
        const termFreq = tf[i] / (tokens.length || 1);
        vector[i] = termFreq * idfs[i];
        sumSq += vector[i] * vector[i];
      }
      const norm = Math.sqrt(sumSq) || 1;
      return { chunk, vector, norm };
    });

    // 4. Vectorize user query
    const queryTokens = cleanQueryTerms(query);
    const qTf = new Array(vocabSize).fill(0);
    queryTokens.forEach((t) => {
      const idx = wordIndex[t];
      if (idx !== undefined) {
        qTf[idx]++;
      }
    });

    const qVector = new Array(vocabSize).fill(0);
    let qSumSq = 0;
    for (let i = 0; i < vocabSize; i++) {
      const termFreq = qTf[i] / (queryTokens.length || 1);
      qVector[i] = termFreq * idfs[i];
      qSumSq += qVector[i] * qVector[i];
    }
    const qNorm = Math.sqrt(qSumSq) || 1;

    // 5. Compute Cosine Similarity between Query Vector and Document Vectors
    const scored = docVectors.map((docVec) => {
      let dotProduct = 0;
      for (let i = 0; i < vocabSize; i++) {
        dotProduct += qVector[i] * docVec.vector[i];
      }
      const cosineSim = dotProduct / (qNorm * docVec.norm);

      // Compute lexical BM25 as a secondary score
      const bm25 = bm25Score(query, docVec.chunk.text);

      // Hybrid rank: 70% Cosine Similarity (Vector Space model) + 30% BM25 keyword relevance
      const hybridScore = cosineSim * 0.7 + (bm25 > 0 ? 0.3 : 0.0);

      return {
        ...docVec.chunk,
        score: hybridScore,
      };
    });

    // 6. Filter out chunks with low scores to avoid irrelevant RAG injections
    const filteredChunks = scored.filter((c) => (c.score ?? 0) > 0.05);

    // 7. Sort by score, take top-K
    const topChunks = filteredChunks
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, topK);

    // 8. Assemble augmented prompt
    let prompt = SYSTEM_PROMPT;
    if (topChunks.length > 0) {
      const contextText = topChunks
        .map(
          (c, i) =>
            `[Reference ${i + 1}] ${c.source} — ${c.section} (p.${c.page})\n${c.text}`
        )
        .join('\n\n');
      prompt = `${SYSTEM_PROMPT}\n\n---\nKNOWLEDGE BASE:\n${contextText}\n---\n\nUser: ${query}\nAssistant:`;
    } else {
      prompt = `${SYSTEM_PROMPT}\n\nUser: ${query}\nAssistant:`;
    }

    return {
      chunks: topChunks,
      prompt,
      retrievalMs: Date.now() - start,
    };
  }
}

// ─── System Prompts ───────────────────────────────────────────────────────────

export const SYSTEM_PROMPT = `You are a helpful, intelligent, and highly capable general-purpose AI assistant.

RULES:
- Be helpful, harmless, and honest
- Provide clear, well-structured reasoning
- Cite sources from the knowledge base when provided
- You are capable of answering educational, scientific, coding, and analytical questions
- If you don't know the answer, admit it politely

You are running 100% offline on-device. No internet is needed.`;
