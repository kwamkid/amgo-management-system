'use client'

// หน้าให้โรงงานต่างประเทศดาวน์โหลดไฟล์ฉลาก สคบ. (ไม่ต้องล็อกอิน · เจ้าของ 30 ต.ค. 69)
// ปุ่มเปลี่ยนภาษาแบบ aoo (อังกฤษ · จีน · ไทย) — เริ่มตามภาษาเบราว์เซอร์ จำไว้ในเครื่อง · ไม่มีทุน/FOB ในหน้านี้
// ไฟล์ PDF สร้างสดจากข้อมูลล่าสุดทุกครั้งที่กด — เจ้าของแก้แล้วลิงก์เดิมได้ไฟล์ใหม่เลย

import { use, useEffect, useMemo, useState } from 'react'
import { Search, Sticker } from 'lucide-react'
import { Toaster } from 'react-hot-toast'
import { Alert, Input, DataGrid, type DtText } from '@/components/aoo'
import { LabelDownloads } from '@/components/labels/LabelDownloads'
import { LanguageSwitcher, TechLoader, type UiLang } from '@/components/shared'

interface Share {
  name: string
  sharedAt: string | null
  sizes: { size: string; lines: number; copies: number }[]
  lines: { code: string; name: string; size: string; qty: number; copies: number }[]
}

const LANG_KEY = 'labels.lang'
/** Table chrome (pager, column menu) in the page's language — Thai comes from DataGrid itself */
const GRID_TEXT: Record<UiLang, Partial<DtText> | undefined> = {
  en: {
    empty: 'No matching items', recordCount: (n) => `${n.toLocaleString()} items`,
    range: (a, b, n) => `${a}–${b} of ${n}`, perPage: '/ page',
    first: 'First page', prev: 'Previous', next: 'Next', last: 'Last page',
    resetLayout: 'Reset columns', resetLayoutTitle: 'Reset column widths / order',
    columnSettings: 'Columns', showColumns: 'Show columns',
  },
  zh: {
    empty: '没有符合的货号', recordCount: (n) => `共 ${n.toLocaleString()} 项`,
    range: (a, b, n) => `第 ${a}–${b} 项，共 ${n} 项`, perPage: '/ 页',
    first: '第一页', prev: '上一页', next: '下一页', last: '最后一页',
    resetLayout: '重置列', resetLayoutTitle: '重置列宽 / 顺序',
    columnSettings: '列设置', showColumns: '显示列',
  },
  th: undefined,
}

const T: Record<UiLang, {
  title: string; noticeTitle: string; notice: (n: number) => string; expiredTitle: string; expired: string
  qty: string; search: string; item: string; name: string; size: string; ordered: string; labels: string
  none: string
}> = {
  en: {
    title: 'Thai product labels',
    noticeTitle: 'Please print and stick one label on every retail box',
    notice: (n) => `Thai consumer-protection (OCPB / สคบ.) labels. Text is already converted to outlines — no Thai font needed. Quantities include spare labels: ${n.toLocaleString()} labels in total.`,
    expiredTitle: 'Link not available', expired: 'This link was closed or does not exist. Please ask AG Dragon for a new link.',
    qty: 'Quantities', search: 'Search item code or name', item: 'Item', name: 'Name', size: 'Size', ordered: 'Ordered', labels: 'Labels',
    none: 'No matching items',
  },
  zh: {
    title: '泰国产品标签',
    noticeTitle: '请打印并在每个零售包装盒上贴一张标签',
    notice: (n) => `泰国消费者保护局 (OCPB / สคบ.) 标签。文字已转曲，无需泰文字体。数量已含备用标签：共 ${n.toLocaleString()} 张。`,
    expiredTitle: '链接无效', expired: '此链接已关闭或不存在，请联系 AG Dragon 获取新链接。',
    qty: '数量', search: '搜索货号或名称', item: '货号', name: '名称', size: '尺寸', ordered: '订购', labels: '标签',
    none: '没有符合的货号',
  },
  th: {
    title: 'ฉลากสินค้า สคบ.',
    noticeTitle: 'พิมพ์แล้วติดฉลาก 1 ดวงบนกล่องสินค้าทุกกล่อง',
    notice: (n) => `ฉลากตามกฎ สคบ. ตัวหนังสือแปลงเป็นเส้นแล้ว ไม่ต้องมีฟอนต์ไทยในเครื่อง · จำนวนรวมเผื่อเสียแล้ว ทั้งหมด ${n.toLocaleString()} ดวง`,
    expiredTitle: 'ลิงก์ใช้ไม่ได้', expired: 'ลิงก์นี้ถูกปิดหรือไม่มีอยู่ ติดต่อ AG Dragon เพื่อขอลิงก์ใหม่',
    qty: 'จำนวน', search: 'ค้นหารหัสหรือชื่อสินค้า', item: 'รหัส', name: 'ชื่อ', size: 'ขนาด', ordered: 'สั่ง', labels: 'ดวง',
    none: 'ไม่พบรายการ',
  },
}

