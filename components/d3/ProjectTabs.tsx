'use client'

// Amgo 3D project tabs other than 3D: overview · rooms · photos · tasks (owner 2 Jan 2027).

import { useEffect, useMemo, useState } from 'react'
import { Check, Image as ImageIcon, Plus, Ruler, Trash2, UserRound } from 'lucide-react'
import {
  Button,
  Checkbox,
  DatePicker,
  EmptyState,
  Field,
  FileDropzone,
  IconButton,
  Input,
  Lightbox,
  Modal,
  MoneyInput,
  Pill,
  SelectMenu,
  Textarea,
  useConfirm,
} from '@/components/aoo'
import { SectionCard } from '@/components/shared'
import { useToast } from '@/hooks/useToast'
import { resizeImage } from '@/lib/utils/resizeImage'
import {
  PROJECT_STATUS,
  PROJECT_TYPES,
  deleteMedia,
  deleteSpace,
  deleteTask,
  listMedia,
  listSpaces,
  listTasks,
  mediaUrls,
  updateMedia,
  updateProject,
  upsertSpace,
  upsertTask,
  type D3Media,
  type D3Person,
  type D3Project,
  type D3Space,
  type D3Task,
} from '@/lib/services/d3Service'

/** checkbox + its text, clickable as one */
function CheckRow({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-gray-700">
      <Checkbox checked={checked} onChange={onChange} aria-label={label} />
      {label}
    </label>
  )
}

const SPACE_STATUS = [
  { value: 'thinking', label: 'ยังไม่คิด' },
  { value: 'decided', label: 'ตกลงแล้ว' },
  { value: 'done', label: 'ทำเสร็จ' },
]

const kindsFor = (type: string): { value: D3Space['kind']; label: string }[] =>
  type === 'booth'
    ? [
        { value: 'event', label: 'งาน' },
        { value: 'zone', label: 'โซน' },
        { value: 'fixture', label: 'ผนัง / ชั้นวาง / จุดขาย' },
      ]
    : [
        { value: 'building', label: 'หลัง' },
        { value: 'floor', label: 'ชั้น' },
        { value: 'room', label: 'ห้อง' },
      ]

