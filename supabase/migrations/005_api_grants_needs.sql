-- Community Pulse | 005: API grants needed by Stage 3 (community needs)
--
-- WHY: Row Level Security only decides WHICH ROWS a role may touch. The roles used by the Supabase API
-- (anon = not logged in, authenticated = logged in) ALSO need table-level privileges (GRANT).
-- Without them the API answers "42501: permission denied for table ..." even though the RLS policies are correct.
-- (This is the same problem that affected public.profiles in Stage 2.)
--
-- Safe to run more than once. It does not create tables and does not change any RLS policy.

grant usage on schema public to anon, authenticated;

-- Categories: everyone can read them (RLS limits this to active categories).
grant select on public.categories to anon, authenticated;

-- Needs: everyone can read (RLS limits rows to public statuses + the owner's own + admins).
--        Logged-in users can insert (RLS requires created_by = auth.uid(); a trigger forces status = 'pending').
-- UPDATE / DELETE on needs are NOT granted here; they are added in the stage that needs them.
grant select on public.needs to anon, authenticated;
grant insert on public.needs to authenticated;

-- Author names on the details page come from this view (id, full_name, avatar_url only; created in 003).
grant select on public.public_profiles to anon, authenticated;

-- RLS policies call these helper functions, so the API roles must be allowed to execute them.
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_public_need_status(public.need_status) to anon, authenticated;
