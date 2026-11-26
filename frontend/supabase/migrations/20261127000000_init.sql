-- Dean's List Council: schema, row-level security and server-side functions.
--
-- Security model
--   anon           public visitors: read public content, submit forms, check in to events
--   authenticated  signed-in accounts; what they can do depends on their profile:
--     council      profile.is_member or profile.is_admin
--     officer      admin, or a member whose role is president, vice president or secretary
--     president    admin, or a member whose role is president
-- Tables that hold student records (dean_list_students, attendance) have no direct
-- public access at all; they are only reachable through the functions below.

-- ---------------------------------------------------------------------------
-- Profiles and permission helpers
-- ---------------------------------------------------------------------------

create type public.council_role as enum (
  'PRESIDENT', 'VICE_PRESIDENT', 'SECRETARY', 'TREASURER', 'MANAGER', 'MEMBER'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[a-z0-9._-]{3,40}$'),
  first_name text not null check (length(trim(first_name)) between 1 and 60),
  last_name text not null check (length(trim(last_name)) between 1 and 60),
  role public.council_role not null default 'MEMBER',
  is_member boolean not null default true,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index profiles_username_key on public.profiles (username);

create function public.is_council() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and (p.is_member or p.is_admin)
  );
$$;

create function public.is_officer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (p.is_admin or (p.is_member and p.role in ('PRESIDENT', 'VICE_PRESIDENT', 'SECRETARY')))
  );
$$;

create function public.is_president() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and (p.is_admin or (p.is_member and p.role = 'PRESIDENT'))
  );
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin);
$$;

alter table public.profiles enable row level security;

create policy "Accounts read their own profile; council reads all"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_council()));

-- Profiles are created by the manage-members edge function and changed only
-- through update_member(), so there are no insert/update/delete policies.

create function public.council_members()
returns table (first_name text, last_name text, role public.council_role)
language sql stable security definer set search_path = '' as $$
  select p.first_name, p.last_name, p.role
  from public.profiles p
  where p.is_member
  order by p.role, p.first_name, p.last_name;
$$;

create function public.update_member(p_user_id uuid, p_role public.council_role, p_is_member boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  target public.profiles;
begin
  if not public.is_president() then
    raise exception 'Only the president can change member roles.' using errcode = '42501';
  end if;

  select * into target from public.profiles where id = p_user_id;
  if not found then
    raise exception 'That member no longer exists.' using errcode = 'P0002';
  end if;

  if target.is_admin and not public.is_admin() then
    raise exception 'Administrator accounts can only be changed by an administrator.' using errcode = '42501';
  end if;

  if target.role = 'PRESIDENT' and (p_role <> 'PRESIDENT' or not p_is_member) and not public.is_admin()
     and (select count(*) from public.profiles where role = 'PRESIDENT' and is_member) <= 1 then
    raise exception 'The council needs at least one president. Appoint another president first.';
  end if;

  update public.profiles set role = p_role, is_member = p_is_member where id = p_user_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Membership applications
-- ---------------------------------------------------------------------------

create table public.membership_applications (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name)) between 2 and 100),
  student_id text not null check (student_id ~ '^[0-9A-Za-z-]{3,20}$'),
  phone text not null check (phone ~ '^[0-9+() -]{6,20}$'),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  gpa numeric(3, 2) not null check (gpa between 0 and 4),
  passed_credits integer not null check (passed_credits between 0 and 250),
  major text not null check (major in ('FIN', 'MIS', 'MKT', 'MGT', 'ACC', 'ECO', 'PMGT', 'OM')),
  notes text check (length(notes) <= 2000),
  submitted_at timestamptz not null default now(),
  constraint membership_applications_student_id_key unique (student_id)
);

alter table public.membership_applications enable row level security;

revoke insert, update on public.membership_applications from anon, authenticated;
grant insert (name, student_id, phone, email, gpa, passed_credits, major, notes)
  on public.membership_applications to anon, authenticated;

create policy "Anyone can apply"
  on public.membership_applications for insert to anon, authenticated
  with check (true);

create policy "Council reads applications"
  on public.membership_applications for select to authenticated
  using ((select public.is_council()));

create policy "Officers delete applications"
  on public.membership_applications for delete to authenticated
  using ((select public.is_officer()));

-- ---------------------------------------------------------------------------
-- Dean's list
-- ---------------------------------------------------------------------------

