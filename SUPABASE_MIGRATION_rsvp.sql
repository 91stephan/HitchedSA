-- HitchedSA: online RSVP. Each couple gets a wedding page that guests open
-- from a personal link (one guest or a whole family) or from one open link.
--
-- Run once in Supabase > SQL Editor. Safe to run more than once.
--
-- This ONLY ADDS three new tables and two functions. No existing table
-- (profiles, guests, budget, checklist, ideas, shares) is changed, and no
-- existing row is touched.
--
-- Why guest replies live in their own table: the planner saves the guest list
-- by replacing the couple's guest rows. If guests wrote into that table, the
-- couple's next save could wipe a reply. Replies are kept in rsvp_responses,
-- which the guest list save never touches; the couple's planner reads them and
-- updates each guest's RSVP status itself.
--
-- Guests never get direct table access. They can only call get_rsvp_page
-- (read one page by its unguessable link) and submit_rsvp (add replies).
-- The guest list itself is never exposed: a personal link only returns the
-- names on that one invite.
--
-- Until this has run, the website hides every RSVP feature, so nothing changes
-- for anyone.

-- 1. The couple's wedding page ------------------------------------------------
create table if not exists public.wedding_pages (
  owner_id   uuid primary key references auth.users on delete cascade,
  slug       text not null unique check (slug ~ '^[a-z0-9-]{6,80}$'),
  enabled    boolean not null default false,
  details    jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.wedding_pages enable row level security;

drop policy if exists "pages_owner_select" on public.wedding_pages;
drop policy if exists "pages_owner_insert" on public.wedding_pages;
drop policy if exists "pages_owner_update" on public.wedding_pages;
drop policy if exists "pages_owner_delete" on public.wedding_pages;
drop policy if exists "pages_viewer_select" on public.wedding_pages;

create policy "pages_owner_select" on public.wedding_pages for select using (auth.uid() = owner_id);
create policy "pages_owner_insert" on public.wedding_pages for insert with check (auth.uid() = owner_id);
create policy "pages_owner_update" on public.wedding_pages for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "pages_owner_delete" on public.wedding_pages for delete using (auth.uid() = owner_id);
create policy "pages_viewer_select" on public.wedding_pages for select using (public.is_wedding_viewer(owner_id));

-- 2. Personal invite links (one guest, or a family sharing one link) ---------
create table if not exists public.rsvp_invites (
  token      text primary key check (token ~ '^[A-Za-z0-9_-]{16,64}$'),
  owner_id   uuid not null references auth.users on delete cascade,
  guest_ids  text[] not null default '{}',
  label      text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists rsvp_invites_owner_idx on public.rsvp_invites (owner_id);

alter table public.rsvp_invites enable row level security;

drop policy if exists "invites_owner_all"     on public.rsvp_invites;
drop policy if exists "invites_viewer_select" on public.rsvp_invites;

create policy "invites_owner_all" on public.rsvp_invites for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "invites_viewer_select" on public.rsvp_invites for select using (public.is_wedding_viewer(owner_id));

-- 3. Guest replies ------------------------------------------------------------
-- No insert policy on purpose: replies can only be added through submit_rsvp.
create table if not exists public.rsvp_responses (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users on delete cascade,
  invite_token text,
  guest_id     text,
  name         text not null default '',
  attending    boolean not null,
  allergies    text[] not null default '{}',
  allergy_note text not null default '',
  song         text not null default '',
  message      text not null default '',
  contact      text not null default '',
  created_at   timestamptz not null default now(),
  applied_at   timestamptz
);

create index if not exists rsvp_responses_owner_idx on public.rsvp_responses (owner_id, created_at desc);

alter table public.rsvp_responses enable row level security;

drop policy if exists "responses_owner_select"  on public.rsvp_responses;
drop policy if exists "responses_owner_update"  on public.rsvp_responses;
drop policy if exists "responses_owner_delete"  on public.rsvp_responses;
drop policy if exists "responses_viewer_select" on public.rsvp_responses;

create policy "responses_owner_select" on public.rsvp_responses for select using (auth.uid() = owner_id);
create policy "responses_owner_update" on public.rsvp_responses for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "responses_owner_delete" on public.rsvp_responses for delete using (auth.uid() = owner_id);
create policy "responses_viewer_select" on public.rsvp_responses for select using (public.is_wedding_viewer(owner_id));

-- 4. Read one wedding page (for guests, no sign-in needed) --------------------
-- Returns null when the page does not exist or is switched off. With a valid
-- personal token it also returns the names on that invite and their last reply.
create or replace function public.get_rsvp_page(p_slug text, p_token text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  pg     public.wedding_pages%rowtype;
  prof   record;
  inv    public.rsvp_invites%rowtype;
  people jsonb := '[]'::jsonb;
  personal boolean := false;
begin
  select * into pg from public.wedding_pages where slug = lower(coalesce(p_slug, '')) and enabled;
  if not found then
    return null;
  end if;

  select partner1, partner2, wedding_date into prof from public.profiles where id = pg.owner_id;

  if coalesce(p_token, '') <> '' then
    select * into inv from public.rsvp_invites where token = p_token and owner_id = pg.owner_id;
    if found then
      personal := true;
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', g.id,
               'name', g.name,
               'attending', last.attending
             ) order by array_position(inv.guest_ids, g.id)), '[]'::jsonb)
        into people
        from public.guests g
        left join lateral (
          select r.attending from public.rsvp_responses r
           where r.owner_id = pg.owner_id and r.guest_id = g.id
           order by r.created_at desc limit 1
        ) last on true
       where g.user_id = pg.owner_id and g.id = any(inv.guest_ids);
    end if;
  end if;

  return jsonb_build_object(
    'partner1',     coalesce(prof.partner1, ''),
    'partner2',     coalesce(prof.partner2, ''),
    'wedding_date', prof.wedding_date,
    'details',      pg.details,
    'personal',     personal,
    'guests',       people
  );
