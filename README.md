# Field AI 🔧🏕️

> **Offline-First AI Assistant for Field Technicians & Adventure Tourists**
>
> 100% on-device Phi-3.5-mini (3.8B params, INT4 quantized). No internet required.

[![React Native](https://img.shields.io/badge/React_Native-Expo_51-blue?logo=react)](https://expo.dev)
[![AI Model](https://img.shields.io/badge/AI-Phi--3.5--mini_INT4-purple)](https://huggingface.co/microsoft/Phi-3.5-mini-instruct)
[![Offline](https://img.shields.io/badge/Connectivity-100%25_Offline-green)](.)

---

## 🎯 Dual-Market Strategy

| Market | Target | Pain Point | Price |
|--------|--------|-----------|-------|
| **Field Technicians** (B2B) | HVAC/Solar companies | Cloud AI fails without WiFi | $50/tech/month |
| **Adventure Tourists** (B2C) | 50M+ US outdoor enthusiasts | Emergency guidance without cell signal | $50/year |

**Total TAM: $2.66B ARR**

---

## 🏗️ Architecture

```
mobile/                   React Native + Expo 51 + TypeScript
  src/
    features/
      ai/                 On-device LLM (Phi-3.5-mini INT4)
        AIEngine.ts       Abstract streaming interface
        MockAIEngine.ts   Dev mock (realistic streaming)
        PhiMLXEngine.ts   iOS: Apple MLX framework stub
        PhiONNXEngine.ts  Android: ONNX Runtime stub
        AIEngineFactory.ts Platform detection + fallback
      rag/
        RAGPipeline.ts    SQLite-vss + BM25 hybrid retrieval
      chat/
        ChatStore.ts      Zustand store (streaming, persistence)
    screens/
      SplashScreen.tsx    Animated entry
      ModeSelectScreen.tsx Technician vs Adventure chooser
      ChatScreen.tsx      Primary streaming chat interface
      ManualBrowserScreen.tsx Searchable knowledge base
      EmergencyScreen.tsx SOS quick-tap shortcuts
      SettingsScreen.tsx  Model info, sync controls
    ui/
      tokens.ts           Color/typography/spacing design tokens
      components/         Button, GlassCard, ChatBubble, etc.

backend/                  Node.js + Express (sync-only, WiFi)
  src/
    routes/auth.ts        JWT + bcrypt authentication
    routes/sync.ts        Manual distribution + log upload
    models/User.ts        MongoDB user + subscription schema
  docker-compose.yml      MongoDB + mongo-express

scripts/
  download_model.sh       Phi-3.5-mini INT4 download + quantize
  ingest_pdfs.py          PDF → chunks → embeddings → SQLite-vss
```

---

## 🚀 Quick Start

### Mobile (Development)

```bash
cd mobile
npm install
npx expo start
# Scan QR code with Expo Go, or press 'i' for iOS simulator
```

The app starts in **mock AI mode** — fully functional with simulated streaming responses for HVAC error codes and emergency scenarios.

### Backend (Optional)

```bash
cd backend
npm install
docker-compose up -d        # Start MongoDB
npm run dev                 # Start API on :3000
# Visit http://localhost:8081 for MongoDB UI (admin/admin123)
```

---

## 🤖 Activating Real AI (Production)

### Step 1: Download Phi-3.5-mini

```bash
chmod +x scripts/download_model.sh
./scripts/download_model.sh --all   # iOS + Android + embeddings
# Takes ~10 min — downloads 5GB, outputs 2.4GB INT4 quantized
```

### Step 2: Install Native Modules

**iOS (MLX):**
```bash
cd mobile
npm install react-native-mlx     # Native module (TBD — use llama.cpp if unavailable)
cd ios && pod install
```

**Android (ONNX):**
```bash
npm install onnxruntime-react-native
# Follow ONNX Runtime Mobile setup: https://onnxruntime.ai/docs/build/react-native.html
```

### Step 3: Enable Production Mode

In `mobile/src/features/ai/AIEngineFactory.ts`:
```ts
const USE_MOCK = false;  // Change __DEV__ to false
```

---

## 📚 Knowledge Base Ingestion

```bash
# Generate synthetic demo DB (works immediately)
python3 scripts/ingest_pdfs.py --generate-synthetic

# Ingest real HVAC manuals
python3 scripts/ingest_pdfs.py --mode technician --input ./manuals/hvac/

# Ingest adventure guides
python3 scripts/ingest_pdfs.py --mode adventure --input ./manuals/adventure/

# Copy to mobile app
cp mobile/assets/db/technician_knowledge.db mobile/assets/db/
cp mobile/assets/db/adventure_knowledge.db mobile/assets/db/
```

---

## 🎨 Design System

| Token | Value | Usage |
|-------|-------|-------|
| `bg.base` | `#070B14` | App background |
| `brand.primary` | `#3B82F6` | Technician accent |
| `adventure.accent` | `#10B981` | Adventure accent |
| `typography.family.regular` | `Inter 400` | Body text |
| `typography.family.bold` | `Inter 700` | Headers |

---

## 📊 Performance Targets

| Metric | Target |
|--------|--------|
| Cold start | < 3 sec |
| RAG retrieval | < 100 ms |
| First token (real model) | < 500 ms |
| Speed (iOS M1/A17) | 25 tokens/sec |
| Speed (Android Gen 2) | 18 tokens/sec |
| Model size (INT4) | 2.4 GB |

---

## 💰 Pricing

```
Technician Pro: $50/user/month
  → 10 techs = $500/month = $6,000/year
  → Save $500 per avoided return visit

Enterprise: $5,000/month (100+ techs, custom manuals, SSO, SLA)

Adventure Pro: $5/month or $50/year
  → Family plan: $10/month or $100/year (5 members)
  → Cheaper than satellite phone ($500 + $1/min)
```

---

## 📅 MVP Timeline (7 Weeks)

| Week | Milestone |
|------|-----------|
| 1 | ✅ Scaffold + Design System + Navigation |
| 2 | Model download + INT4 quantization pipeline |
| 3 | iOS MLX integration + streaming |
| 4 | Android ONNX integration + RAG SQLite-vss |
| 5 | Voice STT + Camera OCR + knowledge base |
| 6 | Backend sync API + subscription flow |
| 7 | TestFlight + Google Play beta submission |

---

*Built with ❤️ by Field AI — Offline intelligence for the real world*
