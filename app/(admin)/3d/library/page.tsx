'use client'

// Amgo 3D — furniture library (owner 2 Jan 2027, spec §5 · project/jobs/doing/amgo-3d.md step 2).
// Everyone with 3D access browses; admins + "ออกแบบภาพ 3D" add / edit / see cost.

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Download, ExternalLink, Pencil, Plus, Search, Sofa, Star, Trash2 } from 'lucide-react'
import { Button, EmptyState, Input, Modal, useConfirm } from '@/components/aoo'
import { PageHeader, Segmented, TechLoader } from '@/components/shared'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import AssetModal from '@/components/d3/AssetModal'
import { AssetCard } from '@/components/d3/AssetCard'
import {
  ASSET_CATEGORIES,
  ASSET_GROUPS,
  categoryGroup,
  assetUrls,
  categoryLabel,
  getCosts,
  getFavorites,
  listAssets,
  removeAsset,
  sizeText,
  thb,
  toggleFavorite,
  type D3Asset,
} from '@/lib/services/d3AssetService'

const AssetPreview = dynamic(() => import('@/components/d3/AssetPreview'), { ssr: false, loading: () => <div className="d3-canvas d3-canvas--preview" /> })



export default function D3LibraryPage() {
  const router = useRouter()
  const { userData } = useAuth()
  const { showToast } = useToast()
  const { confirm, dialog } = useConfirm()
  const me = userData?.id ?? ''
  const canCreate = !!userData?.canCreate3d

  const [assets, setAssets] = useState<D3Asset[] | null>(null)
  const [costs, setCosts] = useState<Record<string, number | null>>({})
  const [favs, setFavs] = useState<Set<string>>(new Set())
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string>('all')
  const [group, setGroup] = useState<string>('all')
  const [open, setOpen] = useState<D3Asset | null>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [edit, setEdit] = useState<{ asset: D3Asset | null } | null>(null)

  useEffect(() => {
    if (userData && !userData.has3dAccess) router.push('/unauthorized')
  }, [userData, router])

  const load = async () => {
    try {
      const list = await listAssets()
      setAssets(list)
      if (canCreate) getCosts(list.map((a) => a.id)).then(setCosts)
      if (me) getFavorites(me).then(setFavs)
    } catch (e) {
      showToast((e as Error).message, 'error')
      setAssets([])
    }
  }
  useEffect(() => {
    if (!userData?.has3dAccess) return
    ;(async () => {
      await load()
    })()
  }, [userData?.has3dAccess]) // eslint-disable-line react-hooks/exhaustive-deps

  // signed URLs for the open item's files
  useEffect(() => {
    if (!open) return
    assetUrls([open.modelPath, open.sourcePath, open.planPath]).then(setUrls).catch(() => setUrls({}))
  }, [open])

  const counts = useMemo(() => {
    const m: Record<string, number> = {}
    for (const a of assets ?? []) m[a.category] = (m[a.category] ?? 0) + 1
    return m
  }, [assets])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (assets ?? [])
      .filter((a) => group === 'all' || categoryGroup(a.category) === group)
      .filter((a) => (cat === 'all' ? true : cat === 'fav' ? favs.has(a.id) : a.category === cat))
      .filter((a) => !s || [a.name, a.code, a.vendor, a.material, a.note].some((x) => x?.toLowerCase().includes(s)))
  }, [assets, q, cat, favs, group])

  const star = async (a: D3Asset) => {
    const on = !favs.has(a.id)
    setFavs((p) => {
      const n = new Set(p)
      if (on) n.add(a.id)
      else n.delete(a.id)
      return n
    })
    try {
      await toggleFavorite(me, a.id, on)
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  const remove = async (a: D3Asset) => {
    const ok = await confirm({ title: `ลบ "${a.name}" ออกจากคลัง?`, description: 'ถ้ามีงานที่วางชิ้นนี้อยู่ ชิ้นนั้นยังอยู่ในงานเดิม แต่จะไม่โชว์ในคลังอีก', confirmLabel: 'ลบ', tone: 'danger' })
    if (!ok) return
    try {
      const r = await removeAsset(a)
      showToast(r === 'archived' ? 'เก็บเข้าคลังเก่าแล้ว (มีงานใช้อยู่)' : 'ลบแล้ว', 'success')
      setOpen(null)
      setAssets((p) => (p ?? []).filter((x) => x.id !== a.id))
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  if (!userData || assets === null) return <TechLoader />

  return (
    <div className="aoo-stack">
      <PageHeader
        title="คลังเฟอร์นิเจอร์"
        description="ของที่ใช้บ่อย — หยิบไปวางในบ้านหรือบูธได้ทุกงาน"
        icon={Sofa}
        backHref="/3d"
        actions={canCreate ? <Button icon={Plus} onClick={() => setEdit({ asset: null })}>เพิ่มเฟอร์นิเจอร์</Button> : undefined}
      />

      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อ รหัส ร้าน วัสดุ" prefix={<Search size={16} />} />
      <Segmented
        value={group}
        onChange={(v) => (setGroup(v), setCat('all'))}
        options={[
          { value: 'all', label: `ทั้งหมด ${assets.length}` },
          ...ASSET_GROUPS.map((g) => ({ value: g.value, label: `${g.short} ${assets.filter((a) => categoryGroup(a.category) === g.value).length}` })),
        ]}
      />
      <div className="aoo-chips" role="group" aria-label="หมวด">
        <button type="button" className="aoo-chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>ทุกหมวด</button>
        <button type="button" className="aoo-chip" aria-pressed={cat === 'fav'} onClick={() => setCat('fav')}>
          <Star size={14} /> ที่ชอบ {favs.size}
        </button>
        {ASSET_CATEGORIES.filter((c) => counts[c.value] && (group === 'all' || c.group === group)).map((c) => (
          <button key={c.value} type="button" className="aoo-chip" aria-pressed={cat === c.value} onClick={() => setCat(c.value)}>
            {c.label} {counts[c.value]}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<Sofa size={32} />}
          title={assets.length ? 'ไม่พบเฟอร์นิเจอร์ที่ค้นหา' : 'คลังยังว่าง'}
          body={assets.length ? 'ลองเปลี่ยนคำค้นหรือหมวด' : canCreate ? 'เพิ่มจากขนาด หรืออัปโหลดไฟล์ GLB / STL' : 'รอคนออกแบบเพิ่มของเข้าคลัง'}
          action={!assets.length && canCreate ? <Button variant="secondary" icon={Plus} onClick={() => setEdit({ asset: null })}>เพิ่มเฟอร์นิเจอร์</Button> : undefined}
        />
      ) : (
        <div className="d3-grid">
          {shown.map((a) => (
            <AssetCard key={a.id} a={a} fav={favs.has(a.id)} onOpen={() => setOpen(a)} onStar={() => star(a)} />
          ))}
        </div>
      )}

      {open && (
        <Modal
          open
          onClose={() => setOpen(null)}
          maxWidth={640}
          title={open.name}
          description={categoryLabel(open.category)}
          footer={
            canCreate ? (
              <>
                <Button variant="danger" icon={Trash2} onClick={() => remove(open)}>ลบ</Button>
                <Button icon={Pencil} onClick={() => setEdit({ asset: open })}>แก้ไข</Button>
              </>
            ) : undefined
          }
        >
          <div className="aoo-stack-sm">
            <AssetPreview look={open} url={open.modelPath ? urls[open.modelPath] : null} />
            <dl className="d3-facts">
              <dt>ขนาด (กว้าง × ลึก × สูง)</dt>
              <dd>{sizeText(open) || '—'}{open.sizeNote && open.heightCm != null ? ` · ${open.sizeNote}` : ''}</dd>
              {open.price != null && (<><dt>ราคา</dt><dd>{thb(open.price)}</dd></>)}
              {canCreate && costs[open.id] != null && (<><dt>ต้นทุน</dt><dd>{thb(costs[open.id]!)}</dd></>)}
              {open.vendor && (<><dt>ร้าน</dt><dd>{open.vendor}{open.code ? ` · ${open.code}` : ''}</dd></>)}
              {open.material && (<><dt>วัสดุ</dt><dd>{open.material}</dd></>)}
              {open.note && (<><dt>โน้ต</dt><dd>{open.note}</dd></>)}
              <dt>ทรง 3D</dt>
              <dd>{open.modelKind === 'glb' ? `ไฟล์ 3D${open.sourceExt ? ` (จาก .${open.sourceExt})` : ''}` : open.sourcePath ? `กล่องตามขนาด · มีไฟล์ .${open.sourceExt} เก็บไว้` : 'กล่องตามขนาด'}</dd>
            </dl>
            <div className="d3-toolbar">
              <Button variant="secondary" size="sm" icon={Star} onClick={() => star(open)} aria-pressed={favs.has(open.id)}>
                {favs.has(open.id) ? 'เลิกชอบ' : 'ชอบ'}
              </Button>
              {open.url && <Button variant="secondary" size="sm" icon={ExternalLink} onClick={() => window.open(open.url!, '_blank', 'noopener')}>ดูสินค้า</Button>}
              {open.sourcePath && urls[open.sourcePath] && (
                <Button variant="ghost" size="sm" icon={Download} onClick={() => window.open(urls[open.sourcePath!], '_blank', 'noopener')}>ไฟล์ต้นฉบับ .{open.sourceExt}</Button>
              )}
              {open.planPath && urls[open.planPath] && <Button variant="ghost" size="sm" icon={Download} onClick={() => window.open(urls[open.planPath!], '_blank', 'noopener')}>แบบ 2D</Button>}
            </div>
          </div>
        </Modal>
      )}

      {edit && (
        <AssetModal
          open
          onClose={() => setEdit(null)}
          asset={edit.asset}
          cost={edit.asset ? costs[edit.asset.id] : null}
          canSeeCost={canCreate}
          ownerId={me}
          modelUrl={edit.asset?.modelPath ? urls[edit.asset.modelPath] : null}
          onSaved={(a) => {
            setAssets((p) => {
              const list = p ?? []
              return list.some((x) => x.id === a.id) ? list.map((x) => (x.id === a.id ? a : x)) : [...list, a].sort((x, y) => x.name.localeCompare(y.name, 'th'))
            })
            if (open?.id === a.id) setOpen(a)
            if (canCreate) getCosts([a.id]).then((c) => setCosts((p) => ({ ...p, ...c })))
          }}
        />
      )}
      {dialog}
    </div>
  )
}
