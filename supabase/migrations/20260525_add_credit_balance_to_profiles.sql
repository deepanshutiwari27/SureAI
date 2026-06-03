-- Add persisted credit balance for top-up purchases.
alter table public.profiles
  add column if not exists credit_balance integer not null default 0;

update public.profiles
set credit_balance = 0
where credit_balance is null;
