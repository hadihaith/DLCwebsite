// Spreadsheet import/export for the portal. ExcelJS is large, so it loads on demand.
import type ExcelJS from 'exceljs'
import { parseDeanListSheet } from './deanList/parse'
import { sheetToGrid } from './deanList/workbook'
import type { Attendance, CouncilEvent, EventSection, MergedDeanListRow } from './types'

async function excel() {
  return (await import('exceljs')).default
}

export async function readDeanListFile(file: File) {
  const ExcelJS = await excel()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer())
  return parseDeanListSheet(sheetToGrid(workbook))
}

function download(data: BlobPart, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  URL.revokeObjectURL(url)
}

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const COUNCIL = 'FF4A2E5F'
const safeName = (text: string) => text.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'export'

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  row.alignment = { vertical: 'middle', horizontal: 'center' }
  row.height = 22
  row.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COUNCIL } }
  })
}

export async function exportMergedList(startYear: number, rows: MergedDeanListRow[]) {
  const years = `${startYear}-${startYear + 1}`
  const ExcelJS = await excel()
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet(`Dean's List ${years}`)
  sheet.columns = [
    { header: 'Student ID', key: 'student_id', width: 15 },
    { header: 'Student name', key: 'student_name', width: 34 },
    { header: 'Major', key: 'student_major', width: 18 },
    { header: 'GPA fall', key: 'gpa_fall', width: 11 },
    { header: 'GPA spring', key: 'gpa_spring', width: 11 },
    { header: 'Credits passed fall', key: 'credits_fall', width: 19 },
    { header: 'Credits passed spring', key: 'credits_spring', width: 21 },
  ]
  styleHeader(sheet.getRow(1))
  for (const r of rows) {
    sheet.addRow({
      ...r,
      gpa_fall: r.gpa_fall ?? 'N/A',
      gpa_spring: r.gpa_spring ?? 'N/A',
      credits_fall: r.credits_fall ?? 'N/A',
      credits_spring: r.credits_spring ?? 'N/A',
    })
  }
  sheet.views = [{ state: 'frozen', ySplit: 1 }]
  download(await workbook.xlsx.writeBuffer(), `Deans_List_Merged_${years}.xlsx`, XLSX)
}

// One workbook per section, zipped, so each professor gets their own file.
export async function exportAttendanceBySection(event: CouncilEvent, sections: EventSection[], attendance: Attendance[]) {
  const [ExcelJS, { default: JSZip }] = await Promise.all([excel(), import('jszip')])
  const zip = new JSZip()

  for (const section of sections) {
    const workbook = new ExcelJS.Workbook()
    const sheet = workbook.addWorksheet(section.section_code.slice(0, 31))
    sheet.columns = [{ width: 15 }, { width: 32 }, { width: 30 }, { width: 16 }, { width: 16 }]

    sheet.mergeCells('A1:E1')
    sheet.getCell('A1').value = `Attendance for ${event.title}`
    sheet.getCell('A1').font = { bold: true, size: 14, color: { argb: COUNCIL } }
    sheet.mergeCells('A2:E2')
    sheet.getCell('A2').value = `${section.section_code}, ${section.professor_name}`
    sheet.mergeCells('A3:E3')
    sheet.getCell('A3').value = new Date(event.starts_at).toLocaleString('en-GB', { timeZone: 'Asia/Kuwait', dateStyle: 'long', timeStyle: 'short' })
    sheet.getCell('A3').font = { italic: true, color: { argb: 'FF6E6578' } }

    sheet.getRow(5).values = ['Student ID', 'Student name', 'Email', 'Attended start', 'Attended end']
    styleHeader(sheet.getRow(5))

    const attendees = attendance
      .filter((a) => a.attendance_sections.some((s) => s.section_id === section.id))
      .sort((a, b) => a.student_name.localeCompare(b.student_name))

    for (const a of attendees) {
      const row = sheet.addRow([a.student_id, a.student_name, a.email ?? '', a.present_start ? 'Yes' : 'No', a.present_end ? 'Yes' : 'No'])
      for (const col of [4, 5]) {
        const cell = row.getCell(col)
        cell.alignment = { horizontal: 'center' }
        cell.font = { bold: true, color: { argb: cell.value === 'Yes' ? 'FF2E6B4A' : 'FFA3263B' } }
      }
    }
    sheet.addRow([])
    sheet.addRow([`Total students: ${attendees.length}`]).font = { bold: true }

    const filename = `${safeName(section.section_code)}_${safeName(section.professor_name)}.xlsx`
    zip.file(filename, await workbook.xlsx.writeBuffer())
  }

  const blob = await zip.generateAsync({ type: 'blob' })
  download(blob, `${safeName(event.title)}_attendance_by_section.zip`, 'application/zip')
}
