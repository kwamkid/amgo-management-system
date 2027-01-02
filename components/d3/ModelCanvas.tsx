'use client'

// Amgo 3D scene (owner 2–3 Jan 2027). Builds the model from plan data + the active variant, as
// close to the owner's prototype (Amgo_3D/prototype/house.html) as the data allows:
// wall panels with door frames + open leaves, window frames + panes + glass, round arches,
// tiled floors, columns, stairs, roofs, fixed parts (counters, rails, gate bars, plants) and
// furniture from the library. Slanted walls turn about their pivot.
// Load with next/dynamic (ssr: false) — three.js needs the browser.
//
// Views: all (roof on) · one floor (roof off, "cut" trims that floor's walls to 1.25 m) · top ·
// walk (eye height; tap a floor to walk there).

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, OrbitControls, TransformControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { PlanData, PlanGraphic, PlanPart, PlanRoof, PlanWall, Rect, VariantData } from '@/lib/d3/types'
import { PART_COLORS, SCENE } from '@/lib/d3/palette'
import { normRect, roofFaces, stairSteps, wallCorners, wallFrame, type P3 } from '@/lib/d3/geom'
import { FurnitureMesh, type FurnitureLook } from '@/components/d3/FurnitureMesh'

/** a placed piece as the canvas needs it */
export interface ScenePiece {
  id: string
  floor: number
  x: number
  y: number
  rotation: number
  /** tip forward / sideways (degrees) and height above the floor (m) — Move / rotate tool */
  rotX?: number
  rotZ?: number
  lift?: number
  color: string | null
  removed: boolean
  look: FurnitureLook
  url: string | null
}

export type ViewMode =
  | { kind: 'all' }
  | { kind: 'floor'; level: number }
  | { kind: 'top' }
  | { kind: 'walk'; level: number; at?: [number, number] }

export type StraightSide = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom' | 'corner'
export type CamCmd = { n: number; op: 'in' | 'out' | 'fit' | 'centre' | 'side'; side?: StraightSide; at?: [number, number, number] }

export type PickKind = 'wall' | 'slab' | 'column' | 'stair' | 'part' | 'roof' | 'graphic'

export interface ModelCanvasProps {
  plan: PlanData
  variant: VariantData
  view: ViewMode
  cut: boolean
  /** knocked-out panels / hidden parts show as red ghosts (so they can be tapped and put back) */
  demolish: boolean
  /** doors / windows whose open state was flipped by a tap (doors start open, windows closed) */
  flipped?: Set<string>
  /** hide the walls, fences and gates round the edge of each floor, to see inside (view only) */
  hideOuter?: boolean
  /** show the model before anything was removed */
  before: boolean
  /** selected thing: `wall:<id>` · `slab:<id>` · `column:<i>` · `stair:<id>` · `part:<id>` · `roof:<id>` */
  selected: string | null
  /** something was tapped (not dragged); null = empty space */
  onPick?: (kind: PickKind | null, id: string | null) => void
  /** walk: step forward (+1) / back (-1), bumped by the page's buttons */
  walkStep?: { n: number; dir: 1 | -1 }
  /** furniture placed in this option */
  pieces?: ScenePiece[]
  /** pieces can be dragged across their floor (edit rights) */
  movePieces?: boolean
  selectedPiece?: string | null
  /** several pieces selected (Shift / ⌘ tap) */
  selectedPieces?: string[]
  /** add = Shift / ⌘ held: join or leave the selection */
  onPickPiece?: (id: string | null, add?: boolean) => void
  /** drag finished: new plan position (metres) */
  onMovePiece?: (id: string, x: number, y: number) => void
  /** arrows on the selected piece: move (3 axes, incl. up) or rotate (3 axes) — owner 3 Jan 2027, like Vex 3D Builder */
  gizmo?: 'move' | 'rotate' | null
  onTransformPiece?: (id: string, t: { x: number; y: number; lift: number; rotation: number; rotX: number; rotZ: number }) => void
  /** signed urls of the graphics (logos, backdrop artwork) by storage path */
  graphicUrls?: Record<string, string>
  /** camera command from the rail / keys (bumped n = run once) */
  camCmd?: CamCmd | null
  /** zoom now, % of the whole-model view (shown in the rail) */
  onZoom?: (pct: number) => void
  /** pieces drawn see-through (B, view only) */
  clearPieces?: string[]
  /** embed / public: slow turn until touched */
  autoRotate?: boolean
  /** what a one-finger / left drag does: turn the model (default) or slide it (hand tool — owner 3 Jan 2027) */
  dragMode?: 'orbit' | 'pan'
  background?: string
  /** filled in by the canvas: screen x (-1 left … 1 right) of a plan point, so "left / right" means what the user sees */
  screenX?: { current: ((x: number, y: number, level: number) => number) | null }
}

const CUT_H = 1.25
const UNIT = new THREE.BoxGeometry(1, 1, 1)
const EDGES = new THREE.EdgesGeometry(UNIT)

/** one material per colour/finish, shared by every mesh */
const matCache = new Map<string, THREE.MeshStandardMaterial>()
function mat(hex: string, o: { opacity?: number; roughness?: number; metalness?: number; side?: THREE.Side } = {}) {
  const key = `${hex}|${o.opacity ?? 1}|${o.roughness ?? 0.9}|${o.metalness ?? 0}|${o.side ?? 0}`
  let m = matCache.get(key)
  if (!m) {
    const op = o.opacity ?? 1
    m = new THREE.MeshStandardMaterial({ color: hex, roughness: o.roughness ?? 0.9, metalness: o.metalness ?? 0, transparent: op < 1, opacity: op, depthWrite: op >= 1, side: o.side ?? THREE.FrontSide })
    matCache.set(key, m)
  }
  return m
}
const partMat = (p: Pick<PlanPart, 'mat' | 'color'>, wallColor: string) => {
  const key = p.mat ?? 'wall'
  const hex = p.color ?? (key === 'wall' ? wallColor : PART_COLORS[key] ?? PART_COLORS.wall)
  if (key === 'glass') return mat(hex, { opacity: 0.35, roughness: 0.1 })
  if (key === 'metal' || key === 'gold') return mat(hex, { metalness: key === 'metal' ? 0.7 : 0.4, roughness: key === 'metal' ? 0.35 : 0.5 })
  if (key === 'frame' || key === 'door') return mat(hex, { roughness: 0.6 })
  if (key === 'top') return mat(hex, { roughness: 0.5 })
  if (key === 'wet') return mat(hex, { roughness: 0.3 })
  return mat(hex)
}

