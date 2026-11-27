import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { CHECK_MESSAGES, readableError } from '../../src/lib/errors.ts'

const migrationsDir = new URL('../migrations/', import.meta.url)
const migrations = readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(new URL(f, migrationsDir), 'utf8'))
const db = new PGlite()

await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated;
  -- Like current Supabase projects: no automatic table grants for anon/authenticated.
`)
for (const sql of migrations) await db.exec(sql)
console.log('migration applied')

const ids = {
  admin: '00000000-0000-0000-0000-000000000001',
  president: '00000000-0000-0000-0000-000000000002',
  member: '00000000-0000-0000-0000-000000000003',
  alumni: '00000000-0000-0000-0000-000000000004',
  pending: '00000000-0000-0000-0000-000000000005',
}
await db.exec(`
  insert into auth.users values ('${ids.admin}'), ('${ids.president}'), ('${ids.member}'), ('${ids.alumni}'), ('${ids.pending}');
  insert into public.profiles (id, username, first_name, last_name, role, is_member, is_admin) values
    ('${ids.admin}', 'admin', 'Site', 'Admin', 'MEMBER', false, true),
    ('${ids.president}', 'pres', 'Ikhlas', 'P', 'PRESIDENT', true, false),
    ('${ids.member}', 'mem', 'Alaa', 'M', 'MEMBER', true, false),
    ('${ids.alumni}', 'old', 'Old', 'Member', 'SECRETARY', false, false);
  update public.profiles set approved_at = now() - interval '1 year' where id <> '${ids.pending}';
  insert into public.profiles (id, username, first_name, last_name, is_member) values
    ('${ids.pending}', 'newbie', 'New', 'Applicant', false);
  insert into public.events (title, starts_at, ends_at) values
    ('Past start', now() - interval '1 hour', now() + interval '1 hour'),
    ('Future', now() + interval '1 day', now() + interval '1 day 2 hours'),
    ('Ended', now() - interval '2 hours', now() - interval '1 hour');
  insert into public.event_sections (event_id, professor_name, section_code) values (1, 'Dr A', 'ACC201-01'), (1, 'Dr B', 'FIN305-02');
