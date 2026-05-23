-- Phase 2: photo paths, moderation statuses, proof required on clean.

alter table public.cleanup_spots
  add column if not exists report_photo_path text,
  add column if not exists proof_path text;

alter table public.cleanup_spots drop constraint if exists cleanup_spots_status_check;
alter table public.cleanup_spots add constraint cleanup_spots_status_check
  check (status in ('pending_review', 'open', 'in_raid', 'cleaned', 'expired', 'rejected'));

-- Public map index: only approved active pins (unchanged predicate).
drop index if exists cleanup_spots_bbox_idx;
create index if not exists cleanup_spots_bbox_idx
  on public.cleanup_spots (latitude, longitude)
  where status in ('open', 'in_raid');

-- Cleaners must attach proof photo (client uploads to Storage first).
drop policy if exists "cleanup_spots_mark_cleaned" on public.cleanup_spots;
create policy "cleanup_spots_mark_cleaned"
  on public.cleanup_spots
  for update
  to authenticated
  using (status = 'open' and user_id <> auth.uid())
  with check (
    status = 'cleaned'
    and cleaned_by = auth.uid()
    and cleaned_at is not null
    and proof_path is not null
  );
