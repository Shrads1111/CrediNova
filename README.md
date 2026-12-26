<p align="center">
  <img src="https://img.shields.io/badge/CrediNova-AI%20Credit%20Scoring-CF4500?style=for-the-badge&logo=lightning&logoColor=white" alt="CrediNova Badge"/>
</p>

<h1 align="center">🏦 CrediNova</h1>
<h3 align="center"><em>AI-Powered Credit Risk Intelligence Platform</em></h3>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?style=flat-square&logo=python&logoColor=white"/>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black"/>
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/FastAPI-0.110+-009688?style=flat-square&logo=fastapi&logoColor=white"/>
  <img src="https://img.shields.io/badge/LightGBM-4.3+-green?style=flat-square&logo=boosted&logoColor=white"/>
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?style=flat-square&logo=supabase&logoColor=white"/>
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square"/>
</p>

<p align="center">
  <strong>Making credit decisions transparent, explainable, and fair — powered by machine learning.</strong>
</p>

---

## 🎯 The Problem

Traditional credit scoring is a **black box**. Over **1.7 billion adults** globally remain unbanked, and existing credit systems:

- ❌ Rely on opaque, rule-based models that perpetuate bias
- ❌ Exclude individuals without formal credit history
- ❌ Provide no transparency into *why* a decision was made
- ❌ Offer no actionable path toward improving creditworthiness

**CrediNova** reimagines credit assessment from the ground up.

---

## 💡 The Solution

