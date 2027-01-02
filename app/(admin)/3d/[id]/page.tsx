'use client'

// Amgo 3D — one project, in tabs: overview · 3D · rooms · photos · tasks (owner 2 Jan 2027).
// Level from d3_project_level(): 1 view · 2 comment · 3 edit · 4 owner. RLS decides what loads;
// a project the user may not see answers exactly like one that does not exist.

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Box, Share2 } from 'lucide-react'
import { Button, EmptyState, Pill, UnderlineTabs } from '@/components/aoo'
import { Breadcrumb, PageHeader, SectionCard, TechLoader } from '@/components/shared'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import ModelPanel from '@/components/d3/ModelPanel'
import PlanEditor from '@/components/d3/PlanEditor'
import ShareModal from '@/components/d3/ShareModal'
import { MediaTab, OverviewTab, SpacesTab, TasksTab } from '@/components/d3/ProjectTabs'
import { TYPE_ICON } from '@/components/d3/D3Forms'
import {
  folderPath,
  getModel,
  getProject,
  listAll,
  listPeople,
  PlanConflict,
  savePlan,
  statusLabel,
  typeLabel,
  type AccessLevel,
  type D3Folder,
  type D3Person,
  type D3Project,
} from '@/lib/services/d3Service'
import type { PlanData } from '@/lib/d3/types'

type Tab = 'overview' | 'plan' | '3d' | 'rooms' | 'photos' | 'tasks'
// 3D is not a tab: the "เปิด 3D" button opens it full screen over the page (owner 3 Jan 2027)
const TABS: { value: Tab; label: string }[] = [
  { value: 'plan', label: 'แปลน' },
  { value: 'overview', label: 'ภาพรวม' },
  { value: 'rooms', label: 'ห้อง' },
  { value: 'photos', label: 'รูป' },
  { value: 'tasks', label: 'งาน' },
]

