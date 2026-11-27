-- Kuwait University academic calendar, by academic year. Officers can change it;
-- the home page shows the year marked current and lets visitors switch years.
-- Source: do.ku.edu.kw/academic-calendar-0. Dates for administrative staff only
-- (administrative leaders' vacations) are left out.

create table public.academic_years (
  start_year integer primary key check (start_year between 1990 and 2100),
  is_current boolean not null default false
);

-- At most one year can be the current one.
create unique index academic_years_one_current on public.academic_years (is_current) where is_current;

create table public.academic_calendar_items (
  id bigint generated always as identity primary key,
  start_year integer not null references public.academic_years (start_year) on delete cascade,
  term text not null check (term in ('fall', 'spring', 'summer')),
  position integer not null default 0,
  title text not null check (length(trim(title)) between 2 and 200),
  starts_on date not null,
  ends_on date,
  constraint academic_calendar_items_dates check (ends_on is null or ends_on >= starts_on)
);

create index academic_calendar_items_year_idx on public.academic_calendar_items (start_year, term, position);

alter table public.academic_years enable row level security;
alter table public.academic_calendar_items enable row level security;

create policy "Everyone reads academic years" on public.academic_years for select to anon, authenticated using (true);
create policy "Officers manage academic years" on public.academic_years for all to authenticated
  using ((select public.is_officer())) with check ((select public.is_officer()));

create policy "Everyone reads calendar dates" on public.academic_calendar_items for select to anon, authenticated using (true);
create policy "Officers manage calendar dates" on public.academic_calendar_items for all to authenticated
  using ((select public.is_officer())) with check ((select public.is_officer()));

grant select on public.academic_years, public.academic_calendar_items to anon, authenticated;
grant insert, update, delete on public.academic_years, public.academic_calendar_items to authenticated;

insert into public.academic_years (start_year, is_current) values (2025, true), (2026, false), (2027, false);

insert into public.academic_calendar_items (start_year, term, position, title, starts_on, ends_on) values
  (2025, 'fall', 1, 'Administrative leaders and newly appointed faculty report', '2025-09-07', null),
  (2025, 'fall', 2, 'Finalizing student schedules and add/drop', '2025-09-07', '2025-09-11'),
  (2025, 'fall', 3, 'Classes begin', '2025-09-14', null),
  (2025, 'fall', 4, 'Deadline for enrollment suspension', '2025-10-23', null),
  (2025, 'fall', 5, 'Deadline for course withdrawal', '2025-10-25', null),
  (2025, 'fall', 6, 'Deadline for complete withdrawal petitions', '2025-11-27', null),
  (2025, 'fall', 7, 'Last day of classes', '2025-12-22', null),
  (2025, 'fall', 8, 'Final examinations', '2025-12-24', '2026-01-05'),
  (2025, 'fall', 9, 'Last day for grade submission', '2026-01-10', null),
  (2025, 'fall', 10, 'Transfer period', '2026-01-13', '2026-01-15'),
  (2025, 'fall', 11, 'Faculty and student vacation', '2026-01-11', '2026-01-31'),
  (2025, 'spring', 1, 'Administrative leaders and newly appointed faculty report', '2026-01-25', null),
  (2025, 'spring', 2, 'Finalizing student schedules and add/drop', '2026-01-25', '2026-01-29'),
  (2025, 'spring', 3, 'Classes begin', '2026-02-01', null),
  (2025, 'spring', 4, 'Deadline for enrollment suspension', '2026-03-12', null),
  (2025, 'spring', 5, 'Deadline for course withdrawal', '2026-03-14', null),
  (2025, 'spring', 6, 'Deadline for complete withdrawal petitions', '2026-04-16', null),
  (2025, 'spring', 7, 'Last day of classes', '2026-05-07', null),
  (2025, 'spring', 8, 'Final examinations begin', '2026-05-23', null),
  (2025, 'spring', 9, 'Last day for grade submission', '2026-05-30', null),
  (2025, 'spring', 10, 'Transfer period', '2026-06-02', '2026-06-04'),
  (2025, 'spring', 11, 'Faculty and student vacation', '2026-05-31', '2026-09-12'),
  (2025, 'summer', 1, 'Classes begin', '2026-06-07', null),
  (2025, 'summer', 2, 'Add/drop', '2026-06-07', '2026-06-09'),
  (2025, 'summer', 3, 'Last day of classes', '2026-07-23', null),
  (2025, 'summer', 4, 'Final examinations', '2026-07-25', '2026-07-28'),
  (2025, 'summer', 5, 'Grade submission window', '2026-08-01', '2026-09-12'),
  (2025, 'summer', 6, 'Transfer period', '2026-08-04', '2026-08-06'),
  (2025, 'summer', 7, 'Summer break for faculty', '2026-08-02', '2026-09-12'),
  (2026, 'fall', 1, 'Administrative leaders and newly appointed faculty report', '2026-09-06', null),
  (2026, 'fall', 2, 'Finalizing student schedules and add/drop', '2026-09-06', '2026-09-10'),
  (2026, 'fall', 3, 'Classes begin', '2026-09-13', null),
  (2026, 'fall', 4, 'Deadline for enrollment suspension', '2026-10-22', null),
  (2026, 'fall', 5, 'Deadline for course withdrawal', '2026-10-24', null),
  (2026, 'fall', 6, 'Deadline for complete withdrawal petitions', '2026-11-26', null),
  (2026, 'fall', 7, 'Last day of classes', '2026-12-21', null),
  (2026, 'fall', 8, 'Final examinations', '2026-12-23', '2027-01-04'),
  (2026, 'fall', 9, 'Last day for grade submission', '2027-01-09', null),
  (2026, 'fall', 10, 'Transfer period', '2027-01-12', '2027-01-14'),
  (2026, 'fall', 11, 'Faculty and student vacation', '2027-01-10', '2027-01-30'),
  (2026, 'spring', 1, 'Administrative leaders and newly appointed faculty report', '2027-01-24', null),
  (2026, 'spring', 2, 'Finalizing student schedules and add/drop', '2027-01-24', '2027-01-28'),
  (2026, 'spring', 3, 'Classes begin', '2027-01-31', null),
  (2026, 'spring', 4, 'Deadline for enrollment suspension', '2027-03-11', null),
  (2026, 'spring', 5, 'Deadline for course withdrawal', '2027-03-13', null),
  (2026, 'spring', 6, 'Deadline for complete withdrawal petitions', '2027-04-15', null),
  (2026, 'spring', 7, 'Last day of classes', '2027-05-13', null),
  (2026, 'spring', 8, 'Final examinations', '2027-05-19', '2027-05-31'),
  (2026, 'spring', 9, 'Last day for grade submission', '2027-06-03', null),
  (2026, 'spring', 10, 'Transfer period', '2027-06-01', '2027-06-03'),
  (2026, 'spring', 11, 'Faculty and student vacation', '2027-06-06', '2027-09-11'),
  (2026, 'summer', 1, 'Classes begin', '2027-06-13', null),
  (2026, 'summer', 2, 'Add/drop', '2027-06-13', '2027-06-15'),
  (2026, 'summer', 3, 'Last day of classes', '2027-07-29', null),
  (2026, 'summer', 4, 'Final examinations', '2027-07-31', '2027-08-03'),
  (2026, 'summer', 5, 'Last day for grade submission', '2027-08-07', null),
  (2026, 'summer', 6, 'Transfer period', '2027-08-10', '2027-08-12'),
  (2026, 'summer', 7, 'Summer break for faculty', '2027-08-08', '2027-09-11'),
  (2027, 'fall', 1, 'Administrative leaders and newly appointed faculty report', '2027-09-05', null),
  (2027, 'fall', 2, 'Finalizing student schedules and add/drop', '2027-09-05', '2027-09-09'),
  (2027, 'fall', 3, 'Classes begin', '2027-09-12', null),
  (2027, 'fall', 4, 'Deadline for enrollment suspension', '2027-10-21', null),
  (2027, 'fall', 5, 'Deadline for course withdrawal', '2027-10-23', null),
  (2027, 'fall', 6, 'Deadline for complete withdrawal petitions', '2027-11-25', null),
  (2027, 'fall', 7, 'Last day of classes', '2027-12-20', null),
  (2027, 'fall', 8, 'Final examinations', '2027-12-22', '2028-01-03'),
  (2027, 'fall', 9, 'Last day for grade submission', '2028-01-08', null),
  (2027, 'fall', 10, 'Transfer period', '2028-01-11', '2028-01-13'),
  (2027, 'fall', 11, 'Faculty and student vacation', '2028-01-09', '2028-01-29'),
  (2027, 'spring', 1, 'Administrative leaders and newly appointed faculty report', '2028-01-23', null),
  (2027, 'spring', 2, 'Finalizing student schedules and add/drop', '2028-01-23', '2028-01-27'),
  (2027, 'spring', 3, 'Classes begin', '2028-01-30', null),
  (2027, 'spring', 4, 'Deadline for enrollment suspension', '2028-03-09', null),
  (2027, 'spring', 5, 'Deadline for course withdrawal', '2028-03-11', null),
  (2027, 'spring', 6, 'Deadline for complete withdrawal petitions', '2028-04-13', null),
  (2027, 'spring', 7, 'Last day of classes', '2028-05-08', null),
  (2027, 'spring', 8, 'Final examinations', '2028-05-10', '2028-05-22'),
  (2027, 'spring', 9, 'Last day for grade submission', '2028-05-27', null),
  (2027, 'spring', 10, 'Transfer period', '2028-05-30', '2028-06-01'),
  (2027, 'spring', 11, 'Faculty and student vacation', '2028-05-28', '2028-09-09'),
  (2027, 'summer', 1, 'Classes begin', '2028-06-04', null),
  (2027, 'summer', 2, 'Add/drop', '2028-06-04', '2028-06-06'),
  (2027, 'summer', 3, 'Last day of classes', '2028-07-20', null),
  (2027, 'summer', 4, 'Final examinations', '2028-07-22', '2028-07-25'),
  (2027, 'summer', 5, 'Last day for grade submission', '2028-07-29', null),
  (2027, 'summer', 6, 'Transfer period', '2028-08-01', '2028-08-03'),
  (2027, 'summer', 7, 'Summer break for faculty and students', '2028-07-30', '2028-09-09');
