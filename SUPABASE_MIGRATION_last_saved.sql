-- HitchedSA: record when each account last saved anything, for the admin page.
--
-- Run once in Supabase > SQL Editor. Safe to run more than once.
-- Adds one column (profiles.last_saved_at) and small triggers that stamp it
-- whenever a couple saves guests, budget, checklist, ideas or their profile.
--
-- Safety: every trigger function catches its own errors, so if stamping the
-- time ever fails, the couple's save still goes through untouched. No existing
-- data, table or policy is changed.

alter table public.profiles add column if not exists last_saved_at timestamptz;

-- Starting point for existing accounts: the newest guest or idea they added.
-- Runs before the triggers exist so it cannot stamp everyone with "now", and
-- only fills accounts that have no time yet. If it fails, it is skipped.
do $$
begin
  update public.profiles p
     set last_saved_at = s.latest
    from (
      select user_id, max(created_at) as latest from (
        select user_id, created_at from public.guests
        union all
        select user_id, created_at from public.ideas
      ) x group by user_id
    ) s
   where s.user_id = p.id
     and p.last_saved_at is null;
exception when others then
  raise notice 'Backfill skipped: %', sqlerrm;
end;
$$;

-- Profile saves (names, date, builder, notebook, seating, shortlists).
create or replace function public.stamp_profile_saved()
returns trigger
language plpgsql
as $$
begin
  begin
    new.last_saved_at := now();
  exception when others then
    null;
  end;
  return new;
end;
$$;

drop trigger if exists profiles_stamp_saved on public.profiles;
create trigger profiles_stamp_saved
  before update on public.profiles
  for each row execute function public.stamp_profile_saved();

-- Saves to the planning tables. Stamps at most once a minute per account, so a
-- save of many rows costs one tiny update, not one per row.
create or replace function public.stamp_user_saved()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
begin
  begin
    uid := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
    update public.profiles
       set last_saved_at = now()
     where id = uid
       and (last_saved_at is null or last_saved_at < now() - interval '1 minute');
  exception when others then
    null;
  end;
  return null;
end;
$$;

drop trigger if exists guests_stamp_saved on public.guests;
create trigger guests_stamp_saved
  after insert or update or delete on public.guests
  for each row execute function public.stamp_user_saved();

drop trigger if exists budget_stamp_saved on public.budget_categories;
create trigger budget_stamp_saved
  after insert or update or delete on public.budget_categories
  for each row execute function public.stamp_user_saved();

drop trigger if exists checklist_stamp_saved on public.checklist_items;
create trigger checklist_stamp_saved
  after insert or update or delete on public.checklist_items
  for each row execute function public.stamp_user_saved();

drop trigger if exists ideas_stamp_saved on public.ideas;
create trigger ideas_stamp_saved
  after insert or update or delete on public.ideas
  for each row execute function public.stamp_user_saved();

-- UNDO:
-- drop trigger if exists profiles_stamp_saved  on public.profiles;
-- drop trigger if exists guests_stamp_saved    on public.guests;
-- drop trigger if exists budget_stamp_saved    on public.budget_categories;
-- drop trigger if exists checklist_stamp_saved on public.checklist_items;
-- drop trigger if exists ideas_stamp_saved     on public.ideas;
-- drop function if exists public.stamp_user_saved();
-- drop function if exists public.stamp_profile_saved();
-- alter table public.profiles drop column if exists last_saved_at;