export default function D3ProjectPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const search = useSearchParams()
  const { userData } = useAuth()
  const { showToast } = useToast()
  const me = userData?.id ?? ''

  const [data, setData] = useState<{ project: D3Project; level: AccessLevel } | null | undefined>(undefined)
  const [model, setModel] = useState<Awaited<ReturnType<typeof getModel>> | null>(null)
  const [folders, setFolders] = useState<D3Folder[]>([])
  const [people, setPeople] = useState<D3Person[]>([])
  const [sharing, setSharing] = useState(false)
  const backTab = useRef<Tab>('plan')
  // 3D opens as a full-screen view over the page (owner 2 Jan 2027); the plan is the default tab
  const tab = ((search.get('tab') as Tab) || 'plan') as Tab

  useEffect(() => {
    if (userData && !userData.has3dAccess) router.push('/unauthorized')
  }, [userData, router])

  useEffect(() => {
    if (!userData?.has3dAccess) return
    ;(async () => {
      try {
        const [p, m, all] = await Promise.all([getProject(id), getModel(id), listAll()])
        setData(p)
        setModel(m)
        setFolders(all.folders)
      } catch (e) {
        showToast((e as Error).message, 'error')
        setData(null)
      }
      listPeople().then((r) => setPeople(r.people)).catch(() => {})
    })()
  }, [id, userData?.has3dAccess]) // eslint-disable-line react-hooks/exhaustive-deps

  // nothing saves by itself (owner 2 Jan 2027): plan edits from the plan tab and the 3D view build a
  // draft here, so switching tabs keeps them; บันทึก writes it with the version check
  const [draft, setDraft] = useState<PlanData | null>(null)
  const [planSaving, setPlanSaving] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [panelDirty, setPanelDirty] = useState(false)
  const plan = draft ?? model?.plan ?? null
  const planDirty = !!draft && draft !== model?.plan
  const savePlanNow = async (): Promise<boolean> => {
    if (!model || !draft || !planDirty) return true
    setPlanSaving(true)
    try {
      const r = await savePlan(id, model.planId, model.planVersion, draft, me)
      setModel((m) => (m ? { ...m, plan: draft, planId: r.planId, planVersion: r.version } : m))
      showToast('บันทึกแปลนแล้ว', 'success')
      return true
    } catch (e) {
      if (e instanceof PlanConflict) setConflict(true)
      else showToast((e as Error).message, 'error')
      return false
    } finally {
      setPlanSaving(false)
    }
  }
  useEffect(() => {
    if (!planDirty && !panelDirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [planDirty, panelDirty])

  if (data === undefined) return <TechLoader />
  if (!data || !model) {
    return (
      <SectionCard>
        <EmptyState title="ไม่พบโปรเจกต์นี้" body="อาจถูกลบไปแล้ว หรือยังไม่ได้แชร์ให้คุณ" action={<Button href="/3d">กลับหน้ารวม</Button>} />
      </SectionCard>
    )
  }

  const { project, level } = data
  const canEdit = level >= 3
  const Icon = TYPE_ICON[project.type] ?? Box
  const path = folderPath(folders, project.folderId)
  const setTab = (t: string) => {
    if (tab !== '3d') backTab.current = tab
    router.replace(`/3d/${id}?tab=${t}`, { scroll: false })
  }

  return (
    <div className="aoo-stack">
      <PageHeader
        title={project.name}
        description={
          <span className="flex flex-wrap items-center gap-1">
            <Pill tone="neutral">{typeLabel(project.type)}</Pill>
            <Pill tone="accent">{statusLabel(project.status)}</Pill>
            {level < 4 && <Pill tone="grape">{level === 3 ? 'แก้ไขได้' : level === 2 ? 'คอมเมนต์ได้' : 'ดูอย่างเดียว'}</Pill>}
          </span>
        }
        icon={Icon}
        backHref={project.folderId && path.length ? `/3d/folder/${project.folderId}` : '/3d'}
        actions={
          <>
            <Button variant="secondary" icon={Share2} onClick={() => setSharing(true)}>
              แชร์
            </Button>
            <Button variant="secondary" icon={Box} onClick={() => setTab('3d')}>
              เปิด 3D
            </Button>
          </>
        }
      />

      {path.length > 0 && (
        <Breadcrumb
          items={[
            { label: 'ออกแบบ 3D', onClick: () => router.push('/3d') },
            ...path.map((f) => ({ label: f.name, onClick: () => router.push(`/3d/folder/${f.id}`) })),
            { label: project.name },
          ]}
        />
      )}

      <UnderlineTabs
        tabs={TABS.map((t) => (t.value === 'rooms' && project.type === 'booth' ? { ...t, label: 'โซน' } : t))}
        value={tab === '3d' ? backTab.current : tab}
        onChange={setTab}
        ariaLabel="ส่วนของโปรเจกต์"
      />

      {tab === '3d' && (
        <ModelPanel
          projectId={project.id}
          plan={plan!}
          planDirty={planDirty}
          onPlanChange={setDraft}
          onSavePlan={savePlanNow}
          onDiscardPlan={() => setDraft(null)}
          onDirtyChange={setPanelDirty}
          initialVariant={model.variant}
          variantId={model.variantId}
          canEdit={canEdit}
          userId={me}
          canCreate={!!userData?.canCreate3d}
          onClose={() => setTab(backTab.current)}
        />
      )}
      {tab === 'plan' && (
        <SectionCard>
          <PlanEditor
            projectId={project.id}
            initialPlan={plan!}
            canEdit={canEdit}
            dirty={planDirty}
            saving={planSaving}
            conflict={conflict}
            onChange={setDraft}
            onSave={savePlanNow}
            projectType={project.type}
          />
        </SectionCard>
      )}
      {tab === 'overview' && <OverviewTab project={project} canEdit={canEdit} people={people} onChange={(p) => setData({ project: p, level })} />}
      {tab === 'rooms' && <SpacesTab project={project} canEdit={canEdit} />}
      {tab === 'photos' && <MediaTab project={project} canEdit={canEdit} userId={me} />}
      {tab === 'tasks' && <TasksTab project={project} canEdit={canEdit} people={people} userId={me} />}

      {sharing && (
        <ShareModal
          open
          onClose={() => setSharing(false)}
          target={{ kind: 'project', id: project.id, name: project.name, folderId: project.folderId }}
          folders={folders}
          canManage={level === 4}
          me={me}
        />
      )}
    </div>
  )
}
