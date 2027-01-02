'use client'

// Amgo 3D — the 3D tab: view buttons, knock-out-walls mode, colours, autosave (owner 2 Jan 2027).
// Spec §4 round 1: rotate/zoom/pan on desktop + phone · whole / per floor / top / cut walls ·
// walk inside · knock walls out (locked walls explain why) with total width + before/after ·
// wall/floor colours. Changes save to the active variant ("บันทึกแล้ว").

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, Hammer, Paintbrush, Plus, RotateCcw, RotateCw, Scissors, Search, Sofa, Trash2, Undo2 } from 'lucide-react'
import { Button, Input, Modal, Toggle, useConfirm } from '@/components/aoo'
import { Segmented } from '@/components/shared'
import { useToast } from '@/hooks/useToast'
import { FLOOR_SWATCHES, FURNITURE_SWATCHES, WALL_SWATCHES } from '@/lib/d3/palette'
import { wallWidth, type PlanData, type VariantData } from '@/lib/d3/types'
import { saveVariant } from '@/lib/services/d3Service'
import type { ScenePiece, ViewMode } from '@/components/d3/ModelCanvas'
import { AssetCard } from '@/components/d3/AssetCard'
import AssetModal from '@/components/d3/AssetModal'
import {
  addPlacement,
  assetUrls,
  deletePlacement,
  getAssetsByIds,
  listAssets,
  listPlacements,
  thb,
  updatePlacement,
  type D3Asset,
  type D3Placement,
} from '@/lib/services/d3AssetService'

const ModelCanvas = dynamic(() => import('@/components/d3/ModelCanvas'), {
  ssr: false,
  loading: () => <div className="d3-canvas" />,
})

type Tool = 'look' | 'demolish' | 'paint' | 'furnish'
type Piece = ScenePiece & { look: D3Asset }

