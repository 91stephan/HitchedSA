-- HitchedSA: storage for invitation voice recordings.
--
-- Adds one public storage folder ("bucket") called invite-audio. Each couple
-- can only write inside their own folder (named after their user id).
-- Anyone with the link can listen, which guests need.
--
-- Safe to run more than once. It does not change or delete any existing
-- table or row: it only adds a bucket and four access rules.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invite-audio', 'invite-audio', true, 10485760, array['audio/wav'])
on conflict (id) do nothing;

drop policy if exists "invite audio: owner reads"   on storage.objects;
drop policy if exists "invite audio: owner adds"    on storage.objects;
drop policy if exists "invite audio: owner updates" on storage.objects;
drop policy if exists "invite audio: owner deletes" on storage.objects;

create policy "invite audio: owner reads" on storage.objects
  for select to authenticated
  using (bucket_id = 'invite-audio' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "invite audio: owner adds" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'invite-audio' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "invite audio: owner updates" on storage.objects
  for update to authenticated
  using (bucket_id = 'invite-audio' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'invite-audio' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "invite audio: owner deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'invite-audio' and (storage.foldername(name))[1] = auth.uid()::text);
