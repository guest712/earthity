-- Phase 2b: cleanup proof goes to moderation; reward only after approve + claim.

alter table public.cleanup_spots
  add column if not exists cleaned_reward_claimed boolean not null default false;

alter table public.cleanup_spots drop constraint if exists cleanup_spots_status_check;
alter table public.cleanup_spots add constraint cleanup_spots_status_check
  check (status in (
    'pending_review',
    'open',
    'in_raid',
    'pending_cleanup',
    'cleaned',
    'expired',
    'rejected'
  ));

-- Cleaner submits proof → pending_cleanup (not cleaned yet).
drop policy if exists "cleanup_spots_mark_cleaned" on public.cleanup_spots;
create policy "cleanup_spots_submit_cleanup_proof"
  on public.cleanup_spots
  for update
  to authenticated
  using (status = 'open' and user_id <> auth.uid())
  with check (
    status = 'pending_cleanup'
    and cleaned_by = auth.uid()
    and proof_path is not null
    and cleaned_at is null
  );

-- Cleaner claims in-app reward after admin set status = cleaned.
drop policy if exists "cleanup_spots_claim_reward" on public.cleanup_spots;
create policy "cleanup_spots_claim_reward"
  on public.cleanup_spots
  for update
  to authenticated
  using (
    status = 'cleaned'
    and cleaned_by = auth.uid()
    and cleaned_reward_claimed = false
  )
  with check (
    status = 'cleaned'
    and cleaned_by = auth.uid()
    and cleaned_reward_claimed = true
  );

drop policy if exists "cleanup_spots_select_active_or_own" on public.cleanup_spots;
create policy "cleanup_spots_select_active_or_own"
  on public.cleanup_spots
  for select
  to authenticated
  using (
    status in ('open', 'in_raid')
    or (status = 'pending_review' and user_id = auth.uid())
    or (status = 'pending_cleanup' and (user_id = auth.uid() or cleaned_by = auth.uid()))
    or user_id = auth.uid()
    or cleaned_by = auth.uid()
  );

-- Owner cannot delete while proof is under review.
drop policy if exists "cleanup_spots_delete_own" on public.cleanup_spots;
create policy "cleanup_spots_delete_own"
  on public.cleanup_spots
  for delete
  to authenticated
  using (user_id = auth.uid() and status <> 'pending_cleanup');