`)

let pass = 0, fail = 0
async function as(who, sql, params = []) {
  await db.exec('reset role')
  if (who === 'anon') {
    await db.exec(`select set_config('request.jwt.claim.sub', '', false); set role anon;`)
  } else {
    await db.exec(`select set_config('request.jwt.claim.sub', '${ids[who]}', false); set role authenticated;`)
  }
  try {
    const r = await db.query(sql, params)
    return { rows: r.rows, affected: r.affectedRows }
  } catch (e) {
    return { error: e.message }
  } finally {
    await db.exec('reset role')
  }
}
function check(name, cond, detail) {
  if (cond) { pass++; console.log('  ok  ', name) } else { fail++; console.log('  FAIL', name, JSON.stringify(detail)) }
}

const app = `insert into public.membership_applications (name, student_id, phone, email, gpa, passed_credits, major) values ('Test Student', '2201234567', '+965 5555 5555', 'a@b.co', 3.8, 45, 'FIN')`
let r = await as('anon', app); check('anon can apply', !r.error, r)
r = await as('anon', app); check('duplicate application rejected', r.error?.includes('duplicate') || r.error?.includes('unique'), r)
r = await as('anon', `insert into public.membership_applications (name, student_id, phone, email, gpa, passed_credits, major) values ('X Y', '22012', '12345678', 'a@b.co', 5, 45, 'FIN')`); check('gpa > 4 rejected', !!r.error, r)
r = await as('anon', `insert into public.membership_applications (name, student_id, phone, email, gpa, passed_credits, major, submitted_at) values ('X Y', '22019', '12345678', 'a@b.co', 3, 45, 'FIN', now())`); check('anon cannot set submitted_at', !!r.error, r)
r = await as('anon', 'select * from public.membership_applications'); check('anon cannot read applications', r.rows?.length === 0 || !!r.error, r)
r = await as('member', 'select * from public.membership_applications'); check('member reads applications', r.rows?.length === 1, r)
r = await as('alumni', 'select * from public.membership_applications'); check('alumni cannot read applications', r.rows?.length === 0, r)
r = await as('member', 'delete from public.membership_applications'); check('member cannot delete applications', r.affected === 0, r)

r = await as('anon', 'select * from public.profiles'); check('anon cannot read profiles', r.rows?.length === 0 || !!r.error, r)
r = await as('anon', 'select * from public.council_members()'); check('public members list hides non-members', r.rows?.length === 2 && r.rows[0].role === 'PRESIDENT', r)
r = await as('member', `update public.profiles set is_admin = true where id = '${ids.member}'`); check('member cannot self-promote', r.affected === 0 || !!r.error, r)
r = await as('member', `select public.update_member('${ids.member}', 'PRESIDENT', true)`); check('member cannot call update_member', !!r.error, r)
r = await as('president', `select public.update_member('${ids.president}', 'MEMBER', true)`); check('last president guard', r.error?.includes('at least one president'), r)
r = await as('president', `select public.update_member('${ids.admin}', 'MEMBER', true)`); check('president cannot edit admin', !!r.error, r)
r = await as('president', `select public.update_member('${ids.member}', 'TREASURER', true)`); check('president updates role', !r.error, r)

// Account requests
r = await as('pending', `select id from public.profiles`); check('pending account sees only itself', r.rows?.length === 1 && r.rows[0].id === ids.pending, r)
r = await as('pending', 'select * from public.membership_applications'); check('pending account cannot read applications', r.rows?.length === 0, r)
r = await as('pending', `insert into public.events (title, starts_at, ends_at) values ('x', now(), now())`); check('pending account cannot create events', !!r.error, r)
r = await as('pending', `select * from public.student_rankings('sara')`); check('pending account cannot search students', !!r.error, r)
r = await as('pending', `select public.update_member('${ids.pending}', 'MEMBER', true)`); check('pending account cannot approve itself', !!r.error, r)
r = await as('anon', 'select * from public.council_members()'); check('pending account not on public members list', !r.rows?.some((m) => m.first_name === 'New'), r)
r = await as('president', `select public.update_member('${ids.pending}', 'MEMBER', true)`); check('president approves request', !r.error, r)
r = await as('pending', `select is_member, approved_at from public.profiles where id = '${ids.pending}'`); check('approval stamps approved_at', r.rows?.[0]?.is_member && r.rows[0].approved_at !== null, r)
r = await as('pending', 'select * from public.membership_applications'); check('approved account reads applications', r.rows?.length === 1, r)
r = await as('president', `select public.update_member('${ids.pending}', 'MEMBER', false)`); check('president deactivates member', !r.error, r)
r = await as('president', `select approved_at from public.profiles where id = '${ids.pending}'`); check('former member keeps approved_at', r.rows?.[0]?.approved_at !== null, r)

const students = JSON.stringify([
  { student_id: '111', student_name: 'Sara Ali', student_major: 'FIN', gpa: 3.9, passed_credits: 60 },
  { student_id: '222', student_name: 'Omar Saleh', student_major: 'FIN', gpa: 3.7, passed_credits: 70 },
  { student_id: '333', student_name: 'Noor Ahmad', student_major: 'ACC', gpa: 4.0, passed_credits: 80 },
  { student_id: '', student_name: 'Blank', gpa: 3 },
])
r = await as('member', `select public.import_dean_list('fall', 2024, $1::jsonb)`, [students]); check('member cannot import dean list', r.error?.includes('officers'), r)
r = await as('president', `select public.import_dean_list('fall', 2024, $1::jsonb) as n`, [students]); check('president imports 3 rows', r.rows?.[0]?.n === 3, r)
r = await as('president', `select public.import_dean_list('fall', 2024, $1::jsonb)`, [students]); check('duplicate term refused', r.error?.includes('already exists'), r)
r = await as('president', `select public.import_dean_list('fall', 2024, $1::jsonb, true) as n`, [students]); check('replace works', r.rows?.[0]?.n === 3, r)
r = await as('president', `select public.import_dean_list('spring', 2024, $1::jsonb) as n`, [JSON.stringify([{ student_id: '111', student_name: 'Sara Ali', student_major: 'FIN', gpa: 3.5, passed_credits: 45 }])]); check('spring import', r.rows?.[0]?.n === 1, r)
r = await as('anon', 'select * from public.dean_list_students'); check('anon cannot read raw dean list', r.rows?.length === 0 || !!r.error, r)
r = await as('member', 'select * from public.dean_list_students'); check('member cannot read raw dean list', r.rows?.length === 0 || !!r.error, r)
r = await as('anon', 'select * from public.dean_list_terms()'); check('spring 2024 (2024/2025) sorts after fall 2024', r.rows?.[0]?.semester === 'spring' && r.rows.length === 2, r)
r = await as('anon', `select * from public.dean_list_roster((select id from public.dean_lists where semester='fall'))`); check('public roster has names only', r.rows?.length === 3 && !('gpa' in r.rows[0]) && !('student_id' in r.rows[0]), r)
r = await as('anon', `select * from public.student_rankings('Sara')`); check('anon cannot search rankings', !!r.error, r)
r = await as('member', `select * from public.student_rankings('sara ali')`); check('member rankings without gpa', r.rows?.length === 2 && r.rows.every((x) => x.gpa === null) && Number(r.rows.find((x) => x.semester === 'fall').overall_rank) === 2, r)
r = await as('admin', `select * from public.student_rankings('111')`); check('admin rankings with gpa', r.rows?.length === 2 && r.rows[0].gpa !== null, r)
r = await as('member', `select * from public.merged_dean_list(2024)`); check('member cannot merge', !!r.error, r)
r = await as('president', `select * from public.merged_dean_list(2024)`); check('president merges', r.rows?.length === 3 && r.rows.find(x => x.student_id === '111')?.gpa_spring !== null, r)
r = await as('member', `delete from public.dean_lists`); check('member cannot delete dean lists', r.affected === 0, r)
r = await as('president', `delete from public.dean_lists where semester = 'spring'`); check('officer deletes a dean list', r.affected === 1, r)
r = await as('anon', 'select * from public.dean_list_terms()'); check('cascade removed spring list', r.rows?.length === 1, r)

r = await as('anon', `insert into public.threads (title, content) values ('Question one', 'Hello')`); check('anon posts thread', !r.error, r)
r = await as('anon', `insert into public.thread_replies (thread_id, content) values (1, 'hi')`); check('anon cannot reply', !!r.error, r)
r = await as('member', `insert into public.thread_replies (thread_id, content) values (1, 'Answer')`); check('member replies', !r.error, r)
r = await as('anon', `select author_name from public.thread_replies`); check('reply author stamped', r.rows?.[0]?.author_name === 'Alaa M', r)
r = await as('member', `update public.site_settings set allow_new_threads = false`); check('member cannot close threads', r.affected === 0, r)
r = await as('president', `update public.site_settings set allow_new_threads = false`); check('president closes threads', r.affected === 1, r)
r = await as('anon', `insert into public.threads (title, content) values ('Question two', 'Hello')`); check('closed threads block posting', !!r.error, r)
r = await as('anon', `delete from public.threads`); check('anon cannot delete threads', r.affected === 0 || !!r.error, r)

r = await as('anon', 'select * from public.event_check_in_links'); check('anon cannot read check-in links', r.rows?.length === 0 || !!r.error, r)
r = await as('anon', `select * from public.register_for_event(1, '2201234567', 'Sara  Ali', 'S@x.com')`); check('register returns code', /^\d{6}$/.test(r.rows?.[0]?.code ?? ''), r)
const code = r.rows?.[0]?.code
r = await as('anon', `select * from public.register_for_event(1, '2201234567', 'sara ali')`); check('re-register returns same code', r.rows?.[0]?.code === code && r.rows[0].already_registered, r)
r = await as('anon', `select * from public.register_for_event(1, '2201234567', 'Someone Else')`); check('other name refused', r.error?.includes('another name'), r)
r = await as('anon', `select * from public.register_for_event(3, '2201234567', 'Sara Ali')`); check('ended event refused', r.error?.includes('closed'), r)
r = await as('anon', 'select * from public.attendance'); check('anon cannot read attendance', r.rows?.length === 0 || !!r.error, r)

await db.exec('reset role')
const links = (await db.query('select * from public.event_check_in_links order by event_id')).rows
check('links created for events', links.length === 3 && links[0].start_token.length === 32, links)
r = await as('anon', `select * from public.check_in_details($1)`, [links[0].start_token]); check('start details', r.rows?.[0]?.stage === 'start', r)
r = await as('anon', `select * from public.check_in_details($1)`, [links[0].end_token]); check('end details include sections', r.rows?.[0]?.stage === 'end' && r.rows[0].sections.length === 2, r)
r = await as('anon', `select * from public.record_check_in($1, '000000')`, [links[0].start_token]); check('wrong code rejected', r.error?.includes('does not match'), r)
r = await as('anon', `select * from public.record_check_in($1, $2)`, [links[0].start_token, code]); check('start check-in works', r.rows?.[0]?.stage === 'start', r)
r = await as('anon', `select * from public.record_check_in($1, $2, array[1,2]::bigint[])`, [links[0].end_token, code]); check('end before end time refused', r.error?.includes('Check-out opens'), r)
await db.exec(`update public.events set ends_at = now() - interval '1 minute' where id = 1`)
r = await as('anon', `select * from public.record_check_in($1, $2, array[1,2]::bigint[])`, [links[0].end_token, code]); check('end check-in works', r.rows?.[0]?.stage === 'end', r)
r = await as('member', `select present_start, present_end, (select count(*) from public.attendance_sections) as sections from public.attendance`); check('attendance recorded with sections', r.rows?.[0]?.present_start && r.rows[0].present_end && Number(r.rows[0].sections) === 2, r)
r = await as('anon', `insert into public.events (title, starts_at, ends_at) values ('x', now(), now())`); check('anon cannot create events', !!r.error, r)

// Semester member history
const term = async (at) => (await db.query(`select semester, start_year, ends_at from public.semester_at($1::timestamptz)`, [at])).rows[0]
let t = await term('2026-11-27T12:00:00+03:00'); check('November is fall of 2026/2027', t?.semester === 'fall' && t.start_year === 2026, t)
t = await term('2027-01-05T12:00:00+03:00'); check('early January is still fall', t?.semester === 'fall' && t.start_year === 2026, t)
t = await term('2027-02-01T12:00:00+03:00'); check('February is spring of 2026/2027', t?.semester === 'spring' && t.start_year === 2026, t)
t = await term('2027-07-01T12:00:00+03:00'); check('summer has no semester', t === undefined, t)

await db.exec(`select public.take_planned_member_snapshot('2026-11-27T12:00:00+03:00')`)
let snaps = (await db.query('select * from public.member_snapshots')).rows
check('no snapshot planned weeks before the end', snaps.length === 0, snaps)
await db.exec(`select public.take_planned_member_snapshot('2027-01-01T00:00:00+03:00')`)
snaps = (await db.query('select * from public.member_snapshots')).rows
check('snapshot planned inside the last two weeks', snaps.length === 1 && snaps[0].taken_at === null && new Date(snaps[0].planned_at) >= new Date('2027-01-01T00:00:00+03:00') && new Date(snaps[0].planned_at) <= new Date('2027-01-10T23:59:00+03:00'), snaps)
r = await as('anon', 'select * from public.member_snapshots'); check('planned snapshot hidden from the public', r.rows?.length === 0, r)
r = await as('member', 'select * from public.member_snapshots'); check('council sees planned snapshot', r.rows?.length === 1, r)
// The planned time is random but never after the semester ends (10 January, 23:59 Kuwait time).
await db.exec(`select public.take_planned_member_snapshot('2027-01-10T23:59:00+03:00')`)
const entries = (await db.query('select * from public.member_snapshot_entries')).rows
const active = (await db.query('select count(*)::int as n from public.profiles where is_member')).rows[0].n
check('snapshot saved before the end with active members only', entries.length === active && Object.keys(entries[0]).sort().join() === 'first_name,last_name,role,snapshot_id', entries)
r = await as('anon', 'select s.semester, s.start_year, e.first_name, e.role from public.member_snapshots s join public.member_snapshot_entries e on e.snapshot_id = s.id'); check('public reads saved snapshot', r.rows?.length === active, r)
await db.exec(`update public.profiles set first_name = 'Renamed' where id = '${ids.member}'`)
await db.exec(`select public.take_planned_member_snapshot('2027-01-10T23:59:30+03:00')`)
r = await as('anon', `select count(*)::int as n from public.member_snapshot_entries where first_name = 'Renamed'`); check('saved snapshot is not overwritten by the hourly job', r.rows?.[0]?.n === 0, r)
r = await as('anon', `select public.take_planned_member_snapshot()`); check('public cannot trigger the job', !!r.error, r)
r = await as('member', `select public.save_member_snapshot()`); check('member cannot save a snapshot', !!r.error, r)
r = await as('member', 'delete from public.member_snapshots'); check('member cannot delete snapshots', r.affected === 0 || !!r.error, r)
r = await as('president', 'delete from public.member_snapshots'); check('president deletes snapshots', r.affected === 1, r)
r = await as('anon', 'select count(*)::int as n from public.member_snapshot_entries'); check('entries removed with snapshot', r.rows?.[0]?.n === 0, r)

// Academic calendar
r = await as('anon', `select y.start_year, count(i.id)::int as dates from public.academic_years y left join public.academic_calendar_items i on i.start_year = y.start_year group by y.start_year order by 1`)
check('public reads three calendar years', r.rows?.map((x) => `${x.start_year}:${x.dates}`).join() === '2025:29,2026:29,2027:29', r)
r = await as('anon', `select start_year from public.academic_years where is_current`); check('2025/2026 is the current year', r.rows?.[0]?.start_year === 2025, r)
r = await as('anon', `insert into public.academic_calendar_items (start_year, term, title, starts_on) values (2025, 'fall', 'x y', '2025-09-01')`); check('public cannot add calendar dates', !!r.error, r)
r = await as('member', `update public.academic_years set is_current = (start_year = 2026)`); check('member cannot change the current year', r.affected === 0 || !!r.error, r)
r = await as('president', `update public.academic_years set is_current = true where start_year = 2026`); check('only one year can be current', !!r.error, r)
r = await as('president', `update public.academic_years set is_current = (start_year = 2026)`); check('officer switches the current year', !r.error && r.affected === 3, r)

// Every check constraint needs a plain message in src/lib/errors.ts
const constraints = (await db.query(`select conname from pg_constraint where contype = 'c' and connamespace = 'public'::regnamespace`)).rows.map((c) => c.conname)
const unmapped = constraints.filter((c) => !CHECK_MESSAGES[c])
check('every check constraint has a readable message', unmapped.length === 0, unmapped)
await db.exec('update public.site_settings set allow_new_threads = true')
r = await as('anon', `insert into public.threads (title, content) values ('Hi ', 'Question')`)
check('short subject explained in plain words', readableError({ code: '23514', message: r.error }) === CHECK_MESSAGES.threads_title_check, r)

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
