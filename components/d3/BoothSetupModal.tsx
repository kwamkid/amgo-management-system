'use client'

// Amgo 3D — booth setup (owner 3 Jan 2027, spec §6): size, the height the event allows, and which
// sides are open. Applying builds the booth floor + walls (lib/d3/booth.ts) as one undoable change.

import { useState } from 'react'
import { Button, Field, Input, Modal } from '@/components/aoo'
import { BOOTH_LAYOUTS, BOOTH_PRESETS, DEFAULT_BOOTH, boothPosts, type BoothSide, type BoothSpec } from '@/lib/d3/booth'

const SIDE_LABEL: Record<BoothSide, string> = { back: 'หลัง', left: 'ซ้าย', right: 'ขวา', front: 'หน้า (ทางเดิน)' }

export function BoothSetupModal({ open, onClose, initial, hasOther, onApply }: {
  open: boolean
  onClose: () => void
  initial?: BoothSpec
  /** the plan already has walls that are not the booth's (they stay) */
  hasOther: boolean
  onApply: (spec: BoothSpec) => void
}) {
  const [spec, setSpec] = useState<BoothSpec>(initial ?? DEFAULT_BOOTH)
  const set = (p: Partial<BoothSpec>) => setSpec((s) => ({ ...s, ...p }))
  const num = (v: string) => Math.max(0, Number(v) || 0)
  const ok = spec.w >= 1 && spec.d >= 1 && spec.h >= 1 && spec.w <= 60 && spec.d <= 60 && spec.h <= 12
  const layout = BOOTH_LAYOUTS.find((l) => (Object.keys(l.open) as BoothSide[]).every((k) => l.open[k] === spec.open[k]))?.value
  const side = (k: BoothSide) => (
    <button
      type="button"
      className={`d3-boothpick__side d3-boothpick__side--${k}`}
      aria-pressed={spec.open[k]}
      onClick={() => set({ open: { ...spec.open, [k]: !spec.open[k] } })}
    >
      {SIDE_LABEL[k]}
      <span>{spec.open[k] ? 'เปิดโล่ง' : 'มีผนัง'}</span>
    </button>
  )

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth={560}
      title="ตั้งค่าบูธ"
      description="ใส่ขนาดและความสูงตามที่งานกำหนด ระบบวางพื้นบูธและผนังด้านที่ปิดให้ แก้ทีหลังได้"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>ยกเลิก</Button>
          <Button onClick={() => (onApply(spec), onClose())} disabled={!ok}>{initial ? 'สร้างบูธใหม่' : 'สร้างบูธ'}</Button>
        </>
      }
    >
      <div className="aoo-stack">
        <Field label="ขนาดที่ใช้บ่อย" asDiv>
          <div className="aoo-chips">
            {BOOTH_PRESETS.map(([w, d]) => (
              <button key={`${w}x${d}`} type="button" className="aoo-chip" aria-pressed={spec.w === w && spec.d === d} onClick={() => set({ w, d })}>
                {w} × {d} ม.
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="กว้าง (ม.)"><Input type="number" inputMode="decimal" step="0.5" value={String(spec.w)} onChange={(e) => set({ w: num(e.target.value) })} /></Field>
          <Field label="ลึก (ม.)"><Input type="number" inputMode="decimal" step="0.5" value={String(spec.d)} onChange={(e) => set({ d: num(e.target.value) })} /></Field>
          <Field label="สูงสุดที่งานให้ (ม.)"><Input type="number" inputMode="decimal" step="0.1" value={String(spec.h)} onChange={(e) => set({ h: num(e.target.value) })} /></Field>
        </div>
        <Field label="ด้านที่เปิด" asDiv>
          <div className="aoo-stack-sm">
            <div className="aoo-chips">
              {BOOTH_LAYOUTS.map((l) => (
                <button key={l.value} type="button" className="aoo-chip" aria-pressed={layout === l.value} onClick={() => set({ open: l.open })}>
                  {l.label}
                </button>
              ))}
            </div>
            <div className="d3-boothpick">
              {side('back')}
              {side('left')}
              <BoothSketch spec={spec} />
              {side('right')}
              {side('front')}
            </div>
            <p className="text-xs text-gray-500">แตะแต่ละด้านเพื่อสลับ มีผนัง / เปิดโล่ง · เส้นทึบ = ผนัง</p>
          </div>
        </Field>
        {hasOther && <p className="text-xs text-gray-500">ของที่วาดไว้เองอยู่ครบ ระบบแทนที่แค่พื้นและผนังของบูธ</p>}
      </div>
    </Modal>
  )
}

/** top view drawn to scale: floor, panels on the closed sides, posts, the aisle in front */
function BoothSketch({ spec }: { spec: BoothSpec }) {
  const W = 240
  const H = 180
  const top = 40 // room for the size text above the floor
  const pad = 20
  const w = Math.max(spec.w, 0.5)
  const d = Math.max(spec.d, 0.5)
  // one fixed scale up to the biggest preset (9 m), so 3 × 3 really looks half of 6 × 6 (owner 2 Jan 2027)
  const REF = 9
  const k = Math.min((W - pad * 2) / Math.max(REF, w), (H - top - pad) / Math.max(REF, d))
  const x0 = (W - w * k) / 2
  const y0 = top + (H - top - pad - d * k) / 2
  // plan y = 0 is the aisle (front): draw it at the bottom
  const X = (x: number) => x0 + x * k
  const Y = (y: number) => y0 + (d - y) * k
  const line = (key: string, a: [number, number], b: [number, number]) => <line key={key} x1={X(a[0])} y1={Y(a[1])} x2={X(b[0])} y2={Y(b[1])} className="d3-boothpick__panel" />
  return (
    <svg className="d3-boothpick__box" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`บูธ ${spec.w} × ${spec.d} ม.`}>
      <rect x={X(0)} y={Y(d)} width={w * k} height={d * k} className="d3-boothpick__floor" />
      {!spec.open.back && line('b', [0, d], [w, d])}
      {!spec.open.front && line('f', [0, 0], [w, 0])}
      {!spec.open.left && line('l', [0, 0], [0, d])}
      {!spec.open.right && line('r', [w, 0], [w, d])}
      {boothPosts({ ...spec, w, d }).map(([x, y]) => <circle key={`${x}|${y}`} cx={X(x)} cy={Y(y)} r={3} className="d3-boothpick__post" />)}
      <text x={W / 2} y={17} fontSize={15} className="d3-boothpick__size">{spec.w} × {spec.d} ม.</text>
      <text x={W / 2} y={33} fontSize={11} className="d3-boothpick__note">สูงไม่เกิน {spec.h} ม. · พื้นที่ {+(spec.w * spec.d).toFixed(2)} ตร.ม.</text>
      <text x={W / 2} y={H - 5} fontSize={11} className="d3-boothpick__note">ทางเดิน</text>
    </svg>
  )
}
