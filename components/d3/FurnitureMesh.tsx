'use client'

// One piece of furniture inside an R3F scene (owner 2 Jan 2027). GLB when the item has one
// (already metres, Y up, base on the floor — see lib/d3/modelFile.ts), otherwise a box from W × D × H.
// Used by the library preview and by the project model. Browser only.

import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import { loadGlbUrl } from '@/lib/d3/modelFile'
import { SCENE } from '@/lib/d3/palette'

const EDGES = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1))

export interface FurnitureLook {
  id: string
  modelKind: 'box' | 'glb'
  widthCm: number | null
  depthCm: number | null
  heightCm: number | null
  color: string
  updatedAt?: string
}

export const boxSizeM = (a: Pick<FurnitureLook, 'widthCm' | 'depthCm' | 'heightCm'>): [number, number, number] => [
  Math.max((a.widthCm ?? 50) / 100, 0.02),
  Math.max((a.heightCm ?? 50) / 100, 0.02),
  Math.max((a.depthCm ?? 50) / 100, 0.02),
]

function useGlb(url: string | null | undefined, key: string) {
  const [obj, setObj] = useState<THREE.Object3D | null>(null)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    if (!url) return
    let live = true
    loadGlbUrl(url, key)
      .then((o) => {
        if (!live) return
        setObj(o.clone(true))
        invalidate()
      })
      .catch(() => live && setObj(null))
    return () => {
      live = false
    }
  }, [url, key, invalidate])
  return url ? obj : null
}

export function FurnitureMesh({
  look,
  url,
  color,
  selected,
  clear,
  object,
}: {
  look: FurnitureLook
  /** signed GLB url (glb items) */
  url?: string | null
  /** per-placement colour; for GLB it repaints every surface (STL-born items have one colour anyway) */
  color?: string | null
  selected?: boolean
  /** see-through (view only, B in the builder) */
  clear?: boolean
  /** an already-read model (the upload preview, before it is saved) */
  object?: THREE.Object3D | null
}) {
  const loaded = useGlb(look.modelKind === 'glb' && !object ? url : null, `${look.id}|${look.updatedAt ?? ''}`)
  const model = object ?? loaded
  const [w, h, d] = boxSizeM(look)

  // colour and see-through in one pass (two effects would restore each other's stale materials):
  // own copies only, so the GLB's shared materials are never changed or disposed
  useEffect(() => {
    if (!model || (!color && !clear)) return
    const made: THREE.Material[] = []
    const paint = color ? new THREE.MeshStandardMaterial({ color, roughness: 0.8 }) : null
    if (paint) made.push(paint)
    const see = (m: THREE.Material) => {
      if (!clear) return m
      const c = m.clone()
      c.transparent = true
      c.opacity = 0.25
      c.depthWrite = false
      made.push(c)
      return c
    }
    const before = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>()
    model.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      before.set(mesh, mesh.material)
      mesh.material = paint ? see(paint) : Array.isArray(mesh.material) ? mesh.material.map(see) : see(mesh.material)
    })
    return () => {
      before.forEach((m, mesh) => (mesh.material = m))
      made.forEach((m) => m.dispose())
    }
  }, [model, color, clear])

  // the model's own box, measured once before it is attached (later it would include the parent's move)
  const modelBox = useMemo(() => {
    if (!model || model.parent) return null
    model.updateMatrixWorld(true)
    return new THREE.Box3().setFromObject(model)
  }, [model])

  const outline = useMemo(() => {
    if (!selected) return null
    const box = modelBox ?? new THREE.Box3(new THREE.Vector3(-w / 2, 0, -d / 2), new THREE.Vector3(w / 2, h, d / 2))
    return { size: box.getSize(new THREE.Vector3()), c: box.getCenter(new THREE.Vector3()) }
  }, [selected, modelBox, w, h, d])

  return (
    <group>
      {model ? (
        <primitive object={model} />
      ) : look.modelKind === 'glb' && url ? (
        // still loading → a faint box of the right size
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={color ?? look.color} transparent opacity={0.35} />
        </mesh>
      ) : (
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={color ?? look.color} roughness={0.85} transparent={clear} opacity={clear ? 0.25 : 1} depthWrite={!clear} />
        </mesh>
      )}
      {outline && (
        <lineSegments geometry={EDGES} position={outline.c} scale={[outline.size.x + 0.02, outline.size.y + 0.02, outline.size.z + 0.02]} renderOrder={9}>
          <lineBasicMaterial color={SCENE.highlight} depthTest={false} />
        </lineSegments>
      )}
    </group>
  )
}
