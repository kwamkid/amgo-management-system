'use client'

// ใบราคา (owner 2 Dec 2569) — every price-list link in one place so the team can open/copy and send it.
// Index = admin + brand manager (srp) only · the price-list files themselves are public (anyone with the link).
// The list lives in lib/constants/priceLists.ts — a new file in public/ = one row there.

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Copy, FileSpreadsheet } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { Button } from '@/components/aoo'
import { BrandBadge, ListRow, ListRows, PageHeader, SectionCard } from '@/components/shared'
import { PRICE_LISTS, type PriceListLink } from '@/lib/constants/priceLists'

const SITE = 'https://app.amgovenger.com'

function Rows({ items }: { items: PriceListLink[] }) {
  const { showToast } = useToast()
  const copy = async (href: string) => {
    await navigator.clipboard.writeText(SITE + href)
    showToast('คัดลอกลิงก์แล้ว')
  }
  return (
    <ListRows>
      {items.map((p) => (
        <ListRow
          key={p.href}
          title={p.title}
          meta={
            <span className="flex flex-wrap items-center gap-1.5">
              {p.brands.map((b) => <BrandBadge key={b} brand={b} />)}
              <span>{p.audience}</span>
            </span>
          }
          onClick={() => window.open(p.href, '_blank', 'noopener')}
          aside={
            <div className="flex shrink-0 items-center gap-1">
              {p.xlsx && (
                // plain <a download>: Button href goes through next/link, which tries a client route for a file
                <a className="aoo-btn aoo-btn--ghost aoo-btn--sm" href={p.xlsx} download>
                  <FileSpreadsheet size={14} strokeWidth={2} />
                  <span className="aoo-btn__label">Excel</span>
                </a>
              )}
              <Button variant="secondary" size="sm" icon={Copy} onClick={() => copy(p.href)}>คัดลอกลิงก์</Button>
            </div>
          }
        />
      ))}
    </ListRows>
  )
}

export default function PriceListsPage() {
  const router = useRouter()
  const { userData } = useAuth()
  const allowed = userData && (userData.role === 'admin' || userData.hasSrpAccess)

  useEffect(() => {
    if (userData && !allowed) router.push('/unauthorized')
  }, [userData, allowed, router])

  if (!allowed) return null
  const lists = PRICE_LISTS.filter((p) => p.kind === 'pricelist')
  const other = PRICE_LISTS.filter((p) => p.kind === 'other')

  return (
    <>
      <PageHeader title="ใบราคา" icon={FileSpreadsheet} description="กดแถวเพื่อเปิด · คัดลอกลิงก์ส่งลูกค้าได้เลย (ลิงก์ใบราคาเปิดได้ทุกคนที่มีลิงก์)" />
      <div className="flex flex-col gap-6">
        <SectionCard title="ใบราคา">
          <Rows items={lists} />
        </SectionCard>
        {other.length > 0 && (
          <SectionCard title="เอกสารอื่นให้ห้าง/ร้าน">
            <Rows items={other} />
          </SectionCard>
        )}
      </div>
    </>
  )
}
