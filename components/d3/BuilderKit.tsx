'use client'

// Amgo 3D — the shared builder chrome (owner 3 Jan 2027): same places, buttons, order, icons and keys
// as the VEX 3D Builder. Standard: /Users/ampstark/Projects/aoo/aoo-techstack/ui/3D-BUILDER.md
//   RailTool  — right rail: icon + short name (icons only on low stages / phones)
//   CatTool   — category row under the header: what you can add (2D tab: the drawing tools)
//   BarTool   — bottom action bar: icon + key cap under it
//   StepBar   — T: move / turn in steps, − ● + per axis (red X · green up · blue Z)
// Looks live in globals.css (.d3-rail*, .d3-bar*, .d3-step*); nothing is styled here.

import { useState, type ReactNode } from 'react'
import { Minus, Move3d, Plus, Rotate3d, X, Check, Plug, Lightbulb, Flashlight, Zap, type LucideIcon } from 'lucide-react'
import type { PowerKind } from '@/lib/d3/types'
import { HelpTooltip, Input } from '@/components/aoo'

/** a button that was clicked keeps the keyboard: Space / Enter would press it again */
const blurAfter = (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
  fn()
  e.currentTarget.blur()
}

const tipText = (label: string, cap?: string) => (cap ? `${label} (${cap})` : label)

export function KeyCap({ children }: { children: ReactNode }) {
  return <kbd className="d3-keycap">{children}</kbd>
}

export function RailTool({ icon: Icon, name, label, cap, on, disabled, onClick }: {
  icon: LucideIcon
  name: string
  label: string
  cap?: string
  on?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <HelpTooltip variant="tooltip" delay={250} triggerStyle={{}} content={tipText(label, cap)}>
      <button type="button" className="d3-railtool" aria-label={label} aria-pressed={on} disabled={disabled} onClick={blurAfter(onClick)}>
        <Icon aria-hidden />
        <span className="d3-railtool__name">{name}</span>
      </button>
    </HelpTooltip>
  )
}

export function CatTool({ icon: Icon, name, tip, on, disabled, onClick }: {
  icon: LucideIcon
  name: string
  tip?: ReactNode
  on?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <HelpTooltip variant="tooltip" delay={250} triggerStyle={{}} content={tip ?? name}>
      <button type="button" className="d3-cattool" aria-label={name} aria-pressed={on} disabled={disabled} onClick={blurAfter(onClick)}>
        <Icon aria-hidden />
        <span>{name}</span>
      </button>
    </HelpTooltip>
  )
}

export function BarTool({ icon: Icon, label, cap, on, disabled, danger, onClick, children }: {
  icon?: LucideIcon
  label: string
  cap?: string
  on?: boolean
  disabled?: boolean
  danger?: boolean
  onClick: () => void
  /** the one wide button (ย้าย / วาง) carries its word */
  children?: ReactNode
}) {
  return (
    <HelpTooltip variant="tooltip" delay={250} triggerStyle={{}} content={tipText(label, cap)}>
      <button
        type="button"
        className={children ? 'd3-bartool d3-bartool--wide' : 'd3-bartool'}
        data-danger={danger || undefined}
        aria-label={label}
        aria-pressed={on}
        disabled={disabled}
        onClick={blurAfter(onClick)}
      >
        <span className="d3-bartool__face">
          {Icon && <Icon aria-hidden />}
          {children}
        </span>
        {cap && <KeyCap>{cap}</KeyCap>}
      </button>
    </HelpTooltip>
  )
}

export type StepAxis = 0 | 1 | 2
const AXES = [
  { tone: 'x', label: 'แกนแดง' },
  { tone: 'y', label: 'แกนเขียว' },
  { tone: 'z', label: 'แกนน้ำเงิน' },
] as const
/** metres: 1 / 5 / 10 / 50 cm */
export const MOVE_STEPS = [0.01, 0.05, 0.1, 0.5]
export const TURN_STEPS = [5, 15, 45, 90]

export function StepBar({ move, step, far, onMode, onStep, onFar, onGo, onTurnBy, onClose }: {
  move: boolean
  /** degrees per press */
  step: number
  /** metres per press */
  far: number
  onMode: (move: boolean) => void
  onStep: (deg: number) => void
  onFar: (m: number) => void
  onGo: (axis: StepAxis, way: 1 | -1) => void
  /** typed angle, around the green (up) axis */
  onTurnBy: (deg: number) => void
  onClose: () => void
}) {
  const [deg, setDeg] = useState('')
  const name = (label: string, way: 1 | -1) =>
    move ? (way > 0 ? `ย้ายไปตาม${label}` : `ย้ายกลับตาม${label}`) : way > 0 ? `หมุนรอบ${label} ไป ${step}°` : `หมุนรอบ${label} กลับ ${step}°`
  const typed = Number(deg)
  return (
    <div className="d3-bar d3-stepbar">
      <div className="d3-stepbar__set" role="group" aria-label="ย้ายหรือหมุน">
        <button type="button" className="aoo-chip" aria-pressed={move} onClick={blurAfter(() => onMode(true))}><Move3d size={16} aria-hidden /> เลื่อนชิ้น</button>
        <button type="button" className="aoo-chip" aria-pressed={!move} onClick={blurAfter(() => onMode(false))}><Rotate3d size={16} aria-hidden /> หมุนชิ้น</button>
      </div>
      <div className="d3-stepbar__set">
        {AXES.map((a, k) => (
          <div key={a.tone} className="d3-stepbar__axis" data-axis={a.tone} role="group" aria-label={a.label}>
            <BarTool icon={Minus} label={name(a.label, -1)} onClick={() => onGo(k as StepAxis, -1)} />
            <i className="d3-stepbar__dot" aria-hidden />
            <BarTool icon={Plus} label={name(a.label, 1)} onClick={() => onGo(k as StepAxis, 1)} />
          </div>
        ))}
      </div>
      {move ? (
        <div className="d3-stepbar__set" role="group" aria-label="ย้ายทีละกี่ซม.">
          <span>ทีละ</span>
          {MOVE_STEPS.map((m) => (
            <button key={m} type="button" className="aoo-chip" aria-pressed={m === far} onClick={blurAfter(() => onFar(m))}>{Math.round(m * 100)}</button>
          ))}
          <span>ซม.</span>
        </div>
      ) : (
        <>
          <div className="d3-stepbar__set" role="group" aria-label="หมุนทีละกี่องศา">
            {TURN_STEPS.map((s) => (
              <button key={s} type="button" className="aoo-chip" aria-pressed={s === step} onClick={blurAfter(() => onStep(s))}>{s}°</button>
            ))}
          </div>
          <form className="d3-stepbar__set" onSubmit={(e) => { e.preventDefault(); if (typed) onTurnBy(typed); setDeg('') }}>
            <Input className="d3-stepbar__deg" inputMode="decimal" aria-label="พิมพ์องศาเอง (หมุนรอบแกนเขียว)" placeholder="องศา" value={deg} onChange={(e) => setDeg(e.target.value.replace(/[^\d.-]/g, ''))} />
            {!!typed && <BarTool icon={Check} label="หมุนเท่านี้" onClick={() => { onTurnBy(typed); setDeg('') }} />}
          </form>
        </>
      )}
      <BarTool icon={X} label="ปิดแถบนี้" cap="Esc" onClick={onClose} />
    </div>
  )
}

/** one icon per power point kind — plan, 3D list and cards use the same */
export const POWER_ICON: Record<PowerKind, LucideIcon> = { socket: Plug, light: Lightbulb, spot: Flashlight, main: Zap }
