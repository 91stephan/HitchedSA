-- HitchedSA: save the notebook, seating plan and shortlists to the account
-- so they show on every device.
--
-- Run once in Supabase > SQL Editor. Safe to run more than once.
-- This only ADDS empty columns to the profiles table. It does not change or
-- delete any existing data, and no existing policy is touched (the profile
-- row's current read/update policies already cover new columns).
--
-- After this runs, the website uploads each couple's browser-only notes the
-- next time they open the planner, merging them with anything already saved.

alter table public.profiles add column if not exists notebook           jsonb;
alter table public.profiles add column if not exists seating            jsonb;
alter table public.profiles add column if not exists venue_shortlist    jsonb;
alter table public.profiles add column if not exists supplier_shortlist jsonb;
alter table public.profiles add column if not exists shortlist_notes    jsonb;
alter table public.profiles add column if not exists shortlist_ratings  jsonb;

-- Check it worked (should list all six):
-- select column_name from information_schema.columns
-- where table_schema = 'public' and table_name = 'profiles'
--   and column_name in ('notebook','seating','venue_shortlist','supplier_shortlist','shortlist_notes','shortlist_ratings');

-- UNDO (only if you ever need to remove them; this deletes what is in them):
-- alter table public.profiles drop column if exists notebook, drop column if exists seating,
--   drop column if exists venue_shortlist, drop column if exists supplier_shortlist,
--   drop column if exists shortlist_notes, drop column if exists shortlist_ratings;
