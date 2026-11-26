import type ExcelJS from 'exceljs'
import type { Cell } from './parse'

type CellValue = ExcelJS.CellValue

// Flattens ExcelJS cell objects (formulas, rich text, hyperlinks) to plain values.
function plain(value: CellValue): Cell {
  if (value === null || value === undefined) return null
  if (typeof value !== 'object' || value instanceof Date) return value as Cell
  if ('result' in value) return plain(value.result as CellValue)
  if ('richText' in value) return value.richText.map((r) => r.text).join('')
  if ('text' in value) return String(value.text)
  return null
}

export function sheetToGrid(workbook: ExcelJS.Workbook): Cell[][] {
  const sheet = workbook.worksheets[0]
  if (!sheet) throw new Error('The workbook has no sheets.')
  const grid: Cell[][] = []
  sheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const values: Cell[] = []
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      // Merged ranges repeat the master's value in every cell; keep it only once,
      // so a merged title banner is not mistaken for a row of column headers.
      const isCopy = cell.isMerged && cell.master.address !== cell.address
      values[col - 1] = isCopy ? null : plain(cell.value)
    })
    grid[rowNumber - 1] = values
  })
  return Array.from(grid, (row) => row ?? [])
}
