-- Phase 2: private bucket for report + cleanup proof photos.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cleanup-photos',
  'cleanup-photos',
  false,
  524288,
  array['image/jpeg', 'image/jpg', 'image/png']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "cleanup_photos_insert_own" on storage.objects;
create policy "cleanup_photos_insert_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'cleanup-photos'
    and (storage.foldername(name))[1] in ('reports', 'proofs')
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "cleanup_photos_select_authenticated" on storage.objects;
create policy "cleanup_photos_select_authenticated"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'cleanup-photos');

drop policy if exists "cleanup_photos_delete_own" on storage.objects;
create policy "cleanup_photos_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'cleanup-photos'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