/** tile texture (white tile, grout line), one canvas shared */
let tileCanvas: HTMLCanvasElement | null = null
function tileTexture(w: number, d: number, size: number) {
  if (!tileCanvas) {
    tileCanvas = document.createElement('canvas')
    tileCanvas.width = tileCanvas.height = 128
    const g = tileCanvas.getContext('2d')!
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 128, 128)
    g.strokeStyle = '#a79f95'
    g.lineWidth = 4
    g.strokeRect(0, 0, 128, 128)
  }
  const t = new THREE.CanvasTexture(tileCanvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(w / size, d / size)
  t.anisotropy = 8
  return t
}

interface Frame {
  cx: number
  cy: number
  w: number
  d: number
  top: number
}

function frameOf(plan: PlanData): Frame {
  const rects = [...plan.slabs.map((s) => s.rect), ...plan.walls.map((w) => w.rect)]
  if (!rects.length) return { cx: 0, cy: 0, w: 6, d: 6, top: 3 }
  const x0 = Math.min(...rects.map((r) => Math.min(r[0], r[2])))
  const x1 = Math.max(...rects.map((r) => Math.max(r[0], r[2])))
  const y0 = Math.min(...rects.map((r) => Math.min(r[1], r[3])))
  const y1 = Math.max(...rects.map((r) => Math.max(r[1], r[3])))
  const roofTop = Math.max(0, ...(plan.roofs ?? []).flatMap((r) => roofFaces(r).faces.flat().map((p) => p[2])))
  const top = Math.max(roofTop, ...plan.floors.map((f) => f.elevation + f.height))
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, d: y1 - y0, top }
}

/** plan rectangle + height range → box position/scale in scene space (z = toward the viewer at the front) */
function boxOf(f: Frame, r: Rect, b: number, t: number) {
  const w = Math.max(Math.abs(r[2] - r[0]), 0.001)
  const d = Math.max(Math.abs(r[3] - r[1]), 0.001)
  return {
    position: [(r[0] + r[2]) / 2 - f.cx, (b + t) / 2, f.cy - (r[1] + r[3]) / 2] as [number, number, number],
    scale: [w, Math.max(t - b, 0.001), d] as [number, number, number],
  }
}

function Box({ f, r, b, t, material, clip = Infinity, onClick, castShadow = true }: {
  f: Frame
  r: Rect
  b: number
  t: number
  material: THREE.Material
  clip?: number
  onClick?: (e: ThreeEvent<MouseEvent>) => void
  castShadow?: boolean
}) {
  const top = Math.min(t, clip)
  if (top <= b + 0.001) return null
  const { position, scale } = boxOf(f, r, b, top)
  return <mesh geometry={UNIT} material={material} position={position} scale={scale} castShadow={castShadow} receiveShadow onClick={onClick} />
}

function Outline({ position, scale }: { position: [number, number, number]; scale: [number, number, number] }) {
  return (
    <lineSegments geometry={EDGES} position={position} scale={scale.map((s) => s + 0.03) as [number, number, number]} renderOrder={8}>
      <lineBasicMaterial color={SCENE.highlight} depthTest={false} />
    </lineSegments>
  )
}

/** box in a wall's own frame: u along (−len/2 … len/2), z across, y up */
function LBox({ u0, u1, b, t, z0, z1, material, clip = Infinity, cast = true }: {
  u0: number
  u1: number
  b: number
  t: number
  z0: number
  z1: number
  material: THREE.Material
  clip?: number
  cast?: boolean
}) {
  const top = Math.min(t, clip)
  if (top <= b + 0.001 || u1 - u0 < 0.001) return null
  return (
    <mesh geometry={UNIT} material={material} position={[(u0 + u1) / 2, (b + top) / 2, (z0 + z1) / 2]} scale={[u1 - u0, top - b, Math.max(z1 - z0, 0.001)]} castShadow={cast} receiveShadow />
  )
}

/** wall with a round-topped hole from `spring` up to the panel top (the prototype's arch) */
function archGeometry(w: number, r: number, rise: number, depth: number) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2, 0)
  s.lineTo(-r, 0)
  s.absarc(0, 0, r, Math.PI, 0, true)
  s.lineTo(w / 2, 0)
  s.lineTo(w / 2, rise)
  s.lineTo(-w / 2, rise)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 28 })
  g.translate(0, 0, -depth / 2)
  return g
}

/** one wall panel, built in its own frame so slanted walls simply turn */
/**
 * walls, fences and gates that run along the edge of their floor (within 40 cm of the floor's
 * outline, lying along that edge) — hidden by "ซ่อนผนังรอบนอก" to look inside. Found from position,
 * not names, so it works for any plan.
 */
function outerIds(plan: PlanData): Set<string> {
  const out = new Set<string>()
  const tol = 0.4
  const levels = new Set(plan.walls.map((w) => w.floor))
  for (const lv of levels) {
    const items: { id: string; r: Rect }[] = [
      ...plan.walls.filter((w) => w.floor === lv).map((w) => {
        const pts = wallCorners(w)
        return { id: w.id, r: [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))] as Rect }
      }),
      ...(plan.parts ?? []).filter((p) => p.floor === lv && p.kind !== 'ghostbox' && p.kind !== 'plant').map((p) => ({ id: p.id, r: normRect(p.rect) })),
    ]
    if (!items.length) continue
    const b: Rect = [Math.min(...items.map((i) => i.r[0])), Math.min(...items.map((i) => i.r[1])), Math.max(...items.map((i) => i.r[2])), Math.max(...items.map((i) => i.r[3]))]
    for (const { id, r } of items) {
      const alongX = r[2] - r[0] >= r[3] - r[1]
      const edge = alongX ? r[1] <= b[1] + tol || r[3] >= b[3] - tol : r[0] <= b[0] + tol || r[2] >= b[2] - tol
      if (edge) out.add(id)
    }
  }
  return out
}

/** a group that turns about y toward `angle`, eased (doors / window sashes opening) */
function Hinge({ angle, position, children }: { angle: number; position: [number, number, number]; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const { invalidate } = useThree()
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const d = angle - g.rotation.y
    if (Math.abs(d) < 0.002) {
      if (g.rotation.y !== angle) g.rotation.y = angle
      return
    }
    g.rotation.y += d * Math.min(1, dt * 7)
    invalidate()
  })
  useEffect(() => invalidate(), [angle, invalidate])
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  )
}