create table public.dean_lists (
  id bigint generated always as identity primary key,
  semester text not null check (semester in ('fall', 'spring')),
  year integer not null check (year between 1990 and 2100),
  created_at timestamptz not null default now(),
  constraint dean_lists_term_key unique (semester, year)
);

create table public.dean_list_students (
  id bigint generated always as identity primary key,
  dean_list_id bigint not null references public.dean_lists (id) on delete cascade,
  student_id text not null,
  student_name text not null,
  student_major text not null default '',
  gpa numeric(3, 2) not null default 0,
  passed_credits integer not null default 0,
  registered_credits integer not null default 0,
  constraint dean_list_students_unique_per_list unique (dean_list_id, student_id)
);

create index dean_list_students_student_id_idx on public.dean_list_students (student_id);

alter table public.dean_lists enable row level security;
alter table public.dean_list_students enable row level security;

create policy "Everyone reads dean's list terms"
  on public.dean_lists for select to anon, authenticated using (true);

create policy "Officers delete dean's lists"
  on public.dean_lists for delete to authenticated
  using ((select public.is_officer()));

-- Terms sort chronologically within a calendar year: spring (Feb-May) before fall (Sep-Dec).
create function public.term_sort_key(p_semester text, p_year integer) returns integer
language sql immutable as $$
  select p_year * 2 + case p_semester when 'fall' then 1 else 0 end;
$$;

create function public.dean_list_terms()
returns table (id bigint, semester text, year integer, student_count bigint)
language sql stable security definer set search_path = '' as $$
  select d.id, d.semester, d.year, count(s.id)
  from public.dean_lists d
  left join public.dean_list_students s on s.dean_list_id = d.id
  group by d.id
  order by public.term_sort_key(d.semester, d.year) desc;
$$;

-- Public roster: names and majors only, ordered as the council publishes it.
create function public.dean_list_roster(p_dean_list_id bigint)
returns table (student_name text, student_major text)
language sql stable security definer set search_path = '' as $$
  select s.student_name, s.student_major
  from public.dean_list_students s
  where s.dean_list_id = p_dean_list_id
  order by s.student_major, s.gpa desc, s.passed_credits desc, s.student_name;
$$;

create function public.import_dean_list(
  p_semester text,
  p_year integer,
  p_students jsonb,
  p_replace boolean default false
) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  list_id bigint;
  imported integer;
begin
  if not public.is_officer() then
    raise exception 'Only council officers can upload a dean''s list.' using errcode = '42501';
  end if;

  if p_replace then
    delete from public.dean_lists where semester = p_semester and year = p_year;
  elsif exists (select 1 from public.dean_lists where semester = p_semester and year = p_year) then
    raise exception 'A dean''s list for % % already exists. Replace it or pick another term.',
      initcap(p_semester), p_year using errcode = '23505';
  end if;

  insert into public.dean_lists (semester, year) values (p_semester, p_year) returning id into list_id;

  insert into public.dean_list_students
    (dean_list_id, student_id, student_name, student_major, gpa, passed_credits, registered_credits)
  select list_id,
         trim(s ->> 'student_id'),
         trim(s ->> 'student_name'),
         coalesce(trim(s ->> 'student_major'), ''),
         coalesce((s ->> 'gpa')::numeric, 0),
         coalesce((s ->> 'passed_credits')::integer, 0),
         coalesce((s ->> 'registered_credits')::integer, 0)
  from jsonb_array_elements(p_students) s
  where coalesce(trim(s ->> 'student_id'), '') <> ''
    and coalesce(trim(s ->> 'student_name'), '') <> ''
  on conflict (dean_list_id, student_id) do nothing;

  get diagnostics imported = row_count;

  if imported = 0 then
    raise exception 'No student rows were found in the file, so nothing was saved.';
  end if;

  return imported;
end;
$$;

-- Council-only search across every dean's list. GPA is returned to administrators only.
create function public.student_rankings(p_query text)
returns table (
  student_id text,
  student_name text,
  student_major text,
  semester text,
  year integer,
  gpa numeric,
  passed_credits integer,
  overall_rank bigint,
  overall_total bigint,
  major_rank bigint,
  major_total bigint
)
language plpgsql stable security definer set search_path = '' as $$
declare
  needle text := regexp_replace(trim(coalesce(p_query, '')), '\s+', ' ', 'g');
  show_gpa boolean := public.is_admin();
