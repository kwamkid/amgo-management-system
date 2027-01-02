'use client'

// Amgo 3D public page (owner 3 Jan 2027, spec §7) — opened from a link a manager switched on.
// No login. The server sends only what the link allows (see /api/d3/public).
import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { Box, ChevronLeft } from 'lucide-react'
import { Alert, Lightbox } from '@/components/aoo'
import { TechLoader } from '@/components/shared'
import { PublicModel } from '@/components/d3/PublicModel'
import type { PublicFolder, PublicProject } from '@/lib/services/d3ShareService'

const thb = (n: number) => `${n.toLocaleString('th-TH', { maximumFractionDigits: 0 })} ฿`

export default function PublicD3Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ p?: string }> }) {
  const { token } = use(params)
  const { p } = use(searchParams)
  // answer kept with the query it belongs to, so a new ?p= shows the loader without a reset in the effect
  const key = `${token}|${p ?? ''}`
  const [got, setGot] = useState<{ key: string; data: PublicProject | PublicFolder | null } | null>(null)
  const data = got?.key === key ? got.data : undefined
  const [photo, setPhoto] = useState<number | null>(null)

  useEffect(() => {
    const q = new URLSearchParams({ t: token, v: p ? '0' : '1' })
    if (p) q.set('p', p)
    fetch(`/api/d3/public?${q}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setGot({ key, data: d }))
      .catch(() => setGot({ key, data: null }))
  }, [token, p, key])

  if (data === undefined) return <TechLoader variant="screen" />
  if (!data)
    return (
      <main className="aoo-public-doc aoo-stack">
        <Alert tone="error" title="ลิงก์นี้เปิดไม่ได้">ลิงก์ถูกปิด หมดอายุ หรือเปลี่ยนใหม่แล้ว ขอลิงก์ใหม่จากคนที่ส่งให้</Alert>
      </main>
    )

  if (data.kind === 'folder')
    return (
      <main className="aoo-public-doc aoo-stack">
        <header className="aoo-public-doc__head">
          <h1 className="aoo-public-doc__title">{data.name}</h1>
        </header>
        {data.projects.length === 0 ? (
          <p className="text-gray-500">ยังไม่มีงานที่เปิดให้ดู</p>
        ) : (
          <div className="d3-public__list">
            {data.projects.map((x) => (
              <Link key={x.id} href={`/3d/share/${token}?p=${x.id}`} className="d3-public__item">
                <Box size={20} className="text-gray-400" />
                <span>{x.name}</span>
              </Link>
            ))}
          </div>
        )}
      </main>
    )

  const total = (data.pieces ?? []).reduce((t, x) => t + (x.look.price ?? 0), 0)
  return (
    <main className="aoo-public-doc aoo-stack">
      <header className="aoo-public-doc__head">
        {data.folder && (
          <Link href={`/3d/share/${token}`} className="d3-public__back" aria-label={`กลับไป ${data.folder.name}`}>
            <ChevronLeft size={20} />
          </Link>
        )}
        <h1 className="aoo-public-doc__title">{data.name}</h1>
      </header>

      <PublicModel data={data} className="d3-stage--public" />

      {data.photos && data.photos.length > 0 && (
        <section className="aoo-stack-sm">
          <h2 className="d3-public__h2">รูป</h2>
          <div className="d3-public__photos">
            {data.photos.map((ph, i) => (
              <button key={ph.url} type="button" className="d3-public__photo" onClick={() => setPhoto(i)} aria-label={ph.caption || `รูปที่ ${i + 1}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- signed Storage URL, not optimisable */}
                <img src={ph.url} alt={ph.caption} loading="lazy" />
              </button>
            ))}
          </div>
          <Lightbox open={photo !== null} onClose={() => setPhoto(null)} media={data.photos.map((x) => ({ url: x.url, note: x.caption }))} index={photo ?? 0} onIndexChange={setPhoto} />
        </section>
      )}

      {data.pieces && data.pieces.length > 0 && (
        <section className="aoo-stack-sm">
          <h2 className="d3-public__h2">เฟอร์นิเจอร์ {data.pieces.length} ชิ้น</h2>
          <ul className="d3-public__rows">
            {data.pieces.map((x) => (
              <li key={x.id}>
                <span>{x.look.name}</span>
                {x.look.price != null && <b>{thb(x.look.price)}</b>}
              </li>
            ))}
            {data.pieces.some((x) => x.look.price != null) && (
              <li className="d3-public__total">
                <span>รวม</span>
                <b>{thb(total)}</b>
              </li>
            )}
          </ul>
        </section>
      )}
    </main>
  )
}
