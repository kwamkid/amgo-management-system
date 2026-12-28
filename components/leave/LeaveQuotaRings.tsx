'use client'

// Leave left this year as three rings in one row (brand book v2, owner 29 Dec 2569) — replaces three tall
// cards with progress bars. Ring = days LEFT out of the quota. Shared by /leaves and /leaves/request.
import { CountUp, ProgressRing } from '@/components/aoo'
import type { LeaveQuotaYear } from '@/types/leave'

const TYPES = [
  { key: 'sick', label: 'ลาป่วย', tone: 'pink' },
  { key: 'personal', label: 'ลากิจ', tone: 'sky' },
  { key: 'vacation', label: 'ลาพักร้อน', tone: 'success' },
] as const

export default function LeaveQuotaRings({ quota }: { quota: LeaveQuotaYear }) {
  return (
    <div className="aoo-quota">
      {TYPES.map(({ key, label, tone }) => {
        const d = quota[key]
        const left = d.total > 0 ? d.remaining / d.total : 0
        return (
          <div key={key} className="aoo-quota__item">
            <ProgressRing value={left} tone={tone} label={`${label} เหลือ ${d.remaining} จาก ${d.total} วัน`}>
              <CountUp value={d.remaining} />
            </ProgressRing>
            <p className="aoo-quota__label">{label}</p>
            <p className="aoo-quota__meta">ใช้ไป {d.used}/{d.total} วัน</p>
          </div>
        )
      })}
    </div>
  )
}