begin
  if not public.is_council() then
    raise exception 'Sign in as a council member to search students.' using errcode = '42501';
  end if;

  if length(needle) < 2 then
    return;
  end if;

  return query
  with ranked as (
    select s.student_id as sid, s.student_name as sname, s.student_major as smajor,
           d.semester as sem, d.year as yr, s.gpa as sgpa, s.passed_credits as credits,
           rank() over (partition by s.dean_list_id order by s.gpa desc) as o_rank,
           count(*) over (partition by s.dean_list_id) as o_total,
           rank() over (partition by s.dean_list_id, s.student_major order by s.gpa desc) as m_rank,
           count(*) over (partition by s.dean_list_id, s.student_major) as m_total
    from public.dean_list_students s
    join public.dean_lists d on d.id = s.dean_list_id
  )
  select r.sid, r.sname, r.smajor, r.sem, r.yr,
         case when show_gpa then r.sgpa end,
         r.credits, r.o_rank, r.o_total, r.m_rank, r.m_total
  from ranked r
  where r.sid = upper(needle)
     or not exists (
       select 1 from unnest(string_to_array(needle, ' ')) as word
       where r.sname not ilike '%' || word || '%'
     )
  order by r.sname, public.term_sort_key(r.sem, r.yr) desc
  limit 500;
end;
$$;