function WallPanel({ w, f, base, clip, color, state, selected, open = false, onClick }: {
  open?: boolean
  w: PlanWall
  f: Frame
  base: number
  clip: number
  color: string
  state: 'normal' | 'removed' | 'ghost'
  selected: boolean
  onClick?: (e: ThreeEvent<MouseEvent>) => void
}) {
  const fr = wallFrame(w)
  const L = fr.len
  const T = fr.thick
  const h = w.height
  const a = -L / 2
  const bEnd = L / 2
  const z0 = -T / 2
  const z1 = T / 2
  const FR = 0.13 // frame depth
  const wallM = mat(color)
  const frameM = mat(SCENE.frame, { roughness: 0.6 })
  const glassM = mat(SCENE.glass, { opacity: 0.35, roughness: 0.1 })
  const doorM = mat(SCENE.door, { roughness: 0.6 })
  const cutting = clip < h

  const arch = useMemo(() => {
    const round = w.type === 'arch' || (w.archTop && (w.type === 'window' || w.type === 'door'))
    if (!round) return null
    const head = w.head ?? (w.type === 'arch' ? 2.3 : 2.1)
    const r = Math.max(0.05, L / 2 - 0.06)
    const spring = head - r
    if (spring >= h) return null
    return { spring, r, geo: archGeometry(L, r, h - spring, T) }
  }, [w.type, w.archTop, w.head, L, T, h])

  if (state === 'removed') return null
  const place = { position: [fr.c[0] - f.cx, base, f.cy - fr.c[1]] as [number, number, number], rotation: [0, fr.angle, 0] as [number, number, number] }
  if (state === 'ghost') {
    return (
      <group {...place} onClick={onClick}>
        <LBox u0={a} u1={bEnd} b={0} t={Math.min(h, clip)} z0={z0} z1={z1} material={mat(SCENE.removed, { opacity: 0.2 })} cast={false} />
        <LBox u0={a} u1={bEnd} b={0} t={0.02} z0={z0} z1={z1} material={mat(SCENE.removed)} cast={false} />
      </group>
    )
  }

  const parts: React.ReactNode[] = []
  const add = (k: string, u0: number, u1: number, b: number, t: number, m: THREE.Material, zz: [number, number] = [z0, z1], cast = true) =>
    parts.push(<LBox key={k} u0={u0} u1={u1} b={b} t={t} z0={zz[0]} z1={zz[1]} material={m} clip={clip} cast={cast} />)
  const fz: [number, number] = [-FR / 2, FR / 2]

  if (w.type === 'wall') add('w', a, bEnd, 0, h, wallM)
  else {
    const sill = w.type === 'window' ? (w.sill ?? 0.95) : 0
    const head = w.head ?? (w.type === 'window' ? 2.05 : w.type === 'arch' ? 2.3 : 2.1)
    if (sill > 0) add('sill', a, bEnd, 0, sill, wallM)
    if (arch) {
      // side piers up to the spring; the arch piece itself is hidden when the walls are cut
      add('pa', a, a + 0.06, sill, arch.spring, wallM)
      add('pb', bEnd - 0.06, bEnd, sill, arch.spring, wallM)
      if (!cutting) parts.push(<mesh key="arch" geometry={arch.geo} material={wallM} position={[0, arch.spring, 0]} castShadow receiveShadow />)
    } else if (head < h) add('head', a, bEnd, head, h, wallM)
    // round-topped windows/doors: the frame stops where the curve starts
    const top = w.archTop && w.type !== 'arch' ? head - L / 2 : head
    if (w.type === 'window') {
      const n = Math.max(1, w.panes ?? 1)
      for (let i = 0; i <= n; i++) {
        const p = a + (L * i) / n
        add(`m${i}`, Math.max(a, p - 0.025), Math.min(bEnd, p + 0.025), sill, top, frameM, fz)
      }
      add('fb', a, bEnd, sill, sill + 0.05, frameM, fz)
      add('ft', a, bEnd, top - 0.05, top, frameM, fz)
      // each pane is a sash hinged on its outer side (pairs open like French casements), opening outward
      const out = (w.swing ?? 1) * (fr.alongY ? -1 : 1) // the side away from the door swing
      for (let i = 0; i < n; i++) {
        const p0 = a + (L * i) / n + 0.025
        const p1 = a + (L * (i + 1)) / n - 0.025
        const leftHinge = n === 1 ? w.hinge !== 'b' : i % 2 === 0
        const wd = p1 - p0
        const dir = leftHinge ? 1 : -1 // sash runs from the hinge toward +u or −u
        const ang = open ? (leftHinge ? -1 : 1) * out * (Math.PI * 0.45) : 0
        parts.push(
          <Hinge key={`sash${i}`} angle={ang} position={[leftHinge ? p0 : p1, 0, 0]}>
            <LBox u0={dir > 0 ? 0 : -wd} u1={dir > 0 ? wd : 0} b={sill + 0.05} t={top - 0.05} z0={-0.01} z1={0.01} material={glassM} clip={clip} cast={false} />
            <LBox u0={dir > 0 ? 0 : -0.03} u1={dir > 0 ? 0.03 : 0} b={sill + 0.05} t={top - 0.05} z0={-0.02} z1={0.02} material={frameM} clip={clip} />
            <LBox u0={dir > 0 ? wd - 0.03 : -wd} u1={dir > 0 ? wd : -wd + 0.03} b={sill + 0.05} t={top - 0.05} z0={-0.02} z1={0.02} material={frameM} clip={clip} />
          </Hinge>
        )
      }
    }
    if (w.type === 'door') {
      add('ja', a, a + 0.05, 0, top, frameM, fz)
      add('jb', bEnd - 0.05, bEnd, 0, top, frameM, fz)
      if (!arch) add('jh', a, bEnd, top - 0.05, top, frameM, fz)
      // leaf hinged at one end; open = swung 90° to the swing side, closed = in the opening
      const hingeA = w.hinge !== 'b'
      const hg = hingeA ? a + 0.05 : bEnd - 0.05
      const leaf = Math.max(0.1, L - 0.1)
      // + across in plan: x-walls → local −z; y-walls (turned 90°) → local +z
      const s = (w.swing ?? 1) * (fr.alongY ? 1 : -1)
      const ang = open ? (hingeA ? -1 : 1) * s * (Math.PI / 2) : 0
      parts.push(
        <Hinge key="leaf" angle={ang} position={[hg, 0, 0]}>
          <LBox u0={hingeA ? 0 : -leaf} u1={hingeA ? leaf : 0} b={0} t={top - 0.05} z0={-0.02} z1={0.02} material={doorM} clip={clip} />
        </Hinge>
      )
    }
  }
  return (
    <group {...place} onClick={onClick}>
      {parts}
      {selected && <Outline position={[0, Math.min(h, clip) / 2, 0]} scale={[L, Math.min(h, clip), T]} />}
    </group>
  )
}

