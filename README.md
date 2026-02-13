# Retirement Corpus Calculator

A comprehensive, single-page retirement planning tool built with React and TypeScript. It helps Indian investors estimate the corpus needed for retirement, project savings growth, and identify gaps — all with detailed calculations, interactive charts, and a printable report.

## Features

### Core Calculator
- **Demographics** — Current age, target retirement age, life expectancy
- **Expense Modeling** — Monthly expenses with discretionary/essential split, general inflation, and lifestyle inflation premium
- **Contribution Planning** — Current corpus, monthly SIP with annual step-up, one-time inflows
- **EPF Integration** — Current balance, monthly contribution (employee + employer), EPF return rate
- **NPS Integration** — Current balance, monthly contribution, equity/debt/government allocation with individual return rates, annuity percentage at retirement
- **Tax Awareness** — Tax regime selection (old/new), marginal tax rate, Section 80C utilization
- **Buffer & Safety** — Emergency fund months, healthcare buffer percentage

### Calculations
- **Required Corpus** — Computed via both Safe Withdrawal Rate (SWR) and Annuity methods
- **Projected Corpus** — Year-by-year compounding of SIP + step-up + EPF + NPS + one-time inflows
- **Gap Analysis** — Shortfall or surplus with actionable recommendations
- **Expense Projection** — Inflation-adjusted expenses through retirement with essential/discretionary breakdown
- **Year-by-Year Drawdown** — Full retirement phase simulation showing corpus depletion trajectory

### Interactive Charts
- Corpus Growth Over Time (projected vs required)
- Retirement Drawdown (dual Y-axis: corpus line + returns/expenses bars)
- Expense vs Sustainable Withdrawal
- Corpus Runway projection
- Inflation Erosion impact
- Nominal vs Real value comparison
- Gap Sensitivity analysis

### Printable Report
- One-click "Generate Report" opens a full report in a new tab
- All input parameters, formulas (rendered in LaTeX via KaTeX), and step-by-step calculations
- Charts with explanations written for non-finance audiences
- Print-optimized CSS with proper page breaks — use Ctrl+P / Cmd+P to save as PDF

### Data Persistence
- Auto-saves inputs to `localStorage` on every calculation
- Export/import configuration as JSON files

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript (strict) |
| Build | Vite |
| Styling | Tailwind CSS v4 + shadcn/ui components |
| Charts | Chart.js + react-chartjs-2 + chartjs-plugin-annotation |
| Math Rendering | KaTeX |
| Forms | React Hook Form + Zod validation |
| Testing | Vitest (81 unit tests covering the finance engine) |
| Package Manager | pnpm |

## Project Structure

```
src/
├── finance/            # Pure calculation engine (no UI dependencies)
│   ├── types.ts        # RetirementInputs, CalculationResults, etc.
│   ├── expense.ts      # Inflation-adjusted expense projections
│   ├── corpus-required.ts  # Required corpus (SWR + Annuity methods)
│   ├── corpus-projected.ts # Projected corpus with year-by-year growth
│   ├── epf.ts          # EPF balance projection
│   ├── nps.ts          # NPS balance projection with asset allocation
│   ├── tax.ts          # Tax benefit calculations
│   ├── gap-analysis.ts # Gap/surplus analysis + recommendations
│   ├── utils.ts        # Financial math helpers (FV, PV, PMT, etc.)
│   ├── index.ts        # Orchestrator: calculateRetirement()
│   └── __tests__/      # 81 unit tests
├── components/
│   ├── form/           # Input form sections (Demographics, Expenses, etc.)
│   ├── results/        # ResultsSummary, RecommendedActions, InputSummaryBar
│   ├── charts/         # 7 interactive chart components + modal viewer
│   ├── report/         # ReportPage — full printable report
│   └── ui/             # shadcn/ui primitives (button, card, input, etc.)
├── hooks/              # useRetirementForm, useCalculation, useInputChanged
├── lib/                # Defaults, formatting, schema, localStorage utils
├── App.tsx             # Main app layout
├── main.tsx            # Entry point with report routing
└── index.css           # Global styles + report styles + print CSS
```

## Getting Started

### Prerequisites
- Node.js 18+
- pnpm (`npm install -g pnpm`)

### Install & Run

```bash
# Install dependencies
pnpm install

# Start dev server
pnpm dev

# Run tests
pnpm test:run

# Build for production
pnpm build

# Preview production build
pnpm preview
```

## Usage

1. Fill in the form with your financial details (sensible defaults are pre-filled)
2. Click **Calculate** to see results
3. Review the summary cards, charts, and recommendations
4. Click **Generate Report** to open a detailed printable report in a new tab
5. Use **Ctrl+P** in the report tab to save as PDF
6. Use **Export** to save your inputs as a JSON file for later

## Testing

The finance engine has comprehensive unit test coverage:

```bash
# Run all 81 tests
pnpm test:run

# Run in watch mode
pnpm test

# Run with coverage
pnpm test:coverage
```

## License

Private — not for redistribution.
])
```
