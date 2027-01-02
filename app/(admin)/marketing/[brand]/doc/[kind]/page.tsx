'use client'

// Brand Book / Marketing Plan ของแบรนด์ (เจ้าของ 5 ธ.ค. 69) — หน้า HTML จากสกิล /brand-book · /marketing-plan
// แอดมินเห็นทุกแบรนด์ · brand manager เห็นเฉพาะแบรนด์ตัวเอง (RLS marketing_can) · shown inside the app (BrandDocView, no iframe — owner 15 Dec 69)

import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import { BookOpen, Download, Globe, Share2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button, EmptyState, Pill } from '@/components/aoo'
import { BrandLogo, PageHeader, SectionCard, TechLoader } from '@/components/shared'
import LanguageSwitcher, { type UiLang } from '@/components/shared/LanguageSwitcher'
import { parseBrandDoc } from '@/lib/marketing/brandDocHtml'
import { brandLabel } from '@/lib/constants/brands'
import { thDateShort } from '@/components/marketing/format'
import { BrandDocView } from '@/components/marketing/BrandDocView'
import { BrandDocShare } from '@/components/marketing/BrandDocShare'
import { brandDocExport } from '@/lib/marketing/brandDocMarkdown'
import { BRAND_DOC_KINDS, getBrandDoc, isBrandDocKind, type BrandDocMeta } from '@/lib/services/brandDocService'

export default function BrandDocPage() {
  const { brand, kind } = useParams<{ brand: string; kind: string }>()
  const { userData } = useAuth()
  const [doc, setDoc] = useState<(BrandDocMeta & { html: string }) | null | undefined>(undefined)
  const [sharing, setSharing] = useState(false)
  const [lang, setLang] = useState('th')
  const isAdmin = userData?.role === 'admin'
  // languages the doc carries — the TH/EN switch sits with the page actions (owner 2 Jan 2570)
  const langs = useMemo(() => (doc ? parseBrandDoc(doc.html).langs.map((l) => l.code as UiLang) : []), [doc])
  useEffect(() => {
    if (langs.length && !langs.includes(lang as UiLang)) setLang(langs[0])
  }, [langs, lang])

  // RLS decides: brand team always, everyone signed in when the doc is shared to staff/public (owner 2 Jan 2570)
  const allowed = !!userData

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

  // Markdown + picture list for other tools (same text as the MCP tool brand_doc_get)
  const exportDoc = () => {
    if (!doc) return
    const blob = new Blob([brandDocExport(doc, window.location.href, lang)], { type: 'text/markdown;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${brand}-${kind}${lang === 'th' ? '' : `-${lang}`}.md`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const label = BRAND_DOC_KINDS.find((k) => k.kind === kind)?.label ?? kind
  if (isBrandDocKind(kind) && doc === undefined) return <TechLoader />

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${label} ${brandLabel(brand)}`}
        iconNode={<BrandLogo brand={brand} />}
        meta={doc ? `อัปเดต ${thDateShort(doc.updatedAt.slice(0, 10))}` : undefined}
        backHref={`/marketing/${brand}`}
        actions={
          doc ? (
            <>
              <Pill tone={doc.status === 'approved' ? 'success' : 'warning'}>{doc.status === 'approved' ? 'อนุมัติแล้ว' : 'ร่าง'}</Pill>
              {langs.length > 1 && <LanguageSwitcher value={lang as UiLang} onChange={setLang} langs={langs} />}
              {isAdmin ? (
                <Button variant="secondary" icon={doc.shareMode === 'public' ? Globe : Share2} onClick={() => setSharing(true)}>
                  แชร์
                </Button>
              ) : null}
              <Button variant="secondary" icon={Download} onClick={exportDoc} title="ไฟล์ Markdown + ลิงก์รูป · Claude ดึงผ่าน MCP amgo-dev (brand_doc_get) ได้เหมือนกัน">
                ส่งออก
              </Button>
            </>
          ) : undefined
        }
      />
      {doc && isAdmin && isBrandDocKind(kind) ? (
        <BrandDocShare
          open={sharing}
          onClose={() => setSharing(false)}
          brand={brand}
          kind={kind}
          mode={doc.shareMode}
          token={doc.shareToken}
          onChange={(shareMode, shareToken) => setDoc({ ...doc, shareMode, shareToken })}
        />
      ) : null}
      {doc ? (
        <BrandDocView html={doc.html} brand={brand} lang={lang} />
      ) : (
        <SectionCard>
          <EmptyState icon={<BookOpen size={28} />} title={`${brandLabel(brand)} ยังไม่มี ${label}`} body="ให้ Claude ทำด้วยสกิล /brand-book หรือ /marketing-plan แล้วระบบจะขึ้นที่นี่" />
        </SectionCard>
      )}
    </div>
  )
}