/** faces → one mesh (fan triangles per face) */
function faceGeometry(faces: P3[][], f: Frame) {
  const pos: number[] = []
  for (const face of faces) {
    for (let i = 1; i < face.length - 1; i++) {
      for (const p of [face[0], face[i], face[i + 1]]) pos.push(p[0] - f.cx, p[2], f.cy - p[1])
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

function Roof({ roof, f, wallColor, selected, onClick }: { roof: PlanRoof; f: Frame; wallColor: string; selected: boolean; onClick?: (e: ThreeEvent<MouseEvent>) => void }) {
  const geo = useMemo(() => {
    const { faces, fill } = roofFaces(roof)
    return { faces: faceGeometry(faces, f), fill: faceGeometry(fill, f) }
  }, [roof, f])
  const m = mat(selected ? SCENE.highlight : (roof.color ?? SCENE.roof), { side: THREE.DoubleSide })
  return (
    <group onClick={onClick}>
      <mesh geometry={geo.faces} material={m} castShadow receiveShadow />
      <mesh geometry={geo.fill} material={mat(wallColor, { side: THREE.DoubleSide })} castShadow receiveShadow />
    </group>
  )
}

const BALUSTER = new THREE.LatheGeometry(
  [[0.05, 0], [0.06, 0.05], [0.035, 0.14], [0.065, 0.3], [0.03, 0.48], [0.05, 0.62], [0.06, 0.66]].map(([x, y]) => new THREE.Vector2(x, y)),
  12
)
const LEAF = new THREE.IcosahedronGeometry(1, 1)

function Part({ p, f, base, wallColor, clip, onClick }: { p: PlanPart; f: Frame; base: number; wallColor: string; clip: number; onClick?: (e: ThreeEvent<MouseEvent>) => void }) {
  const r = normRect(p.rect)
  const w = r[2] - r[0]
  const d = r[3] - r[1]
  const m = partMat(p, wallColor)
  if (p.kind === 'box') return <Box f={f} r={r} b={base + p.b} t={base + p.t} clip={base + clip} material={m} onClick={onClick} castShadow={p.mat !== 'glass'} />
  if (p.kind === 'ghostbox') {
    const { position, scale } = boxOf(f, r, base + p.b, base + p.t)
    return (
      <group onClick={onClick}>
        {/* see-through: taps go to what is behind it (prototype) */}
        <mesh geometry={UNIT} material={mat('#ffffff', { opacity: 0.3 })} position={position} scale={scale} raycast={() => null} />
        <lineSegments geometry={EDGES} position={position} scale={scale} raycast={() => null}>
          <lineBasicMaterial color="#8f877e" />
        </lineSegments>
      </group>
    )
  }
  const alongX = w >= d
  const len = alongX ? w : d
  const step = p.step ?? 0.13
  const n = Math.max(1, Math.floor(len / step + 1e-6))
  const at = (i: number) => (alongX ? [r[0] + Math.min(len, i * step), (r[1] + r[3]) / 2] : [(r[0] + r[2]) / 2, r[1] + Math.min(len, i * step)])
  if (p.kind === 'bars') {
    const th = Math.max(0.008, Math.min(w, d))
    return (
      <group onClick={onClick}>
        {Array.from({ length: n + 1 }, (_, i) => {
          const [x, y] = at(i)
          return <Box key={i} f={f} r={[x - th / 2, y - th / 2, x + th / 2, y + th / 2]} b={base + p.b} t={base + p.t} clip={base + clip} material={m} />
        })}
      </group>
    )
  }
  if (p.kind === 'balusters') {
    const k = (p.t - p.b) / 0.66
    return (
      <group onClick={onClick}>
        {Array.from({ length: n }, (_, i) => {
          const [x, y] = at(i + 0.5)
          return <mesh key={i} geometry={BALUSTER} material={m} position={[x - f.cx, base + p.b, f.cy - y]} scale={[1, k, 1]} castShadow />
        })}
      </group>
    )
  }
  // plant: a row of round shrubs on a long planter, a small tree otherwise
  const leaf = mat(p.color ?? PART_COLORS.leaf)
  if (len > 2.5 * Math.min(w, d)) {
    const rad = Math.min(w, d) / 2
    const cnt = Math.max(1, Math.round(len / (rad * 1.3)))
    return (
      <group onClick={onClick}>
        {Array.from({ length: cnt }, (_, i) => {
          const u = (i + 0.5) / cnt
          const x = alongX ? r[0] + w * u : (r[0] + r[2]) / 2
          const y = alongX ? (r[1] + r[3]) / 2 : r[1] + d * u
          return <mesh key={i} geometry={LEAF} material={leaf} position={[x - f.cx, base + p.b + rad * (0.9 + 0.2 * (i % 3)), f.cy - y]} scale={rad} castShadow />
        })}
      </group>
    )
  }
  const rad = Math.min(w, d) / 2
  const cnt = Math.max(3, Math.round((p.t - p.b) / 0.16))
  const cx = (r[0] + r[2]) / 2
  const cy = (r[1] + r[3]) / 2
  return (
    <group onClick={onClick}>
      {Array.from({ length: cnt }, (_, i) => (
        <mesh
          key={i}
          geometry={LEAF}
          material={leaf}
          position={[cx + Math.sin(i * 2.1) * rad * 0.8 - f.cx, base + p.b + rad + (i * (p.t - p.b - 2 * rad)) / Math.max(1, cnt - 1), f.cy - (cy + Math.cos(i * 2.1) * rad * 0.8)]}
          scale={rad * (1 - 0.04 * i)}
          castShadow
        />
      ))}
    </group>
  )
}

function Model(props: ModelCanvasProps & { f: Frame; onWalkTo: (x: number, y: number, level: number) => void }) {
  const { plan, variant, view, cut, demolish, before, selected, onPick, f, onWalkTo, flipped, hideOuter } = props
  const removed = useMemo(() => new Set(variant.removed), [variant.removed])
  const outer = useMemo(() => (hideOuter ? outerIds(plan) : null), [hideOuter, plan])
  const elev = useMemo(() => new Map(plan.floors.map((fl) => [fl.level, fl.elevation])), [plan.floors])
  const baseOf = (level: number) => elev.get(level) ?? (level - 1) * 3
  const heightOf = (level: number) => plan.floors.find((x) => x.level === level)?.height ?? 3
  const lowest = plan.floors[0]?.level ?? 1

  const visible = (level: number) => (view.kind === 'floor' ? level <= view.level : view.kind === 'top' ? level === lowest : true)
  const cutLevel = cut && view.kind === 'floor' ? view.level : cut && view.kind === 'top' ? lowest : null
  const clipOf = (level: number) => (cutLevel === level ? CUT_H : Infinity)
  const roofOn = view.kind === 'all' || view.kind === 'walk'

  const tap = (kind: PickKind, id: string) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return // a drag, not a tap
    onPick?.(kind, id)
  }
  const tapSlab = (id: string, level: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return
    if (view.kind === 'walk') return onWalkTo(e.point.x + f.cx, f.cy - e.point.z, level)
    onPick?.('slab', id)
  }

  return (
    <group>
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]} receiveShadow onClick={(e) => e.delta <= 6 && onPick?.(null, null)}>
        <planeGeometry args={[Math.max(f.w, f.d) * 4 + 30, Math.max(f.w, f.d) * 4 + 30]} />
        <meshStandardMaterial color={SCENE.ground} roughness={1} />
      </mesh>

      {plan.slabs.filter((s) => visible(s.floor)).map((s) => {
        const b = baseOf(s.floor)
        const color = variant.colors[s.id] ?? s.color ?? variant.floorColor
        const sel = selected === `slab:${s.id}`
        if (s.tile) return <TiledFloor key={s.id} f={f} r={normRect(s.rect)} y={b + 0.006} size={s.tile} color={sel ? '#f3c9b8' : color} onClick={tapSlab(s.id, s.floor)} />
        return <Box key={s.id} f={f} r={s.rect} b={b - 0.15} t={b} material={mat(sel ? '#f3c9b8' : color)} onClick={tapSlab(s.id, s.floor)} castShadow={false} />
      })}

      {plan.walls.filter((w) => visible(w.floor) && !outer?.has(w.id)).map((w) => {
        const isRemoved = removed.has(w.id) && !before
        const sel = selected === `wall:${w.id}`
        const state = isRemoved ? (demolish || sel ? 'ghost' : 'removed') : 'normal'
        return (
          <WallPanel
            key={w.id}
            w={w}
            f={f}
            base={baseOf(w.floor)}
            clip={clipOf(w.floor)}
            color={variant.colors[w.id] ?? variant.wallColor}
            state={state}
            selected={sel}
            open={(w.type === 'door') !== !!flipped?.has(w.id)}
            onClick={tap('wall', w.id)}
          />
        )
      })}

      {(variant.graphics ?? []).filter((g) => g.on === 'wall').map((g) => {
        const w = plan.walls.find((x) => x.id === g.target)
        if (!w || !visible(w.floor) || outer?.has(w.id) || (removed.has(w.id) && !before)) return null
        const fr = wallFrame(w)
        return (
          <group key={g.id} position={[fr.c[0] - f.cx, baseOf(w.floor), f.cy - fr.c[1]]} rotation={[0, fr.angle, 0]}>
            <GraphicPlane g={g} url={props.graphicUrls?.[g.path]} z={fr.thick / 2} selected={selected === `graphic:${g.id}`} onClick={tap('graphic', g.id)} />
          </group>
        )
      })}

      {/* booth power: lights hang under the top, sockets / the event's feed sit low (markers only, no light cast) */}
      {(plan.power ?? []).map((pw) => {
        if (!visible(pw.floor)) return null
        const base = baseOf(pw.floor)
        const high = pw.kind === 'light' || pw.kind === 'spot'
        const y = base + (high ? Math.min(heightOf(pw.floor), clipOf(pw.floor)) - 0.12 : 0.3)
        return (
          <mesh key={pw.id} position={[pw.x - f.cx, y, f.cy - pw.y]}>
            {high ? <sphereGeometry args={[pw.kind === 'spot' ? 0.07 : 0.09, 16, 12]} /> : <boxGeometry args={[0.1, 0.1, 0.1]} />}
            <meshBasicMaterial color={pw.kind === 'main' ? SCENE.powerMain : SCENE.power} toneMapped={false} />
          </mesh>
        )
      })}

      {plan.columns.map((c, i) => {
        if (!visible(c.floor)) return null
        const base = baseOf(c.floor)
        const h = Math.min(c.height ?? heightOf(c.floor), clipOf(c.floor))
        const s = c.size / 2
        const r: Rect = [c.x - s, c.y - s, c.x + s, c.y + s]
        const sel = selected === `column:${i}`
        return (
          <group key={i}>
            <Box f={f} r={r} b={base} t={base + h} material={mat(SCENE.column)} onClick={tap('column', String(i))} />
            {sel && <Outline {...boxOf(f, r, base, base + h)} />}
          </group>
        )
      })}

      {(plan.stairs ?? []).filter((s) => visible(s.floor)).map((s) => {
        const base = baseOf(s.floor)
        const sel = selected === `stair:${s.id}`
        return (
          <group key={s.id} onClick={tap('stair', s.id)}>
            {stairSteps(s).map((st, i) => (
              <Box key={i} f={f} r={st.rect} b={base + st.b} t={base + st.t} clip={base + clipOf(s.floor)} material={mat(sel ? '#f3c9b8' : PART_COLORS.stair)} />
            ))}
          </group>
        )
      })}

      {(plan.parts ?? []).filter((p) => visible(p.floor) && !outer?.has(p.id) && (p.kind !== 'ghostbox' || roofOn)).map((p) => {
        const sel = selected === `part:${p.id}`
        const base = baseOf(p.floor)
        if (removed.has(p.id) && !before) {
          // taken out: nothing, or a red ghost while demolishing / selected
          if (!demolish && !sel) return null
          return <Box key={p.id} f={f} r={p.rect} b={base + p.b} t={base + p.t} material={mat(SCENE.removed, { opacity: 0.2 })} onClick={tap('part', p.id)} castShadow={false} />
        }
        return (
          <group key={p.id}>
            <Part p={p} f={f} base={base} wallColor={variant.wallColor} clip={clipOf(p.floor)} onClick={tap('part', p.id)} />
            {sel && <Outline {...boxOf(f, p.rect, base + p.b, base + Math.min(p.t, clipOf(p.floor)))} />}
          </group>
        )
      })}

      {roofOn && (plan.roofs ?? []).map((r) => <Roof key={r.id} roof={variant.colors[r.id] ? { ...r, color: variant.colors[r.id] } : r} f={f} wallColor={variant.wallColor} selected={selected === `roof:${r.id}`} onClick={tap('roof', r.id)} />)}

      <Pieces {...props} baseOf={baseOf} visible={visible} />

      {view.kind === 'floor' &&
        plan.labels?.filter((l) => l.floor === view.level).map((l, i) => (
          <Html key={i} position={[l.x - f.cx, baseOf(l.floor) + 0.05, f.cy - l.y]} center zIndexRange={[1, 0]}>
            <span className="d3-label">{l.text}</span>
          </Html>
        ))}
    </group>
  )
}

