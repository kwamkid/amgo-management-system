'use client'

// Amgo 3D scene (owner 2 Jan 2027). Builds the model from plan data + the active variant:
// slabs → floor surfaces, wall panels → boxes (openings leave a gap with a frame), columns.
// Load with next/dynamic (ssr: false) — three.js needs the browser.
//
// Views: all · one floor · top · walk. "cut" trims the walls of the floor in view to 1.25 m
// so the rooms read from above (the prototype's "ตัดผนังครึ่ง").

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { PlanData, PlanWall, VariantData } from '@/lib/d3/types'
import { SCENE } from '@/lib/d3/palette'
import { FurnitureMesh, type FurnitureLook } from '@/components/d3/FurnitureMesh'

/** a placed piece as the canvas needs it */
export interface ScenePiece {
  id: string
  floor: number
  x: number
  y: number
  rotation: number
  color: string | null
  removed: boolean
  look: FurnitureLook
  url: string | null
}

export type ViewMode = { kind: 'all' } | { kind: 'floor'; level: number } | { kind: 'top' } | { kind: 'walk'; level: number }

export interface ModelCanvasProps {
  plan: PlanData
  variant: VariantData
  view: ViewMode
  cut: boolean
  /** demolish mode: removed panels show as red ghosts and panels are pickable */
  demolish: boolean
  /** show the model before anything was removed */
  before: boolean
  selectedId: string | null
  /** a wall panel or slab was tapped (not dragged) */
  onPick?: (id: string, kind: 'wall' | 'slab') => void
  /** walk: step forward (+1) / back (-1), bumped by the page's buttons */
  walkStep?: { n: number; dir: 1 | -1 }
  /** furniture placed in this option */
  pieces?: ScenePiece[]
  /** furnish mode: pieces can be picked and dragged, removed ones show as ghosts */
  furnish?: boolean
  selectedPiece?: string | null
  onPickPiece?: (id: string | null) => void
  /** drag finished: new plan position (metres) */
  onMovePiece?: (id: string, x: number, y: number) => void
}

const CUT_H = 1.25
const UNIT = new THREE.BoxGeometry(1, 1, 1)
const EDGES = new THREE.EdgesGeometry(UNIT)

/** one material per colour, shared by every mesh */
const matCache = new Map<string, THREE.MeshStandardMaterial>()
function mat(hex: string, opts: { transparent?: boolean; opacity?: number; roughness?: number } = {}) {
  const key = `${hex}|${opts.opacity ?? 1}|${opts.roughness ?? 0.9}`
  let m = matCache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: opts.roughness ?? 0.9,
      transparent: opts.transparent ?? (opts.opacity ?? 1) < 1,
      opacity: opts.opacity ?? 1,
      depthWrite: (opts.opacity ?? 1) >= 1,
    })
    matCache.set(key, m)
  }
  return m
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
  const top = Math.max(...plan.floors.map((f) => f.elevation + f.height))
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, d: y1 - y0, top }
}

/** plan rectangle + height range → box position/scale in scene space (z = toward the viewer at the front) */
function boxOf(f: Frame, r: [number, number, number, number], b: number, t: number) {
  const w = Math.max(Math.abs(r[2] - r[0]), 0.001)
  const d = Math.max(Math.abs(r[3] - r[1]), 0.001)
  return {
    position: [(r[0] + r[2]) / 2 - f.cx, (b + t) / 2, f.cy - (r[1] + r[3]) / 2] as [number, number, number],
    scale: [w, Math.max(t - b, 0.001), d] as [number, number, number],
  }
}

function Box({ f, r, b, t, color, opacity, onClick, castShadow = true }: {
  f: Frame
  r: [number, number, number, number]
  b: number
  t: number
  color: string
  opacity?: number
  onClick?: (e: ThreeEvent<MouseEvent>) => void
  castShadow?: boolean
}) {
  if (t <= b + 0.001) return null
  const { position, scale } = boxOf(f, r, b, t)
  return (
    <mesh geometry={UNIT} material={mat(color, { opacity })} position={position} scale={scale} castShadow={castShadow && !opacity} receiveShadow onClick={onClick} />
  )
}