CrediNova is a **full-stack AI-powered credit risk intelligence platform** that uses a **10-fold cross-validated LightGBM ensemble** trained on the [Kaggle Home Credit Default Risk](https://www.kaggle.com/c/home-credit-default-risk) dataset to deliver:

| Feature | Description |
|---------|-------------|
| 🧠 **ML-Driven Credit Scoring** | 10-model ensemble generating scores on a 300–900 scale |
| 🔍 **Explainable AI (XAI)** | SHAP-powered explanations showing *why* each factor matters |
| 📊 **Risk Band Classification** | Automatic categorization: Excellent → Good → Fair → Moderate → High Risk |
| 🎨 **Premium Interactive UI** | Cinematic intro, 3D WebGL effects, smooth page transitions |
| 📝 **Multi-Step Assessment** | Guided 4-panel assessment: Personal → Financial → Transactions → Payments |
| 👨‍⚖️ **Judge Dashboard** | Dedicated demo view for hackathon judges with live ML inference |
| 🔄 **Dual-Mode Operation** | Works fully offline (CSV) or online (Supabase PostgreSQL) |

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         CrediNova Architecture                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌───────────────────────────────────────────────────────────┐          │
│  │                    FRONTEND (React 19)                     │          │
│  │  ┌──────────┐  ┌──────────────┐  ┌──────────┐  ┌───────┐ │          │
│  │  │ Landing  │→ │  Assessment  │→ │ Results  │  │ Judge │ │          │
│  │  │  Page    │  │  (4-Panel)   │  │  Page    │  │ Dash  │ │          │
│  │  └──────────┘  └──────────────┘  └──────────┘  └───────┘ │          │
│  │  Vite 6 · TypeScript · TailwindCSS 4 · Recharts          │          │
│  │  Three.js · Framer Motion · Lucide Icons · OGL            │          │
│  └──────────────────────────┬────────────────────────────────┘          │
│                             │ REST API                                  │
│  ┌──────────────────────────▼────────────────────────────────┐          │
│  │                  BACKEND (FastAPI + Uvicorn)                │          │
│  │  ┌──────────┐  ┌──────────────┐  ┌───────────────────────┐│          │
│  │  │ /health  │  │ /applicants  │  │ /predict + /assess    ││          │
│  │  └──────────┘  └──────────────┘  └───────────┬───────────┘│          │
│  │                                               │            │          │
│  │  ┌────────────────────────────────────────────▼──────────┐│          │
│  │  │              ML Service (Singleton)                    ││          │
│  │  │  HomeCreditPredictor → 10× LightGBM Boosters          ││          │
│  │  │  SHAP Explanations  → Feature Name Mapping             ││          │
│  │  │  Credit Score Engine → Odds-based 300-900 Conversion   ││          │
│  │  └────────────────────────────────────────────────────────┘│          │
│  └──────────────────────────┬────────────────────────────────┘          │
│                             │                                           │
│  ┌──────────────────────────▼────────────────────────────────┐          │
│  │               DATABASE LAYER (Dual Mode)                   │          │
│  │  ┌─────────────────────┐  ┌──────────────────────────────┐│          │
│  │  │  Supabase (Online)  │  │ CSV + In-Memory (Offline)    ││          │
│  │  │  • demo_applicants  │  │ • demo_applicants.csv        ││          │
│  │  │  • assessments      │  │ • Dict-based stores          ││          │
│  │  │  • predictions      │  │ • Zero-config fallback       ││          │
│  │  └─────────────────────┘  └──────────────────────────────┘│          │
│  └───────────────────────────────────────────────────────────┘          │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🧠 Machine Learning Pipeline

### Model Architecture

CrediNova's ML core is adapted from the **7th place solution** in the [Kaggle Home Credit Default Risk competition](https://www.kaggle.com/c/home-credit-default-risk/discussion/64580).

```
                    ┌────────────────────────┐
                    │   Raw Application Data  │
                    │  (7 source tables)       │
                    └──────────┬─────────────┘
                               │
           ┌───────────────────┼───────────────────┐
           ▼                   ▼                   ▼
   ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐
   │  Bureau Data  │  │ Previous App │  │  Installments /  │
   │  + Balances   │  │  + POS Cash  │  │  Credit Cards    │
   └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘
          │                  │                   │
          ▼                  ▼                   ▼
   ┌──────────────────────────────────────────────────────┐
   │              Feature Engineering Layer                │
   │  • External source aggregations (mean, var, prod)     │
   │  • Financial ratios (credit-to-income, DTI, etc.)     │
   │  • Temporal trends (12/24/60/120-month windows)       │
   │  • Group-level statistics (occupation × income)       │
   │  • Bureau recency features & payment behavior         │
   │  • 800+ engineered features total                     │
   └──────────────────────┬───────────────────────────────┘
                          │
                          ▼
   ┌──────────────────────────────────────────────────────┐
   │          10-Fold LightGBM Ensemble (GOSS)             │
   │                                                       │
   │  Hyperparameters:                                     │
   │  ├─ boosting: goss (Gradient-based One-Side Sampling) │
   │  ├─ n_estimators: 10,000 (early stopping @ 100)      │
   │  ├─ learning_rate: 0.005134                           │
   │  ├─ num_leaves: 54  |  max_depth: 10                  │
   │  ├─ reg_alpha: 0.436  |  reg_lambda: 0.479            │
   │  └─ colsample_bytree: 0.509                           │
   │                                                       │
   │  Output: Averaged default probability across 10 folds │
   └──────────────────────┬───────────────────────────────┘
                          │
                          ▼
   ┌──────────────────────────────────────────────────────┐
   │              Credit Score Conversion                   │
   │                                                       │
   │  probability → odds → log₂(odds/4) × 50 + 600        │
   │  Clamped to [300, 900] range                          │
   │                                                       │
   │  Risk Bands:                                          │
   │  ├─ 800–900: ✅ Excellent                              │
   │  ├─ 750–799: 🟢 Good                                  │
   │  ├─ 700–749: 🟡 Fair                                  │
   │  ├─ 600–699: 🟠 Moderate                              │
   │  └─ 300–599: 🔴 High Risk                             │
   └──────────────────────────────────────────────────────┘
```

### Key ML Highlights

- **10-Fold Cross-Validation**: Each fold is a separately trained LightGBM booster; predictions are averaged for robustness
- **GOSS Boosting**: Gradient-based One-Side Sampling for faster training without sacrificing accuracy
- **SHAP Explainability**: Native `pred_contrib` for instant feature attribution — no separate SHAP pass required
- **Human-Readable Features**: A JSON feature-name map translates encoded column names to plain English explanations
- **Memory Optimization**: Automatic dtype reduction (int64 → int8, float64 → float16) for large-scale feature matrices

---

## 🎨 Frontend Experience

### Pages & User Flow

```
 ┌──────────────┐     ┌──────────────────────────────┐     ┌────────────────────┐
 │              │     │                              │     │                    │
 │  Cinematic   │────▶│   4-Panel Assessment Form    │────▶│   Results Page     │
 │  Intro (7s)  │     │                              │     │                    │
 │              │     │  ① Personal Information      │     │  • Credit Score    │
 └──────────────┘     │  ② Financial Details         │     │  • Risk Band       │
                      │  ③ Transaction History       │     │  • SHAP Breakdown  │
                      │  ④ Payment & Alt Data        │     │  • Score Bars      │
                      │                              │     │  • Suggestions     │
 ┌──────────────┐     └──────────────────────────────┘     └────────────────────┘
 │  Judge       │
 │  Dashboard   │ ← Dedicated hackathon judge view with live ML inference
 │  /judge      │
 └──────────────┘
```

### Visual Design System

| Element | Technology |
|---------|-----------|
| 🌀 Cinematic Intro | WebGL + OGL canvas animation |
| ✨ Text Animations | Custom `BlurText` reveal component |
| 🌈 3D Light Prism | Three.js postprocessing pipeline |
| 🚀 Hyperspeed Effect | Particle-based WebGL shader |
| 📊 Data Visualization | Recharts with custom theming |
| 🎭 Page Transitions | Framer Motion orchestration |
| 🎨 Design Tokens | Curated warm palette (bone → charcoal → signal orange) |

---

## 📡 REST API Reference

Base URL: `http://localhost:8000/api`

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | System health check (DB mode, ML status, model count) |
| `GET` | `/api/applicants` | List demo applicants (paginated) |
| `GET` | `/api/applicants/{id}` | Get single applicant by `SK_ID_CURR` |
| `POST` | `/api/predict` | Run ML inference on an applicant |
| `GET` | `/api/predictions` | List all stored predictions |
| `POST` | `/api/assessments` | Submit a new credit assessment |
| `GET` | `/api/assessments` | List all assessments |
| `GET` | `/api/assessments/{id}` | Get assessment with linked prediction |

### Example: Run a Prediction

```bash
curl -X POST http://localhost:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "applicant_id": 100002,
    "explain": true
  }'
```

**Response:**
```json
{
  "id": "a1b2c3d4-...",
  "applicant_id": 100002,
  "default_probability": 0.0732,
  "default_probability_percent": 7.32,
  "credit_score": 782,
  "score_scale": "300-900",
  "risk_band": "Good",
  "model_version": "lightgbm-homecredit-10fold-v1",
  "shap_summary": [
    {
      "feature": "External Source Score 2",
      "impact": -0.142857,
      "direction": "reduces default risk"
    },
    {
      "feature": "Days Employed",
      "impact": 0.089234,
      "direction": "increases default risk"
    }
  ],
  "source": "ml_ensemble"
}
```

---

## 📁 Project Structure

```
CrediNova/
├── frontend/                        # React 19 + TypeScript + Vite 6
│   ├── src/
│   │   ├── pages/
│   │   │   ├── LandingPage.tsx      # Hero, features, social proof
│   │   │   ├── AssessmentPage.tsx   # 4-panel credit assessment form
│   │   │   ├── ResultsPage.tsx      # Score display + SHAP explanations
│   │   │   └── JudgeDashboard.tsx   # Hackathon judge demo view
│   │   ├── components/
│   │   │   ├── CredinovaIntro.jsx   # Cinematic WebGL intro animation
│   │   │   ├── BlurText.jsx         # Text reveal animations
│   │   │   ├── Hyperspeed.jsx       # Particle warp effect
│   │   │   └── Prism.jsx            # Three.js light prism
│   │   ├── context/
│   │   │   └── AssessmentContext.tsx # Global assessment state management
│   │   ├── services/
│   │   │   ├── api.ts               # FastAPI client
│   │   │   ├── scoringEngine.ts     # Frontend scoring simulation
│   │   │   └── supabaseService.ts   # Direct Supabase client
│   │   └── types/
│   │       └── assessment.ts        # TypeScript interfaces
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                         # FastAPI + Python 3.10+
│   ├── app/
│   │   ├── main.py                  # Application entrypoint + lifespan
│   │   ├── config.py                # Pydantic settings (env-driven)
│   │   ├── database.py              # Dual-mode DB (Supabase / CSV)
│   │   ├── routes/
│   │   │   ├── health.py            # System health endpoint
│   │   │   ├── applicants.py        # Applicant CRUD
│   │   │   ├── assessment.py        # Assessment ingestion
│   │   │   └── prediction.py        # ML prediction endpoint
│   │   ├── schemas/                 # Pydantic request/response models
│   │   └── services/
│   │       └── ml_service.py        # Singleton ML model wrapper
│   ├── migrations/
│   │   └── 01_init_supabase.sql     # PostgreSQL schema (3 tables)
│   ├── tests/                       # Pytest test suite
│   ├── .env.example                 # Environment variable template
│   └── requirements.txt
│
├── HomeCreditProject/               # ML Model Training & Inference
│   ├── train_model.py               # Full training pipeline (7th place Kaggle)
│   ├── predict_model.py             # Fast inference engine
│   ├── prepare_demo.py              # Demo data preparation
│   ├── models/                      # 10 LightGBM fold model files
│   └── artifacts/                   # Feature matrices, column maps, demo CSV
│
└── README.md
```

---

## ⚡ Quick Start

### Prerequisites

- **Python** 3.10+
- **Node.js** 18+
- **npm** 9+

### 1. Clone & Setup

```bash
git clone https://github.com/your-username/CrediNova.git
cd CrediNova
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv .venv

# Activate (Windows)
.venv\Scripts\activate
# Activate (macOS/Linux)
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your Supabase credentials (or leave defaults for offline mode)
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install
```

### 4. Run the Application

**Terminal 1 — Backend:**
```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

🌐 Open **http://localhost:5173** and experience CrediNova!

---

## 🔐 Environment Configuration

CrediNova uses environment variables for all sensitive configuration. **Never commit `.env` files.**

```env
# ── Supabase (Optional — app works fully offline without these) ──
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# ── Server ──
PORT=8000
HOST=0.0.0.0
ENVIRONMENT=development

# ── CORS ──
CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]

