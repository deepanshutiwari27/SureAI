# Setup & Operations

## Prerequisites

- **Node.js** 20+
- **npm**
- [Supabase](https://supabase.com) project (Auth + Postgres)
- [OpenAI](https://platform.openai.com) and/or [Google Gemini](https://ai.google.dev) API key (live runs)
- [Stripe](https://stripe.com) account (optional, for Pro billing)
- [GitHub](https://github.com) token (optional, genericAgent status)

## Local development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your keys

# 3. Apply database schema (Supabase SQL editor)
# Run contents of supabase/schema.sql
# If upgrading an existing DB, also run:
# supabase/migrations/20260523_add_run_chat_content.sql

# 4. Enable Supabase Auth providers: Email + Google

# 5. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Development without Supabase

If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are empty:

- Demo login: `demo@sureai.local` / `SureAI-Demo-2026!` (see `lib/demo.ts`)
- Dashboard works with synthetic `local-preview` user
- **History and runs are not saved**

### Development without provider keys

Without the selected provider key, responses are **simulated** in development. Production requires a real key unless `SUREAI_ALLOW_SIMULATION=true` is set (not recommended).

When the app is configured with a live provider key, quota and request failures are surfaced to the user as clear error messages. Production returns `503` on missing key; live provider request failures may also return vendor-specific statuses such as `429` for quota exceeded.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Production | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Webhooks | Service role for Stripe webhook writes |
| `OPENAI_API_KEY` | Live AI | Server-side OpenAI key |
| `GOOGLE_API_KEY` | Live AI | Server-side Google Gemini key |
| `GEMINI_API_KEY` | Live AI | Optional alias for `GOOGLE_API_KEY` |
| `ADMIN_EMAILS` | Admin | Comma-separated admin emails |
| `NEXT_PUBLIC_APP_URL` | Stripe | Canonical app URL for redirects |
| `STRIPE_SECRET_KEY` | Billing | Stripe secret |
| `STRIPE_WEBHOOK_SECRET` | Billing | Webhook signing secret |
| `NEXT_PUBLIC_STRIPE_PRO_PRICE_ID` | Billing | Pro subscription price ID |
| `NEXT_PUBLIC_STRIPE_CREDIT_PRICE_ID` | Billing | One-time credit top-up price ID |
| `GITHUB_TOKEN` | Optional | Repo status for genericAgent |
| `GENERIC_AGENT_REPO_OWNER` | Optional | GitHub org/user |
| `GENERIC_AGENT_REPO_NAME` | Optional | Repository name |
| `GENERIC_AGENT_DEFAULT_BRANCH` | Optional | Default `main` |
| `SUREAI_DISABLE_LOCAL_PREVIEW` | Optional | Set `true` to disable dev preview user |
| `SUREAI_ALLOW_SIMULATION` | Optional | Allow simulated AI in production |

## Production deployment

```mermaid
flowchart TD
  A[Set env vars on host] --> B[Deploy Next.js build]
  B --> C[Apply Supabase schema + RLS]
  C --> D[Configure Stripe webhook URL]
  D --> E[Smoke test auth + run + history]
```

### Build commands

```bash
npm run build
npm run start
```

### Stripe webhook

Point Stripe to:

```
https://your-domain.com/api/stripe/webhook
```

Events used: `checkout.session.completed`

### Post-deploy checklist

- [ ] Supabase Auth redirect URLs include your production domain
- [ ] Provider keys set (`OPENAI_API_KEY` and/or `GOOGLE_API_KEY`); test a live run
- [ ] RLS policies applied; users cannot read others' `runs`
- [ ] `ADMIN_EMAILS` set; `/admin` accessible only to allowlisted users
- [ ] Security headers present (check response headers)
- [ ] Demo login **not** shown in production (Supabase must be configured)

## Operations

### Monitoring suggestions

| Signal | Where |
|--------|-------|
| OpenAI errors | Server logs (`OpenAI API error`) |
| Run insert failures | Server logs (`Failed to persist run`) |
| Auth issues | Supabase Auth dashboard |
| Usage spikes | `runs` table aggregates per `user_id` |

### Common issues

| Symptom | Likely cause |
|---------|----------------|
| 401 on `/api/runs` | Not logged in or Supabase session expired |
| 503 on runs | Missing selected provider key in production |
| 429 on runs | OpenAI quota exceeded or insufficient quota |
| Empty history | Local preview user, or migration not applied |
| Stripe upgrade not applying | Webhook secret mismatch or missing `user_id` metadata |
| Admin redirect to dashboard | Email not in `ADMIN_EMAILS` |

### Database migration

For existing deployments missing chat columns:

```sql
-- supabase/migrations/20260523_add_run_chat_content.sql
alter table public.runs add column if not exists user_task text not null default '';
alter table public.runs add column if not exists context text;
alter table public.runs add column if not exists assistant_text text not null default '';
alter table public.runs add column if not exists simulated boolean not null default false;
```

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build + typecheck |
| `npm run start` | Run production build |
| `npm run lint` | ESLint (Next.js config) |
