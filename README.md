## FinsightAI

Personal finance dashboard powered by Plaid, Clerk, Drizzle ORM (PostgreSQL/Neon), and OpenAI. Link your bank account (Plaid Sandbox in development), sync transactions, create budgets and income streams, map spending into expenses, and get AI‑generated insights.

### Tech stack
- Next.js 14 (App Router)
- Clerk authentication
- Drizzle ORM + PostgreSQL (Neon recommended)
- Plaid (Sandbox)
- OpenAI API
- Tailwind CSS, SWR, Recharts

### Features
- Bank account linking (Plaid Sandbox) and encrypted token storage
- Transaction sync with de‑duplication and nightly cron support
- Import/export CSV and mapping rules (category/merchant ➜ budget)
- Recurring/subscription detection and review
- Budgets & income streams with progress and summaries
- AI Insights (summary advice) and natural‑language Q&A
- Dark‑mode friendly UI, dynamic imports, and paginated transactions for performance

---

## Getting started

### 1) Install
```bash
npm install
```

### 2) Environment variables (.env.local)
```bash
# Database
DATABASE_URL="postgres://<user>:<password>@<host>/<db>"

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sk_test_..."

# OpenAI
OPENAI_API_KEY="sk-..."

# Plaid
PLAID_CLIENT_ID="your_plaid_client_id"
PLAID_SECRET="your_plaid_secret"
PLAID_ENV="sandbox"
PLAID_PRODUCTS="transactions"
PLAID_COUNTRY_CODES="US"

# Encrypt Plaid access tokens (32‑byte key in hex or base64)
DATA_ENCRYPTION_KEY="<64-hex-or-44-base64>"
```

Generate a key:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3) Database
```bash
npm run db:push
# Optional: open Drizzle Studio
npm run db:studio
```

### 4) Dev server
```bash
npm run dev
```
Go to `http://localhost:3000`.

---

## Plaid Sandbox flow
1) Incomes → “Link bank”.
2) Choose any Sandbox institution (e.g., `user_good` / `pass_good`).
3) Click “Sync now” to fetch recent transactions.
4) “Import to expenses” maps debits to expenses using rules/fuzzy matching.

Access tokens are encrypted with `DATA_ENCRYPTION_KEY`. After rotation, re‑link is required.

---

## API (high‑level)
- Budgets: `GET/POST/PUT/DELETE /api/budgets` (and `/api/budgets/:id`)
- Incomes: `GET/POST /api/incomes`
- Expenses: `GET/POST /api/expenses`, `DELETE /api/expenses/:id`
- Plaid: `POST /api/plaid/exchange-public-token`, `POST /api/plaid/transactions/sync`, `POST /api/plaid/cron-sync`, `POST /api/plaid/webhook`
- Transactions: `GET /api/transactions?limit=50&cursor=<iso>`, `POST /api/transactions/map-to-app`, `POST /api/transactions/split`, `GET /api/transactions/export`, `POST /api/transactions/import`
- Summaries & AI: `GET /api/summary/budgets`, `GET /api/summary/monthly`, `POST /api/ai-advice`, `POST /api/ai-qa`

---

## Performance & DX
- Dynamic imports for charts, emoji picker, Plaid link, and lower‑priority dashboard widgets
- Response caching on summary endpoints
- DB indexes (e.g., `bank_transactions` unique `(userId, transactionId)`, plus `userId+date`, `userId+accountId`)
- Transactions pagination (API + UI)

Analyze bundle:
```bash
npm run analyze
# open analyze/client.html and analyze/server.html
```

---

## Deployment
Vercel recommended. Set env vars there as in `.env.local`.

### Cron (nightly)
Configure Vercel Cron to POST `/api/plaid/cron-sync` daily.

### Webhooks
Set Plaid webhook URL to `/api/plaid/webhook` (public). Optional in Sandbox.

---

## Security
- AES‑256‑GCM encryption for Plaid tokens using `DATA_ENCRYPTION_KEY`.
- Clerk protects API routes; no DB creds in client.

---

## Scripts
```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "db:push": "drizzle-kit push --config=drizzle.config.mjs",
  "db:studio": "npx drizzle-kit studio",
  "analyze": "cross-env ANALYZE=true next build"
}
```

---

## Roadmap
- Plaid Transactions Sync (`next_cursor`) for incremental updates
- Streaming AI answers
- Goals/envelope budgeting & alerts
- Inline transaction recategorization with optimistic updates

---

## License
MIT
