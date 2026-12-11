create table if not exists public.ripplemap_workspaces (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.ripplemap_workspaces enable row level security;
alter table public.ripplemap_workspaces force row level security;

revoke all on table public.ripplemap_workspaces from anon;
grant select, insert, update on table public.ripplemap_workspaces to authenticated;

drop policy if exists "Users read their own RippleMap workspace" on public.ripplemap_workspaces;
create policy "Users read their own RippleMap workspace"
  on public.ripplemap_workspaces for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users create their own RippleMap workspace" on public.ripplemap_workspaces;
create policy "Users create their own RippleMap workspace"
  on public.ripplemap_workspaces for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own RippleMap workspace" on public.ripplemap_workspaces;
create policy "Users update their own RippleMap workspace"
  on public.ripplemap_workspaces for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

comment on table public.ripplemap_workspaces is
  'User-owned RippleMap demo workspace state. Payloads may contain illustrative scenario data and must not be treated as validated business results.';

-- Trigger the Supabase GitHub production migration workflow.