/** a picture on a wall face or a piece: local frame = x along the face, z out of it (side), y up */
function GraphicPlane({ g, url, z, selected, onClick }: { g: PlanGraphic; url?: string; z: number; selected: boolean; onClick?: (e: ThreeEvent<MouseEvent>) => void }) {
  const invalidate = useThree((st) => st.invalidate)
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    if (!url) return
    let live = true
    let made: THREE.Texture | null = null
    new THREE.TextureLoader().load(url, (t) => {
      if (!live) return t.dispose()
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 4
      made = t
      setTex(t)
      invalidate()
    })
    return () => {
      live = false
      made?.dispose()
    }
  }, [url, invalidate])
  const h = g.w * g.aspect
  const off = z + 0.004
  return (
    <group position={[g.u, g.v, g.side * off]} rotation={[0, g.side > 0 ? 0 : Math.PI, 0]}>
      <mesh onClick={onClick}>
        <planeGeometry args={[g.w, h]} />
        {/* one material, remounted by key: swapping two material elements left the default white one attached */}
        <meshBasicMaterial key={tex?.uuid ?? 'wait'} map={tex} color={tex ? '#ffffff' : SCENE.removed} transparent opacity={tex ? 1 : 0.15} toneMapped={false} />
      </mesh>
      {selected && (
        <lineSegments geometry={EDGES} scale={[g.w + 0.02, h + 0.02, 0.001]} renderOrder={9}>
          <lineBasicMaterial color={SCENE.highlight} depthTest={false} />
        </lineSegments>
      )}
    </group>
  )
}

