-- Table privileges for the Data API roles.
--
-- Newer Supabase projects no longer grant anon/authenticated access to new
-- tables automatically, so every table the app touches is granted here.
-- Row-level security still decides which rows each role can see or change;
-- tables left out (dean_list_students) stay reachable only through functions.

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to anon, authenticated, service_role;

-- Public content
grant select on public.site_settings, public.dean_lists, public.threads, public.thread_replies,
  public.events, public.event_sections
  to anon, authenticated;

-- Council-only reads (rows filtered by RLS)
grant select on public.profiles, public.membership_applications, public.event_check_in_links,
  public.attendance, public.attendance_sections
  to authenticated;

-- Council writes (rows filtered by RLS). Column-limited inserts and updates on
-- membership_applications, threads, thread_replies and site_settings are granted
-- in the init migration.
grant insert, update, delete on public.events to authenticated;
grant insert, delete on public.event_sections to authenticated;
grant delete on public.membership_applications, public.dean_lists, public.threads,
  public.thread_replies, public.attendance
  to authenticated;
