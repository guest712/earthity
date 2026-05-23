-- Storage upsert (retry same proof path) needs UPDATE, not only INSERT.

drop policy if exists "cleanup_photos_update_own" on storage.objects;
create policy "cleanup_photos_update_own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'cleanup-photos'
    and (storage.foldername(name))[1] in ('reports', 'proofs')
    and (storage.foldername(name))[2] = auth.uid()::text
  )
  with check (
    bucket_id = 'cleanup-photos'
    and (storage.foldername(name))[1] in ('reports', 'proofs')
    and (storage.foldername(name))[2] = auth.uid()::text
  );
