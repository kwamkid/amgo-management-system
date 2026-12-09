// Central table export (9 Dec 2569): one call → .xlsx (one sheet per table) or .csv (first sheet,
// UTF-8 BOM so Excel reads Thai). Used by ExportMenu (components/aoo/export-menu.tsx).
// exceljs is loaded only when someone presses Excel.

export interface ExportColumn<T> {
  label: string
  value: (row: T) => string | number | null | undefined
  /** column width in characters (xlsx only) */
  width?: number
}

export interface ExportSheet<T = unknown> {
  name: string
  columns: ExportColumn<T>[]
  rows: T[]
}

export type ExportFormat = 'xlsx' | 'csv'

function save(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Excel sheet names: ≤31 chars, none of []:*?/\ , unique */
function sheetName(s: string, used: Set<string>) {
  const base = s.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31) || 'Sheet'
  let name = base
  let i = 2
  while (used.has(name)) name = `${base.slice(0, 28)} ${i++}`
  used.add(name)
  return name
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function exportTable(sheets: ExportSheet<any>[], fileBase: string, format: ExportFormat) {
  if (!sheets.length) return
  if (format === 'csv') {
    const s = sheets[0]
    const lines = [s.columns.map(c => csvCell(c.label)).join(',')]
    for (const row of s.rows) lines.push(s.columns.map(c => csvCell(c.value(row))).join(','))
    save(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), `${fileBase}.csv`)
    return
  }
  const ExcelJS = (await import('exceljs')).default
  const wb = new ExcelJS.Workbook()
  const used = new Set<string>()
  for (const s of sheets) {
    const ws = wb.addWorksheet(sheetName(s.name, used), { views: [{ state: 'frozen', ySplit: 1 }] })
    ws.columns = s.columns.map(c => ({ header: c.label, width: c.width ?? Math.max(10, c.label.length + 4) }))
    ws.getRow(1).font = { bold: true }
    for (const row of s.rows) ws.addRow(s.columns.map(c => c.value(row) ?? ''))
  }
  const buf = await wb.xlsx.writeBuffer()
  save(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${fileBase}.xlsx`,
  )
}
