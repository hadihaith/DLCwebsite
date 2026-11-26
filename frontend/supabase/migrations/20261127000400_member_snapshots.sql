-- Semester member history. Shortly before each semester ends, the active members'
-- names and roles are saved so the site can show who was on the council that semester.
--
-- Each semester gets a snapshot row the first time the hourly job sees it. The row
-- holds a randomly chosen time in the last two weeks of the semester (planned_at);
-- once that time passes the members are copied in and taken_at is set. The president
-- can also save the current semester's list by hand, which replaces any earlier copy.

-- Semesters use the same academic-year convention as the dean's lists: fall 2026 and
-- spring 2026 are both part of 2026/2027. End dates follow the Kuwait University
-- calendar (last day for grade submission); adjust here if the calendar changes.
create function public.semester_at(p_at timestamptz default now())
returns table (semester text, start_year integer, ends_at timestamptz)
language sql stable as $$
  with d as (select (p_at at time zone 'Asia/Kuwait')::date as day)
  select s.semester, s.start_year, (s.ends_on + time '23:59') at time zone 'Asia/Kuwait'
  from d, lateral (
    select 'fall'::text as semester,
           case when extract(month from d.day) >= 9 then extract(year from d.day)::int
                else extract(year from d.day)::int - 1 end as start_year,
           case when extract(month from d.day) >= 9 then make_date(extract(year from d.day)::int + 1, 1, 10)
                else make_date(extract(year from d.day)::int, 1, 10) end as ends_on
    where extract(month from d.day) >= 9 or d.day <= make_date(extract(year from d.day)::int, 1, 10)
    union all
    select 'spring', extract(year from d.day)::int - 1, make_date(extract(year from d.day)::int, 5, 30)
    where d.day > make_date(extract(year from d.day)::int, 1, 10) and d.day <= make_date(extract(year from d.day)::int, 5, 30)
  ) s;
$$;

create table public.member_snapshots (
  id bigint generated always as identity primary key,
  semester text not null check (semester in ('fall', 'spring')),
  start_year integer not null check (start_year between 1990 and 2100),
  planned_at timestamptz not null,
  taken_at timestamptz,
  constraint member_snapshots_term_key unique (semester, start_year)
);

create table public.member_snapshot_entries (
  snapshot_id bigint not null references public.member_snapshots (id) on delete cascade,
  first_name text not null,
  last_name text not null,
  role public.council_role not null
);

create index member_snapshot_entries_snapshot_idx on public.member_snapshot_entries (snapshot_id);

alter table public.member_snapshots enable row level security;
alter table public.member_snapshot_entries enable row level security;

create policy "Everyone reads saved snapshots; council also sees planned ones"
  on public.member_snapshots for select to anon, authenticated
  using (taken_at is not null or (select public.is_council()));

create policy "President deletes snapshots"
  on public.member_snapshots for delete to authenticated
  using ((select public.is_president()));

create policy "Everyone reads saved snapshot members"
  on public.member_snapshot_entries for select to anon, authenticated
  using (exists (select 1 from public.member_snapshots s where s.id = snapshot_id and s.taken_at is not null));

grant select on public.member_snapshots, public.member_snapshot_entries to anon, authenticated;
grant delete on public.member_snapshots to authenticated;

-- Copies the current active members into a snapshot, replacing what it held.
create function public.write_member_snapshot(p_snapshot_id bigint, p_at timestamptz)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  saved integer;
begin
  delete from public.member_snapshot_entries where snapshot_id = p_snapshot_id;
  insert into public.member_snapshot_entries (snapshot_id, first_name, last_name, role)
  select p_snapshot_id, p.first_name, p.last_name, p.role
  from public.profiles p
  where p.is_member;
  get diagnostics saved = row_count;
  update public.member_snapshots set taken_at = p_at where id = p_snapshot_id;
  return saved;
end;
$$;

-- Run hourly by pg_cron. p_at exists so tests can move the clock.
create function public.take_planned_member_snapshot(p_at timestamptz default now())
returns void
language plpgsql security definer set search_path = '' as $$
declare
  term record;
  window_start timestamptz;
  snap public.member_snapshots;
begin
  select * into term from public.semester_at(p_at);
  if not found then
    return; -- summer break: no semester to record
  end if;

  window_start := term.ends_at - interval '14 days';
  if p_at < window_start then
    return;
  end if;

  select * into snap from public.member_snapshots where semester = term.semester and start_year = term.start_year;
  if not found then
    insert into public.member_snapshots (semester, start_year, planned_at)
    values (term.semester, term.start_year, p_at + random() * (term.ends_at - p_at))
    returning * into snap;
  end if;

  if snap.taken_at is null and p_at >= snap.planned_at then
    perform public.write_member_snapshot(snap.id, p_at);
  end if;
end;
$$;

create function public.save_member_snapshot()
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  term record;
  snap_id bigint;
begin
  if not public.is_president() then
    raise exception 'Only the president can save the member list.' using errcode = '42501';
  end if;

  select * into term from public.semester_at(now());
  if not found then
    raise exception 'No semester is in session, so there is nothing to save.';
  end if;

  insert into public.member_snapshots (semester, start_year, planned_at)
  values (term.semester, term.start_year, now())
  on conflict (semester, start_year) do update set planned_at = excluded.planned_at
  returning id into snap_id;

  return public.write_member_snapshot(snap_id, now());
end;
$$;

revoke execute on function
  public.write_member_snapshot(bigint, timestamptz),
  public.take_planned_member_snapshot(timestamptz)
from public, anon, authenticated;

revoke execute on function public.save_member_snapshot() from public, anon;
grant execute on function public.save_member_snapshot() to authenticated;

-- Schedule the hourly check where pg_cron is available (it is on Supabase).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('member-snapshot', '7 * * * *', 'select public.take_planned_member_snapshot()');
  end if;
end;
$$;