create function public.merged_dean_list(p_year integer)
returns table (
  student_id text,
  student_name text,
  student_major text,
  gpa_fall numeric,
  gpa_spring numeric,
  credits_fall integer,
  credits_spring integer
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_president() then
    raise exception 'Only the president can view the merged dean''s list.' using errcode = '42501';
  end if;

  return query
  with fall as (
    select s.* from public.dean_list_students s
    join public.dean_lists d on d.id = s.dean_list_id
    where d.year = p_year and d.semester = 'fall'
  ), spring as (
    select s.* from public.dean_list_students s
    join public.dean_lists d on d.id = s.dean_list_id
    where d.year = p_year and d.semester = 'spring'
  )
  select coalesce(f.student_id, sp.student_id),
         coalesce(f.student_name, sp.student_name),
         coalesce(f.student_major, sp.student_major),
         f.gpa, sp.gpa, f.passed_credits, sp.passed_credits
  from fall f
  full outer join spring sp on sp.student_id = f.student_id
  order by 1;
end;
$$;

-- ---------------------------------------------------------------------------
-- Contact threads
-- ---------------------------------------------------------------------------

create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  allow_new_threads boolean not null default true,
  closure_message text not null default 'New questions are paused for now. Check back soon.'
    check (length(trim(closure_message)) between 1 and 500),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

insert into public.site_settings default values;

alter table public.site_settings enable row level security;

revoke insert, update, delete on public.site_settings from anon, authenticated;
grant update (allow_new_threads, closure_message) on public.site_settings to authenticated;

create policy "Everyone reads site settings"
  on public.site_settings for select to anon, authenticated using (true);

create policy "Officers change site settings"
  on public.site_settings for update to authenticated
  using ((select public.is_officer())) with check ((select public.is_officer()));

create function public.stamp_site_settings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

create trigger site_settings_stamp before update on public.site_settings
  for each row execute function public.stamp_site_settings();

create table public.threads (
  id bigint generated always as identity primary key,
  title text not null check (length(trim(title)) between 3 and 200),
  content text not null check (length(trim(content)) between 1 and 5000),
  is_resolved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.threads enable row level security;

revoke insert, update on public.threads from anon, authenticated;
grant insert (title, content) on public.threads to anon, authenticated;
grant update (is_resolved) on public.threads to authenticated;

create policy "Everyone reads threads"
  on public.threads for select to anon, authenticated using (true);

create policy "Anyone posts while questions are open"
  on public.threads for insert to anon, authenticated
  with check ((select s.allow_new_threads from public.site_settings s where s.id = 1));

create policy "Council resolves threads"
  on public.threads for update to authenticated
  using ((select public.is_council())) with check ((select public.is_council()));

create policy "Council deletes threads"
  on public.threads for delete to authenticated
  using ((select public.is_council()));

create table public.thread_replies (
  id bigint generated always as identity primary key,
  thread_id bigint not null references public.threads (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_name text not null,
  content text not null check (length(trim(content)) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index thread_replies_thread_id_idx on public.thread_replies (thread_id, created_at);

alter table public.thread_replies enable row level security;

revoke insert, update on public.thread_replies from anon, authenticated;
grant insert (thread_id, content) on public.thread_replies to authenticated;

create function public.stamp_reply_author() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.author_id := auth.uid();
  select p.first_name || ' ' || p.last_name into new.author_name
  from public.profiles p where p.id = auth.uid();
  if new.author_name is null then
    raise exception 'Only council members can reply.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger thread_replies_author before insert on public.thread_replies
  for each row execute function public.stamp_reply_author();

create policy "Everyone reads replies"
  on public.thread_replies for select to anon, authenticated using (true);

create policy "Council replies"
  on public.thread_replies for insert to authenticated
  with check ((select public.is_council()));

create policy "Council deletes replies"
  on public.thread_replies for delete to authenticated
  using ((select public.is_council()));

-- ---------------------------------------------------------------------------
-- Events and attendance
-- ---------------------------------------------------------------------------

create table public.events (
  id bigint generated always as identity primary key,
  title text not null check (length(trim(title)) between 2 and 255),
  description text not null default '' check (length(description) <= 5000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  image_url text check (image_url is null or image_url ~ '^https://'),
  created_at timestamptz not null default now(),
  constraint events_end_after_start check (ends_at >= starts_at)
);

alter table public.events enable row level security;

create policy "Everyone reads events"
  on public.events for select to anon, authenticated using (true);

create policy "Council creates events"
  on public.events for insert to authenticated with check ((select public.is_council()));

create policy "Council edits events"
  on public.events for update to authenticated
  using ((select public.is_council())) with check ((select public.is_council()));

create policy "Council deletes events"
  on public.events for delete to authenticated using ((select public.is_council()));

-- Check-in links live apart from events so the public never sees them.
create table public.event_check_in_links (
  event_id bigint primary key references public.events (id) on delete cascade,
  start_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  end_token text not null unique default replace(gen_random_uuid()::text, '-', '')
);

alter table public.event_check_in_links enable row level security;

create policy "Council reads check-in links"
  on public.event_check_in_links for select to authenticated using ((select public.is_council()));

create function public.create_check_in_links() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.event_check_in_links (event_id) values (new.id);
  return new;
end;
$$;

create trigger events_check_in_links after insert on public.events
  for each row execute function public.create_check_in_links();

create table public.event_sections (
  id bigint generated always as identity primary key,
  event_id bigint not null references public.events (id) on delete cascade,
  professor_name text not null check (length(trim(professor_name)) between 1 and 200),
  section_code text not null check (length(trim(section_code)) between 1 and 50),
  constraint event_sections_code_per_event unique (event_id, section_code)
);

alter table public.event_sections enable row level security;

create policy "Everyone reads sections"
  on public.event_sections for select to anon, authenticated using (true);

create policy "Council adds sections"
  on public.event_sections for insert to authenticated with check ((select public.is_council()));

create policy "Council removes sections"
  on public.event_sections for delete to authenticated using ((select public.is_council()));

create table public.attendance (
  id bigint generated always as identity primary key,
  event_id bigint not null references public.events (id) on delete cascade,
  student_id text not null,
  student_name text not null,
  email text,
  code text not null,
  present_start boolean not null default false,
  present_end boolean not null default false,
  registered_at timestamptz not null default now(),
  constraint attendance_student_per_event unique (event_id, student_id),
  constraint attendance_code_per_event unique (event_id, code)
);

create table public.attendance_sections (
  attendance_id bigint not null references public.attendance (id) on delete cascade,
  section_id bigint not null references public.event_sections (id) on delete cascade,
  primary key (attendance_id, section_id)
);

alter table public.attendance enable row level security;
alter table public.attendance_sections enable row level security;

create policy "Council reads attendance"
  on public.attendance for select to authenticated using ((select public.is_council()));

create policy "Council removes attendance"
  on public.attendance for delete to authenticated using ((select public.is_council()));

create policy "Council reads attendance sections"
  on public.attendance_sections for select to authenticated using ((select public.is_council()));

create function public.register_for_event(
  p_event_id bigint,
  p_student_id text,
  p_student_name text,
  p_email text default null
) returns table (code text, already_registered boolean)
language plpgsql security definer set search_path = '' as $$
declare
  ev public.events;
  existing public.attendance;
  sid text := upper(trim(coalesce(p_student_id, '')));
  sname text := regexp_replace(trim(coalesce(p_student_name, '')), '\s+', ' ', 'g');
  mail text := nullif(lower(trim(coalesce(p_email, ''))), '');
  candidate text;
begin
  select * into ev from public.events where id = p_event_id;
  if not found then
    raise exception 'This event no longer exists.' using errcode = 'P0002';
  end if;
  if now() > ev.ends_at then
    raise exception 'Registration is closed because this event has ended.';
  end if;
  if sid !~ '^[0-9A-Z-]{3,20}$' then
    raise exception 'Enter your student ID using numbers only.';
  end if;
  if length(sname) not between 2 and 200 then
    raise exception 'Enter your full name.';
  end if;
  if mail is not null and mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address or leave it empty.';
  end if;

  for attempt in 1..20 loop
    select * into existing from public.attendance a where a.event_id = p_event_id and a.student_id = sid;
    if found then
      if lower(existing.student_name) <> lower(sname) then
        raise exception 'This student ID is already registered under another name. Ask a council member at the event for help.';
      end if;
      return query select existing.code, true;
      return;
    end if;

    candidate := lpad(((('x' || substr(md5(gen_random_uuid()::text), 1, 8))::bit(32)::bigint) % 1000000)::text, 6, '0');
    begin
      insert into public.attendance (event_id, student_id, student_name, email, code)
      values (p_event_id, sid, sname, mail, candidate);
      return query select candidate, false;
      return;
    exception when unique_violation then
      -- Either the code collided or the same student registered concurrently; loop and re-check.
    end;
  end loop;

  raise exception 'Could not create a check-in code. Try again in a moment.';
end;
$$;

-- Resolves a QR check-in link to its event and stage (start or end).
create function public.check_in_details(p_token text)
returns table (
  event_id bigint,
  title text,
  starts_at timestamptz,
  ends_at timestamptz,
  stage text,
  sections jsonb
)
language sql stable security definer set search_path = '' as $$
  select e.id, e.title, e.starts_at, e.ends_at,
         case when l.start_token = p_token then 'start' else 'end' end,
         case when l.end_token = p_token then coalesce(
           (select jsonb_agg(jsonb_build_object('id', s.id, 'section_code', s.section_code,
                                                'professor_name', s.professor_name)
                             order by s.section_code)
            from public.event_sections s where s.event_id = e.id),
           '[]'::jsonb)
         else '[]'::jsonb end
  from public.event_check_in_links l
  join public.events e on e.id = l.event_id
  where l.start_token = p_token or l.end_token = p_token;
$$;

create function public.record_check_in(p_token text, p_code text, p_section_ids bigint[] default '{}')
returns table (student_name text, stage text)
language plpgsql security definer set search_path = '' as $$
declare
  link public.event_check_in_links;
  ev public.events;
  att public.attendance;
  current_stage text;
begin
  select * into link from public.event_check_in_links l
  where l.start_token = p_token or l.end_token = p_token;
  if not found then
    raise exception 'This check-in link is not valid. Scan the QR code shown at the event.' using errcode = 'P0002';
  end if;
  current_stage := case when link.start_token = p_token then 'start' else 'end' end;

  select * into ev from public.events where id = link.event_id;

  select * into att from public.attendance a
  where a.event_id = ev.id and a.code = trim(coalesce(p_code, ''));
  if not found then
    raise exception 'That code does not match a registration for this event. Check the 6 digits you received when you registered.';
  end if;

  if current_stage = 'start' then
    if now() < ev.starts_at then
      raise exception 'Check-in opens when the event starts.';
    end if;
    update public.attendance set present_start = true where id = att.id;
  else
    if now() < ev.ends_at then
      raise exception 'Check-out opens when the event ends.';
    end if;
    update public.attendance set present_end = true where id = att.id;

    if coalesce(array_length(p_section_ids, 1), 0) > 0 then
      delete from public.attendance_sections where attendance_id = att.id;
      insert into public.attendance_sections (attendance_id, section_id)
      select att.id, s.id from public.event_sections s
      where s.event_id = ev.id and s.id = any (p_section_ids);
    end if;
  end if;

  return query select att.student_name, current_stage;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------

revoke execute on function
  public.stamp_site_settings(),
  public.stamp_reply_author(),
  public.create_check_in_links()
from public, anon, authenticated;

revoke execute on function
  public.update_member(uuid, public.council_role, boolean),
  public.import_dean_list(text, integer, jsonb, boolean),
  public.student_rankings(text),
  public.merged_dean_list(integer)
from public, anon;

grant execute on function
  public.update_member(uuid, public.council_role, boolean),
  public.import_dean_list(text, integer, jsonb, boolean),
  public.student_rankings(text),
  public.merged_dean_list(integer)
to authenticated;