const mm = (s: string) => s.replace('x', ' × ') + ' mm'

function startLang(): UiLang {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'en' || saved === 'zh' || saved === 'th') return saved
  } catch { /* storage blocked */ }
  const nav = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : ''
  return nav.startsWith('zh') ? 'zh' : nav.startsWith('th') ? 'th' : 'en'
}

export default function LabelSharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [data, setData] = useState<Share | null>(null)
  const [err, setErr] = useState(false)
  const [lang, setLangState] = useState<UiLang>('en')
  const [q, setQ] = useState('')

  useEffect(() => { setLangState(startLang()) }, [])
  const setLang = (l: UiLang) => {
    setLangState(l)
    try { localStorage.setItem(LANG_KEY, l) } catch { /* storage blocked */ }
  }

  useEffect(() => {
    fetch(`/api/labels/share?t=${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setErr(true))
  }, [token])

  const t = T[lang]
  const rows = useMemo(() => {
    const k = q.trim().toLowerCase()
    return (data?.lines ?? []).filter((l) => !k || l.code.toLowerCase().includes(k) || l.name.toLowerCase().includes(k))
  }, [data, q])

  const header = (
    <div className="flex items-start justify-between gap-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm text-[var(--fg-3)]"><Sticker size={16} /> AG Dragon Co., Ltd. · Thailand</div>
        <h1 className="text-xl font-semibold sm:text-2xl">{t.title}</h1>
        {data && <p className="text-[var(--fg-2)]">{data.name}</p>}
      </div>
      <LanguageSwitcher value={lang} onChange={setLang} />
    </div>
  )

  if (err) {
    return (
      <main className="mx-auto max-w-xl space-y-6 px-4 py-10">
        {header}
        <Alert tone="error" title={t.expiredTitle}>{t.expired}</Alert>
      </main>
    )
  }
  if (!data) return <TechLoader />

  const total = data.sizes.reduce((s, x) => s + x.copies, 0)

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:space-y-6 sm:py-8" lang={lang === 'zh' ? 'zh-CN' : lang}>
      {/* print/download errors (LabelDownloads → toast) — the admin layout has its own Toaster, this page has none */}
      <Toaster />
      {header}

      <Alert tone="info" compact title={t.noticeTitle}>{t.notice(total)}</Alert>

      <section className="border-t border-[var(--border-1)] pt-5">
        <LabelDownloads lang={lang} fileName="labels" lines={data.lines}
          previewUrl={(code) => `/api/labels/preview?t=${encodeURIComponent(token)}&code=${encodeURIComponent(code)}`}
          pdfUrl={(size, mode, dl) => `/api/labels/pdf?t=${encodeURIComponent(token)}&size=${size}&mode=${mode}${dl ? '&dl=1' : ''}`} />
      </section>

      <section className="space-y-3 border-t border-[var(--border-1)] pt-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-semibold">{t.qty}</h2>
          <div className="ml-auto w-full sm:w-72">
            <Input prefix={<Search size={16} />} value={q} placeholder={t.search} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <DataGrid
          storageKey="label-share"
          data={rows}
          getRowId={(l) => l.code}
          pageResetKey={q}
          text={GRID_TEXT[lang]}
          emptyMessage={t.none}
          mobileCompact
          // phones: one compact line per item (the default card used ~160 px per item)
          mobileCardRender={(l) => (
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate"><b>{l.code}</b> <span className="text-[var(--fg-2)]">{l.name}</span></div>
                <div className="text-xs text-[var(--fg-3)]">{mm(l.size)} · {t.ordered} {l.qty.toLocaleString()}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-semibold">{l.copies.toLocaleString()}</div>
                <div className="text-xs text-[var(--fg-3)]">{t.labels}</div>
              </div>
            </div>
          )}
          columns={[
            { key: 'code', label: t.item, alwaysVisible: true, render: (l) => <b>{l.code}</b> },
            { key: 'name', label: t.name, render: (l) => l.name },
            { key: 'size', label: t.size, render: (l) => <span className="whitespace-nowrap">{mm(l.size)}</span> },
            { key: 'qty', label: t.ordered, align: 'right', render: (l) => l.qty.toLocaleString() },
            { key: 'copies', label: t.labels, align: 'right', render: (l) => l.copies.toLocaleString() },
          ]}
        />
      </section>
    </main>
  )
}
