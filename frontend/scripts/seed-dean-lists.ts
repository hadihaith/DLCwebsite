// Imports the archived dean's list spreadsheets in seed/dean-lists into Supabase.
//
//   node scripts/seed-dean-lists.ts --dry-run          parse every file and report, write nothing
//   node scripts/seed-dean-lists.ts --sql out.sql      write one SQL file to run in the SQL editor
//                                                      or with `supabase db query --file out.sql`
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-dean-lists.ts
//
// Files are named like fall2024dean_list.xlsx, where 2024 is the start of the academic
// year (2024/2025). Terms already in the database are skipped.
import { createClient } from '@supabase/supabase-js'
import ExcelJS from 'exceljs'
import { readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseDeanListSheet, type DeanListRow } from '../src/lib/deanList/parse.ts'
import { sheetToGrid } from '../src/lib/deanList/workbook.ts'

const dir = new URL('../seed/dean-lists/', import.meta.url).pathname
const dryRun = process.argv.includes('--dry-run')
const sqlIndex = process.argv.indexOf('--sql')
const sqlPath = sqlIndex === -1 ? null : process.argv[sqlIndex + 1]
if (sqlIndex !== -1 && !sqlPath) throw new Error('Pass a file name after --sql.')

const supabase =
  dryRun || sqlPath
    ? null
    : createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })

function requireEnv(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Set ${name}, or pass --dry-run or --sql.`)
  return value
}

const quote = (text: string) => `'${text.replace(/'/g, "''")}'`

function termSql(semester: string, year: number, rows: DeanListRow[]) {
  const values = rows
    .map((r) => `(${quote(r.student_id)}, ${quote(r.student_name)}, ${quote(r.student_major)}, ${r.gpa}, ${r.passed_credits}, ${r.registered_credits})`)
    .join(',\n  ')
  return `-- ${semester} ${year}/${year + 1}: ${rows.length} students
insert into public.dean_lists (semester, year) values (${quote(semester)}, ${year}) on conflict (semester, year) do nothing;
insert into public.dean_list_students (dean_list_id, student_id, student_name, student_major, gpa, passed_credits, registered_credits)
select d.id, v.* from (values
  ${values}
) as v (student_id, student_name, student_major, gpa, passed_credits, registered_credits)
cross join (select id from public.dean_lists where semester = ${quote(semester)} and year = ${year}) d
on conflict (dean_list_id, student_id) do nothing;
`
}

const files = (await readdir(dir)).filter((f) => /^(fall|spring)\d{4}dean_list\.xlsx$/.test(f)).sort()
if (files.length === 0) console.log(`No spreadsheets found in ${dir}`)
const statements: string[] = []

for (const file of files) {
  const [, semester, yearText] = file.match(/^(fall|spring)(\d{4})/)!
  const year = Number(yearText)
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(join(dir, file))

  let parsed
  try {
    parsed = parseDeanListSheet(sheetToGrid(workbook))
  } catch (err) {
    console.log(`✗ ${file}: ${(err as Error).message}`)
    continue
  }
  const rows = [...new Map(parsed.rows.map((r) => [r.student_id, r])).values()]
  const missing = (['student_major', 'gpa', 'passed_credits'] as const).filter((c) => !parsed.columns[c])
  const note = missing.length ? ` (no ${missing.join(', ')} column)` : ''

  if (dryRun) {
    console.log(`✓ ${file}: ${rows.length} students, header on row ${parsed.headerRow + 1}${note}`)
    continue
  }

  if (sqlPath) {
    statements.push(termSql(semester, year, rows))
    console.log(`✓ ${file}: ${rows.length} students${note}`)
    continue
  }

  const { data: existing } = await supabase!.from('dean_lists').select('id').eq('semester', semester).eq('year', year).maybeSingle()
  if (existing) {
    console.log(`- ${file}: already imported, skipped`)
    continue
  }

  const { data: list, error } = await supabase!.from('dean_lists').insert({ semester, year }).select('id').single()
  if (error) throw error

  const { error: insertError } = await supabase!.from('dean_list_students').insert(rows.map((r) => ({ ...r, dean_list_id: list.id })))
  if (insertError) {
    await supabase!.from('dean_lists').delete().eq('id', list.id)
    throw insertError
  }
  console.log(`✓ ${file}: imported ${rows.length} students${note}`)
}

if (sqlPath) {
  await writeFile(sqlPath, `begin;\n\n${statements.join('\n')}\ncommit;\n`)
  console.log(`Wrote ${sqlPath}`)
}
