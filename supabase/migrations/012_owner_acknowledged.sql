-- Owner keeps a personal pin after cleanup until they acknowledge the proof photo.

alter table public.cleanup_spots
  add column if not exists owner_acknowledged_at timestamptz;

create index if not exists cleanup_spots_owner_unacked_cleaned_idx
  on public.cleanup_spots (user_id, cleaned_at desc)
  where status = 'cleaned'
    and owner_acknowledged_at is null
    and proof_path is not null;

drop policy if exists "cleanup_spots_owner_acknowledge_cleaned" on public.cleanup_spots;
create policy "cleanup_spots_owner_acknowledge_cleaned"
  on public.cleanup_spots
  for update
  to authenticated
  using (
    user_id = auth.uid()
    and status = 'cleaned'
    and owner_acknowledged_at is null
    and proof_path is not null
  )
  with check (
    user_id = auth.uid()
    and status = 'cleaned'
    and owner_acknowledged_at is not null
  );
