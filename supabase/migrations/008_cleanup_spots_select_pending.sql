-- Fix INSERT … RETURNING for pending_review rows (same class of bug as 005).
-- PostgREST .insert().select().single() needs SELECT on the new row; explicit rule for pending.

drop policy if exists "cleanup_spots_select_active_or_own" on public.cleanup_spots;

create policy "cleanup_spots_select_active_or_own"
  on public.cleanup_spots
  for select
  to authenticated
  using (
    status in ('open', 'in_raid')
    or (status = 'pending_review' and user_id = auth.uid())
    or user_id = auth.uid()
    or cleaned_by = auth.uid()
  );

-- Insert: only pending_review with photo (phase 2).
drop policy if exists "cleanup_spots_insert_own" on public.cleanup_spots;
create policy "cleanup_spots_insert_own"
  on public.cleanup_spots
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending_review'
    and report_photo_path is not null
  );
