-- In-app moderation queue: trusted users in app_moderators.

create table if not exists public.app_moderators (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.app_moderators enable row level security;

drop policy if exists "app_moderators_select_own" on public.app_moderators;
create policy "app_moderators_select_own"
  on public.app_moderators
  for select
  to authenticated
  using (user_id = auth.uid());

grant select on public.app_moderators to authenticated;

create or replace function public.is_app_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_moderators m where m.user_id = auth.uid()
  );
$$;

grant execute on function public.is_app_moderator() to authenticated;

drop policy if exists "cleanup_spots_moderator_select_queue" on public.cleanup_spots;
create policy "cleanup_spots_moderator_select_queue"
  on public.cleanup_spots
  for select
  to authenticated
  using (
    public.is_app_moderator()
    and status in ('pending_review', 'pending_cleanup')
  );

drop policy if exists "cleanup_spots_moderator_update" on public.cleanup_spots;
create policy "cleanup_spots_moderator_update"
  on public.cleanup_spots
  for update
  to authenticated
  using (
    public.is_app_moderator()
    and status in ('pending_review', 'pending_cleanup')
  )
  with check (public.is_app_moderator());