/** the parts of one wall panel between floor level `base` and clip height `clip` */
function WallPanel({ w, f, base, clip, color, state, selected, onClick }: {
  w: PlanWall
  f: Frame
  base: number
  clip: number
  color: string
  state: 'normal' | 'removed' | 'ghost'
  selected: boolean
  onClick?: (e: ThreeEvent<MouseEvent>) => void
}) {
  const top = Math.min(w.height, clip)
  const thin = (r: PlanWall['rect']): PlanWall['rect'] => {
    // frames/glass sit slightly proud of the wall so they read
    const alongX = Math.abs(r[2] - r[0]) >= Math.abs(r[3] - r[1])
    const pad = 0.015
    return alongX ? [r[0], r[1] - pad, r[2], r[3] + pad] : [r[0] - pad, r[1], r[2] + pad, r[3]]
  }
  if (state === 'removed') return null
  if (state === 'ghost') {
    return <Box f={f} r={w.rect} b={base} t={base + top} color={SCENE.removed} opacity={0.18} onClick={onClick} castShadow={false} />
  }
  const parts: { b: number; t: number; c: string; r?: PlanWall['rect']; o?: number }[] = []
  if (w.type === 'wall') parts.push({ b: 0, t: top, c: color })
  else {
    const sill = w.type === 'window' ? (w.sill ?? 0.95) : 0
    const head = w.head ?? (w.type === 'window' ? 2.05 : w.type === 'arch' ? 2.3 : 2.1)
    if (sill > 0) parts.push({ b: 0, t: Math.min(sill, top), c: color })
    if (head < top) parts.push({ b: head, t: top, c: color })
    if (w.type === 'window' && sill < top) {
      parts.push({ b: sill, t: Math.min(head, top), c: SCENE.glass, r: w.rect, o: 0.35 })
      parts.push({ b: sill, t: Math.min(sill + 0.05, top), c: SCENE.frame, r: thin(w.rect) })
      if (head <= top) parts.push({ b: head - 0.05, t: head, c: SCENE.frame, r: thin(w.rect) })
    }
    if (w.type === 'door' && head <= top) parts.push({ b: head - 0.05, t: head, c: SCENE.frame, r: thin(w.rect) })
  }
  const sel = selected ? boxOf(f, w.rect, base, base + top) : null
  return (
    <group onClick={onClick}>
      {parts.map((p, i) => (
        <Box key={i} f={f} r={p.r ?? w.rect} b={base + p.b} t={base + p.t} color={p.c} opacity={p.o} castShadow={!p.o} />
      ))}
      {sel && (
        <lineSegments geometry={EDGES} position={sel.position} scale={sel.scale} renderOrder={8}>
          <lineBasicMaterial color={SCENE.highlight} depthTest={false} />
        </lineSegments>
      )}
    </group>
  )
}

function Model(props: ModelCanvasProps & { f: Frame }) {
  const { plan, variant, view, cut, demolish, before, selectedId, onPick, f } = props
  const removed = useMemo(() => new Set(variant.removed), [variant.removed])
  const elev = useMemo(() => new Map(plan.floors.map((fl) => [fl.level, fl.elevation])), [plan.floors])
  const baseOf = (level: number) => elev.get(level) ?? (level - 1) * 3

  const shownLevel = view.kind === 'floor' ? view.level : view.kind === 'walk' ? null : null
  const visible = (level: number) => (view.kind === 'floor' ? level <= view.level : true)
  const cutLevel = cut && (view.kind === 'floor' || view.kind === 'top') ? (view.kind === 'floor' ? view.level : plan.floors[0]?.level) : null

  const tap = (id: string, kind: 'wall' | 'slab') => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return // a drag, not a tap
    onPick?.(id, kind)
  }

  return (
    <group>
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} receiveShadow>
        <planeGeometry args={[Math.max(f.w, f.d) * 4 + 20, Math.max(f.w, f.d) * 4 + 20]} />
        <meshStandardMaterial color={SCENE.ground} roughness={1} />
      </mesh>

      {plan.slabs.filter((s) => visible(s.floor)).map((s) => {
        const b = baseOf(s.floor)
        const color = variant.colors[s.id] ?? s.color ?? variant.floorColor
        return <Box key={s.id} f={f} r={s.rect} b={b - 0.15} t={b} color={color} onClick={tap(s.id, 'slab')} castShadow={false} />
      })}

      {plan.walls.filter((w) => visible(w.floor)).map((w) => {
        const base = baseOf(w.floor)
        const clip = cutLevel === w.floor ? CUT_H : view.kind === 'top' && cutLevel != null ? CUT_H : Infinity
        const isRemoved = removed.has(w.id) && !before
        const state = isRemoved ? (demolish ? 'ghost' : 'removed') : 'normal'
        const color = variant.colors[w.id] ?? variant.wallColor
        return (
          <WallPanel
            key={w.id}
            w={w}
            f={f}
            base={base}
            clip={clip}
            color={color}
            state={state}
            selected={selectedId === w.id}
            onClick={tap(w.id, 'wall')}
          />
        )
      })}

      {plan.columns.filter((c) => visible(c.floor)).map((c, i) => {
        const base = baseOf(c.floor)
        const h = Math.min(c.height ?? plan.floors.find((x) => x.level === c.floor)?.height ?? 3, cutLevel === c.floor ? CUT_H : Infinity)
        const s = c.size / 2
        return <Box key={i} f={f} r={[c.x - s, c.y - s, c.x + s, c.y + s]} b={base} t={base + h} color={SCENE.column} />
      })}

      <Pieces {...props} baseOf={baseOf} visible={visible} />

      {shownLevel != null &&
        plan.labels?.filter((l) => l.floor === shownLevel).map((l, i) => (
          <Html key={i} position={[l.x - f.cx, baseOf(l.floor) + 0.05, f.cy - l.y]} center zIndexRange={[10, 0]}>
            <span className="d3-label">{l.text}</span>
          </Html>
        ))}
    </group>
  )
}