# ── ML Model Paths ──
MODEL_DIR=../HomeCreditProject/models
ARTIFACTS_DIR=../HomeCreditProject/artifacts
MODEL_VERSION=lightgbm-homecredit-10fold-v1
```

> **💡 Offline Mode:** If Supabase credentials are not configured (or connection fails), the system automatically falls back to a local CSV + in-memory store. All features work identically — no cloud dependency required.

---

## 🗄️ Database Schema

CrediNova uses **3 PostgreSQL tables** in Supabase:

```sql
-- 1. demo_applicants: Pre-computed Home Credit records (80+ columns)
--    Primary Key: sk_id_curr (BIGINT)
--    Financial fields, external scores, engineered ratios

-- 2. assessments: Frontend form submissions
--    UUID primary key, JSONB columns for each assessment panel
--    Links to demo_applicants via applicant_id

-- 3. predictions: ML inference audit trail
--    Stores every prediction with score, risk band, SHAP summary
--    Links to assessments for full traceability
```

To set up Supabase tables, run `migrations/01_init_supabase.sql` in the Supabase SQL Editor.

---

## 🧪 Testing

```bash
cd backend

# Run the full test suite
pytest -v

# Run specific test modules
pytest tests/test_health.py -v
pytest tests/test_prediction.py -v
pytest tests/test_assessment.py -v
pytest tests/test_applicants.py -v
```

The test suite validates:
- ✅ Health endpoint reporting (DB mode, ML status)
- ✅ Applicant listing and retrieval
- ✅ Assessment creation and retrieval
- ✅ ML prediction pipeline (end-to-end)

---

## 🔬 How It Works — End to End

```
User fills 4-panel form
         │
         ▼
