-- =====================================================
-- Astarée · les photos dans ton compte (Supabase Storage)
-- À lancer UNE fois dans Supabase › SQL Editor › New query › Run.
-- Peut être relancé sans risque.
--
-- Un seau PRIVÉ « photos » : chacun range ses photos dans son propre
-- dossier (son identifiant) et ne voit que les siennes.
-- =====================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photos : je vois les miennes" on storage.objects;
drop policy if exists "photos : je range les miennes" on storage.objects;
drop policy if exists "photos : je remplace les miennes" on storage.objects;
drop policy if exists "photos : je supprime les miennes" on storage.objects;

create policy "photos : je vois les miennes" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos : je range les miennes" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos : je remplace les miennes" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos : je supprime les miennes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