function TiledFloor({ f, r, y, size, color, onClick }: { f: Frame; r: Rect; y: number; size: number; color: string; onClick?: (e: ThreeEvent<MouseEvent>) => void }) {
  const w = Math.max(r[2] - r[0], 0.01)
  const d = Math.max(r[3] - r[1], 0.01)
  const tex = useMemo(() => tileTexture(w, d, size), [w, d, size])
  useEffect(() => () => tex.dispose(), [tex])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(r[0] + r[2]) / 2 - f.cx, y, f.cy - (r[1] + r[3]) / 2]} receiveShadow onClick={onClick}>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color={color} map={tex} roughness={0.55} />
    </mesh>
  )
}

/** placed furniture; editable pieces are dragged across their floor (orbit paused meanwhile) */
function Pieces({ pieces, clearPieces, variant, graphicUrls, selected, onPick, movePieces, selectedPiece, selectedPieces, onPickPiece, onMovePiece, gizmo, onTransformPiece, f, baseOf, visible, before, demolish }: ModelCanvasProps & {
  f: Frame
  baseOf: (level: number) => number
  visible: (level: number) => boolean
}) {
  const { gl, camera, get, invalidate } = useThree()
  const [live, setLive] = useState<{ id: string; x: number; y: number } | null>(null)
  const drag = useRef<{ id: string; elev: number; dx: number; dy: number; moved: boolean } | null>(null)
  const [target, setTarget] = useState<THREE.Group | null>(null)
  const deg = (r: number) => Math.round((THREE.MathUtils.radToDeg(r) + 360) % 360 * 10) / 10
  // tilt stays signed (−180…180) so "เอียง −10°" reads right
  const tilt = (r: number) => Math.round(THREE.MathUtils.radToDeg(r) * 10) / 10

  const planAt = (clientX: number, clientY: number, elev: number) => {
    const r = gl.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
    const ray = new THREE.Raycaster()
    ray.setFromCamera(ndc, camera)
    const hit = new THREE.Vector3()
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -elev), hit)) return null
    return { x: hit.x + f.cx, y: f.cy - hit.z }
  }

  useEffect(() => {
    const el = gl.domElement
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d) return
      const p = planAt(e.clientX, e.clientY, d.elev)
      if (!p) return
      d.moved = true
      const snap = (n: number) => Math.round(n * 20) / 20 // 5 cm
      setLive({ id: d.id, x: snap(p.x - d.dx), y: snap(p.y - d.dy) })
      invalidate()
    }
    const up = () => {
      const d = drag.current
      drag.current = null
      const controls = get().controls as OrbitControlsImpl | null
      if (controls) controls.enabled = true
      setLive((l) => {
        if (d?.moved && l) onMovePiece?.(l.id, l.x, l.y)
        return null
      })
    }
    el.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      el.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    // planAt reads camera/frame at call time
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera, f, onMovePiece, get, invalidate])

  return (
    <>
      {(pieces ?? [])
        .filter((p) => visible(p.floor) && (!p.removed || before || demolish || selectedPiece === p.id))
        .map((p) => {
          const elev = baseOf(p.floor)
          const pos = live?.id === p.id ? live : p
          const ghost = p.removed && !before
          return (
            <group
              key={p.id}
              ref={selectedPiece === p.id ? setTarget : undefined}
              position={[pos.x - f.cx, elev + (p.lift ?? 0), f.cy - pos.y]}
              rotation={new THREE.Euler(THREE.MathUtils.degToRad(p.rotX ?? 0), THREE.MathUtils.degToRad(p.rotation), THREE.MathUtils.degToRad(p.rotZ ?? 0), 'YXZ')}
              onPointerDown={(e) => {
                if (!onPickPiece) return
                e.stopPropagation()
                const add = e.nativeEvent.shiftKey || e.nativeEvent.metaKey || e.nativeEvent.ctrlKey
                onPickPiece(p.id, add)
                // the Move / rotate handles own the drag of the selected piece
                if (add || ghost || !movePieces || (gizmo && selectedPiece === p.id)) return
                const at = planAt(e.nativeEvent.clientX, e.nativeEvent.clientY, elev)
                drag.current = { id: p.id, elev, dx: at ? at.x - p.x : 0, dy: at ? at.y - p.y : 0, moved: false }
                const controls = get().controls as OrbitControlsImpl | null
                if (controls) controls.enabled = false
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {ghost ? (
                <mesh position={[0, (p.look.heightCm ?? 50) / 200, 0]}>
                  <boxGeometry args={[(p.look.widthCm ?? 50) / 100, (p.look.heightCm ?? 50) / 100, (p.look.depthCm ?? 50) / 100]} />
                  <meshStandardMaterial color={SCENE.removed} transparent opacity={0.2} depthWrite={false} />
                </mesh>
              ) : (
                <FurnitureMesh look={p.look} url={p.url} color={p.color} clear={!!clearPieces?.includes(p.id)} selected={selectedPiece === p.id || !!selectedPieces?.includes(p.id)} />
              )}
              {!ghost &&
                (variant.graphics ?? []).filter((g) => g.on === 'piece' && g.target === p.id).map((g) => (
                  <GraphicPlane
                    key={g.id}
                    g={g}
                    url={graphicUrls?.[g.path]}
                    z={(p.look.depthCm ?? 50) / 200}
                    selected={selected === `graphic:${g.id}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (e.delta <= 6) onPick?.('graphic', g.id)
                    }}
                  />
                ))}
            </group>
          )
        })}
      {gizmo && target && selectedPiece && movePieces && (
        <TransformControls
          object={target}
          mode={gizmo === 'move' ? 'translate' : 'rotate'}
          size={0.8}
          translationSnap={0.05}
          rotationSnap={Math.PI / 24}
          onObjectChange={() => invalidate()}
          onMouseUp={() => {
            const p = (pieces ?? []).find((x) => x.id === selectedPiece)
            if (!p) return
            const r = new THREE.Euler().setFromQuaternion(target.quaternion, 'YXZ')
            const elev = baseOf(p.floor)
            onTransformPiece?.(p.id, {
              x: Math.round((target.position.x + f.cx) * 1000) / 1000,
              y: Math.round((f.cy - target.position.z) * 1000) / 1000,
              lift: Math.max(0, Math.round((target.position.y - elev) * 1000) / 1000),
              rotation: deg(r.y),
              rotX: tilt(r.x),
              rotZ: tilt(r.z),
            })
          }}
        />
      )}
    </>
  )
}

/** moves the camera when the view changes; walk = eye height, look around by dragging */
function CameraRig({ view, f, plan, walkStep, walkTo, autoRotate }: {
  view: ViewMode
  f: Frame
  plan: PlanData
  walkStep?: { n: number; dir: 1 | -1 }
  walkTo: { x: number; y: number; level: number; n: number } | null
  autoRotate?: boolean
}) {
  const { camera, invalidate, size, get } = useThree()
  // read controls inside effects (they are three.js objects we configure, not React state)
  const ready = useThree((s) => !!s.controls)

  useEffect(() => {
    const controls = get().controls as OrbitControlsImpl | null
    if (!controls) return
    const cam = get().camera as THREE.PerspectiveCamera
    const span = Math.max(f.w, f.d, 4)
    const narrow = size.width < size.height ? 1.35 : 1
    controls.autoRotate = !!autoRotate && view.kind !== 'walk'
    controls.autoRotateSpeed = 0.6
    if (view.kind === 'walk') {
      const fl = plan.floors.find((x) => x.level === view.level) ?? plan.floors[0]
      let at = view.at
      if (!at) {
        const slabs = plan.slabs.filter((s) => s.floor === fl.level)
        const big = [...slabs].sort((a, b) => Math.abs((b.rect[2] - b.rect[0]) * (b.rect[3] - b.rect[1])) - Math.abs((a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1])))[0]
        at = big ? [(big.rect[0] + big.rect[2]) / 2, (big.rect[1] + big.rect[3]) / 2] : [f.cx, f.cy]
      }
      const cx = at[0] - f.cx
      const cz = f.cy - at[1]
      const eye = fl.elevation + 1.55
      // look toward the middle of the house
      const dir = new THREE.Vector3(-cx, 0, -cz)
      if (dir.length() < 0.5) dir.set(0, 0, -1)
      dir.setLength(0.1)
      cam.position.set(cx, eye, cz)
      controls.target.set(cx + dir.x, eye - 0.02, cz + dir.z)
      cam.fov = narrow > 1 ? 82 : 68
      controls.minDistance = 0.05
      controls.maxDistance = 0.2
      controls.enableZoom = false
      controls.enablePan = false
      controls.rotateSpeed = -0.35
      controls.minPolarAngle = 0.5
      controls.maxPolarAngle = 2.5
    } else {
      const top = view.kind === 'top'
      const lvl = view.kind === 'floor' ? view.level : null
      const ty = lvl != null ? (plan.floors.find((x) => x.level === lvl)?.elevation ?? 0) : f.top / 3
      controls.target.set(0, ty, 0)
      if (top) cam.position.set(0, span * 2.1 * narrow, 0.01)
      else {
        // one floor: frame a bit closer than the whole house
        const k = lvl != null ? 0.8 : 1
        cam.position.set(span * 0.95 * k * narrow, ty + span * 1.0 * k * narrow, span * 1.45 * k * narrow)
      }
      cam.fov = 34
      controls.minDistance = 1.5
      controls.maxDistance = span * 5
      controls.enableZoom = true
      controls.enablePan = true
      controls.rotateSpeed = 1
      controls.minPolarAngle = 0
      controls.maxPolarAngle = top ? 0.001 : 1.53
    }
    cam.updateProjectionMatrix()
    controls.update()
    invalidate()
    // size: re-frame on rotate/resize of the phone
  }, [view, ready, get, camera, f, plan, invalidate, size.width, size.height, autoRotate])

  // step forward/back in walk mode
  useEffect(() => {
    const controls = get().controls as OrbitControlsImpl | null
    if (!walkStep || !walkStep.n || view.kind !== 'walk' || !controls) return
    const dir = new THREE.Vector3().subVectors(controls.target, camera.position).setY(0).normalize().multiplyScalar(0.6 * walkStep.dir)
    camera.position.add(dir)
    controls.target.add(dir)
    controls.update()
    invalidate()
  }, [walkStep, view.kind, get, camera, invalidate])

  // tap a floor in walk mode: stand there, keep the facing
  useEffect(() => {
    const controls = get().controls as OrbitControlsImpl | null
    if (!walkTo || view.kind !== 'walk' || !controls) return
    const fl = plan.floors.find((x) => x.level === walkTo.level)
    const eye = (fl?.elevation ?? 0) + 1.55
    const look = new THREE.Vector3().subVectors(controls.target, camera.position)
    camera.position.set(walkTo.x - f.cx, eye, f.cy - walkTo.y)
    controls.target.copy(camera.position).add(look)
    controls.update()
    invalidate()
  }, [walkTo, view.kind, get, camera, invalidate, f, plan.floors])

  return null
}

const SIDE_DIR: Record<StraightSide, [number, number, number]> = {
  front: [0, 0, 1], back: [0, 0, -1], left: [-1, 0, 0], right: [1, 0, 0], top: [0, 1, 0.001], bottom: [0, -1, 0.001], corner: [0.95, 1, 1.45],
}

/** zoom / fit / centre / straight views from the rail and keys, and the zoom % for the rail */
function CameraCmd({ cmd, f, onZoom }: { cmd?: CamCmd | null; f: Frame; onZoom?: (pct: number) => void }) {
  const { camera, invalidate, get } = useThree()
  const ready = useThree((s) => !!s.controls)
  const span = Math.max(f.w, f.d, 4)
  // the whole-model view stands this far away (CameraRig: corner view) = 100 %
  const ref = span * Math.hypot(0.95, 1, 1.45)

  useEffect(() => {
    const controls = get().controls as OrbitControlsImpl | null
    if (!controls || !onZoom) return
    let last = -1
    const tell = () => {
      const pct = Math.round((ref / Math.max(camera.position.distanceTo(controls.target), 0.01)) * 100)
      if (pct !== last) onZoom((last = pct))
    }
    tell()
    controls.addEventListener('change', tell)
    return () => controls.removeEventListener('change', tell)
  }, [ready, get, camera, ref, onZoom])

  useEffect(() => {
    const controls = get().controls as OrbitControlsImpl | null
    if (!cmd || !controls) return
    const t = controls.target
    const off = new THREE.Vector3().subVectors(camera.position, t)
    const clamp = (v: THREE.Vector3) => v.setLength(Math.min(Math.max(v.length(), controls.minDistance), controls.maxDistance))
    if (cmd.op === 'in' || cmd.op === 'out') {
      off.multiplyScalar(cmd.op === 'in' ? 1 / 1.3 : 1.3)
      camera.position.copy(t).add(clamp(off))
    } else if (cmd.op === 'centre') {
      const at = cmd.at ? new THREE.Vector3(cmd.at[0] - f.cx, cmd.at[2], f.cy - cmd.at[1]) : new THREE.Vector3(0, f.top / 3, 0)
      // already there → come closer (press C again)
      if (at.distanceTo(t) < 0.05) off.multiplyScalar(1 / 1.6)
      t.copy(at)
      camera.position.copy(t).add(clamp(off))
    } else {
      const side: StraightSide = cmd.op === 'fit' ? 'corner' : (cmd.side ?? 'corner')
      if (cmd.op === 'fit') t.set(0, f.top / 3, 0)
      controls.maxPolarAngle = side === 'bottom' ? Math.PI : side === 'corner' || side === 'top' ? 1.53 : Math.PI / 2
      const dist = cmd.op === 'fit' ? ref : Math.max(off.length(), span * 1.2)
      camera.position.copy(t).add(new THREE.Vector3(...SIDE_DIR[side]).setLength(dist))
    }
    controls.update()
    invalidate()
    // run once per command
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cmd?.n])
  return null
}

/** keeps the frame loop running while auto-rotate is on */
function Spin({ on }: { on: boolean }) {
  const { invalidate, get } = useThree()
  useEffect(() => {
    if (!on) return
    let id = 0
    const tick = () => {
      ;(get().controls as OrbitControlsImpl | null)?.update()
      invalidate()
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [on, invalidate, get])
  return null
}

function ScreenProbe({ targetRef, f, plan }: { targetRef: NonNullable<ModelCanvasProps['screenX']>; f: Frame; plan: PlanData }) {
  const camera = useThree((st) => st.camera)
  useEffect(() => {
    targetRef.current = (x, y, level) => {
      const base = plan.floors.find((fl) => fl.level === level)?.elevation ?? (level - 1) * 3
      return new THREE.Vector3(x - f.cx, base + 1, f.cy - y).project(camera).x
    }
    return () => void (targetRef.current = null)
  }, [targetRef, camera, f, plan.floors])
  return null
}

export default function ModelCanvas(props: ModelCanvasProps) {
  const f = useMemo(() => frameOf(props.plan), [props.plan])
  const [walkTo, setWalkTo] = useState<{ x: number; y: number; level: number; n: number } | null>(null)
  return (
    <div className="d3-canvas">
      <Canvas shadows frameloop="demand" dpr={[1, 2]} camera={{ fov: 34, near: 0.03, far: 400 }} gl={{ antialias: true }} onCreated={({ gl }) => void (gl.toneMappingExposure = 0.82)}>
        <color attach="background" args={[props.background ?? SCENE.background]} />
        {/* prototype values × π: three ≥ r155 lights are physically scaled */}
        <hemisphereLight args={['#ffffff', '#e9e4dc', props.view.kind === 'walk' ? 3 : 2.1]} />
        <directionalLight position={[9, 15, 11]} intensity={4.8} color="#fff3e0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.03} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-far={60} />
        <directionalLight position={[-8, 8, -10]} intensity={1.1} color="#eef1ff" />
        <Model {...props} f={f} onWalkTo={(x, y, level) => setWalkTo((w) => ({ x, y, level, n: (w?.n ?? 0) + 1 }))} />
        <OrbitControls
          makeDefault
          enableDamping={false}
          screenSpacePanning
          mouseButtons={props.dragMode === 'pan' ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE } : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }}
          touches={props.dragMode === 'pan' ? { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE } : { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
        />
        <CameraRig view={props.view} f={f} plan={props.plan} walkStep={props.walkStep} walkTo={walkTo} autoRotate={props.autoRotate} />
        <Spin on={!!props.autoRotate && props.view.kind !== 'walk'} />
        {props.view.kind !== 'walk' && <CameraCmd cmd={props.camCmd} f={f} onZoom={props.onZoom} />}
        {props.screenX && <ScreenProbe targetRef={props.screenX} f={f} plan={props.plan} />}
      </Canvas>
    </div>
  )
}
