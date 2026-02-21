# Crypto Tax Intelligence Engine

A comprehensive platform for calculating crypto tax obligations using FIFO (First-In, First-Out) lot accounting methodology.

## Project Structure

```
.
├── frontend/          # Next.js frontend application
├── backend/           # Backend API (if applicable)
├── lib/               # Shared TypeScript library (tax engine)
├── scripts/           # Utility scripts
├── data/              # Data files
└── docs/              # Documentation
```

## Features

- **FIFO Lot Matching**: Deterministic FIFO-based tax calculation engine
- **Short-term vs Long-term**: Automatic classification of capital gains
- **Tax Estimation**: US tax rate-based calculations
- **Portfolio Tracking**: Real-time portfolio state management
- **Transaction Processing**: Support for buy, sell, and swap transactions

## Getting Started

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at [http://localhost:3000](http://localhost:3000)

### Library Usage

The tax engine library is located in `lib/tax-engine/` and can be imported in both frontend and backend:

```typescript
import { processTransactionsAndCalculateTax, UnifiedTransaction } from '@/lib/tax-engine';

const transactions: UnifiedTransaction[] = [
  // ... your transactions
];

const taxSummary = processTransactionsAndCalculateTax(transactions);
```

## Tech Stack

### Frontend
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- ESLint & Prettier

### Library
- TypeScript
- Deterministic FIFO algorithm
- Tax calculation engine

## Development

### Frontend Development

```bash
cd frontend
npm run dev      # Start development server
npm run build    # Build for production
npm run lint     # Run ESLint
npm run type-check  # Type check without building
```

## License

[Add your license here]
