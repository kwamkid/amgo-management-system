'use client'

// Amgo 3D — create/rename folder, create project (owner 2 Jan 2027).

import { useState } from 'react'
import { Box, Folder, House, Sofa, Store } from 'lucide-react'
import { Button, ChoiceTiles, DatePicker, Field, Input, Modal, SelectMenu } from '@/components/aoo'
import { useToast } from '@/hooks/useToast'
import {
  FOLDER_COLORS,
  PROJECT_TYPES,
  createFolder,
  createProject,
  folderPath,
  updateFolder,
  type D3Folder,
  type D3Project,
  type FolderColor,
  type ProjectType,
} from '@/lib/services/d3Service'

const COLOR_LABEL: Record<FolderColor, string> = {
  accent: 'ส้ม',
  success: 'เขียว',
  danger: 'แดง',
  grape: 'ม่วง',
  plum: 'ม่วงเข้ม',
  warning: 'เหลือง',
  pink: 'ชมพู',
}

export const TYPE_ICON: Record<ProjectType, typeof Box> = { house: House, booth: Store, furniture: Sofa }

/** folder options for a SelectMenu, indented by depth */
export function folderOptions(folders: D3Folder[], exclude?: Set<string>) {
  return folders
    .filter((f) => !exclude?.has(f.id))
    .map((f) => {
      const path = folderPath(folders, f.id)
      return { value: f.id, label: path.map((p) => p.name).join(' / ') }
    })
    .sort((a, b) => a.label.localeCompare(b.label, 'th'))
}

export function FolderModal({
  open,
  onClose,
  folder,
  parentId,
  ownerId,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  /** edit this folder; missing = create */
  folder?: D3Folder | null
  parentId?: string | null
  ownerId: string
  onSaved: (f: D3Folder | null) => void
}) {
  const { showToast } = useToast()
  const [name, setName] = useState(folder?.name ?? '')
  const [color, setColor] = useState<FolderColor>(folder?.color ?? 'accent')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!name.trim()) return
    setSaving(true)
    try {
      if (folder) {
        await updateFolder(folder.id, { name, color })
        onSaved({ ...folder, name: name.trim(), color })
      } else {
        onSaved(await createFolder({ name, color, parentId: parentId ?? null, ownerId }))
      }
      onClose()
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={folder ? 'แก้ไขโฟลเดอร์' : 'สร้างโฟลเดอร์'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>ยกเลิก</Button>
          <Button onClick={save} loading={saving} disabled={!name.trim()}>บันทึก</Button>
        </>
      }
    >
      <div className="aoo-stack-sm">
        <Field label="ชื่อโฟลเดอร์" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น ออกบูธ" autoFocus onKeyDown={(e) => e.key === 'Enter' && save()} />
        </Field>
        <Field label="สี" asDiv>
          <ChoiceTiles
            columns={4}
            mobileColumns={4}
            stacked
            value={color}
            onChange={(v) => setColor(v as FolderColor)}
            options={FOLDER_COLORS.map((c) => ({ value: c, label: COLOR_LABEL[c], icon: Folder, tone: c }))}
          />
        </Field>
      </div>
    </Modal>
  )
}

export function ProjectModal({
  open,
  onClose,
  folders,
  folderId,
  ownerId,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  folders: D3Folder[]
  folderId: string | null
  ownerId: string
  onCreated: (p: D3Project) => void
}) {
  const { showToast } = useToast()
  const [name, setName] = useState('')
  const [type, setType] = useState<ProjectType>('house')
  const [folder, setFolder] = useState<string | null>(folderId)
  const [client, setClient] = useState('')
  const [due, setDue] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!name.trim()) return
    setSaving(true)
    try {
      onCreated(await createProject({ name, type, folderId: folder, ownerId, client, dueDate: due || null }))
    } catch (e) {
      showToast((e as Error).message, 'error')
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="สร้างโปรเจกต์"
      maxWidth={560}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>ยกเลิก</Button>
          <Button onClick={save} loading={saving} disabled={!name.trim()}>สร้าง</Button>
        </>
      }
    >
      <div className="aoo-stack-sm">
        <Field label="ประเภท" asDiv>
          <ChoiceTiles
            columns={3}
            mobileColumns={3}
            stacked
            value={type}
            onChange={(v) => setType(v as ProjectType)}
            options={PROJECT_TYPES.map((t) => ({ value: t.value, label: t.label, icon: TYPE_ICON[t.value] }))}
          />
        </Field>
        <Field label="ชื่อโปรเจกต์" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น ออกบูธ ครั้งที่ 3" />
        </Field>
        <Field label="อยู่ในโฟลเดอร์" asDiv>
          <SelectMenu
            value={folder}
            onChange={setFolder}
            options={folderOptions(folders)}
            clearable="ไม่อยู่ในโฟลเดอร์ (หน้าแรก)"
            placeholder="ไม่อยู่ในโฟลเดอร์ (หน้าแรก)"
            ariaLabel="เลือกโฟลเดอร์"
          />
        </Field>
        <Field label="ลูกค้าหรือแบรนด์">
          <Input value={client} onChange={(e) => setClient(e.target.value)} />
        </Field>
        <Field label="กำหนดส่ง" asDiv>
          <DatePicker value={due} onChange={setDue} />
        </Field>
      </div>
    </Modal>
  )
}
