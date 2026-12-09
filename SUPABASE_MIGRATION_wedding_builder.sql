-- Wedding Builder: stores who was chosen for each piece of the wedding
-- (venue, DJ, decor ...) as one JSON value on the couple's profile row.
--
-- Run this ONCE in Supabase -> SQL Editor BEFORE deploying the Wedding Builder
-- code. Safe to run more than once. Existing data is untouched; every profile
-- starts with an empty builder.
--
-- No new policy is needed: the existing "own_profiles" policy already lets each
-- user read and update only their own profile row.

alter table profiles
  add column if not exists wedding_builder jsonb not null default '{}'::jsonb;
