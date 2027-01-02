'use client'

// Amgo 3D — booth setup (owner 3 Jan 2027, spec §6): size, the height the event allows, and which
// sides are open. Applying builds the booth floor + walls (lib/d3/booth.ts) as one undoable change.

import { useState } from 'react'
import { Button, Field, Input, Modal } from '@/components/aoo'
import { BOOTH_LAYOUTS, BOOTH_PRESETS, DEFAULT_BOOTH, type BoothSide, type BoothSpec } from '@/lib/d3/booth'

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
              <div
                className="d3-boothpick__box"
                data-back={!spec.open.back || undefined}
                data-front={!spec.open.front || undefined}
                data-left={!spec.open.left || undefined}
                data-right={!spec.open.right || undefined}
              >
                {spec.w} × {spec.d} ม.
                <span>สูงไม่เกิน {spec.h} ม.</span>
              </div>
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
