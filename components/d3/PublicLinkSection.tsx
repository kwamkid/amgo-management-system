'use client'

// Amgo 3D — public link + embed settings inside ShareModal (owner 3 Jan 2027, spec §7).
// Managers only. A link shows the 3D always; photos / furniture / prices only when ticked.
// Photos tagged with people or private details are never sent, whatever is ticked.

import { useEffect, useMemo, useState } from 'react'
import { Copy, ExternalLink, RefreshCw } from 'lucide-react'
import { Button, Checkbox, Input, SelectMenu, Toggle, useConfirm } from '@/components/aoo'
import { useToast } from '@/hooks/useToast'
import { descendantIds, type D3Folder } from '@/lib/services/d3Service'
import { getShareLink, rotateShareToken, saveShareLink, type D3ShareLink, type ShareShow, type ShareEmbed } from '@/lib/services/d3ShareService'

type P = { id: string; name: string; folderId: string | null }

export function PublicLinkSection({ target, folders, projects = [], me }: {
  target: { kind: 'folder' | 'project'; id: string }
  folders: D3Folder[]
  projects?: P[]
  me: string
}) {
  const { showToast } = useToast()
  const { confirm, dialog } = useConfirm()
  const [link, setLink] = useState<D3ShareLink | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const origin = typeof window === 'undefined' ? '' : window.location.origin

  useEffect(() => {
    getShareLink(target).then(setLink).catch(() => setLink(null))
  }, [target.kind, target.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const inside = useMemo(() => {
    if (target.kind !== 'folder') return []
    const ids = descendantIds(folders, target.id)
    return projects.filter((p) => p.folderId && ids.has(p.folderId))
  }, [target, folders, projects])

  const save = async (patch: Parameters<typeof saveShareLink>[1]) => {
    setBusy(true)
    try {
      setLink(await saveShareLink(target, patch, me))
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }
  const copy = (text: string, what: string) =>
    navigator.clipboard.writeText(text).then(() => showToast(`คัดลอก${what}แล้ว`, 'success')).catch(() => {})

  const rotate = async () => {
    if (!link) return
    const ok = await confirm({
      title: 'เปลี่ยนลิงก์ใหม่?',
      description: 'ลิงก์เดิมและโค้ดฝังที่ส่งไปแล้วจะเปิดไม่ได้ทันที ต้องส่งลิงก์ใหม่ให้คนดูอีกครั้ง',
      confirmLabel: 'เปลี่ยนลิงก์',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    })
    if (!ok) return
    setBusy(true)
    try {
      setLink(await rotateShareToken(link.id))
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  if (link === undefined) return <p className="text-xs text-gray-400">กำลังโหลด…</p>
  const on = !!link?.enabled
  const show: ShareShow = link?.show ?? { model: true }
  const embed: ShareEmbed = link?.embed ?? {}
  const url = link ? `${origin}/3d/share/${link.token}` : ''
  const iframe = link ? `<iframe src="${origin}/3d/embed/${link.token}" width="100%" height="480" style="border:0" allowfullscreen></iframe>` : ''
  const tick = (key: 'photos' | 'furniture' | 'prices', label: string, hint?: string) => (
    <label className="flex items-start gap-2">
      <Checkbox checked={!!show[key]} disabled={busy} onChange={(v) => save({ show: { ...show, [key]: v, ...(key === 'furniture' && !v ? { prices: false } : {}) } })} aria-label={label} />
      <span>
        {label}
        {hint && <span className="block text-xs text-gray-500">{hint}</span>}
      </span>
    </label>
  )

  return (
    <section className="aoo-stack-sm border-t border-gray-100 pt-3">
      <label className="flex items-center justify-between gap-3">
        <span>
          <b>ลิงก์สาธารณะ</b>
          <span className="block text-xs text-gray-500">ใครมีลิงก์ก็เปิดดูได้ ไม่ต้องล็อกอิน · ดูได้อย่างเดียว</span>
        </span>
        <Toggle checked={on} loading={busy} onChange={(v) => save({ enabled: v })} aria-label="เปิดลิงก์สาธารณะ" />
      </label>

      {on && link && (
        <>
          <div className="flex gap-2">
            <Input value={url} readOnly aria-label="ลิงก์สาธารณะ" className="min-w-0 flex-1" onFocus={(e) => e.currentTarget.select()} />
            <Button variant="secondary" icon={Copy} onClick={() => copy(url, 'ลิงก์')}>คัดลอก</Button>
            <Button variant="secondary" icon={ExternalLink} aria-label="เปิดดู" onClick={() => window.open(url, '_blank', 'noopener')} />
          </div>
          <p className="flex items-center justify-between gap-2 text-xs text-gray-500">
            <span>เปิดดูแล้ว {link.views.toLocaleString('th-TH')} ครั้ง</span>
            <Button variant="ghost" size="sm" icon={RefreshCw} onClick={rotate} disabled={busy}>เปลี่ยนลิงก์ใหม่</Button>
          </p>

          {target.kind === 'project' ? (
            <>
              <p className="text-xs text-gray-500">คนดูเห็นแบบ 3D เสมอ — เลือกว่าจะให้เห็นอะไรเพิ่ม</p>
              {tick('photos', 'รูป', 'ไม่ส่งรูปที่ติ๊กว่ามีคนหรือมีข้อมูลส่วนตัว')}
              {tick('furniture', 'รายการเฟอร์นิเจอร์')}
              {show.furniture && tick('prices', 'ราคาเฟอร์นิเจอร์')}

              <div className="aoo-stack-sm border-t border-gray-100 pt-3">
                <b>ฝังในเว็บอื่น</b>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]">
                  <SelectMenu
                    value={embed.view ?? 'all'}
                    onChange={(v) => save({ embed: { ...embed, view: (v as 'all' | 'top') ?? 'all' } })}
                    options={[{ value: 'all', label: 'มุมเริ่ม: ทั้งหลัง' }, { value: 'top', label: 'มุมเริ่ม: มองจากบน' }]}
                    ariaLabel="มุมเริ่ม"
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <Toggle size="sm" checked={!!embed.autoRotate} onChange={(v) => save({ embed: { ...embed, autoRotate: v } })} aria-label="หมุนเอง" />
                    หมุนเอง
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Toggle size="sm" checked={!!embed.hideButtons} onChange={(v) => save({ embed: { ...embed, hideButtons: v } })} aria-label="ซ่อนปุ่ม" />
                    ซ่อนปุ่ม
                  </label>
                </div>
                <div className="flex gap-2">
                  <Input value={iframe} readOnly aria-label="โค้ดฝัง" className="min-w-0 flex-1" onFocus={(e) => e.currentTarget.select()} />
                  <Button variant="secondary" icon={Copy} onClick={() => copy(iframe, 'โค้ดฝัง')}>คัดลอก</Button>
                </div>
              </div>
            </>
          ) : (
            <div className="aoo-stack-sm">
              <p className="text-xs text-gray-500">เลือกงานที่ให้คนนอกเห็น (เห็นแค่แบบ 3D)</p>
              {inside.length === 0 ? (
                <p className="text-xs text-gray-400">ยังไม่มีโปรเจกต์ในโฟลเดอร์นี้</p>
              ) : (
                inside.map((p) => (
                  <label key={p.id} className="flex items-center gap-2">
                    <Checkbox
                      checked={link.shownProjects.includes(p.id)}
                      disabled={busy}
                      onChange={(v) => save({ shownProjects: v ? [...link.shownProjects, p.id] : link.shownProjects.filter((x) => x !== p.id) })}
                      aria-label={p.name}
                    />
                    {p.name}
                  </label>
                ))
              )}
            </div>
          )}
        </>
      )}
      {dialog}
    </section>
  )
}