Frontend scoring simulation runs instantly (client-side preview)
         │
         ▼
Assessment data POSTed to /api/assessments → stored in DB
         │
         ▼
Prediction request POSTed to /api/predict
         │
         ▼
MLService loads applicant from demo cache
         │
         ▼
10 LightGBM models each produce a default probability
         │
         ▼
Probabilities averaged → converted to 300–900 credit score
         │
         ▼
SHAP explanations computed (pred_contrib across all 10 models)
         │
         ▼
Feature names mapped to human-readable labels
         │
         ▼
Full result stored in predictions table + returned to frontend
         │
         ▼
ResultsPage renders: score gauge, risk band, SHAP bar chart, suggestions
```

---

## 🏆 What Makes This Hackathon-Worthy

| Category | What We Built |
|----------|---------------|
| **Technical Depth** | 10-fold LightGBM ensemble from a top-7 Kaggle solution with 800+ engineered features |
| **Explainability** | SHAP-powered feature attribution — every score comes with *reasons* |
| **Full Stack** | React 19 + FastAPI + Supabase — production-grade architecture |
| **Premium UX** | Cinematic WebGL intro, 3D effects, micro-animations, responsive design |
| **Resilience** | Dual-mode DB (cloud + offline), graceful ML failure handling |
| **Code Quality** | Type-safe (TypeScript + Pydantic), tested (Pytest), documented |
| **Real-World Impact** | Addresses financial inclusion for 1.7B unbanked adults |

---

## 🛠️ Tech Stack Summary

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 19, TypeScript 5.7, Vite 6, TailwindCSS 4, Recharts, Three.js, Framer Motion, Lucide Icons, OGL |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, Pydantic v2, Pydantic Settings |
| **ML/AI** | LightGBM 4.3, scikit-learn, SHAP, pandas, NumPy |
| **Database** | Supabase (PostgreSQL), CSV fallback |
| **Testing** | Pytest, pytest-asyncio |
| **DevOps** | Git, `.env` configuration, SQL migrations |

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📜 License

This project is built for hackathon demonstration purposes. The ML model is adapted from publicly available Kaggle competition code ([7th place solution](https://www.kaggle.com/c/home-credit-default-risk/discussion/64580)).

---

## 👥 Team

Built with ❤️ for the hackathon by **Team CrediNova**

---

<p align="center">
  <strong>⭐ If you found this project impressive, give it a star!</strong>
</p>

<p align="center">
  <sub>CrediNova — Because everyone deserves a fair shot at credit.</sub>
</p>
