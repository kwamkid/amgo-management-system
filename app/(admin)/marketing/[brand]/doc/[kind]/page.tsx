'use client'

// Brand Book / Marketing Plan ของแบรนด์ (เจ้าของ 5 ธ.ค. 69) — หน้า HTML จากสกิล /brand-book · /marketing-plan
// แอดมินเห็นทุกแบรนด์ · brand manager เห็นเฉพาะแบรนด์ตัวเอง (RLS marketing_can) · แสดงใน iframe sandbox ไม่รันสคริปต์

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { BookOpen } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { EmptyState, Pill } from '@/components/aoo'
import { BrandLogo, PageHeader, SectionCard, TechLoader } from '@/components/shared'
import { brandLabel } from '@/lib/constants/brands'
import { thDateShort } from '@/components/marketing/format'
import { BRAND_DOC_KINDS, getBrandDoc, isBrandDocKind, type BrandDocMeta } from '@/lib/services/brandDocService'

// In a srcdoc iframe, "#section" links resolve against the PARENT page URL, so clicking the TOC
// navigated the frame to the app itself (no scripts in the sandbox → stuck on the loader).
// <base href="about:srcdoc"> keeps fragment links inside the document. Images are absolute
// (brand-doc-push rewrites them to bucket URLs), so the base doesn't affect them.
function withSrcdocBase(html: string): string {
  const base = '<base href="about:srcdoc">'
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + base)
  return base + html
}

export default function BrandDocPage() {
  const { brand, kind } = useParams<{ brand: string; kind: string }>()
  const router = useRouter()
  const { userData } = useAuth()
  const [doc, setDoc] = useState<(BrandDocMeta & { html: string }) | null | undefined>(undefined)

  const allowed = userData && (userData.role === 'admin' || userData.hasSrpAccess)
  useEffect(() => {
    if (userData && !allowed) router.push('/unauthorized')
  }, [userData, allowed, router])

  useEffect(() => {
    if (!allowed || !isBrandDocKind(kind)) return
    let live = true
    getBrandDoc(brand, kind)
      .then((d) => live && setDoc(d))
      .catch(() => live && setDoc(null))
    return () => {
      live = false
    }
  }, [allowed, brand, kind])

  const label = BRAND_DOC_KINDS.find((k) => k.kind === kind)?.label ?? kind
  if (isBrandDocKind(kind) && doc === undefined) return <TechLoader />

  return (
    <div className="space-y-4">
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <BrandLogo brand={brand} />
            {label} {brandLabel(brand)}
          </span>
        }
        description={doc ? `อัปเดต ${thDateShort(doc.updatedAt.slice(0, 10))}` : undefined}
        icon={BookOpen}
        backHref={`/marketing/${brand}`}
        actions={doc ? <Pill tone={doc.status === 'approved' ? 'success' : 'warning'}>{doc.status === 'approved' ? 'อนุมัติแล้ว' : 'ร่าง'}</Pill> : undefined}
      />
      {doc ? (
        <iframe title={doc.title} srcDoc={withSrcdocBase(doc.html)} sandbox="allow-popups allow-popups-to-escape-sandbox" className="aoo-doc-frame" />
      ) : (
        <SectionCard>
          <EmptyState icon={<BookOpen size={28} />} title={`${brandLabel(brand)} ยังไม่มี ${label}`} body="ให้ Claude ทำด้วยสกิล /brand-book หรือ /marketing-plan แล้วระบบจะขึ้นที่นี่" />
        </SectionCard>
      )}
    </div>
  )
}
