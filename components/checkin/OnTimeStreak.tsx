'use client'

// "ตรงเวลา N วันติด" — dots fill one by one (brand book v2 §07, owner 29 Dec 2569). Shown from 2 days.
import { useEffect, useState } from 'react'
import { getOnTimeStreak } from '@/lib/services/checkinService'

export default function OnTimeStreak({ userId }: { userId?: string }) {
  const [data, setData] = useState<{ streak: number; days: boolean[] } | null>(null)
  useEffect(() => {
    if (!userId) return
    let alive = true
    getOnTimeStreak(userId).then(d => { if (alive) setData(d) }).catch(() => {})
    return () => { alive = false }
  }, [userId])
  if (!data || data.streak < 2) return null
  return (
    <div className="aoo-streak">
      <span className="aoo-streak__dots" aria-hidden>
        {data.days.map((ok, i) => (
          <i key={i} data-on={ok || undefined} style={{ animationDelay: `${i * 90}ms` }} />
        ))}
      </span>
      <span className="aoo-streak__text">ตรงเวลา {data.streak} วันติด</span>
    </div>
  )
}
