'use client'

// Amgo 3D — import an AutoCAD DXF plan into one floor (owner 2 Jan 2027, spec §3).
// 1 pick the file · 2 unit (from the file header when it says) · 3 tap one line you know the real
// length of and type it (catches a wrong unit before anything is built) · 4 say what each layer is
// (remembered for next time on this device) · 5 see the counts, import.

import { useMemo, useRef, useState } from 'react'
import { FileUp } from 'lucide-react'
import { Alert, Button, Field, FilePickButton, Input, Modal, SelectMenu, Toggle } from '@/components/aoo'
import { Segmented } from '@/components/shared'
import type { PlanData } from '@/lib/d3/types'
import { fmtLen, parseLen } from '@/lib/d3/planEdit'
import {
  LAYER_ROLES,
  applyImport,
  buildPlan,
  guessRole,
  readDxf,
  rememberRoles,
  rememberedRoles,
  unitToM,
  type DxfRead,
  type LayerRole,
} from '@/lib/d3/dxfImport'

const UNITS = [
  { value: 'mm', label: 'มม.' },
  { value: 'cm', label: 'ซม.' },
  { value: 'm', label: 'ม.' },
  { value: 'in', label: 'นิ้ว' },
] as const
const PREVIEW_H = 300

export default function DxfImportModal({
  open,
  onClose,
  plan,
  floor,
  height,
  onImport,
}: {
  open: boolean
  onClose: () => void
  plan: PlanData
  floor: number
  height: number
  onImport: (next: PlanData) => void
}) {
  const [name, setName] = useState('')
  const [read, setRead] = useState<DxfRead | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [unit, setUnit] = useState<DxfRead['unit']>('mm')
  const [fix, setFix] = useState(1) // correction from "check one real length"
  const [picked, setPicked] = useState<[number, number, number, number] | null>(null)
  const [real, setReal] = useState('')
  const [roles, setRoles] = useState<Record<string, LayerRole>>({})
  const [thick, setThick] = useState('10')
  const [replace, setReplace] = useState(true)
  const box = useRef<HTMLDivElement>(null)

  const pick = async (f: File) => {
    setBusy(true)
    setErr(null)
    try {
      const r = readDxf(await f.text())
      const mem = rememberedRoles()
      setRead(r)
      setName(f.name)
      setUnit(r.unit)
      setFix(1)
      setPicked(null)
      setReal('')
      setRoles(Object.fromEntries(r.layers.map((l) => [l.name, mem[l.name] ?? guessRole(l.name)])))
    } catch (e) {
      setErr((e as Error).message)
      setRead(null)
    } finally {
      setBusy(false)
    }
  }

  const k = unitToM(unit) * fix
  const result = useMemo(() => {
    if (!read) return null
    const t = Number(thick) / 100
    return buildPlan(read, { roles, k, floor, thick: t > 0 && t < 1 ? t : 0.1, height })
  }, [read, roles, k, floor, thick, height])

  // preview geometry (file units → px)
  const pv = useMemo(() => {
    if (!read) return null
    const [x0, y0, x1, y1] = read.bounds
    const w = Math.max(x1 - x0, 1e-6)
    const h = Math.max(y1 - y0, 1e-6)
    const W = box.current?.clientWidth ?? 640
    const s = Math.min((W - 16) / w, (PREVIEW_H - 16) / h)
    const ox = (W - w * s) / 2
    const oy = (PREVIEW_H - h * s) / 2
    const X = (x: number) => ox + (x - x0) * s
    const Y = (y: number) => PREVIEW_H - oy - (y - y0) * s
    const paths: Record<string, string> = {}
    for (const it of read.items) {
      const r = roles[it.layer] ?? 'guide'
      if (r === 'ignore' || r === 'text') continue
      paths[r] = (paths[r] ?? '') + it.segs.map((q) => `M${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}L${X(q[2]).toFixed(1)} ${Y(q[3]).toFixed(1)}`).join('')
    }
    return { W, s, X, Y, paths, x0, y0 }
  }, [read, roles])

  const onPreviewClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!read || !pv) return
    const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
    const px = e.clientX - r.left
    const py = e.clientY - r.top
    let best: [number, number, number, number] | null = null
    let bd = 8
    for (const it of read.items) {
      if ((roles[it.layer] ?? 'guide') === 'ignore') continue
      for (const q of it.segs) {
        const ax = pv.X(q[0])
        const ay = pv.Y(q[1])
        const bx = pv.X(q[2])
        const by = pv.Y(q[3])
        const l2 = (bx - ax) ** 2 + (by - ay) ** 2
        const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l2)) : 0
        const d = Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay)))
        if (d < bd) {
          bd = d
          best = q
        }
      }
    }
    setPicked(best)
    setReal('')
  }
  const pickedLen = picked ? Math.hypot(picked[2] - picked[0], picked[3] - picked[1]) * k : 0
  const applyReal = () => {
    const v = parseLen(real, 'cm')
    if (!v || !pickedLen) return
    setFix((f) => f * (v / pickedLen))
  }

  const size = read ? [(read.bounds[2] - read.bounds[0]) * k, (read.bounds[3] - read.bounds[1]) * k] : null
  const silly = size && (Math.max(...size) > 300 || Math.max(...size) < 1.5)
  const hasFloor = plan.walls.some((w) => w.floor === floor) || plan.slabs.some((s) => s.floor === floor)

  const doImport = () => {
    if (!result) return
    rememberRoles(roles)
    onImport(applyImport(plan, floor, result, replace))
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth={820}
      title="นำเข้าแปลน DXF"
      description={plan.floors.find((f) => f.level === floor)?.name ? `ลงใน ${plan.floors.find((f) => f.level === floor)!.name}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>ยกเลิก</Button>
          <Button onClick={doImport} disabled={!result || !result.walls.length}>นำเข้า</Button>
        </>
      }
    >
      <div className="aoo-stack-sm">
        <div className="d3-toolbar">
          <FilePickButton accept=".dxf" icon={FileUp} size="sm" onPick={pick} loading={busy}>
            {read ? 'เลือกไฟล์อื่น' : 'เลือกไฟล์ .dxf'}
          </FilePickButton>
          {name && <span className="text-xs text-gray-500">{name}</span>}
        </div>
        {!read && !err && <p className="text-sm text-gray-500">ใน AutoCAD ใช้คำสั่ง SAVEAS แล้วเลือกชนิด DXF · ไฟล์อ่านในเครื่องนี้เท่านั้น ไม่ได้ส่งขึ้นเซิร์ฟเวอร์</p>}
        {err && <Alert tone="error">{err}</Alert>}

        {read && pv && (
          <>
            <div className="d3-toolbar">
              <span className="text-xs text-gray-600">หน่วยในไฟล์</span>
              <Segmented value={unit} onChange={(v) => (setUnit(v as DxfRead['unit']), setFix(1))} options={UNITS.map((u) => ({ value: u.value, label: u.label }))} />
              {size && (
                <span className="text-sm">
                  แปลนกว้าง <b>{fmtLen(size[0], 'm')}</b> × ลึก <b>{fmtLen(size[1], 'm')}</b>
                </span>
              )}
            </div>
            {silly && <Alert tone="warning">ขนาดดูผิดปกติสำหรับบ้านหรือบูธ — ลองเปลี่ยนหน่วย หรือแตะเส้นที่รู้ระยะจริงด้านล่าง</Alert>}

            <div ref={box} className="d3-dxfpreview">
              <svg width={pv.W} height={PREVIEW_H} onClick={onPreviewClick}>
                {(['guide', 'wall', 'window', 'door', 'column'] as const).map((r) => pv.paths[r] && <path key={r} d={pv.paths[r]} className="d3-dxf__line" data-role={r} />)}
                {picked && <path d={`M${pv.X(picked[0])} ${pv.Y(picked[1])}L${pv.X(picked[2])} ${pv.Y(picked[3])}`} className="d3-dxf__picked" />}
              </svg>
            </div>
            <div className="d3-toolbar">
              {picked ? (
                <>
                  <span className="text-sm">เส้นที่แตะยาว {fmtLen(pickedLen, 'cm')}</span>
                  <Field label="ยาวจริง (ซม.)">
                    <Input className="d3-num" inputMode="decimal" value={real} onChange={(e) => setReal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyReal()} />
                  </Field>
                  <Button size="sm" variant="secondary" onClick={applyReal}>ปรับสเกล</Button>
                </>
              ) : (
                <span className="text-xs text-gray-500">ตรวจระยะก่อนใช้: แตะเส้นในภาพที่รู้ขนาดจริง (เช่น ผนังที่วัดแล้ว) แล้วใส่ระยะ</span>
              )}
              {fix !== 1 && <span className="text-xs text-gray-500">ปรับสเกล ×{fix.toFixed(3)}</span>}
            </div>

            <div className="aoo-stack-sm">
              <span className="text-xs text-gray-500">เลเยอร์ในไฟล์ — บอกว่าแต่ละเลเยอร์คืออะไร (จำไว้ใช้ครั้งหน้า)</span>
              <div className="d3-layers">
                {read.layers.map((l) => (
                  <div key={l.name} className="d3-layers__row">
                    <span className="min-w-0 flex-1 truncate text-sm" title={l.name}>
                      <span className="d3-dxf__dot" data-role={roles[l.name]} /> {l.name} <span className="text-xs text-gray-400">{l.count} ชิ้น</span>
                    </span>
                    <div className="d3-layers__role">
                      <SelectMenu size="sm" value={roles[l.name]} onChange={(v) => setRoles((p) => ({ ...p, [l.name]: (v ?? 'guide') as LayerRole }))} options={LAYER_ROLES} ariaLabel={`เลเยอร์ ${l.name}`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="d3-toolbar">
              <Field label="ผนังเส้นเดี่ยวหนา (ซม.)">
                <Input className="d3-num" inputMode="decimal" value={thick} onChange={(e) => setThick(e.target.value)} />
              </Field>
              {hasFloor && (
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <Toggle checked={replace} onChange={setReplace} aria-label="แทนของเดิมในชั้นนี้" />
                  แทนผนัง ห้อง เสา ของเดิมในชั้นนี้
                </label>
              )}
            </div>

            {result && (
              <Alert tone={result.walls.length ? 'success' : 'warning'}>
                ได้ผนัง {result.stats.walls} เส้น · ประตู/หน้าต่าง {result.stats.openings} · เสา {result.stats.columns} · ข้อความ {result.stats.labels}
                {result.stats.slanted > 0 && ` · เส้นเอียง ${result.stats.slanted} (เก็บเป็นเส้นอ้างอิง ยังทำเป็นผนังไม่ได้)`}
                {result.stats.openingsMissed > 0 && ` · ประตู/หน้าต่าง ${result.stats.openingsMissed} ชิ้นหาผนังไม่เจอ (เก็บเป็นเส้นอ้างอิง)`}
                {!result.walls.length && ' — ยังไม่มีผนัง: ตั้งเลเยอร์ที่เป็นผนังให้เป็น "ผนัง"'}
              </Alert>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
