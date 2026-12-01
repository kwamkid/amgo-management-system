import type { ReactNode } from 'react'
import { Progress, type ProgressTone } from '@/components/aoo'

/**
 * ลิสต์อันดับแบบแท่ง: ชื่อ ... ตัวเลข + แท่งยาวตามสัดส่วนของอันดับ 1
 * ใช้ในสรุปเช้า (/brief) — แบรนด์ ช่องทาง สาขา สินค้าขายดี
 *
 * <BarList tone="grape" rows={[{ label: 'Stokke', value: 15230, display: '15,230 ฿' }]} />
 */
export interface BarRow {
  label: ReactNode
  value: number
  /** ตัวเลขที่โชว์ทางขวา (ไม่ใส่ = value) */
  display?: ReactNode
  /** บรรทัดเล็กใต้ชื่อ */
  hint?: ReactNode
}

export default function BarList({ rows, tone = 'accent', empty = 'ไม่มีข้อมูล' }: { rows: BarRow[]; tone?: ProgressTone; empty?: ReactNode }) {
  if (!rows.length) return <p className="text-sm text-gray-400">{empty}</p>
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={i}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-gray-700">{r.label}</span>
            <span className="shrink-0 font-semibold tabular-nums text-gray-900">{r.display ?? r.value.toLocaleString('th-TH')}</span>
          </div>
          <Progress value={r.value} max={max} tone={tone} height={6} />
          {r.hint && <p className="mt-0.5 text-xs text-gray-400">{r.hint}</p>}
        </li>
      ))}
    </ul>
  )
}
