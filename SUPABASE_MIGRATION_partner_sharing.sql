-- Partner sharing (view only)
-- Run this in Supabase -> SQL Editor -> New query. Safe to run more than once.
--
-- What it does:
--   * Adds ONE new table, wedding_shares, holding invite links.
--   * Adds read-only (SELECT) rules so a partner who accepted an invite can
--     view the owner's profile, guests, budget, checklist and ideas.
--   * Does NOT change, drop or rewrite any existing table, column, row or rule.
--     The existing "own_*" rules that let couples edit their own data stay
--     exactly as they are. Partners get no insert, update or delete rights on
--     anyone else's data.
--
-- To undo completely, run the block at the very bottom (commented out).

-- 1. Invite links ------------------------------------------------------------
create table if not exists wedding_shares (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references auth.users on delete cascade,
  token         text not null unique,
  partner_id    uuid references auth.users on delete cascade,
  partner_email text not null default '',
  created_at    timestamptz not null default now(),
  joined_at     timestamptz
);

create index if not exists wedding_shares_owner_idx   on wedding_shares (owner_id);
create index if not exists wedding_shares_partner_idx on wedding_shares (partner_id);

alter table wedding_shares enable row level security;

drop policy if exists "shares_owner_read"     on wedding_shares;
drop policy if exists "shares_partner_read"   on wedding_shares;
drop policy if exists "shares_owner_insert"   on wedding_shares;
drop policy if exists "shares_owner_delete"   on wedding_shares;
drop policy if exists "shares_partner_delete" on wedding_shares;

-- The owner sees and manages their own invites; a partner sees the ones they
-- accepted and can leave. Nobody can UPDATE a row directly: accepting an
-- invite only happens through join_wedding() below.
create policy "shares_owner_read"     on wedding_shares for select using (auth.uid() = owner_id);
create policy "shares_partner_read"   on wedding_shares for select using (auth.uid() = partner_id);
create policy "shares_owner_insert"   on wedding_shares for insert with check (auth.uid() = owner_id and partner_id is null);
create policy "shares_owner_delete"   on wedding_shares for delete using (auth.uid() = owner_id);
create policy "shares_partner_delete" on wedding_shares for delete using (auth.uid() = partner_id);

-- 2. Accept an invite ---------------------------------------------------------
-- Links the signed-in user to the invite and returns the owner's id.
create or replace function public.join_wedding(invite_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.wedding_shares%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.';
  end if;

  select * into s from public.wedding_shares where token = invite_token;
  if not found then
    raise exception 'This invite link is not valid or was removed.';
  end if;
  if s.owner_id = auth.uid() then
    raise exception 'This is your own invite link.';
  end if;
  if s.partner_id is not null and s.partner_id <> auth.uid() then
    raise exception 'This invite link has already been used.';
  end if;

  update public.wedding_shares
     set partner_id    = auth.uid(),
         partner_email = coalesce(auth.jwt() ->> 'email', ''),
         joined_at     = coalesce(joined_at, now())
   where id = s.id;

  return s.owner_id;
end;
$$;

revoke all on function public.join_wedding(text) from public;
grant execute on function public.join_wedding(text) to authenticated;

-- 3. Read-only access for partners -------------------------------------------
create or replace function public.is_wedding_viewer(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.wedding_shares
     where owner_id = owner and partner_id = auth.uid()
  );
$$;

revoke all on function public.is_wedding_viewer(uuid) from public;
grant execute on function public.is_wedding_viewer(uuid) to authenticated;

drop policy if exists "partner_view_profiles"  on profiles;
drop policy if exists "partner_view_guests"    on guests;
drop policy if exists "partner_view_budget"    on budget_categories;
drop policy if exists "partner_view_checklist" on checklist_items;
drop policy if exists "partner_view_ideas"     on ideas;

create policy "partner_view_profiles"  on profiles          for select using (public.is_wedding_viewer(id));
create policy "partner_view_guests"    on guests            for select using (public.is_wedding_viewer(user_id));
create policy "partner_view_budget"    on budget_categories for select using (public.is_wedding_viewer(user_id));
create policy "partner_view_checklist" on checklist_items   for select using (public.is_wedding_viewer(user_id));
create policy "partner_view_ideas"     on ideas             for select using (public.is_wedding_viewer(user_id));

-- ---------------------------------------------------------------------------
-- UNDO (only if you ever want to remove partner sharing completely).
-- This removes the sharing table and the partner read rules. It does not touch
-- any couple's wedding data.
--
-- drop policy if exists "partner_view_profiles"  on profiles;
-- drop policy if exists "partner_view_guests"    on guests;
-- drop policy if exists "partner_view_budget"    on budget_categories;
-- drop policy if exists "partner_view_checklist" on checklist_items;
-- drop policy if exists "partner_view_ideas"     on ideas;
-- drop function if exists public.is_wedding_viewer(uuid);
-- drop function if exists public.join_wedding(text);
-- drop table if exists wedding_shares;
