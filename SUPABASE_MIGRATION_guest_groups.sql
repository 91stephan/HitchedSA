-- HitchedSA: family / group name for each guest, so families can be kept
-- together on the guest list.
--
-- Run once in Supabase > SQL Editor. Safe to run more than once.
-- Adds one column with an empty default. No existing guest is changed, and
-- the guests table's current policies already cover the new column.
--
-- Until this has run, the website hides the group field and never sends it,
-- so guest saves keep working exactly as before.

alter table public.guests add column if not exists group_name text not null default '';

-- UNDO (removes every group name that was entered):
-- alter table public.guests drop column if exists group_name;
