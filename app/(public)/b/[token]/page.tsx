'use client'

// Public brand book / marketing plan (owner 2 Jan 2570) — opened from the share link an admin made on the doc page.
// No login. Works only while the doc's share_mode = 'public'; a new link or another mode closes this one.
import { use, useEffect, useState } from 'react'
import { Toaster } from 'react-hot-toast'
import { Alert } from '@/components/aoo'
import { BrandLogo, TechLoader } from '@/components/shared'
import { BrandDocView } from '@/components/marketing/BrandDocView'
import { brandLabel } from '@/lib/constants/brands'
import { thDateShort } from '@/components/marketing/format'

interface PublicDoc {
  brand: string
  kind: string
  title: string
  updatedAt: string
  html: string
}

export default function PublicBrandDocPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [doc, setDoc] = useState<PublicDoc | null | undefined>(undefined)

  useEffect(() => {
    fetch(`/api/brand-docs/share?t=${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setDoc)
      .catch(() => setDoc(null))
  }, [token])

  if (doc === undefined) return <TechLoader variant="screen" />
  if (!doc)
    return (
      <main className="aoo-public-doc aoo-stack">
        <Alert tone="error" title="ลิงก์นี้เปิดไม่ได้">ลิงก์ถูกปิดหรือเปลี่ยนใหม่แล้ว ขอลิงก์ใหม่จาก AG Dragon</Alert>
      </main>
    )

  return (
    <main className="aoo-public-doc aoo-stack">
      {/* swatch copy toast — this page has no admin layout Toaster */}
      <Toaster />
      <header className="aoo-public-doc__head">
        <BrandLogo brand={doc.brand} size="lg" />
        <div>
          <h1 className="aoo-public-doc__title">{doc.title || brandLabel(doc.brand)}</h1>
          <p className="aoo-public-doc__meta">อัปเดต {thDateShort(doc.updatedAt.slice(0, 10))}</p>
        </div>
      </header>
      <BrandDocView html={doc.html} brand={doc.brand} />
    </main>
  )
}
