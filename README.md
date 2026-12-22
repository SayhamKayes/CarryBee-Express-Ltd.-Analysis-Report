# CarryBee Express Ltd. — Delivery Operations BI Dashboard

Interactive Business Intelligence dashboard and SQL technical assessment built for **CarryBee Express Ltd.** using React, TypeScript, Tailwind CSS, and Recharts, ready for instant deployment on **Vercel**.

## Highlights

- **100% Real Dataset Integration**: Directly generated from `orders.xlsx` (700 orders), `order_logs.xlsx` (4,052 status events), `delivery_men.xlsx` (48 personnel), and `customers.xlsx` (180 customers).
- **Executive Overview (Task 2)**:
  - Required KPIs: **Total Orders (700)**, **Delivery Success Rate (67.57%)**, **Return Rate (26.86% / Avg Daily Return Ratio 28.55%)**, **SLA-Breached Orders (282 / 40.29%)**, plus Lost Orders and Avg Aging.
  - All 5 Required Visualizations: Order Status Distribution, City-Wise Performance (click-to-filter), Delivery Man Performance (Risk Matrix & Top 12 Volume), SLA Compliance & Aging Analysis, and Time-Based Daily/Weekly Performance.
  - Global Interactive Slicers: Delivery Date Range + Presets, Delivery City, Pickup City, Order Status, SLA Status, City Change filter, plus one-click Filtered CSV Export.
- **City & Route Analytics**: Sortable 12-city operational scorecard, City Change root-cause chart, Customer Unreachable hold metrics, and Top 30 Pickup → Delivery route corridors.
- **Delivery Personnel**: Full searchable 48-driver workforce directory, high-risk alert filter (`Tenure > 30d & Return Ratio > 20%`), and Top 3 Delivery Men by City leaderboard.
- **SQL Analysis Explorer (Task 1)**: All 6 verified SQL queries (`sql/carrybee_sql_analysis.sql`) with syntax-formatted SQL, copy/download `.sql`, methodology assumptions, and live verified output tables guaranteed consistent with the dashboard.
- **Order Explorer & Audit Logs**: Searchable order ledger with click-to-inspect timestamped status timelines from `order_logs.xlsx`.

## Local Development

```bash
npm install
npm run dev
```

To regenerate the JSON data files if the source `.xlsx` spreadsheets are updated:

```bash
npm run data:generate
```

## Deploy Live on Vercel

### Option 1: Deploy via GitHub (Recommended)
1. Push this project folder to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel automatically detects Vite via `vercel.json` (`Build Command: npm run build`, `Output Directory: dist`).
4. Click **Deploy** — your live public dashboard URL will be ready in ~30 seconds.

### Option 2: Deploy via Vercel CLI
```bash
npx vercel
```
Follow the prompts to deploy directly from your terminal (use `npx vercel --prod` for the production URL).

