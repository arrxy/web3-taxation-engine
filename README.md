# cryptoAuditX

**cryptoAuditX** is a crypto portfolio and tax intelligence platform. It reconstructs transaction history from user wallets, computes tax estimates using FIFO lot accounting, runs scenario simulations (sell all, sell over time, hold longer), and provides compliance reporting with AI-generated insights.

---

## Features

- **Portfolio** — Ingest a wallet address to load holdings and transactions. View portfolio value, realized/unrealized gains, taxable events breakdown, and AI portfolio intelligence (NVIDIA Nemotron).
- **Compliance** — Risk flags, compliance and audit risk scores, missing-price and transfer-ambiguity metrics. Multi–financial-year support and downloadable PDF reports with optional Claude-generated insights.
- **Simulate** — Scenario builder: preset strategies (e.g. sell all, sell over time), time range and asset filters. Quarterly cashflow and tax burden charts, plus AI strategy (Claude) and forecast (Nemotron) insights.
- **Tax engine** — FIFO (First-In, First-Out) lot matching, short-term vs long-term classification, and US tax rate–based estimates in a shared TypeScript library used by backend and scripts.

---

## Project structure

```
buildathon/
├── frontend/                 # Next.js 14 (App Router) UI
│   ├── src/
│   │   ├── app/              # Routes: /, /portfolio, /compliance, /simulate
│   │   ├── api/              # API routes: ingest, simulate, compliance, nemotron
│   │   ├── charts/           # Recharts (gains, tax impact, composition, etc.)
│   │   ├── components/       # UI (HUD cards, tables, landing, compliance, simulate)
│   │   └── api/client.ts     # Frontend API client
│   └── .env.local            # NEMOTRON_API_KEY, NEXT_PUBLIC_API_URL (create from .env.example)
├── backend/                  # NestJS API
│   ├── src/
│   │   ├── ingestion/        # POST /ingest — wallet ingestion
│   │   ├── api/simulate/     # POST /simulate — scenario simulation
│   │   ├── api/compliance/   # POST /compliance, POST /compliance/download
│   │   ├── compliance/       # Compliance analysis, PDF, Claude prompts
│   │   └── recommendation-engine/  # Simulation, Nemotron/Claude, TrueMarkets
│   └── .env                  # Optional (backend can run with defaults)
├── lib/
│   └── tax-engine/           # Shared FIFO tax calculation (used by backend & scripts)
├── scripts/
│   └── test-tax-engine.ts    # Tax engine test script
├── types/                    # Shared TypeScript types (if used across repo)
└── docs/                     # Additional documentation
```

---

## Prerequisites

- **Node.js** 18+ (recommend 20+)
- **npm** (or yarn / pnpm)

---

## Quick start

### 1. Backend (NestJS)

The backend serves ingestion, simulation, and compliance. It runs on port **3000** by default.

```bash
cd backend
npm install
npm run start
# Or for development with watch: npm run start:dev
```

Optional: create `backend/.env` or a root `.env` if you need to override `PORT` or other config.

### 2. Frontend (Next.js)

The frontend proxies to the backend and runs on port **3000** when the backend is not on 3000, or use another port (e.g. 3001) if both run locally.

```bash
cd frontend
npm install
cp .env.example .env.local
# Edit .env.local: set NEXT_PUBLIC_API_URL to your backend URL (e.g. http://localhost:3000)
npm run dev
```

Open **http://localhost:3000** (or the port shown in the terminal).

### 3. Environment variables

| Variable | Where | Description |
|----------|--------|-------------|
| `NEXT_PUBLIC_API_URL` | Frontend `.env.local` | Backend base URL (e.g. `http://localhost:3000`). Used by Next.js API routes that proxy to the backend. |
| `NEMOTRON_API_KEY` | Frontend `.env.local` | NVIDIA API key for AI Portfolio Intelligence (Portfolio tab). Get one at [build.nvidia.com](https://build.nvidia.com/). |
| `PORT` | Backend | Port the NestJS server listens on (default `3000`). |

If you run backend and frontend on the same machine, use different ports (e.g. backend `3000`, frontend `3001`) and set `NEXT_PUBLIC_API_URL=http://localhost:3000` in the frontend.

---

## Usage flow

1. **Landing** — Enter a wallet address and click **Continue**. The app ingests the wallet via the backend and redirects to the Portfolio tab.
2. **Portfolio** — View holdings, gains, taxable events, and AI insights. Use the nav for **Compliance** and **Simulate**.
3. **Compliance** — Pick a financial year, view risk flags and metrics, read AI compliance insights, and download a PDF report.
4. **Simulate** — Choose a preset (e.g. sell over time), set time range and asset filter, run simulation. Inspect quarterly cashflow/tax charts and Strategy/Forecast AI tabs.

---

## Scripts

- **Tax engine test** (from repo root):
  ```bash
  npm run test:tax-engine
  ```
  Runs the FIFO tax engine script in `scripts/test-tax-engine.ts` using `lib/tax-engine`.

---

## Tech stack

| Layer | Stack |
|-------|--------|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Recharts |
| **Backend** | NestJS, TypeScript, PDFKit (compliance PDF), Axios |
| **Tax & simulation** | Shared `lib/tax-engine` (FIFO), recommendation-engine (simulate, Nemotron/Claude, TrueMarkets) |
| **AI** | NVIDIA Nemotron (frontend `/api/nemotron`), Claude (backend compliance & simulation) |

---

## API overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/ingest` | Ingest wallet by address (backend). Frontend proxies via `/api/ingest`. |
| POST | `/simulate` | Run scenario simulation (backend). Frontend proxies via `/api/simulate`. |
| POST | `/compliance` | Get compliance report (backend). Frontend proxies via `/api/compliance`. |
| POST | `/compliance/download` | Download compliance PDF (backend). Frontend proxies via `/api/compliance/download`. |
| POST | `/api/nemotron` | AI portfolio insights (Next.js route; calls NVIDIA Nemotron API). |

---

## License

See repository license file.
