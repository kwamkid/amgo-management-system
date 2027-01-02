// Amgo 3D — read an uploaded 3D file in the browser (owner 2 Jan 2027, spec §5.1).
// STL → mesh in the chosen colour → GLB (GLTFExporter, binary). GLB → re-exported so the web copy is
// always metres, Y up, standing on the floor and centred. The original file is kept untouched as the
// "source". Browser only (three loaders) — import from client components.

import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { FILE_UNITS } from '@/lib/services/d3AssetService'

export type FileUnit = 'mm' | 'cm' | 'm' | 'in'
export type FileKind = 'glb' | 'stl' | 'keep' | 'plan' | 'unknown'

/** what we do with each extension: show it (glb/stl), keep as source only, or keep as 2D drawing */
export function fileKind(name: string): FileKind {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'glb') return 'glb'
  if (ext === 'stl') return 'stl'
  if (ext === 'dxf') return 'plan'
  if (['dwg', 'skp', 'max', '3ds', 'fbx', 'obj', 'blend', 'rvt', 'ifc', '3dm', 'step', 'stp'].includes(ext)) return 'keep'
  return 'unknown'
}

export const MAX_FILE_MB = 50

export interface ReadModel {
  /** the model in metres, Y up, base at y = 0, centred on x/z */
  object: THREE.Object3D
  /** width (x) × depth (z) × height (y) in cm after the unit/axis choice */
  sizeCm: [number, number, number]
}

const toM = (u: FileUnit) => FILE_UNITS.find((x) => x.value === u)?.toM ?? 1

/** scale + axis + put on the floor; returns a wrapper group */
function normalise(inner: THREE.Object3D, unit: FileUnit, upAxis: 'y' | 'z'): ReadModel {
  const g = new THREE.Group()
  const k = toM(unit)
  inner.scale.multiplyScalar(k)
  if (upAxis === 'z') inner.rotation.x = -Math.PI / 2
  g.add(inner)
  g.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(g)
  const c = box.getCenter(new THREE.Vector3())
  inner.position.set(-c.x, -box.min.y, -c.z)
  g.updateMatrixWorld(true)
  const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3())
  return { object: g, sizeCm: [round(size.x * 100), round(size.z * 100), round(size.y * 100)] }
}
const round = (n: number) => Math.round(n * 10) / 10

export async function readStl(buf: ArrayBuffer, unit: FileUnit, upAxis: 'y' | 'z', color: string): Promise<ReadModel> {
  const geo = new STLLoader().parse(buf)
  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }))
  mesh.name = 'stl'
  return normalise(mesh, unit, upAxis)
}

export async function readGlb(buf: ArrayBuffer, unit: FileUnit, upAxis: 'y' | 'z'): Promise<ReadModel> {
  const gltf = await new GLTFLoader().parseAsync(buf, '')
  return normalise(gltf.scene, unit, upAxis)
}

export async function toGlb(object: THREE.Object3D): Promise<Blob> {
  const out = await new GLTFExporter().parseAsync(object, { binary: true })
  return new Blob([out as ArrayBuffer], { type: 'model/gltf-binary' })
}

/** GLB saved by us is already metres/Y-up/on the floor — just load it */
const glbCache = new Map<string, Promise<THREE.Object3D>>()
export function loadGlbUrl(url: string, key: string): Promise<THREE.Object3D> {
  let p = glbCache.get(key)
  if (!p) {
    p = new GLTFLoader().loadAsync(url).then((g) => {
      g.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
      return g.scene
    })
    p.catch(() => glbCache.delete(key))
    glbCache.set(key, p)
  }
  return p
}

/** the extension a browser file should get in storage (lower case, safe) */
export const safeExt = (name: string) => (name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin'
