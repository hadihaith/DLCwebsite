// Reads the dean's list spreadsheets the college publishes. The files have a
// title block above the table and Arabic column headers whose spelling varies
// from year to year, so the header row and columns are found by content.
// Pure functions only: used by the portal upload and by scripts/seed-dean-lists.ts.

export type Cell = string | number | boolean | Date | null | undefined

export interface DeanListRow {
  student_id: string
  student_name: string
  student_major: string
  gpa: number
  passed_credits: number
  registered_credits: number
}

export interface ParseResult {
  rows: DeanListRow[]
  headerRow: number
  columns: Partial<Record<keyof DeanListRow, string>>
  skipped: number
}

const COLUMN_NAMES: Record<keyof DeanListRow, string[]> = {
  student_id: ['رقم الطالب', 'رقم الطالبة', 'رقم الطالب/ة', 'الرقم الجامعي', 'الرقم الجامعى', 'رقم الهوية', 'رقم الهويه', 'Student ID', 'ID'],
  student_name: ['اسم الطالب', 'اسم الطالبة', 'اسم الطالب/ة', 'الاسم', 'الإسم', 'أسم الطالب', 'إسم الطالب', 'Student Name', 'Name'],
  student_major: ['التخصص', 'التخصص الدراسي', 'Major'],
  gpa: ['المعدل العام', 'المعدل', 'المعدل التراكمي', 'المعدل التراكمى', 'GPA', 'Grade Point Average'],
  passed_credits: [
    'الوحدات الكلية المجتازة',
    'الوحدات المجتازة',
    'الوحدات المجتازه',
    'الوحدات الكليه المجتازه',
    'الوحدات الكليه المجتازة',
    'الوحدات المكتسبة',
    'الوحدات المكتسبه',
    'الوحدات المنجزة',
    'الوحدات المنجزه',
  ],
  registered_credits: ['الوحدات المسجلة', 'الوحدات المسجله', 'Registered Credits'],
}

const DIACRITICS = /[ً-ٰٟ]/g

export function normalizeArabic(text: unknown): string {
  return String(text ?? '')
    .replace(DIACRITICS, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىئ]/g, 'ي')
    .replace(/[ \s]+/g, ' ')
    .replace(/​/g, '')
    .trim()
    .toLowerCase()
}

// Kuwait University student IDs are 6–12 digits; anything else (summary tables
// under the list, repeated headers) is not a student row.
const STUDENT_ID = /^\d{6,12}$/

const isBlank = (cell: Cell) => cell === null || cell === undefined || String(cell).trim() === ''

function looksNumeric(cell: Cell) {
  if (typeof cell === 'number') return true
  if (typeof cell !== 'string') return false
  const text = cell.trim()
  if (!text) return false
  const digits = text.replace(/\D/g, '').length
  return /^\d+$/.test(text) || digits > text.length * 0.7
}

// The header is the first row with at least three filled cells and no numbers.
export function findHeaderRow(sheet: Cell[][]): number {
  return sheet.findIndex((row) => {
    const filled = row.filter((c) => !isBlank(c))
    return filled.length >= 3 && !filled.some(looksNumeric)
  })
}

function toNumber(cell: Cell): number {
  if (typeof cell === 'number') return cell
  const n = Number(String(cell ?? '').trim())
  return Number.isFinite(n) ? n : 0
}

function toText(cell: Cell): string {
  if (isBlank(cell)) return ''
  const text = String(cell)
  return ['nan', 'none', 'null'].includes(text.trim().toLowerCase()) ? '' : text.trim()
}

export function parseDeanListSheet(sheet: Cell[][]): ParseResult {
  const headerRow = findHeaderRow(sheet)
  if (headerRow === -1) {
    throw new Error('Could not find the header row. The sheet needs a row of column titles above the student rows.')
  }

  const headers = sheet[headerRow].map((h) => toText(h))
  const normalized = headers.map(normalizeArabic)
  const columns: ParseResult['columns'] = {}
  const index: Partial<Record<keyof DeanListRow, number>> = {}

  for (const field of Object.keys(COLUMN_NAMES) as (keyof DeanListRow)[]) {
    const candidates = COLUMN_NAMES[field]
    let at = headers.findIndex((h) => candidates.includes(h))
    if (at === -1) {
      const wanted = candidates.map(normalizeArabic)
      at = normalized.findIndex((h) => wanted.includes(h))
    }
    if (at !== -1) {
      index[field] = at
      columns[field] = headers[at]
    }
  }

  if (index.student_id === undefined || index.student_name === undefined) {
    throw new Error(`Could not find the student ID and name columns. Found: ${headers.filter(Boolean).join(', ')}`)
  }

  const rows: DeanListRow[] = []
  let skipped = 0
  for (const row of sheet.slice(headerRow + 1)) {
    const at = (field: keyof DeanListRow) => (index[field] === undefined ? undefined : row[index[field]!])
    const student_id = toText(at('student_id')).replace(/\s/g, '')
    const student_name = toText(at('student_name')).replace(/\s+/g, ' ')
    if (!STUDENT_ID.test(student_id) || !student_name) {
      if (row.some((c) => !isBlank(c))) skipped++
      continue
    }
    rows.push({
      student_id,
      student_name,
      // Some years append the department code, e.g. "المحاسبة 1022".
      student_major: toText(at('student_major')).replace(/\s*\d+$/, ''),
      gpa: Math.round(toNumber(at('gpa')) * 100) / 100,
      passed_credits: Math.trunc(toNumber(at('passed_credits'))),
      registered_credits: Math.trunc(toNumber(at('registered_credits'))),
    })
  }

  return { rows, headerRow, columns, skipped }
}