export default function ModelPanel({
  projectId,
  plan,
  initialVariant,
  variantId: initialVariantId,
  canEdit,
  userId,
  canCreate = false,
}: {
  projectId: string
  plan: PlanData
  initialVariant: VariantData
  variantId: string | null
  canEdit: boolean
  userId: string
  /** admin / "ออกแบบภาพ 3D": may add items to the library */
  canCreate?: boolean
}) {
  const { showToast } = useToast()
  const [variant, setVariant] = useState(initialVariant)
  const [variantId, setVariantId] = useState(initialVariantId)
  const [viewKey, setViewKey] = useState('all')
  const [cut, setCut] = useState(true)
  const [tool, setTool] = useState<Tool>('look')
  const [before, setBefore] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [paint, setPaint] = useState<{ target: 'wall' | 'floor'; hex: string; all: boolean }>({ target: 'wall', hex: WALL_SWATCHES[0].hex, all: true })
  const [history, setHistory] = useState<VariantData[]>([])
  const [saved, setSaved] = useState<'saved' | 'saving' | 'dirty'>('saved')
  const [walkStep, setWalkStep] = useState<{ n: number; dir: 1 | -1 }>({ n: 0, dir: 1 })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { confirm, dialog } = useConfirm()

  // ── furniture placed in this option ────────────────────────────────────────
  const [placements, setPlacements] = useState<D3Placement[]>([])
  const [assets, setAssets] = useState<Record<string, D3Asset>>({})
  const [glbUrls, setGlbUrls] = useState<Record<string, string>>({})
  const [piece, setPiece] = useState<string | null>(null)
  const [picker, setPicker] = useState<D3Asset[] | null>(null)
  const [pickerQ, setPickerQ] = useState('')
  const [adding, setAdding] = useState(false)

  const known = (list: D3Asset[]) => {
    setAssets((p) => ({ ...p, ...Object.fromEntries(list.map((a) => [a.id, a])) }))
    const paths = list.flatMap((a) => (a.modelKind === 'glb' && a.modelPath ? [a.modelPath] : []))
    if (paths.length) assetUrls(paths).then((u) => setGlbUrls((p) => ({ ...p, ...u }))).catch(() => {})
  }

  useEffect(() => {
    if (!variantId) return
    let live = true
    ;(async () => {
      try {
        const rows = await listPlacements(variantId)
        if (!live) return
        setPlacements(rows)
        known(await getAssetsByIds([...new Set(rows.map((r) => r.assetId))]))
      } catch {
        // library tables not installed yet → no furniture
      }
    })()
    return () => {
      live = false
    }
  }, [variantId])

  const floors = plan.floors
  const view: ViewMode = useMemo(() => {
    if (viewKey === 'all') return { kind: 'all' }
    if (viewKey === 'top') return { kind: 'top' }
    if (viewKey.startsWith('walk')) return { kind: 'walk', level: Number(viewKey.slice(4)) || 1 }
    return { kind: 'floor', level: Number(viewKey.slice(1)) }
  }, [viewKey])

  const viewOptions = [
    { value: 'all', label: 'ทั้งหลัง' },
    ...floors.map((f) => ({ value: `f${f.level}`, label: f.name })),
    { value: 'top', label: 'มองจากบน' },
    ...floors.slice(0, 2).map((f) => ({ value: `walk${f.level}`, label: `เดินดู ${f.name}` })),
  ]

  // ── autosave (1.2 s after the last change) ─────────────────────────────────
  const change = (next: VariantData) => {
    setHistory((h) => [...h.slice(-30), variant])
    setVariant(next)
    setSaved('dirty')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      setSaved('saving')
      try {
        setVariantId(await saveVariant(projectId, variantId, next, userId))
        setSaved('saved')
      } catch (e) {
        showToast((e as Error).message, 'error')
        setSaved('dirty')
      }
    }, 1200)
  }
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const byId = useMemo(() => new Map(plan.walls.map((w) => [w.id, w])), [plan.walls])
  const removedWidth = variant.removed.reduce((a, id) => a + (byId.get(id) ? wallWidth(byId.get(id)!) : 0), 0)
  const sel = selected ? byId.get(selected) : null

  const onPick = (id: string, kind: 'wall' | 'slab') => {
    if (tool === 'furnish') return setPiece(null)
    if (tool === 'paint' && canEdit) {
      if (paint.all) return // "ทั้งหมด" paints everything from the swatch click
      if ((paint.target === 'wall') !== (kind === 'wall')) return
      change({ ...variant, colors: { ...variant.colors, [id]: paint.hex } })
      return
    }
    if (kind !== 'wall') return setSelected(null)
    setSelected(id)
    if (tool === 'demolish' && canEdit) {
      const w = byId.get(id)
      if (!w || w.locked) return
      const on = variant.removed.includes(id)
      change({ ...variant, removed: on ? variant.removed.filter((x) => x !== id) : [...variant.removed, id] })
      setBefore(false)
    }
  }

  const pieces: Piece[] = useMemo(
    () =>
      placements.flatMap((p) => {
        const a = assets[p.assetId]
        if (!a) return []
        return [{ ...p, look: a, url: a.modelPath ? (glbUrls[a.modelPath] ?? null) : null }]
      }),
    [placements, assets, glbUrls]
  )
  const shown = pieces.filter((p) => !p.removed)
  const furnitureTotal = shown.reduce((t, p) => t + (p.look.price ?? 0), 0)
  const selPiece = pieces.find((p) => p.id === piece) ?? null

  const patchPiece = async (id: string, patch: Partial<Pick<D3Placement, 'x' | 'y' | 'rotation' | 'color' | 'removed'>>) => {
    setPlacements((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)))
    try {
      await updatePlacement(id, patch)
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  const floorNow = view.kind === 'floor' || view.kind === 'walk' ? view.level : (floors[0]?.level ?? 1)

  const openPicker = async () => {
    setPicker([])
    try {
      setPicker(await listAssets(projectId))
    } catch (e) {
      showToast((e as Error).message, 'error')
      setPicker(null)
    }
  }

  const place = async (a: D3Asset) => {
    if (!variantId) return
    // middle of the biggest room on the floor in view
    const slabs = plan.slabs.filter((s) => s.floor === floorNow)
    const area = (r: number[]) => Math.abs((r[2] - r[0]) * (r[3] - r[1]))
    const big = [...slabs].sort((x, y) => area(y.rect) - area(x.rect))[0]
    const x = big ? (big.rect[0] + big.rect[2]) / 2 : 0
    const y = big ? (big.rect[1] + big.rect[3]) / 2 : 0
    try {
      const p = await addPlacement({ projectId, variantId, assetId: a.id, floor: floorNow, x, y, rotation: 0 }, userId)
      known([a])
      setPlacements((list) => [...list, p])
      setPiece(p.id)
      setPicker(null)
      showToast(`วาง ${a.name} แล้ว — ลากเพื่อย้าย`, 'success')
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  const dropPiece = async (p: Piece) => {
    const ok = await confirm({ title: `ลบ ${p.look.name} ออกจากแบบนี้?`, description: 'ถ้าแค่อยากเทียบก่อน/หลัง ใช้ "เอาออก" แทน จะใส่คืนได้', confirmLabel: 'ลบ', tone: 'danger' })
    if (!ok) return
    try {
      await deletePlacement(p.id)
      setPlacements((list) => list.filter((x) => x.id !== p.id))
      setPiece(null)
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  const pickSwatch = (hex: string) => {
    setPaint((p) => ({ ...p, hex }))
    if (!paint.all || !canEdit) return
    // whole house: base colour + drop the per-element overrides of that kind
    const isWall = (id: string) => byId.has(id)
    const colors = Object.fromEntries(Object.entries(variant.colors).filter(([id]) => (paint.target === 'wall' ? !isWall(id) : isWall(id))))
    change(paint.target === 'wall' ? { ...variant, wallColor: hex, colors } : { ...variant, floorColor: hex, colors })
  }

  const undo = () => {
    const prev = history[history.length - 1]
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    setVariant(prev)
    setSaved('dirty')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      setSaved('saving')
      try {
        setVariantId(await saveVariant(projectId, variantId, prev, userId))
        setSaved('saved')
      } catch {
        setSaved('dirty')
      }
    }, 1200)
  }

  const swatches = paint.target === 'wall' ? WALL_SWATCHES : FLOOR_SWATCHES
  const empty = plan.walls.length === 0 && plan.slabs.length === 0

  return (
    <div className="aoo-stack-sm">
      <div className="d3-toolbar">
        <Segmented value={viewKey} onChange={(v) => (setViewKey(v), setSelected(null))} options={viewOptions} />
        {view.kind !== 'walk' && (
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <Toggle checked={cut} onChange={setCut} aria-label="ตัดผนังครึ่ง" />
            ตัดผนังครึ่ง
          </label>
        )}
      </div>

      <div className="d3-toolbar">
        <Segmented
          value={tool}
          onChange={(v) => (setTool(v as Tool), setSelected(null), setPiece(null))}
          options={[
            { value: 'look', label: 'ดู', icon: Eye },
            ...(canEdit
              ? [
                  { value: 'demolish', label: 'ทุบผนัง', icon: Hammer },
                  { value: 'paint', label: 'ทาสี', icon: Paintbrush },
                  ...(variantId ? [{ value: 'furnish', label: 'เฟอร์นิเจอร์', icon: Sofa }] : []),
                ]
              : []),
          ]}
        />
        {canEdit && (
          <Button variant="ghost" size="sm" icon={Undo2} onClick={undo} disabled={!history.length}>
            ย้อนกลับ
          </Button>
        )}
        <span className="ml-auto text-xs text-gray-400">
          {!canEdit ? 'ดูอย่างเดียว' : saved === 'saved' ? 'บันทึกแล้ว' : saved === 'saving' ? 'กำลังบันทึก…' : 'ยังไม่บันทึก'}
        </span>
      </div>

      {tool === 'paint' && canEdit && (
        <div className="aoo-stack-sm rounded-xl bg-gray-50 p-3">
          <div className="d3-toolbar">
            <Segmented
              value={paint.target}
              onChange={(v) => setPaint((p) => ({ ...p, target: v as 'wall' | 'floor', hex: (v === 'wall' ? WALL_SWATCHES : FLOOR_SWATCHES)[0].hex }))}
              options={[
                { value: 'wall', label: 'สีผนัง' },
                { value: 'floor', label: 'สีพื้น' },
              ]}
            />
            <Segmented
              value={paint.all ? 'all' : 'one'}
              onChange={(v) => setPaint((p) => ({ ...p, all: v === 'all' }))}
              options={[
                { value: 'all', label: 'ทั้งหมด' },
                { value: 'one', label: 'แตะทีละชิ้น' },
              ]}
            />
          </div>
          <div className="d3-swatches" role="group" aria-label="เลือกสี">
            {swatches.map((s) => (
              <button
                key={s.hex}
                type="button"
                className="d3-swatch"
                title={s.name}
                aria-label={s.name}
                aria-pressed={paint.hex === s.hex}
                style={{ '--swatch': s.hex } as React.CSSProperties}
                onClick={() => pickSwatch(s.hex)}
              />
            ))}
          </div>
          <p className="text-xs text-gray-500">
            {paint.all ? 'แตะสีเพื่อเปลี่ยนทั้งหลัง' : `เลือกสี แล้วแตะ${paint.target === 'wall' ? 'ผนัง' : 'พื้น'}ที่ต้องการในภาพ`}
          </p>
        </div>
      )}

      {tool === 'furnish' && canEdit && (
        <div className="aoo-stack-sm rounded-xl bg-gray-50 p-3">
          <div className="d3-toolbar">
            <Button size="sm" icon={Plus} onClick={openPicker}>เพิ่มจากคลัง</Button>
            {selPiece && (
              <>
                <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => patchPiece(selPiece.id, { rotation: (selPiece.rotation + 90) % 360 })}>หมุน 90°</Button>
                <Button variant="secondary" size="sm" icon={RotateCw} onClick={() => patchPiece(selPiece.id, { rotation: (selPiece.rotation + 345) % 360 })}>15°</Button>
                <Button variant="secondary" size="sm" onClick={() => patchPiece(selPiece.id, { removed: !selPiece.removed })}>
                  {selPiece.removed ? 'ใส่คืน' : 'เอาออก'}
                </Button>
                <Button variant="danger" size="sm" icon={Trash2} onClick={() => dropPiece(selPiece)}>ลบ</Button>
              </>
            )}
          </div>
          {selPiece && !selPiece.removed && (
            <div className="d3-swatches" role="group" aria-label="สีของชิ้นนี้">
              {FURNITURE_SWATCHES.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  className="d3-swatch"
                  title={c.name}
                  aria-label={c.name}
                  aria-pressed={(selPiece.color ?? selPiece.look.color) === c.hex}
                  style={{ '--swatch': c.hex } as React.CSSProperties}
                  onClick={() => patchPiece(selPiece.id, { color: c.hex === selPiece.look.color ? null : c.hex })}
                />
              ))}
            </div>
          )}
          <p className="text-xs text-gray-500">
            {selPiece ? `${selPiece.look.name} · ลากในภาพเพื่อย้าย` : 'แตะชิ้นในภาพเพื่อเลือก · ลากเพื่อย้าย'} · ของใหม่จะวางที่ชั้นที่กำลังดู
          </p>
        </div>
      )}

      <div className="relative">
        {empty ? (
          <div className="d3-canvas flex items-center justify-center p-6 text-center text-gray-500">
            ยังไม่มีแปลน — การวาดแปลนและนำเข้า DXF มาในรอบถัดไป ตอนนี้นำเข้าแปลนได้จากสคริปต์
          </div>
        ) : (
          <ModelCanvas
            plan={plan}
            variant={variant}
            view={view}
            cut={cut}
            demolish={tool === 'demolish'}
            before={before}
            selectedId={selected}
            onPick={onPick}
            walkStep={walkStep}
            pieces={pieces}
            furnish={tool === 'furnish' && canEdit}
            selectedPiece={piece}
            onPickPiece={setPiece}
            onMovePiece={(id, x, y) => patchPiece(id, { x, y })}
          />
        )}

        <div className="d3-overlay">
          <div className="flex flex-wrap gap-2">
            {view.kind === 'walk' && (
              <>
                <Button variant="secondary" size="sm" icon={ArrowUp} onClick={() => setWalkStep((s) => ({ n: s.n + 1, dir: 1 }))}>เดินหน้า</Button>
                <Button variant="secondary" size="sm" icon={ArrowDown} onClick={() => setWalkStep((s) => ({ n: s.n + 1, dir: -1 }))}>ถอย</Button>
              </>
            )}
            {variant.removed.length > 0 && (
              <>
                <span className="d3-chipcard">
                  <Scissors size={14} />
                  ทุบ {variant.removed.length} ชิ้น กว้างรวม {removedWidth.toFixed(2)} ม.
                </span>
                <Button variant="secondary" size="sm" onClick={() => setBefore((b) => !b)} aria-pressed={before}>
                  {before ? 'ดูหลังทุบ' : 'ดูก่อนทุบ'}
                </Button>
                {canEdit && tool === 'demolish' && (
                  <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => change({ ...variant, removed: [] })}>
                    ใส่คืนทั้งหมด
                  </Button>
                )}
              </>
            )}
          </div>
          {sel && (
            <span className="d3-chipcard">
              <b className="text-gray-800">{sel.name}</b>
              กว้าง {wallWidth(sel).toFixed(2)} ม.
              {sel.locked ? ` · ${sel.lockReason ?? 'ล็อกไว้ ทุบไม่ได้'}` : variant.removed.includes(sel.id) ? ' · ทุบแล้ว' : ''}
              {sel.estimate && ' · ขนาดประมาณ'}
            </span>
          )}
        </div>
      </div>

      {placements.length > 0 && (
        <div className="d3-total">
          <Sofa size={16} />
          เฟอร์นิเจอร์ {shown.length} ชิ้น รวม <b>{thb(furnitureTotal)}</b>
          {shown.some((p) => p.look.price == null) && <span className="text-gray-400">· บางชิ้นยังไม่มีราคา</span>}
          {pieces.length > shown.length && <span className="text-gray-400">· เอาออก {pieces.length - shown.length} ชิ้น</span>}
        </div>
      )}

      <p className="text-xs text-gray-400">
        {view.kind === 'walk'
          ? 'ลากเพื่อหันมอง · กดเดินหน้า/ถอย'
          : 'ลากเพื่อหมุน · สองนิ้วหรือล้อเมาส์เพื่อซูม · คลิกขวาหรือสามนิ้วเพื่อเลื่อน'}
        {tool === 'demolish' && ' · แตะผนังเพื่อทุบหรือใส่คืน ผนังที่ล็อกจะบอกเหตุผล'}
      </p>
      {picker && (
        <Modal
          open
          onClose={() => setPicker(null)}
          maxWidth={760}
          title="เพิ่มเฟอร์นิเจอร์"
          description="แตะชิ้นที่ต้องการ จะวางกลางห้องใหญ่ของชั้นที่กำลังดู"
          footer={canCreate ? <Button variant="secondary" icon={Plus} onClick={() => setAdding(true)}>ของใหม่ที่ไม่มีในคลัง</Button> : undefined}
        >
          <div className="aoo-stack-sm">
            <Input value={pickerQ} onChange={(e) => setPickerQ(e.target.value)} placeholder="ค้นหาชื่อ ร้าน รหัส" prefix={<Search size={16} />} />
            <div className="d3-picker">
              {picker
                .filter((a) => !pickerQ.trim() || [a.name, a.vendor, a.code].some((x) => x?.toLowerCase().includes(pickerQ.trim().toLowerCase())))
                .map((a) => (
                  <AssetCard key={a.id} a={a} onOpen={() => place(a)} />
                ))}
            </div>
            {picker.length === 0 && <p className="text-sm text-gray-500">คลังยังว่าง — เพิ่มได้ที่หน้าคลังเฟอร์นิเจอร์</p>}
          </div>
        </Modal>
      )}
      {adding && (
        <AssetModal
          open
          onClose={() => setAdding(false)}
          projectId={projectId}
          canSeeCost={canCreate}
          ownerId={userId}
          onSaved={(a) => place(a)}
        />
      )}
      {dialog}
    </div>
  )
}