// ── overview ─────────────────────────────────────────────────────────────────
export function OverviewTab({ project, canEdit, people, onChange }: { project: D3Project; canEdit: boolean; people: D3Person[]; onChange: (p: D3Project) => void }) {
  const { showToast } = useToast()
  const [draft, setDraft] = useState(project)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(project)
  const set = <K extends keyof D3Project>(k: K, v: D3Project[K]) => setDraft((d) => ({ ...d, [k]: v }))

  const save = async () => {
    setSaving(true)
    try {
      const { name, type, status, assigneeId, client, location, budget, dueDate, description } = draft
      await updateProject(project.id, { name, type, status, assigneeId, client, location, budget, dueDate, description })
      onChange(draft)
      showToast('บันทึกแล้ว')
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const d = project.details
  return (
    <div className="aoo-stack">
      <SectionCard>
        <fieldset disabled={!canEdit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="ชื่อโปรเจกต์">
            <Input value={draft.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="ประเภท" asDiv>
            <SelectMenu value={draft.type} onChange={(v) => v && set('type', v as D3Project['type'])} options={PROJECT_TYPES} ariaLabel="ประเภท" disabled={!canEdit} />
          </Field>
          <Field label="สถานะ" asDiv>
            <SelectMenu value={draft.status} onChange={(v) => v && set('status', v as D3Project['status'])} options={PROJECT_STATUS} ariaLabel="สถานะ" disabled={!canEdit} />
          </Field>
          <Field label="ผู้รับผิดชอบ" asDiv>
            <SelectMenu
              value={draft.assigneeId}
              onChange={(v) => set('assigneeId', v)}
              options={people.map((p) => ({ value: p.id, label: p.name }))}
              clearable="ไม่ระบุ"
              placeholder="ไม่ระบุ"
              ariaLabel="ผู้รับผิดชอบ"
              disabled={!canEdit}
            />
          </Field>
          <Field label="ลูกค้าหรือแบรนด์">
            <Input value={draft.client ?? ''} onChange={(e) => set('client', e.target.value)} />
          </Field>
          <Field label="สถานที่">
            <Input value={draft.location ?? ''} onChange={(e) => set('location', e.target.value)} />
          </Field>
          <Field label="งบ" asDiv>
            <MoneyInput value={draft.budget} onValueChange={(v, text) => set('budget', text.trim() ? v : null)} suffix="฿" disabled={!canEdit} />
          </Field>
          <Field label="กำหนดส่ง" asDiv>
            <DatePicker value={draft.dueDate ?? ''} onChange={(v) => set('dueDate', v || null)} disabled={!canEdit} />
          </Field>
          <Field label="รายละเอียด" className="sm:col-span-2">
            <Textarea rows={3} value={draft.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
        </fieldset>
        {canEdit && (
          <div className="mt-3 flex justify-end">
            <Button onClick={save} loading={saving} disabled={!dirty}>บันทึก</Button>
          </div>
        )}
      </SectionCard>

      {(d.decisions?.length || d.estimates?.length) && (
        <div className="grid grid-cols-1 gap-[var(--stack-gap)] md:grid-cols-2">
          {!!d.decisions?.length && (
            <SectionCard title="ตกลงแล้ว">
              <ul className="space-y-1 text-gray-700">
                {d.decisions.map((t, i) => (
                  <li key={i} className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-green-600" />{t}</li>
                ))}
              </ul>
            </SectionCard>
          )}
          {!!d.estimates?.length && (
            <SectionCard title="ค่าที่ยังเป็นประมาณ">
              <ul className="space-y-1 text-gray-700">
                {d.estimates.map((t, i) => (
                  <li key={i} className="flex gap-2"><Ruler size={16} className="mt-1 shrink-0 text-amber-600" />{t}</li>
                ))}
              </ul>
            </SectionCard>
          )}
        </div>
      )}
    </div>
  )
}

// ── rooms ────────────────────────────────────────────────────────────────────
export function SpacesTab({ project, canEdit }: { project: D3Project; canEdit: boolean }) {
  const { showToast } = useToast()
  const { confirm, dialog } = useConfirm()
  const [spaces, setSpaces] = useState<D3Space[] | null>(null)
  const [edit, setEdit] = useState<Partial<D3Space> | null>(null)
  const kinds = kindsFor(project.type)

  const load = () => listSpaces(project.id).then(setSpaces).catch((e) => (showToast(e.message, 'error'), setSpaces([])))
  useEffect(() => void load(), [project.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // tree order: parents first, children indented under them
  const rows = useMemo(() => {
    const out: { s: D3Space; depth: number }[] = []
    const walk = (parent: string | null, depth: number) => {
      for (const s of (spaces ?? []).filter((x) => x.parentId === parent).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'th'))) {
        out.push({ s, depth })
        walk(s.id, depth + 1)
      }
    }
    walk(null, 0)
    return out
  }, [spaces])

  const save = async () => {
    if (!edit?.name?.trim() || !edit.kind) return
    try {
      await upsertSpace(project.id, edit as D3Space)
      setEdit(null)
      load()
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  if (!spaces) return null
  return (
    <SectionCard
      title="ห้องและโครงสร้าง"
      actions={canEdit ? <Button size="sm" icon={Plus} onClick={() => setEdit({ kind: kinds[kinds.length - 1].value, status: 'thinking' })}>เพิ่ม</Button> : undefined}
    >
      {rows.length === 0 ? (
        <EmptyState size="sm" title="ยังไม่มีห้อง" body={project.type === 'booth' ? 'เริ่มจาก งาน → โซน → ผนัง ชั้นวาง จุดขาย' : 'เริ่มจาก หลัง → ชั้น → ห้อง'} />
      ) : (
        <ul className="-mx-[var(--card-pad)] divide-y divide-gray-100">
          {rows.map(({ s, depth }) => (
            <li
              key={s.id}
              className={`flex items-start gap-3 px-[var(--card-pad)] py-2 ${canEdit ? 'cursor-pointer hover:bg-gray-50' : ''}`}
              onClick={() => canEdit && setEdit(s)}
            >
              <div className="min-w-0 flex-1" style={{ paddingLeft: depth * 20 }}>
                <p className={depth === 0 ? 'font-semibold text-gray-800' : 'text-gray-800'}>
                  {s.name}
                  {s.kind !== 'room' && <span className="ml-2 text-xs text-gray-400">{kinds.find((k) => k.value === s.kind)?.label}</span>}
                </p>
                {(s.usage || s.idea) && <p className="text-xs text-gray-500">{[s.usage, s.idea].filter(Boolean).join(' · ')}</p>}
              </div>
              {s.widthM != null && s.depthM != null && (
                <span className="shrink-0 text-xs text-gray-500">
                  {s.widthM} × {s.depthM} ม.{s.isEstimate && <Pill tone="warning" className="ml-1">ประมาณ</Pill>}
                </span>
              )}
              <Pill tone={s.status === 'decided' ? 'success' : s.status === 'done' ? 'grape' : 'neutral'}>{SPACE_STATUS.find((x) => x.value === s.status)?.label}</Pill>
            </li>
          ))}
        </ul>
      )}

      {edit && (
        <Modal
          open
          onClose={() => setEdit(null)}
          title={edit.id ? 'แก้ไข' : 'เพิ่มห้อง / โซน'}
          maxWidth={560}
          footer={
            <>
              {edit.id && (
                <Button
                  variant="danger"
                  icon={Trash2}
                  onClick={async () => {
                    if (!(await confirm({ title: `ลบ ${edit.name}?`, description: 'ห้องย่อยข้างในจะถูกลบด้วย', tone: 'danger', confirmLabel: 'ลบ' }))) return
                    await deleteSpace(edit.id!).catch((e) => showToast(e.message, 'error'))
                    setEdit(null)
                    load()
                  }}
                >
                  ลบ
                </Button>
              )}
              <Button variant="secondary" onClick={() => setEdit(null)}>ยกเลิก</Button>
              <Button onClick={save} disabled={!edit.name?.trim()}>บันทึก</Button>
            </>
          }
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="ชื่อ" required className="sm:col-span-2">
              <Input value={edit.name ?? ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} autoFocus />
            </Field>
            <Field label="ชนิด" asDiv>
              <SelectMenu value={edit.kind ?? null} onChange={(v) => setEdit({ ...edit, kind: (v ?? 'room') as D3Space['kind'] })} options={kinds} ariaLabel="ชนิด" />
            </Field>
            <Field label="อยู่ใน" asDiv>
              <SelectMenu
                value={edit.parentId ?? null}
                onChange={(v) => setEdit({ ...edit, parentId: v })}
                options={spaces.filter((s) => s.id !== edit.id).map((s) => ({ value: s.id, label: s.name }))}
                clearable="ชั้นบนสุด"
                placeholder="ชั้นบนสุด"
                ariaLabel="อยู่ใน"
              />
            </Field>
            <Field label="กว้าง (ม.)">
              <Input inputMode="decimal" value={edit.widthM ?? ''} onChange={(e) => setEdit({ ...edit, widthM: e.target.value === '' ? null : Number(e.target.value) })} />
            </Field>
            <Field label="ลึก (ม.)">
              <Input inputMode="decimal" value={edit.depthM ?? ''} onChange={(e) => setEdit({ ...edit, depthM: e.target.value === '' ? null : Number(e.target.value) })} />
            </Field>
            <div className="sm:col-span-2">
              <CheckRow checked={!!edit.isEstimate} onChange={(v) => setEdit({ ...edit, isEstimate: v })} label="ขนาดยังเป็นค่าประมาณ (ยังไม่ได้วัดจริง)" />
            </div>
            <Field label="ใช้ทำอะไร" className="sm:col-span-2">
              <Input value={edit.usage ?? ''} onChange={(e) => setEdit({ ...edit, usage: e.target.value })} />
            </Field>
            <Field label="ไอเดีย" className="sm:col-span-2">
              <Textarea rows={2} value={edit.idea ?? ''} onChange={(e) => setEdit({ ...edit, idea: e.target.value })} />
            </Field>
            <Field label="สถานะ" asDiv>
              <SelectMenu value={edit.status ?? 'thinking'} onChange={(v) => setEdit({ ...edit, status: (v ?? 'thinking') as D3Space['status'] })} options={SPACE_STATUS} ariaLabel="สถานะ" />
            </Field>
          </div>
        </Modal>
      )}
      {dialog}
    </SectionCard>
  )
}

// ── photos ───────────────────────────────────────────────────────────────────
export function MediaTab({ project, canEdit, userId }: { project: D3Project; canEdit: boolean; userId: string }) {
  const { showToast } = useToast()
  const { confirm, dialog } = useConfirm()
  const [media, setMedia] = useState<D3Media[] | null>(null)
  const [spaces, setSpaces] = useState<D3Space[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [room, setRoom] = useState<string | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [meta, setMeta] = useState({ spaceId: null as string | null, caption: '', hasPeople: false, hasPrivate: false })
  const [busy, setBusy] = useState(0)
  const [editing, setEditing] = useState<D3Media | null>(null)

  const load = async () => {
    try {
      const [m, s] = await Promise.all([listMedia(project.id), listSpaces(project.id)])
      setMedia(m)
      setSpaces(s)
      setUrls(await mediaUrls(m.map((x) => x.path)))
    } catch (e) {
      showToast((e as Error).message, 'error')
      setMedia([])
    }
  }
  useEffect(() => void load(), [project.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const upload = async () => {
    setBusy(files.length)
    try {
      for (const f of files) {
        const isVideo = f.type.startsWith('video/')
        // re-encoding drops EXIF, incl. GPS location (spec §8)
        const blob = isVideo ? f : await resizeImage(f, { maxSide: 2000, quality: 0.82, reencode: true })
        await uploadOne(blob, isVideo ? f.type : 'image/jpeg', isVideo ? (f.name.split('.').pop() ?? 'mp4') : 'jpg')
        setBusy((n) => n - 1)
      }
      setFiles([])
      setAdding(false)
      load()
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setBusy(0)
    }
  }
  const uploadOne = async (blob: Blob, contentType: string, ext: string) => {
    const { uploadMedia } = await import('@/lib/services/d3Service')
    await uploadMedia(project.id, blob, { ...meta, ext, contentType }, userId)
  }

  if (!media) return null
  const shown = media.filter((m) => !room || m.spaceId === room)
  const images = shown.filter((m) => m.kind !== 'video')

  return (
    <SectionCard
      title="รูปหน้างาน"
      actions={canEdit ? <Button size="sm" icon={Plus} onClick={() => setAdding(true)}>อัปโหลด</Button> : undefined}
    >
      <div className="aoo-stack-sm">
        {spaces.length > 0 && (
          <SelectMenu
            className="sm:w-64"
            value={room}
            onChange={setRoom}
            options={spaces.map((s) => ({ value: s.id, label: s.name, hint: String(media.filter((m) => m.spaceId === s.id).length) }))}
            clearable="ทุกห้อง"
            placeholder="ทุกห้อง"
            ariaLabel="ห้อง"
          />
        )}
        {shown.length === 0 ? (
          <EmptyState size="sm" icon={<ImageIcon size={28} />} title="ยังไม่มีรูป" />
        ) : (
          <div className="d3-photos">
            {shown.map((m) => (
              <div key={m.id} className="d3-photo" onClick={() => (m.kind === 'video' ? window.open(urls[m.path], '_blank') : setOpen(images.indexOf(m)))}>
                {m.kind === 'video' ? <video src={urls[m.path]} muted /> : urls[m.path] && <img src={urls[m.path]} alt={m.caption} loading="lazy" />}
                <span className="d3-photo__tags">
                  {m.hasPeople && <Pill tone="danger"><UserRound size={12} /> มีคน</Pill>}
                  {m.hasPrivate && <Pill tone="warning">ข้อมูลส่วนตัว</Pill>}
                </span>
                {canEdit && (
                  <span className="absolute right-1 top-1" onClick={(e) => e.stopPropagation()}>
                    <IconButton icon="Pencil" aria-label="แก้รายละเอียดรูป" onClick={() => setEditing(m)} />
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-gray-400">รูปที่ติดป้าย &quot;มีคน&quot; หรือ &quot;ข้อมูลส่วนตัว&quot; จะไม่ออกลิงก์สาธารณะ</p>
      </div>

      {open != null && (
        <Lightbox
          open
          media={images.map((m) => ({ url: urls[m.path], alt: m.caption, note: m.caption || undefined }))}
          index={open}
          onClose={() => setOpen(null)}
          onIndexChange={setOpen}
        />
      )}

      {adding && (
        <Modal
          open
          onClose={() => !busy && setAdding(false)}
          title="อัปโหลดรูป"
          maxWidth={560}
          footer={
            <>
              <Button variant="secondary" onClick={() => setAdding(false)} disabled={!!busy}>ยกเลิก</Button>
              <Button onClick={upload} loading={!!busy} disabled={!files.length}>
                {busy ? `เหลือ ${busy} ไฟล์` : `อัปโหลด ${files.length || ''} ไฟล์`}
              </Button>
            </>
          }
        >
          <div className="aoo-stack-sm">
            <FileDropzone files={files} onChange={setFiles} maxItems={30} />
            <Field label="ห้อง" asDiv>
              <SelectMenu value={meta.spaceId} onChange={(v) => setMeta({ ...meta, spaceId: v })} options={spaces.map((s) => ({ value: s.id, label: s.name }))} clearable="ไม่ระบุห้อง" placeholder="ไม่ระบุห้อง" ariaLabel="ห้อง" />
            </Field>
            <Field label="คำอธิบาย (ใช้กับทุกไฟล์ที่เลือก)">
              <Input value={meta.caption} onChange={(e) => setMeta({ ...meta, caption: e.target.value })} />
            </Field>
            <CheckRow checked={meta.hasPeople} onChange={(v) => setMeta({ ...meta, hasPeople: v })} label="มีคนในรูป" />
            <CheckRow checked={meta.hasPrivate} onChange={(v) => setMeta({ ...meta, hasPrivate: v })} label="เห็นบ้านเลขที่ ทะเบียนรถ หรือบ้านคนอื่น" />
            <p className="text-xs text-gray-400">ระบบย่อรูปและลบพิกัดสถานที่ออกจากไฟล์ก่อนอัปโหลด</p>
          </div>
        </Modal>
      )}

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title="รายละเอียดรูป"
          footer={
            <>
              <Button
                variant="danger"
                icon={Trash2}
                onClick={async () => {
                  if (!(await confirm({ title: 'ลบรูปนี้?', tone: 'danger', confirmLabel: 'ลบ' }))) return
                  await deleteMedia(editing).catch((e) => showToast(e.message, 'error'))
                  setEditing(null)
                  load()
                }}
              >
                ลบ
              </Button>
              <Button variant="secondary" onClick={() => setEditing(null)}>ยกเลิก</Button>
              <Button
                onClick={async () => {
                  await updateMedia(editing.id, editing).catch((e) => showToast(e.message, 'error'))
                  setEditing(null)
                  load()
                }}
              >
                บันทึก
              </Button>
            </>
          }
        >
          <div className="aoo-stack-sm">
            <Field label="คำอธิบาย">
              <Input value={editing.caption} onChange={(e) => setEditing({ ...editing, caption: e.target.value })} />
            </Field>
            <Field label="ห้อง" asDiv>
              <SelectMenu value={editing.spaceId} onChange={(v) => setEditing({ ...editing, spaceId: v })} options={spaces.map((s) => ({ value: s.id, label: s.name }))} clearable="ไม่ระบุห้อง" placeholder="ไม่ระบุห้อง" ariaLabel="ห้อง" />
            </Field>
            <CheckRow checked={editing.hasPeople} onChange={(v) => setEditing({ ...editing, hasPeople: v })} label="มีคนในรูป" />
            <CheckRow checked={editing.hasPrivate} onChange={(v) => setEditing({ ...editing, hasPrivate: v })} label="เห็นบ้านเลขที่ ทะเบียนรถ หรือบ้านคนอื่น" />
          </div>
        </Modal>
      )}
      {dialog}
    </SectionCard>
  )
}

// ── tasks ────────────────────────────────────────────────────────────────────
export function TasksTab({ project, canEdit, people, userId }: { project: D3Project; canEdit: boolean; people: D3Person[]; userId: string }) {
  const { showToast } = useToast()
  const [tasks, setTasks] = useState<D3Task[] | null>(null)
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<D3Task['kind']>('task')

  const load = () => listTasks(project.id).then(setTasks).catch((e) => (showToast(e.message, 'error'), setTasks([])))
  useEffect(() => void load(), [project.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const add = async () => {
    if (!title.trim()) return
    try {
      await upsertTask(project.id, { title, kind }, userId)
      setTitle('')
      load()
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }
  const patch = async (t: D3Task, p: Partial<D3Task>) => {
    setTasks((ts) => ts?.map((x) => (x.id === t.id ? { ...x, ...p } : x)) ?? null)
    try {
      await upsertTask(project.id, { ...t, ...p }, userId)
    } catch (e) {
      showToast((e as Error).message, 'error')
      load()
    }
  }

  if (!tasks) return null
  const groups: { kind: D3Task['kind']; title: string }[] = [
    { kind: 'measure', title: 'ตัวเลขที่ต้องวัด' },
    { kind: 'task', title: 'งานที่ต้องทำ' },
  ]
  return (
    <div className="aoo-stack">
      {canEdit && (
        <SectionCard>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[180px_1fr_auto]">
            <SelectMenu
              value={kind}
              onChange={(v) => setKind((v ?? 'task') as D3Task['kind'])}
              options={[
                { value: 'task', label: 'งาน' },
                { value: 'measure', label: 'ตัวเลขที่ต้องวัด' },
              ]}
              ariaLabel="ชนิดงาน"
            />
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="เพิ่มรายการ แล้วกด Enter" onKeyDown={(e) => e.key === 'Enter' && add()} />
            <Button icon={Plus} onClick={add} disabled={!title.trim()}>เพิ่ม</Button>
          </div>
        </SectionCard>
      )}
      {groups.map((g) => {
        const rows = tasks.filter((t) => t.kind === g.kind)
        if (!rows.length) return null
        return (
          <SectionCard key={g.kind} title={`${g.title} (${rows.filter((t) => t.status === 'done').length}/${rows.length})`}>
            <ul className="-mx-[var(--card-pad)] divide-y divide-gray-100">
              {rows.map((t) => (
                <li key={t.id} className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 px-[var(--card-pad)] py-2 sm:grid-cols-[auto_1fr_160px_150px_auto]">
                  <Checkbox checked={t.status === 'done'} onChange={(v) => canEdit && patch(t, { status: v ? 'done' : 'todo' })} disabled={!canEdit} aria-label="เสร็จแล้ว" />
                  <div className="min-w-0">
                    <p className={t.status === 'done' ? 'text-gray-400 line-through' : 'text-gray-800'}>{t.title}</p>
                    {t.note && <p className="text-xs text-gray-400">{t.note}</p>}
                  </div>
                  {g.kind === 'measure' ? (
                    <Input
                      className="col-span-2 sm:col-span-1"
                      inputMode="decimal"
                      placeholder="ค่าที่วัดได้"
                      defaultValue={t.value ?? ''}
                      disabled={!canEdit}
                      onBlur={(e) => {
                        const v = e.target.value === '' ? null : Number(e.target.value)
                        if (v !== t.value) patch(t, { value: v, status: v != null ? 'done' : t.status })
                      }}
                    />
                  ) : (
                    <SelectMenu
                      className="col-span-2 sm:col-span-1"
                      size="sm"
                      value={t.assigneeId}
                      onChange={(v) => patch(t, { assigneeId: v })}
                      options={people.map((p) => ({ value: p.id, label: p.name }))}
                      clearable="ไม่ระบุคน"
                      placeholder="ผู้รับผิดชอบ"
                      ariaLabel="ผู้รับผิดชอบ"
                      disabled={!canEdit}
                    />
                  )}
                  <DatePicker value={t.dueDate ?? ''} onChange={(v) => patch(t, { dueDate: v || null })} disabled={!canEdit} />
                  {canEdit && (
                    <IconButton
                      icon={Trash2}
                      aria-label="ลบ"
                      onClick={async () => {
                        await deleteTask(t.id).catch((e) => showToast(e.message, 'error'))
                        load()
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          </SectionCard>
        )
      })}
      {tasks.length === 0 && !canEdit && (
        <SectionCard>
          <EmptyState size="sm" title="ยังไม่มีงาน" />
        </SectionCard>
      )}
    </div>
  )
}
