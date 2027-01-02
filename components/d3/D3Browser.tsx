'use client'

// Amgo 3D — folders + projects of one folder (or the home page) (owner 2 Jan 2027).
// Drag a project or folder onto a folder card to move it. Moving in/out of a shared folder
// asks first and names who will gain or lose access (spec §7).

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Box, Folder, FolderPlus, Home, Plus, Search, Upload } from 'lucide-react'
import { ActionMenu, Button, EmptyState, Input, Modal, Pill, SelectMenu, useConfirm } from '@/components/aoo'
import { Breadcrumb, PageHeader, SectionCard, TechLoader } from '@/components/shared'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { FolderModal, ProjectModal, TYPE_ICON, folderOptions } from '@/components/d3/D3Forms'
import ShareModal from '@/components/d3/ShareModal'
import {
  PROJECT_STATUS,
  PROJECT_TYPES,
  deleteFolder,
  descendantIds,
  folderPath,
  listAll,
  listMembers,
  listPeople,
  mediaUrls,
  statusLabel,
  typeLabel,
  updateFolder,
  updateProject,
  type D3Folder,
  type D3Project,
} from '@/lib/services/d3Service'

export const thShort = (iso: string) => new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })

type Drag = { kind: 'project' | 'folder'; id: string }

export default function D3Browser({ folderId, sharedOnly = false }: { folderId: string | null; sharedOnly?: boolean }) {
  const router = useRouter()
  const { userData } = useAuth()
  const { showToast } = useToast()
  const { confirm, dialog } = useConfirm()
  const me = userData?.id ?? ''
  const canCreate = !!userData?.canCreate3d

  const [folders, setFolders] = useState<D3Folder[] | null>(null)
  const [projects, setProjects] = useState<D3Project[]>([])
  const [covers, setCovers] = useState<Record<string, string>>({})
  const [q, setQ] = useState('')
  const [type, setType] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [folderModal, setFolderModal] = useState<{ folder: D3Folder | null } | null>(null)
  const [creating, setCreating] = useState(false)
  const [share, setShare] = useState<D3Folder | null>(null)
  const [moving, setMoving] = useState<Drag | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [dropOn, setDropOn] = useState<string | null>(null)

  useEffect(() => {
    if (userData && !userData.has3dAccess) router.push('/unauthorized')
  }, [userData, router])

  const load = async () => {
    try {
      const r = await listAll()
      setFolders(r.folders)
      setProjects(r.projects)
      const paths = r.projects.flatMap((p) => (p.coverPath ? [p.coverPath] : []))
      if (paths.length) mediaUrls(paths).then(setCovers).catch(() => {})
    } catch (e) {
      showToast((e as Error).message, 'error')
      setFolders([])
    }
  }
  useEffect(() => {
    if (!userData?.has3dAccess) return
    ;(async () => {
      await load()
    })()
  }, [userData?.has3dAccess]) // eslint-disable-line react-hooks/exhaustive-deps

  const visibleIds = useMemo(() => new Set((folders ?? []).map((f) => f.id)), [folders])
  const current = folders?.find((f) => f.id === folderId) ?? null
  const path = folders ? folderPath(folders, folderId) : []
  const searching = !!(q.trim() || type || status)

  const shownFolders = searching || sharedOnly ? [] : (folders ?? []).filter((f) => (f.parentId ?? null) === folderId || (!folderId && f.parentId && !visibleIds.has(f.parentId)))
  const shownProjects = projects.filter((p) => {
    if (sharedOnly) return p.ownerId !== me && (!p.folderId || !visibleIds.has(p.folderId))
    if (searching) {
      const t = q.trim().toLowerCase()
      return (!t || `${p.name} ${p.client ?? ''}`.toLowerCase().includes(t)) && (!type || p.type === type) && (!status || p.status === status)
    }
    // home page also lists projects whose folder the user cannot see (shared one by one)
    return (p.folderId ?? null) === folderId || (!folderId && p.folderId && !visibleIds.has(p.folderId))
  })

  // ── move with a warning about who gains / loses access ─────────────────────
  const shareNames = async (fid: string | null) => {
    if (!fid || !folders) return new Set<string>()
    const chain = folderPath(folders, fid).map((f) => f.id)
    const rows = await listMembers({ folderIds: chain }).catch(() => [])
    const { people, jobFunctions } = await listPeople()
    return new Set(
      rows.map((m) =>
        m.allStaff ? 'พนักงานทุกคน' : m.jobFunctionId ? `ตำแหน่ง ${jobFunctions.find((j) => j.id === m.jobFunctionId)?.name ?? ''}` : (people.find((p) => p.id === m.userId)?.name ?? 'พนักงาน')
      )
    )
  }

  const move = async (d: Drag, to: string | null) => {
    if (!folders) return
    const from = d.kind === 'project' ? (projects.find((p) => p.id === d.id)?.folderId ?? null) : (folders.find((f) => f.id === d.id)?.parentId ?? null)
    if (from === to) return
    if (d.kind === 'folder' && to && descendantIds(folders, d.id).has(to)) {
      showToast('ย้ายโฟลเดอร์ไปไว้ในโฟลเดอร์ลูกของตัวเองไม่ได้', 'error')
      return
    }
    try {
      const [before, after] = await Promise.all([shareNames(from), shareNames(to)])
      const gain = [...after].filter((n) => !before.has(n))
      const lose = [...before].filter((n) => !after.has(n))
      if (gain.length || lose.length) {
        const ok = await confirm({
          title: 'ย้ายแล้วคนที่เห็นจะเปลี่ยน',
          description: (
            <span className="block space-y-1">
              {gain.length > 0 && <span className="block">จะเห็นเพิ่ม: {gain.join(', ')}</span>}
              {lose.length > 0 && <span className="block">จะเห็นไม่ได้แล้ว: {lose.join(', ')}</span>}
            </span>
          ),
          confirmLabel: 'ย้าย',
        })
        if (!ok) return
      }
      if (d.kind === 'project') await updateProject(d.id, { folderId: to })
      else await updateFolder(d.id, { parentId: to })
      showToast('ย้ายแล้ว')
      await load()
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  const removeFolder = async (f: D3Folder) => {
    const inside = projects.filter((p) => p.folderId === f.id).length + (folders ?? []).filter((x) => x.parentId === f.id).length
    const ok = await confirm({
      title: `ลบโฟลเดอร์ ${f.name}?`,
      description: inside ? `ข้างในมี ${inside} รายการ จะย้ายออกมาไว้ชั้นบน ไม่ลบตาม` : 'โฟลเดอร์ว่าง',
      confirmLabel: 'ลบโฟลเดอร์',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteFolder(f.id)
      await load()
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  if (!folders) return <TechLoader />

  const dropProps = (target: string | null) => ({
    'data-drop': dropOn === (target ?? 'root') ? 'true' : undefined,
    onDragOver: (e: React.DragEvent) => {
      if (!drag || (drag.kind === 'folder' && drag.id === target)) return
      e.preventDefault()
      setDropOn(target ?? 'root')
    },
    onDragLeave: () => setDropOn(null),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      setDropOn(null)
      if (drag) move(drag, target)
      setDrag(null)
    },
  })
  const dragProps = (d: Drag) => ({
    draggable: true,
    onDragStart: () => setDrag(d),
    onDragEnd: () => (setDrag(null), setDropOn(null)),
  })

  const title = sharedOnly ? 'แชร์กับฉัน' : (current?.name ?? 'ออกแบบ 3D')

  return (
    <div className="aoo-stack">
      <PageHeader
        title={title}
        description={sharedOnly ? 'โปรเจกต์ที่คนอื่นแชร์ให้คุณทีละอัน' : 'ออกแบบบ้าน บูธ และเฟอร์นิเจอร์ — วางแปลน แล้วดูเป็น 3D'}
        icon={Box}
        backHref={current ? (current.parentId && visibleIds.has(current.parentId) ? `/3d/folder/${current.parentId}` : '/3d') : undefined}
        actions={
          canCreate && !sharedOnly ? (
            <>
              <Button variant="secondary" icon={Upload} href="/3d/import">นำเข้าไฟล์</Button>
              <Button variant="secondary" icon={FolderPlus} onClick={() => setFolderModal({ folder: null })}>โฟลเดอร์</Button>
              <Button icon={Plus} onClick={() => setCreating(true)}>โปรเจกต์</Button>
            </>
          ) : undefined
        }
      />

      {path.length > 0 && (
        <div {...dropProps(null)} className="rounded-lg">
          <Breadcrumb
            items={[
              { label: 'ออกแบบ 3D', icon: <Home size={14} />, onClick: () => router.push('/3d') },
              ...path.map((f, i) => ({ label: f.name, onClick: i < path.length - 1 ? () => router.push(`/3d/folder/${f.id}`) : undefined })),
            ]}
          />
        </div>
      )}

      {!sharedOnly && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px_180px]">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อโปรเจกต์หรือลูกค้า (ทุกโฟลเดอร์)" prefix={<Search size={16} />} />
          <SelectMenu value={type} onChange={setType} options={PROJECT_TYPES} clearable="ทุกประเภท" placeholder="ทุกประเภท" ariaLabel="ประเภท" />
          <SelectMenu value={status} onChange={setStatus} options={PROJECT_STATUS} clearable="ทุกสถานะ" placeholder="ทุกสถานะ" ariaLabel="สถานะ" />
        </div>
      )}

      {shownFolders.length > 0 && (
        <div className="d3-grid">
          {shownFolders.map((f) => (
            <div key={f.id} className="relative" {...dropProps(f.id)} {...(f.ownerId === me ? dragProps({ kind: 'folder', id: f.id }) : {})}>
              <button type="button" className="d3-folder" data-tone={f.color} onClick={() => router.push(`/3d/folder/${f.id}`)}>
                <Folder size={28} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-gray-800">{f.name}</span>
                  <span className="block text-xs text-gray-400">
                    {projects.filter((p) => p.folderId === f.id).length} โปรเจกต์
                    {f.ownerId !== me && ' · แชร์ให้คุณ'}
                  </span>
                </span>
              </button>
              {f.ownerId === me && (
                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                  <ActionMenu
                    label="จัดการโฟลเดอร์"
                    items={[
                      { label: 'แก้ชื่อ / สี', icon: 'Pencil', onSelect: () => setFolderModal({ folder: f }) },
                      { label: 'แชร์', icon: 'Share2', onSelect: () => setShare(f) },
                      { label: 'ย้ายไป…', icon: 'ArrowRight', onSelect: () => setMoving({ kind: 'folder', id: f.id }) },
                      { kind: 'divider' },
                      { label: 'ลบโฟลเดอร์', icon: 'Trash2', tone: 'danger', onSelect: () => removeFolder(f) },
                    ]}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {shownProjects.length > 0 ? (
        <div className="d3-grid">
          {shownProjects.map((p) => {
            const Icon = TYPE_ICON[p.type] ?? Box
            const inFolder = searching && p.folderId ? folders.find((f) => f.id === p.folderId)?.name : null
            return (
              <div key={p.id} className="relative" {...(p.ownerId === me ? dragProps({ kind: 'project', id: p.id }) : {})}>
                <button type="button" className="d3-project w-full" onClick={() => router.push(`/3d/${p.id}`)}>
                  <span className="d3-project__cover">
                    {p.coverPath && covers[p.coverPath] ? <img src={covers[p.coverPath]} alt="" /> : <Icon size={40} strokeWidth={1.5} />}
                  </span>
                  <span className="d3-project__body">
                    <span className="truncate font-semibold text-gray-800">{p.name}</span>
                    <span className="flex flex-wrap items-center gap-1">
                      <Pill tone="neutral">{typeLabel(p.type)}</Pill>
                      <Pill tone={p.status === 'done' ? 'success' : p.status === 'approved' ? 'grape' : 'accent'}>{statusLabel(p.status)}</Pill>
                    </span>
                    <span className="text-xs text-gray-400">
                      แก้ล่าสุด {thShort(p.updatedAt)}
                      {inFolder && ` · ${inFolder}`}
                      {p.ownerId !== me && ' · แชร์ให้คุณ'}
                    </span>
                  </span>
                </button>
                {p.ownerId === me && (
                  <div className="absolute right-2 top-2">
                    <ActionMenu label="จัดการโปรเจกต์" items={[{ label: 'ย้ายไป…', icon: 'ArrowRight', onSelect: () => setMoving({ kind: 'project', id: p.id }) }]} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        shownFolders.length === 0 && (
          <SectionCard>
            <EmptyState
              icon={<Box size={32} />}
              title={searching ? 'ไม่พบโปรเจกต์ที่ตรงกับที่ค้น' : sharedOnly ? 'ยังไม่มีใครแชร์โปรเจกต์ให้คุณ' : 'ยังไม่มีโปรเจกต์'}
              body={canCreate && !searching && !sharedOnly ? 'สร้างโฟลเดอร์หรือโปรเจกต์แรกได้เลย' : undefined}
              action={canCreate && !searching && !sharedOnly ? <Button icon={Plus} onClick={() => setCreating(true)}>สร้างโปรเจกต์</Button> : undefined}
            />
          </SectionCard>
        )
      )}

      {folderModal && (
        <FolderModal
          open
          onClose={() => setFolderModal(null)}
          folder={folderModal.folder}
          parentId={folderId}
          ownerId={me}
          onSaved={() => load()}
        />
      )}
      {creating && (
        <ProjectModal open onClose={() => setCreating(false)} folders={folders} folderId={folderId} ownerId={me} onCreated={(p) => router.push(`/3d/${p.id}`)} />
      )}
      {share && (
        <ShareModal
          open
          onClose={() => setShare(null)}
          target={{ kind: 'folder', id: share.id, name: share.name, folderId: share.parentId }}
          folders={folders}
          canManage={share.ownerId === me}
          me={me}
          projects={projects}
        />
      )}
      {moving && <MoveModal drag={moving} folders={folders} onClose={() => setMoving(null)} onMove={(to) => (setMoving(null), move(moving, to))} />}
      {dialog}
    </div>
  )
}

function MoveModal({ drag, folders, onClose, onMove }: { drag: Drag; folders: D3Folder[]; onClose: () => void; onMove: (to: string | null) => void }) {
  const [to, setTo] = useState<string | null>(null)
  const exclude = drag.kind === 'folder' ? descendantIds(folders, drag.id) : undefined
  return (
    <Modal
      open
      onClose={onClose}
      title="ย้ายไปโฟลเดอร์"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>ยกเลิก</Button>
          <Button onClick={() => onMove(to)}>ย้าย</Button>
        </>
      }
    >
      <SelectMenu
        value={to}
        onChange={setTo}
        options={folderOptions(folders, exclude)}
        clearable="หน้าแรก (ไม่อยู่ในโฟลเดอร์)"
        placeholder="หน้าแรก (ไม่อยู่ในโฟลเดอร์)"
        ariaLabel="ย้ายไปโฟลเดอร์"
      />
    </Modal>
  )
}
