-- LoanGuard AI - Supabase schema
-- Run this whole file once in the Supabase SQL Editor:
--   Supabase Dashboard > SQL Editor > New query > Paste > Run
-- It creates the tables, row-level security rules and starter data.

-- 1. Profiles ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  country text not null default 'NG FCCPC'
    check (country in ('NG FCCPC', 'ZM BOZ', 'ZW RBZ')),
  dialect text not null default 'en'
    check (dialect in ('en', 'pg')),
  save_checks boolean not null default true,
  data_saver boolean not null default false,
  reduce_motion boolean not null default false,
  auto_delete_days text not null default '90'
    check (auto_delete_days in ('30', '90', '365', 'never')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Create a profile row as soon as a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, country)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(coalesce(new.email, 'borrower@example.com'), '@', 1)
    ),
    case
      when new.raw_user_meta_data ->> 'country' in ('NG FCCPC', 'ZM BOZ', 'ZW RBZ')
        then new.raw_user_meta_data ->> 'country'
      else 'NG FCCPC'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Saved contract checks (the audit ledger) --------------------------------
create table if not exists public.saved_audits (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  lender text not null,
  jur text not null,
  apr numeric not null default 0,
  tenor text not null default '',
  score integer not null default 0,
  tier text not null default 'LOW' check (tier in ('LOW', 'MEDIUM', 'HIGH')),
  flags text not null default '',
  terms_text text not null default '',
  permissions jsonb not null default '{"contacts":false,"sms":false,"photos":false}'::jsonb,
  factors jsonb not null default '{"costAndFees":0,"dataAndPermissions":0,"harassmentRisk":0,"tenorAndCoolingOff":0}'::jsonb,
  flagged_clauses jsonb not null default '[]'::jsonb,
  reasons jsonb not null default '[]'::jsonb,
  verdict_english text not null default '',
  verdict_pidgin text not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists saved_audits_user_created_idx
  on public.saved_audits (user_id, created_at desc);

alter table public.saved_audits enable row level security;

drop policy if exists "saved_audits_select_own" on public.saved_audits;
create policy "saved_audits_select_own" on public.saved_audits
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "saved_audits_insert_own" on public.saved_audits;
create policy "saved_audits_insert_own" on public.saved_audits
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "saved_audits_update_own" on public.saved_audits;
create policy "saved_audits_update_own" on public.saved_audits
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_audits_delete_own" on public.saved_audits;
create policy "saved_audits_delete_own" on public.saved_audits
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Borrower reports (community signals) ------------------------------------
create table if not exists public.community_signals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 3 and 80),
  country text not null check (country in ('NG', 'ZM', 'ZW')),
  quote text not null check (char_length(quote) between 10 and 600),
  votes integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists community_signals_votes_idx
  on public.community_signals (votes desc, created_at desc);

alter table public.community_signals enable row level security;

-- Signed-in users can read every report and post their own.
drop policy if exists "community_signals_select_signed_in" on public.community_signals;
create policy "community_signals_select_signed_in" on public.community_signals
  for select to authenticated using (true);

drop policy if exists "community_signals_insert_own" on public.community_signals;
create policy "community_signals_insert_own" on public.community_signals
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Voting is done through the vote_signal() function below, not direct updates.

-- 4. One vote per user per report -------------------------------------------
create table if not exists public.signal_votes (
  signal_id uuid not null references public.community_signals (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (signal_id, user_id)
);

alter table public.signal_votes enable row level security;

drop policy if exists "signal_votes_select_own" on public.signal_votes;
create policy "signal_votes_select_own" on public.signal_votes
  for select to authenticated using ((select auth.uid()) = user_id);

-- Add one vote for the signed-in user and return the new total.
create or replace function public.vote_signal(p_signal_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_votes integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in to vote.';
  end if;

  insert into public.signal_votes (signal_id, user_id)
  values (p_signal_id, auth.uid())
  on conflict (signal_id, user_id) do nothing;

  if found then
    update public.community_signals
      set votes = votes + 1
      where id = p_signal_id
      returning votes into v_votes;
  else
    select votes into v_votes
      from public.community_signals
      where id = p_signal_id;
  end if;

  return coalesce(v_votes, 0);
end;
$$;

-- 5. Table permissions ---------------------------------------------------------
grant usage on schema public to authenticated;

grant select, insert, update on public.profiles to authenticated;

grant select, insert, update, delete on public.saved_audits to authenticated;

grant select, insert on public.community_signals to authenticated;
grant select on public.signal_votes to authenticated;

revoke all on public.profiles from anon;
revoke all on public.saved_audits from anon;
revoke all on public.community_signals from anon;
revoke all on public.signal_votes from anon;

revoke all on function public.vote_signal(uuid) from public;
grant execute on function public.vote_signal(uuid) to authenticated;

-- 6. Starter borrower reports ---------------------------------------------------
insert into public.community_signals (id, title, country, quote, votes, created_at)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'Upfront Fee Deduction',
    'NG',
    '"App advertised ₦50,000 but disbursed ₦38,000 while demanding full ₦50,000 in 7 days."',
    42,
    now() - interval '2 hours'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'Contact-List Messaging',
    'ZM',
    '"Automated SMS sent to two saved contacts 12 hours before the due date."',
    29,
    now() - interval '1 day'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'Employer Threat Language',
    'ZW',
    '"Collection agent threatened to email workplace HR if settlement was not paid within 4 hours."',
    17,
    now() - interval '3 days'
  )
on conflict (id) do nothing;

-- Done. Next: copy the Project URL and anon key into .env as
-- VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the dev server.
