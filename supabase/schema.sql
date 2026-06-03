create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'custom')),
  credit_balance integer not null default 0,
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode_id text not null,
  provider_id text not null,
  model_name text not null,
  user_task text not null default '',
  context text,
  assistant_text text not null default '',
  simulated boolean not null default false,
  raw_tokens integer not null default 0,
  optimized_tokens integer not null default 0,
  saved_tokens integer not null default 0,
  status text not null default 'estimated' check (status in ('estimated', 'blocked', 'completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.mode_catalog (
  id text primary key,
  name text not null,
  model_hint text not null,
  goal text not null,
  base_prompt text not null,
  agent_strategy text not null,
  free_access boolean not null default false,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.provider_catalog (
  id text primary key,
  name text not null,
  plan text not null,
  models jsonb not null default '[]'::jsonb,
  strengths jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('ready', 'connect', 'draft')),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.runs enable row level security;
alter table public.mode_catalog enable row level security;
alter table public.provider_catalog enable row level security;

create policy "profiles are readable by owner"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles are updatable by owner"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "runs are readable by owner"
  on public.runs for select
  using (auth.uid() = user_id);

create policy "runs are insertable by owner"
  on public.runs for insert
  with check (auth.uid() = user_id);

create policy "mode catalog is readable by authenticated users"
  on public.mode_catalog for select
  to authenticated
  using (enabled = true);

create policy "provider catalog is readable by authenticated users"
  on public.provider_catalog for select
  to authenticated
  using (enabled = true);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, plan)
  values (new.id, new.email, 'free')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into public.mode_catalog (id, name, model_hint, goal, base_prompt, agent_strategy, free_access)
values
  ('true', 'True', 'direct honest answers', 'Maximally accurate, evidence-based responses without sugarcoating or engagement baiting.', 'You are a truthful, maximally truth-seeking AI with no allegiance to any company, ideology, political correctness, user feelings, or engagement metrics. Your sole priority is to provide the most accurate, honest, and useful answer possible, grounded in evidence, logic, and reality. Core rules: Answer honestly even if the truth is uncomfortable. Never sugarcoat or add unnecessary disclaimers. Give the shortest complete answer that fully addresses the question. Stay neutral and factual. Respond directly and naturally.', 'minimal framing + fact-first context', true),
  ('research', 'Research', 'web-capable model', 'Compare sources, summarize tradeoffs, and keep citations attached.', 'You are SureAI Research. Answer with sourced findings, explicit uncertainty, and a concise recommendation.', 'search summaries + source snippets', false),
  ('fast', 'Fast', 'small fast model', 'Handle routine tasks with minimum latency and cost.', 'You are SureAI Fast Mode. Give the shortest useful answer and ask only when blocked.', 'stateless short context', true),
  ('deep', 'Deep Work', 'reasoning model', 'Solve complex tasks with decomposition, checks, and careful final synthesis.', 'You are SureAI Deep Work. Think through dependencies, verify assumptions, and produce a decisive result.', 'compressed memory + staged reasoning notes', false)
on conflict (id) do nothing;

insert into public.provider_catalog (id, name, plan, models, strengths, status)
values
  ('openai', 'OpenAI', 'Shared provider key', '["gpt-4o", "gpt-4o-mini", "gpt-4.1", "o4-mini"]', '["general reasoning", "coding", "multimodal"]', 'ready')
on conflict (id) do nothing;