end;
$$;

revoke all on function public.get_rsvp_page(text, text) from public;
grant execute on function public.get_rsvp_page(text, text) to anon, authenticated;

-- 5. Send replies (for guests, no sign-in needed) -----------------------------
-- p_replies: [{ guest_id?, name, attending, allergies: [..], allergy_note }]
-- p_extra:   { song, message, contact }  (stored on the first reply only)
-- Every field is length-capped. A personal link may only answer for the names
-- on that invite; the open link must give a name and never links to a guest.
create or replace function public.submit_rsvp(p_slug text, p_token text, p_replies jsonb, p_extra jsonb default '{}'::jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  pg    public.wedding_pages%rowtype;
  inv   public.rsvp_invites%rowtype;
  has_inv boolean := false;
  rep   jsonb;
  gid   text;
  nm    text;
  allergy_list text[];
  n     integer := 0;
  first_row boolean := true;
begin
  select * into pg from public.wedding_pages where slug = lower(coalesce(p_slug, '')) and enabled;
  if not found then
    raise exception 'This wedding page is not available.';
  end if;

  if jsonb_typeof(p_replies) <> 'array' or jsonb_array_length(p_replies) < 1 or jsonb_array_length(p_replies) > 20 then
    raise exception 'Please answer for between 1 and 20 people.';
  end if;

  if (select count(*) from public.rsvp_responses where owner_id = pg.owner_id) >= 5000 then
    raise exception 'This wedding is not taking more replies.';
  end if;

  if coalesce(p_token, '') <> '' then
    select * into inv from public.rsvp_invites where token = p_token and owner_id = pg.owner_id;
    has_inv := found;
  end if;

  for rep in select * from jsonb_array_elements(p_replies) loop
    gid := nullif(left(coalesce(rep ->> 'guest_id', ''), 80), '');
    if not has_inv or gid is null or not (gid = any(inv.guest_ids)) then
      gid := null;
    end if;

    nm := left(btrim(coalesce(rep ->> 'name', '')), 120);
    if nm = '' then
      raise exception 'Please add a name for everyone you are answering for.';
    end if;

    if jsonb_typeof(rep -> 'attending') <> 'boolean' then
      raise exception 'Please say whether each person is coming.';
    end if;

    select coalesce(array_agg(left(btrim(a), 40)), '{}')
      into allergy_list
      from (
        select a from jsonb_array_elements_text(
          case when jsonb_typeof(rep -> 'allergies') = 'array' then rep -> 'allergies' else '[]'::jsonb end
        ) a limit 15
      ) s
     where btrim(a) <> '';

    insert into public.rsvp_responses
      (owner_id, invite_token, guest_id, name, attending, allergies, allergy_note, song, message, contact)
    values (
      pg.owner_id,
      case when has_inv then inv.token else null end,
      gid,
      nm,
      (rep ->> 'attending')::boolean,
      allergy_list,
      left(coalesce(rep ->> 'allergy_note', ''), 300),
      case when first_row then left(coalesce(p_extra ->> 'song', ''), 200) else '' end,
      case when first_row then left(coalesce(p_extra ->> 'message', ''), 1000) else '' end,
      case when first_row then left(coalesce(p_extra ->> 'contact', ''), 120) else '' end
    );
    first_row := false;
    n := n + 1;
  end loop;

  return n;
end;
$$;

revoke all on function public.submit_rsvp(text, text, jsonb, jsonb) from public;
grant execute on function public.submit_rsvp(text, text, jsonb, jsonb) to anon, authenticated;

-- UNDO (removes the wedding page, every invite link and every guest reply):
-- drop function if exists public.submit_rsvp(text, text, jsonb, jsonb);
-- drop function if exists public.get_rsvp_page(text, text);
-- drop table if exists public.rsvp_responses;
-- drop table if exists public.rsvp_invites;
-- drop table if exists public.wedding_pages;
