'use client'

// Small turntable view of one furniture item (library card detail + upload check). Load with
// next/dynamic (ssr: false). A 1 m grid under it helps read the size.

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { FurnitureMesh, boxSizeM, type FurnitureLook } from '@/components/d3/FurnitureMesh'
import { SCENE } from '@/lib/d3/palette'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

/** re-frame when the item's size changes (a file was read, the unit changed) */
function Frame({ span }: { span: number }) {
  const { get, invalidate } = useThree()
  const ready = useThree((s) => !!s.controls)
  useEffect(() => {
    const cam = get().camera
    const controls = get().controls as OrbitControlsImpl | null
    cam.position.set(span * 1.6, span * 1.3, span * 2)
    if (controls) {
      controls.target.set(0, span * 0.35, 0)
      controls.minDistance = span * 0.3
      controls.maxDistance = span * 8
      controls.update()
    }
    invalidate()
  }, [span, ready, get, invalidate])
  return null
}

export default function AssetPreview({ look, url, object }: { look: FurnitureLook; url?: string | null; object?: THREE.Object3D | null }) {
  const span = useMemo(() => {
    if (object) {
      const s = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3())
      return Math.max(s.x, s.y, s.z, 0.3)
    }
    return Math.max(...boxSizeM(look), 0.3)
  }, [object, look])
  const grid = Math.max(2, Math.ceil(span * 2))
  return (
    <div className="d3-canvas d3-canvas--preview">
      <Canvas shadows frameloop="demand" dpr={[1, 2]} camera={{ fov: 35, position: [span * 1.6, span * 1.3, span * 2], near: 0.01, far: 200 }}>
        <color attach="background" args={[SCENE.background]} />
        <ambientLight intensity={0.45} />
        <hemisphereLight args={['#ffffff', '#e9e4dc', 0.9]} />
        <directionalLight position={[3, 6, 4]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
        <gridHelper args={[grid, grid, SCENE.column, SCENE.column]} />
        <FurnitureMesh look={look} url={url} object={object} />
        <OrbitControls makeDefault enableDamping />
        <Frame span={span} />
      </Canvas>
    </div>
  )
}
