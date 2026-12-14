'use client'

// Brand Book / Marketing Plan ของแบรนด์ (เจ้าของ 5 ธ.ค. 69) — หน้า HTML จากสกิล /brand-book · /marketing-plan
// แอดมินเห็นทุกแบรนด์ · brand manager เห็นเฉพาะแบรนด์ตัวเอง (RLS marketing_can) · shown inside the app (BrandDocView, no iframe — owner 15 Dec 69)

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { BookOpen } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { EmptyState, Pill } from '@/components/aoo'
import { BrandLogo, PageHeader, SectionCard, TechLoader } from '@/components/shared'
import { brandLabel } from '@/lib/constants/brands'
import { thDateShort } from '@/components/marketing/format'
import { BrandDocView } from '@/components/marketing/BrandDocView'
import { BRAND_DOC_KINDS, getBrandDoc, isBrandDocKind, type BrandDocMeta } from '@/lib/services/brandDocService'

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
        <BrandDocView html={doc.html} brand={brand} />
      ) : (
        <SectionCard>
          <EmptyState icon={<BookOpen size={28} />} title={`${brandLabel(brand)} ยังไม่มี ${label}`} body="ให้ Claude ทำด้วยสกิล /brand-book หรือ /marketing-plan แล้วระบบจะขึ้นที่นี่" />
        </SectionCard>
      )}
    </div>
  )
}
