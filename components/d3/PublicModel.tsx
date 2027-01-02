'use client'

// Amgo 3D — what an outsider sees (owner 3 Jan 2027, spec §7): the 3D turns and the views switch,
// nothing can be changed. Used by /3d/share/<token> (with photos + furniture list below) and
// /3d/embed/<token> (the stage alone, settings from the link's embed options).

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useState } from 'react'
import { Fence, Map as MapIcon, Maximize2, Minimize2 } from 'lucide-react'
import { Button, HelpTooltip } from '@/components/aoo'
import { TechLoader } from '@/components/shared'
import { FloorStack } from '@/components/d3/FloorStack'
import { normalizePlan, normalizeVariant, type PlanData } from '@/lib/d3/types'
import type { ScenePiece, ViewMode } from '@/components/d3/ModelCanvas'
import type { PublicProject } from '@/lib/services/d3ShareService'

const ModelCanvas = dynamic(() => import('@/components/d3/ModelCanvas'), {
  ssr: false,
  loading: () => <TechLoader />,
})

export function PublicModel({ data, embed = false, className = '' }: { data: PublicProject; embed?: boolean; className?: string }) {
  const plan: PlanData = useMemo(() => normalizePlan(data.plan as Partial<PlanData>), [data.plan])
  const variant = useMemo(() => normalizeVariant(data.variant as never), [data.variant])
  const [viewKey, setViewKey] = useState<string>(data.embed.view ?? 'all')
  const [hideOuter, setHideOuter] = useState(false)
  const [full, setFull] = useState(false)
  const hideButtons = embed && !!data.embed.hideButtons
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  const view: ViewMode = viewKey === 'top' ? { kind: 'top' } : viewKey.startsWith('f') ? { kind: 'floor', level: Number(viewKey.slice(1)) } : { kind: 'all' }
  const pieces: ScenePiece[] = useMemo(() => (data.pieces ?? []).map((p) => ({ ...p, removed: false, look: p.look })), [data.pieces])

  const toggleFull = (el: HTMLElement | null) => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else el?.requestFullscreen().catch(() => {})
  }

  return (
    <div className={`d3-stage ${className}`}>
      <ModelCanvas
        plan={plan}
        variant={variant}
        view={view}
        cut={false}
        demolish={false}
        before={false}
        selected={null}
        pieces={pieces}
        graphicUrls={data.graphicUrls}
        hideOuter={hideOuter}
        autoRotate={embed && !!data.embed.autoRotate}
      />
      {!hideButtons && (
        <>
          <FloorStack floors={plan.floors} value={viewKey} onChange={setViewKey} />
          <div className="d3-float d3-float--top">
            <Button className="d3-sq" variant="secondary" size="md" icon={MapIcon} aria-label="มองจากบน" aria-pressed={viewKey === 'top'} data-on={viewKey === 'top'} onClick={() => setViewKey(viewKey === 'top' ? 'all' : 'top')} />
            <HelpTooltip variant="tooltip" delay={250} triggerStyle={{}} content={hideOuter ? 'โชว์ผนังรอบนอก' : 'ซ่อนผนังรอบนอก (ดูข้างใน)'}>
              <Button className="d3-sq" variant="secondary" size="md" icon={Fence} aria-label="ซ่อนผนังรอบนอก" aria-pressed={hideOuter} data-on={hideOuter} onClick={() => setHideOuter((h) => !h)} />
            </HelpTooltip>
          </div>
          <div className="d3-float d3-float--right">
            <Button
              className="d3-sq"
              variant="secondary"
              size="md"
              icon={full ? Minimize2 : Maximize2}
              aria-label={full ? 'ออกจากเต็มจอ' : 'เต็มจอ'}
              onClick={(e) => toggleFull((e.currentTarget as HTMLElement).closest('.d3-stage'))}
            />
          </div>
          <p className="d3-float d3-float--hint">ลากเพื่อหมุน · ล้อเมาส์/สองนิ้วซูม</p>
        </>
      )}
    </div>
  )
}
