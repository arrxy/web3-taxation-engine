# Crypto Tax & Liquidation Intelligence — Frontend

Next.js frontend for the **Autonomous Crypto Tax & Liquidation Intelligence Engine** hackathon project.

## Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Recharts**

## Run

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Flow

1. **Upload** — CSV upload (Binance / Jupiter), drag & drop
2. **Processing** — “CSV Data Processed / Taxable Events / Gains Calculated”
3. **Portfolio Summary** — Tax owed, gains, transaction history, gains-over-time chart
4. **Scenario Simulator** — Sell today / hold longer, tax-impact chart, AI panels (NVIDIA, Claude, August)
5. **Demo Complete** — Summary cards, Download Full Report

## Backend

Set `NEXT_PUBLIC_API_URL` to your FastAPI backend (default `http://localhost:8000`) when wiring real APIs.
