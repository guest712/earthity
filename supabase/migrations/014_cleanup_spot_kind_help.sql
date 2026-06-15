-- Outdoor quest kinds: trash (photo required) | help (description required, no photo on create).

alter table public.cleanup_spots drop constraint if exists cleanup_spots_kind_check;
alter table public.cleanup_spots add constraint cleanup_spots_kind_check
  check (kind in ('trash', 'help'));

drop policy if exists "cleanup_spots_insert_own" on public.cleanup_spots;
create policy "cleanup_spots_insert_own"
  on public.cleanup_spots
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending_review'
    and (
      (kind = 'trash' and report_photo_path is not null)
      or (kind = 'help' and length(trim(coalesce(note, ''))) > 0)
    )
  );
