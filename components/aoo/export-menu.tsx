'use client'

// Central Export button (owner 9 Dec 2569): one small button → Excel (.xlsx) or CSV (.csv).
// Replaces long per-page "ดาวน์โหลด … (Excel)" buttons. Data comes in as sheets; lib/utils/tableExport writes the file.
import { useState } from 'react'
import { ActionMenu } from './action-menu'
import { Button } from './button'
import { exportTable, type ExportSheet, type ExportFormat } from '@/lib/utils/tableExport'

export interface ExportMenuProps {
  /** file name without extension */
  fileName: string
  /** sheets for Excel; CSV takes the first one — a function builds them only on click */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sheets: ExportSheet<any>[] | (() => ExportSheet<any>[])
  label?: string
  disabled?: boolean
}

export function ExportMenu({ fileName, sheets, label = 'Export', disabled }: ExportMenuProps) {
  const [busy, setBusy] = useState(false)
  const run = async (format: ExportFormat) => {
    setBusy(true)
    try {
      await exportTable(typeof sheets === 'function' ? sheets() : sheets, fileName, format)
    } finally {
      setBusy(false)
    }
  }
  return (
    <ActionMenu
      label={label}
      minWidth={170}
      items={[
        { label: 'Excel (.xlsx)', icon: 'FileSpreadsheet', onSelect: () => void run('xlsx') },
        { label: 'CSV (.csv)', icon: 'FileText', onSelect: () => void run('csv') },
      ]}
      trigger={({ onClick }) => (
        <Button variant="secondary" size="sm" icon="Download" loading={busy} disabled={disabled} onClick={onClick}>
          {label}
        </Button>
      )}
    />
  )
}
