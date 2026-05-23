-- Table-level GRANTs for PostgREST / Supabase client (role authenticated).
-- RLS alone is not enough — without GRANT you get "permission denied for table …".

grant usage on schema public to authenticated;

grant select, insert, update on table public.saves to authenticated;

grant select, insert, update, delete on table public.cleanup_spots to authenticated;
