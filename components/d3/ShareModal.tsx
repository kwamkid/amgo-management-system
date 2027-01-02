'use client'

// Amgo 3D — share a folder or a project with staff (owner 2 Jan 2027, spec §7).
// Per person / whole position / everyone · view / comment / edit · shows where a right comes from
// ("ได้จากโฟลเดอร์ ออกบูธ"). Only the manager (owner) can change shares — RLS enforces it too.

import { useEffect, useMemo, useState } from 'react'
import { Briefcase, Trash2, UserRound, Users } from 'lucide-react'
import { Button, IconButton, Modal, SelectMenu } from '@/components/aoo'
import { useToast } from '@/hooks/useToast'
import { PublicLinkSection } from '@/components/d3/PublicLinkSection'
import {
  SHARE_LEVELS,
  addMember,
  listMembers,
  listPeople,
  removeMember,
  setMemberLevel,
  folderPath,
  type D3Folder,
  type D3JobFunction,
  type D3Member,
  type D3Person,
  type ShareLevel,
} from '@/lib/services/d3Service'

type Who = 'user' | 'job' | 'all'

export default function ShareModal({
  open,
  onClose,
  target,
  folders,
  canManage,
  me,
  projects,
}: {
  open: boolean
  onClose: () => void
  /** what is being shared; folderId = the folder itself or the project's folder (for inherited rows) */
  target: { kind: 'folder' | 'project'; id: string; name: string; folderId: string | null }
  folders: D3Folder[]
  canManage: boolean
  me: string
  /** projects the caller knows of — a folder's public link picks which of them to show */
  projects?: { id: string; name: string; folderId: string | null }[]
}) {
  const { showToast } = useToast()
  const [members, setMembers] = useState<D3Member[] | null>(null)
  const [people, setPeople] = useState<D3Person[]>([])
  const [jobs, setJobs] = useState<D3JobFunction[]>([])
  const [who, setWho] = useState<Who>('user')
  const [pick, setPick] = useState<string | null>(null)
  const [level, setLevel] = useState<ShareLevel>(1)
  const [busy, setBusy] = useState(false)

  // folders above: rights given there also apply here
  const chain = useMemo(() => {
    const start = target.kind === 'folder' ? folders.find((f) => f.id === target.id)?.parentId ?? null : target.folderId
    return folderPath(folders, start)
  }, [folders, target])

  const load = async () => {
    try {
      const own =
        target.kind === 'folder' ? await listMembers({ folderId: target.id }) : await listMembers({ projectIds: [target.id] })
      const inherited = chain.length ? await listMembers({ folderIds: chain.map((f) => f.id) }) : []
      setMembers([...own, ...inherited])
    } catch (e) {
      showToast((e as Error).message, 'error')
      setMembers([])
    }
  }

  useEffect(() => {
    if (!open) return
    load()
    listPeople()
      .then((r) => {
        setPeople(r.people)
        setJobs(r.jobFunctions)
      })
      .catch(() => {})
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const nameOf = (m: D3Member) =>
    m.allStaff
      ? 'พนักงานทุกคน'
      : m.jobFunctionId
        ? `ตำแหน่ง ${jobs.find((j) => j.id === m.jobFunctionId)?.name ?? ''}`
        : (people.find((p) => p.id === m.userId)?.name ?? 'พนักงาน')
  const iconOf = (m: D3Member) => (m.allStaff ? Users : m.jobFunctionId ? Briefcase : UserRound)
  const fromOf = (m: D3Member) => {
    if (target.kind === 'folder' ? m.folderId === target.id : m.projectId === target.id) return null
    const f = folders.find((x) => x.id === m.folderId)
    return f ? `ได้จากโฟลเดอร์ ${f.name}` : 'ได้จากโฟลเดอร์ที่ครอบอยู่'
  }

  const add = async () => {
    if (who !== 'all' && !pick) return
    setBusy(true)
    try {
      await addMember(
        target.kind === 'folder' ? { folderId: target.id, projectId: null } : { folderId: null, projectId: target.id },
        who === 'all' ? { allStaff: true } : who === 'job' ? { jobFunctionId: pick } : { userId: pick },
        level,
        me
      )
      setPick(null)
      await load()
    } catch (e) {
      const msg = (e as Error).message
      showToast(msg.includes('duplicate') ? 'แชร์ให้คนนี้อยู่แล้ว' : msg, 'error')
    } finally {
      setBusy(false)
    }
  }

  const own = (members ?? []).filter((m) => !fromOf(m))
  const inherited = (members ?? []).filter((m) => fromOf(m))
  const taken = new Set(own.map((m) => m.userId ?? m.jobFunctionId ?? 'all'))

  const whoOptions = [
    { value: 'user', label: 'รายคน' },
    { value: 'job', label: 'ทั้งตำแหน่ง' },
    { value: 'all', label: 'พนักงานทุกคน' },
  ]

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth={600}
      title={`แชร์ ${target.name}`}
      description={
        target.kind === 'folder'
          ? 'คนที่ได้รับจะเห็นทุกโปรเจกต์และโฟลเดอร์ย่อยข้างใน รวมถึงที่เพิ่มทีหลัง'
          : 'คนที่ได้รับเห็นเฉพาะโปรเจกต์นี้ ไม่เห็นโปรเจกต์อื่นในโฟลเดอร์'
      }
      footer={<Button variant="secondary" onClick={onClose}>ปิด</Button>}
    >
      <div className="aoo-stack-sm">
        {canManage && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[140px_1fr_140px_auto]">
            <SelectMenu value={who} onChange={(v) => (setWho((v as Who) ?? 'user'), setPick(null))} options={whoOptions} ariaLabel="แชร์ให้ใคร" />
            {who === 'all' ? (
              <p className="self-center text-xs text-gray-500">ทุกคนที่ใช้ amgo อยู่</p>
            ) : (
              <SelectMenu
                value={pick}
                onChange={setPick}
                placeholder={who === 'job' ? 'เลือกตำแหน่ง' : 'เลือกพนักงาน'}
                ariaLabel={who === 'job' ? 'เลือกตำแหน่ง' : 'เลือกพนักงาน'}
                options={
                  who === 'job'
                    ? jobs.filter((j) => !taken.has(j.id)).map((j) => ({ value: j.id, label: j.name }))
                    : people.filter((p) => p.id !== me && !taken.has(p.id)).map((p) => ({ value: p.id, label: p.name }))
                }
              />
            )}
            <SelectMenu
              value={String(level)}
              onChange={(v) => setLevel(Number(v ?? 1) as ShareLevel)}
              options={SHARE_LEVELS.map((l) => ({ value: String(l.value), label: l.label }))}
              ariaLabel="สิทธิ์"
            />
            <Button onClick={add} loading={busy} disabled={who !== 'all' && !pick}>แชร์</Button>
          </div>
        )}

        {members === null ? (
          <p className="text-xs text-gray-400">กำลังโหลด…</p>
        ) : own.length + inherited.length === 0 ? (
          <p className="text-xs text-gray-500">ยังไม่ได้แชร์ให้ใคร — เห็นเฉพาะเจ้าของ</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {[...own, ...inherited].map((m) => {
              const Icon = iconOf(m)
              const from = fromOf(m)
              return (
                <li key={m.id} className="flex items-center gap-3 py-2">
                  <Icon size={18} className="shrink-0 text-gray-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-gray-800">{nameOf(m)}</p>
                    {from && <p className="text-xs text-gray-400">{from}</p>}
                  </div>
                  {canManage && !from ? (
                    <>
                      <SelectMenu
                        size="sm"
                        className="w-36"
                        value={String(m.level)}
                        onChange={async (v) => {
                          try {
                            await setMemberLevel(m.id, Number(v ?? 1) as ShareLevel)
                            await load()
                          } catch (e) {
                            showToast((e as Error).message, 'error')
                          }
                        }}
                        options={SHARE_LEVELS.map((l) => ({ value: String(l.value), label: l.label }))}
                        ariaLabel="สิทธิ์"
                      />
                      <IconButton
                        icon={Trash2}
                        aria-label="เลิกแชร์"
                        onClick={async () => {
                          try {
                            await removeMember(m.id)
                            await load()
                          } catch (e) {
                            showToast((e as Error).message, 'error')
                          }
                        }}
                      />
                    </>
                  ) : (
                    <span className="text-xs text-gray-500">{SHARE_LEVELS.find((l) => l.value === m.level)?.label}</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {canManage && <PublicLinkSection target={{ kind: target.kind, id: target.id }} folders={folders} projects={projects} me={me} />}
      </div>
    </Modal>
  )
}
