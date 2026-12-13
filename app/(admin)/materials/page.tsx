'use client'

// สื่อการขาย (owner 2 Dec 2569 as "ใบราคา", widened 14 Dec 2569) — every price list, catalogue, presentation and
// plan we send out, in tabs, each card with its brand logos + a line on what it is, so the team can open/copy and send.
// Index = admin + manager + brand manager (srp) · the files themselves are public (anyone with the link).
// The list lives in lib/constants/priceLists.ts — a new file in public/ = one row there. Old URL /pricelists redirects here.

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Copy, ExternalLink, FileSpreadsheet, FolderOpen, Mail, MessageSquareText } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { Button, UnderlineTabs } from '@/components/aoo'
import { EmailCopyModal, MaterialCard, PageHeader } from '@/components/shared'
import { MATERIAL_KINDS, MESSAGE_LANGS, PRICE_LISTS, type MaterialKind, type MessageLang, type PriceListLink } from '@/lib/constants/priceLists'

const SITE = 'https://app.amgovenger.com'

export default function MaterialsPage() {
  const router = useRouter()
  const { userData } = useAuth()
  const { showToast } = useToast()
  const [tab, setTab] = useState<MaterialKind>('pricelist')
  const [mail, setMail] = useState<PriceListLink | null>(null)
  // admin · managers · brand managers (SRP access) — owner 14 Dec 2569
  const allowed = userData && (userData.role === 'admin' || userData.role === 'manager' || userData.hasSrpAccess)

  useEffect(() => {
    if (userData && !allowed) router.push('/unauthorized')
  }, [userData, allowed, router])

  if (!allowed) return null

  const open = (href: string) => window.open(href, '_blank', 'noopener')
  const copy = async (href: string) => {
    await navigator.clipboard.writeText(SITE + href)
    showToast('คัดลอกลิงก์แล้ว')
  }
  // chat message + link on its own line, ready to paste into LINE / Messenger
  const copyMessage = async (text: string, href: string) => {
    await navigator.clipboard.writeText(`${text}\n${SITE + href}`)
    showToast('คัดลอกข้อความพร้อมลิงก์แล้ว')
  }
  const items = PRICE_LISTS.filter((p) => p.kind === tab)
  // link for one language: decks open in that language (?lang=)
  const linkFor = (p: PriceListLink, lang: MessageLang) => SITE + p.href + (p.langLink ? `?lang=${lang}` : '')

  return (
    <>
      <PageHeader title="สื่อการขาย" icon={FolderOpen} description="ใบราคา แคตตาล็อก และ Presentation ทุกชิ้นรวมไว้ที่นี่ · กดการ์ดเพื่อเปิด · คัดลอกลิงก์ส่งลูกค้าได้เลย (เปิดได้ทุกคนที่มีลิงก์)" />
      <div className="flex flex-col gap-4">
        <UnderlineTabs
          ariaLabel="ประเภทสื่อ"
          value={tab}
          onChange={(v) => setTab(v as MaterialKind)}
          tabs={MATERIAL_KINDS.map((k) => ({ value: k.kind, label: k.label, count: PRICE_LISTS.filter((p) => p.kind === k.kind).length }))}
        />
        <div className="aoo-mcard-grid">
          {items.map((p) => (
            <MaterialCard
              key={p.href}
              brands={p.brands}
              customers={p.customers}
              title={p.title}
              audience={p.audience}
              description={p.description}
              onOpen={() => open(p.href)}
              actions={
                <>
                  <Button variant="secondary" size="sm" icon={ExternalLink} onClick={() => open(p.href)}>เปิด</Button>
                  <Button variant="secondary" size="sm" icon={Copy} onClick={() => copy(p.href)}>คัดลอกลิงก์</Button>
                  {p.messages?.chat && <Button variant="secondary" size="sm" icon={MessageSquareText} onClick={() => copyMessage(p.messages!.chat!, p.href)}>ข้อความแชท</Button>}
                  {p.messages?.email && <Button variant="secondary" size="sm" icon={Mail} onClick={() => setMail(p)}>อีเมล</Button>}
                  {p.xlsx && (
                    // plain <a download>: Button href goes through next/link, which tries a client route for a file
                    <a className="aoo-btn aoo-btn--ghost aoo-btn--sm" href={p.xlsx} download>
                      <FileSpreadsheet size={14} strokeWidth={2} />
                      <span className="aoo-btn__label">Excel</span>
                    </a>
                  )}
                </>
              }
            />
          ))}
        </div>
      </div>
      {mail?.messages?.email && (
        <EmailCopyModal
          open
          onClose={() => setMail(null)}
          title={`อีเมล · ${mail.title}`}
          langs={MESSAGE_LANGS.filter((l) => mail.messages!.email![l.value])}
          text={(l) => {
            const e = mail.messages!.email![l as MessageLang]
            return e && { subject: e.subject, body: e.body.replace('{link}', linkFor(mail, l as MessageLang)) }
          }}
        />
      )}
    </>
  )
}
