-- Run in Supabase SQL editor if your database was created before chat columns existed.
alter table public.runs add column if not exists user_task text not null default '';
alter table public.runs add column if not exists context text;
alter table public.runs add column if not exists assistant_text text not null default '';
alter table public.runs add column if not exists simulated boolean not null default false;
