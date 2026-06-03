# SureAI

SureAI is a Next.js production scaffold for a public AI model dashboard.

**Full documentation:** see the [`docs/`](./docs/) folder — [start here](./docs/README.md) for overview, architecture diagrams, code structure, security, and operations.

## What v1 includes

- Public marketing and pricing page
- Supabase Auth with email/password and Google
- Protected dashboard after login
- Shared provider-key architecture
- True-mode context compaction after ~128k tokens, continuing with a compressed fresh chat
- **True mode** — default truth-seeking system prompt ([docs](./docs/TRUE_MODE.md))
- Predefined modes only (True, Fast, Research, Deep Work)
- Provider and exact model selection
- `genericAgent` shared GitHub repo status endpoint
- Free plan: 1 run per day
- Pro plan: temporary `$50/mo`, 500K optimized tokens per day fair use
- Razorpay subscriptions and credit top-ups
- Usage meter
- Full chat history (prompt, context, and replies)
- Admin area gated by `ADMIN_EMAILS`
- Seeded Supabase catalog tables for future admin editing

## Setup

1. Install dependencies.

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and fill your values.

```bash
cp .env.example .env.local
```

3. Apply `supabase/schema.sql` in your Supabase SQL editor.

4. Enable Supabase Auth providers:

- Email/password
- Google

5. Add your Razorpay plan ID, credit amount, and webhook secret when ready.

6. Start the app.

```bash
npm run dev
```

## Demo login (testing)

For local UI testing, demo login is **on by default in development** (`npm run dev`):

- Email: `demo@sureai.local`
- Password: `SureAI-Demo-2026!`

Use **Fill demo credentials** on the login page, or sign in manually. Works with or without Supabase configured.

To force demo login in other environments, set `SUREAI_ENABLE_DEMO_LOGIN=true`. To disable: `SUREAI_DISABLE_DEMO_LOGIN=true`.

## Environment Variables

Required for auth and persistence:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Required for admin:

- `ADMIN_EMAILS` as a comma-separated list

Required for Razorpay:

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `RAZORPAY_PRO_PLAN_ID`
- `RAZORPAY_CREDIT_AMOUNT_PAISE`

Required for shared `genericAgent` GitHub repo status:

- `GITHUB_TOKEN`
- `GENERIC_AGENT_REPO_OWNER`
- `GENERIC_AGENT_REPO_NAME`
- `GENERIC_AGENT_DEFAULT_BRANCH`

Provider keys (server-only, required for live runs on that provider):

- `OPENAI_API_KEY`
- `GOOGLE_API_KEY` or `GEMINI_API_KEY`

## Data Storage

Each run in history stores:

- Your prompt and optional context
- The assistant reply
- Mode, provider, model, token metrics, and status
- Timestamp

When True mode receives very large attached context, the server compresses it before the final model call and stores/returns the compressed context used for that run.

Rows are protected by Supabase RLS so only the owning user can read their history.

## Production notes

- Supabase auth is **required** in production (`NODE_ENV=production`). Unauthenticated access is not allowed.
- Set `OPENAI_API_KEY` and/or `GOOGLE_API_KEY` for live model responses. Without the selected provider key, production returns an error instead of simulated output.
- Live provider failures (including quota exceeded) are surfaced as user-facing error messages.
- Development can use demo login when Supabase env vars are empty (see above).
- Optional: set `SUREAI_ALLOW_SIMULATION=true` to allow simulated responses without an API key (not recommended for production).

Predefined modes and provider catalogs are code-backed in `lib/config.ts`. Supabase catalog tables are seeded for future admin editing.