/** placed furniture; in furnish mode a piece is dragged across its floor (orbit paused meanwhile) */
function Pieces({ pieces, furnish, selectedPiece, onPickPiece, onMovePiece, f, baseOf, visible, before }: ModelCanvasProps & {
  f: Frame
  baseOf: (level: number) => number
  visible: (level: number) => boolean
}) {
  const { gl, camera, get, invalidate } = useThree()
  const [live, setLive] = useState<{ id: string; x: number; y: number } | null>(null)
  const drag = useRef<{ id: string; elev: number; dx: number; dy: number; moved: boolean } | null>(null)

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
        .filter((p) => visible(p.floor) && (!p.removed || before || furnish))
        .map((p) => {
          const elev = baseOf(p.floor)
          const pos = live?.id === p.id ? live : p
          const ghost = p.removed && !before
          return (
            <group
              key={p.id}
              position={[pos.x - f.cx, elev, f.cy - pos.y]}
              rotation={[0, (p.rotation * Math.PI) / 180, 0]}
              onPointerDown={(e) => {
                if (!furnish) return
                e.stopPropagation()
                onPickPiece?.(p.id)
                if (ghost) return
                const at = planAt(e.nativeEvent.clientX, e.nativeEvent.clientY, elev)
                drag.current = { id: p.id, elev, dx: at ? at.x - p.x : 0, dy: at ? at.y - p.y : 0, moved: false }
                const controls = get().controls as OrbitControlsImpl | null
                if (controls) controls.enabled = false
              }}
            >
              {ghost ? (
                <mesh position={[0, ((p.look.heightCm ?? 50) / 200), 0]}>
                  <boxGeometry args={[(p.look.widthCm ?? 50) / 100, (p.look.heightCm ?? 50) / 100, (p.look.depthCm ?? 50) / 100]} />
                  <meshStandardMaterial color={SCENE.removed} transparent opacity={0.2} depthWrite={false} />
                </mesh>
              ) : (
                <FurnitureMesh look={p.look} url={p.url} color={p.color} selected={furnish && selectedPiece === p.id} />
              )}
            </group>
          )
        })}
    </>
  )
}

/** moves the camera when the view changes; walk = eye height, look around by dragging */
function CameraRig({ view, f, plan, walkStep }: { view: ViewMode; f: Frame; plan: PlanData; walkStep?: { n: number; dir: 1 | -1 } }) {
  const { camera, invalidate, size, get } = useThree()
  // read controls inside effects (they are three.js objects we configure, not React state)
  const ready = useThree((s) => !!s.controls)

  useEffect(() => {
    const controls = get().controls as OrbitControlsImpl | null
    if (!controls) return
    const cam = get().camera as THREE.PerspectiveCamera
    const span = Math.max(f.w, f.d, 4)
    const narrow = size.width < size.height ? 1.35 : 1
    if (view.kind === 'walk') {
      const fl = plan.floors.find((x) => x.level === view.level) ?? plan.floors[0]
      const slabs = plan.slabs.filter((s) => s.floor === fl.level)
      const big = [...slabs].sort((a, b) => Math.abs((b.rect[2] - b.rect[0]) * (b.rect[3] - b.rect[1])) - Math.abs((a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1])))[0]
      const cx = big ? (big.rect[0] + big.rect[2]) / 2 - f.cx : 0
      const cz = big ? f.cy - (big.rect[1] + big.rect[3]) / 2 : 0
      const eye = fl.elevation + 1.55
      cam.position.set(cx, eye, cz + 0.1)
      controls.target.set(cx, eye - 0.02, cz)
      cam.fov = narrow > 1 ? 80 : 68
      controls.minDistance = 0.05
      controls.maxDistance = 0.2
      controls.enableZoom = false
      controls.enablePan = false
      controls.maxPolarAngle = Math.PI - 0.2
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
      cam.fov = 38
      controls.minDistance = 1.5
      controls.maxDistance = span * 5
      controls.enableZoom = true
      controls.enablePan = true
      controls.maxPolarAngle = top ? 0.001 : 1.53
    }
    cam.updateProjectionMatrix()
    controls.update()
    invalidate()
    // size: re-frame on rotate/resize of the phone
  }, [view, ready, get, camera, f, plan, invalidate, size.width, size.height])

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

  return null
}

export default function ModelCanvas(props: ModelCanvasProps) {
  const f = useMemo(() => frameOf(props.plan), [props.plan])
  return (
    <div className="d3-canvas">
      <Canvas shadows frameloop="demand" dpr={[1, 2]} camera={{ fov: 38, near: 0.03, far: 400 }} gl={{ antialias: true }}>
        <color attach="background" args={[SCENE.background]} />
        <ambientLight intensity={0.35} />
        <hemisphereLight args={['#ffffff', '#e9e4dc', 0.9]} />
        <directionalLight position={[9, 15, 11]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
        <directionalLight position={[-8, 8, -10]} intensity={0.35} />
        <Model {...props} f={f} />
        <OrbitControls makeDefault enableDamping />
        <CameraRig view={props.view} f={f} plan={props.plan} walkStep={props.walkStep} />
      </Canvas>
    </div>
  )
}
