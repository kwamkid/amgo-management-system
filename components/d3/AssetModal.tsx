'use client'

// Amgo 3D — add / edit one furniture item (owner 2 Jan 2027, spec §5 + §5.1).
// Shape = a box from W × D × H, or a 3D file: GLB shows as is, STL is turned into GLB in the browser
// (original kept as "source"), DWG/SKP/MAX… are kept with the item for the designer. DXF = 2D drawing.
// Files go from the browser straight to Storage (never through a Vercel API).
// Size from the file is shown for the person to confirm — a wrong unit makes a 1000× chair.

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, FileBox, FileText, Upload } from 'lucide-react'
import type * as THREE from 'three'
import { Alert, Button, Field, FilePickButton, Input, Modal, MoneyInput, Textarea } from '@/components/aoo'
import { Segmented } from '@/components/shared'
import { useToast } from '@/hooks/useToast'
import { FURNITURE_SWATCHES } from '@/lib/d3/palette'
import { MAX_FILE_MB, fileKind, readGlb, readStl, safeExt, toGlb, type FileUnit } from '@/lib/d3/modelFile'
import {
  ASSET_CATEGORIES,
  ASSET_GROUPS,
  FILE_UNITS,
  assetFolder,
  createAsset,
  setCost,
  updateAsset,
  uploadAssetFile,
  type D3Asset,
} from '@/lib/services/d3AssetService'

const AssetPreview = dynamic(() => import('@/components/d3/AssetPreview'), { ssr: false, loading: () => <div className="d3-canvas d3-canvas--preview" /> })

type Form = {
  name: string
  code: string
  category: string
  w: string
  d: string
  h: string
  sizeNote: string
  material: string
  color: string
  price: number | null
  cost: number | null
  vendor: string
  url: string
  note: string
  scope: 'library' | 'project'
}

const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(/,/g, '')))
const str = (n: number | null) => (n == null ? '' : String(n))

export default function AssetModal({
  open,
  onClose,
  asset,
  cost,
  projectId,
  canSeeCost,
  ownerId,
  onSaved,
  initialFile,
  modelUrl,
}: {
  open: boolean
  onClose: () => void
  /** edit this item; missing = add */
  asset?: D3Asset | null
  cost?: number | null
  /** opened from a project → may keep the item in that project only */
  projectId?: string | null
  canSeeCost: boolean
  ownerId: string
  onSaved: (a: D3Asset) => void
  /** a file handed over from the import page */
  initialFile?: File | null
  /** signed URL of the item's saved GLB (edit) */
  modelUrl?: string | null
}) {
  const { showToast } = useToast()
  const [f, setF] = useState<Form>(() => blank(asset, cost, projectId))
  const [file, setFile] = useState<File | null>(null)
  const [planFile, setPlanFile] = useState<File | null>(null)
  const [unit, setUnit] = useState<FileUnit>('mm')
  const [upAxis, setUpAxis] = useState<'y' | 'z'>('y')
  const [read, setRead] = useState<{ object: THREE.Object3D; sizeCm: [number, number, number] } | null>(null)
  const [readErr, setReadErr] = useState<string | null>(null)
  const [sizeOk, setSizeOk] = useState(false)
  const [saving, setSaving] = useState(false)
  const bufRef = useRef<ArrayBuffer | null>(null)

  useEffect(() => {
    if (!open) return
    setF(blank(asset, cost, projectId))
    setFile(null)
    setPlanFile(null)
    setRead(null)
    setReadErr(null)
    setSizeOk(false)
    bufRef.current = null
    if (initialFile) pickFile(initialFile)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, asset?.id])

  const kind = file ? fileKind(file.name) : null
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }))

  // read / re-read the file when the unit, axis or (STL) colour changes
  useEffect(() => {
    const buf = bufRef.current
    if (!buf || !file || (kind !== 'glb' && kind !== 'stl')) return
    let live = true
    ;(async () => {
      try {
        const r = kind === 'stl' ? await readStl(buf, unit, upAxis, f.color) : await readGlb(buf, unit, upAxis)
        if (!live) return
        setRead(r)
        setReadErr(null)
        setSizeOk(false)
        setF((p) => ({ ...p, w: str(r.sizeCm[0]), d: str(r.sizeCm[1]), h: str(r.sizeCm[2]) }))
      } catch (e) {
        if (live) setReadErr(`อ่านไฟล์ไม่ได้: ${(e as Error).message}`)
      }
    })()
    return () => {
      live = false
    }
  }, [file, kind, unit, upAxis, f.color])

  function pickFile(x: File) {
    if (x.size > MAX_FILE_MB * 1024 * 1024) return showToast(`ไฟล์ใหญ่เกิน ${MAX_FILE_MB} MB`, 'error')
    const k = fileKind(x.name)
    if (k === 'unknown') return showToast('ไฟล์ชนิดนี้ยังรับไม่ได้ — ดูวิธีแปลงที่หน้า "นำเข้าไฟล์"', 'error')
    if (k === 'plan') return setPlanFile(x)
    setFile(x)
    setRead(null)
    setReadErr(null)
    bufRef.current = null
    if (k === 'glb' || k === 'stl') {
      // GLB files are metres by the format's rule; STL has no unit — most CAD exports are mm
      setUnit(k === 'glb' ? 'm' : 'mm')
      setUpAxis(k === 'glb' ? 'y' : 'z')
      x.arrayBuffer().then((b) => {
        bufRef.current = b
        setFile(new File([x], x.name, { type: x.type })) // re-trigger the read effect with the buffer ready
      })
    }
    if (!f.name.trim()) set('name', x.name.replace(/\.[^.]+$/, ''))
  }

  const look = useMemo(
    () => ({ id: asset?.id ?? 'new', modelKind: 'box' as const, widthCm: num(f.w), depthCm: num(f.d), heightCm: num(f.h), color: f.color }),
    [asset?.id, f.w, f.d, f.h, f.color]
  )
  const showsModel = !!read || (asset?.modelKind === 'glb' && !file)

  const save = async () => {
    if (!f.name.trim()) return showToast('ใส่ชื่อก่อน', 'error')
    if (!f.category) return showToast('เลือกหมวดก่อน เช่น เก้าอี้ หรือ ผนังบูธ', 'error')
    if (read && !sizeOk) return showToast('เช็คขนาดจากไฟล์แล้วกด "ขนาดถูกต้อง" ก่อน', 'error')
    setSaving(true)
    try {
      const scopeProject = f.scope === 'project' && projectId ? projectId : null
      const id = asset?.id ?? crypto.randomUUID()
      const folder = assetFolder(id, asset ? asset.projectId : scopeProject)
      const patch: Partial<D3Asset> = {
        name: f.name.trim(),
        code: f.code.trim() || null,
        category: f.category,
        widthCm: num(f.w),
        depthCm: num(f.d),
        heightCm: num(f.h),
        sizeNote: f.sizeNote.trim(),
        material: f.material.trim(),
        color: f.color,
        price: f.price,
        vendor: f.vendor.trim(),
        url: f.url.trim() || null,
        note: f.note.trim(),
      }
      if (file) {
        const ext = safeExt(file.name)
        patch.sourcePath = await uploadAssetFile(folder, `source.${ext}`, file, file.type || 'application/octet-stream')
        patch.sourceExt = ext
        patch.fileUnit = kind === 'glb' || kind === 'stl' ? unit : null
        patch.upAxis = upAxis
        if (read) {
          const glb = await toGlb(read.object)
          patch.modelPath = await uploadAssetFile(folder, `model-${Date.now()}.glb`, glb, 'model/gltf-binary')
          patch.modelKind = 'glb'
        } else if (!asset || asset.modelKind !== 'glb') patch.modelKind = 'box' // DWG/SKP/MAX: kept, shown as a box
      }
      if (planFile) patch.planPath = await uploadAssetFile(folder, `plan.${safeExt(planFile.name)}`, planFile, 'application/octet-stream')

      const saved = asset ? await updateAsset(asset.id, patch) : await createAsset({ ...patch, name: patch.name!, projectId: scopeProject }, ownerId, id)
      if (canSeeCost && (f.cost ?? null) !== (cost ?? null)) await setCost(saved.id, f.cost)
      showToast(asset ? 'บันทึกแล้ว' : 'เพิ่มเข้าคลังแล้ว', 'success')
      onSaved(saved)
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
      maxWidth={720}
      title={asset ? 'แก้ไขเฟอร์นิเจอร์' : 'เพิ่มเฟอร์นิเจอร์'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>ยกเลิก</Button>
          <Button onClick={save} loading={saving}>บันทึก</Button>
        </>
      }
    >
      <div className="aoo-stack-sm">
        {/* shape */}
        {showsModel ? (
          <AssetPreview look={{ ...look, modelKind: read ? 'box' : 'glb', updatedAt: asset?.updatedAt }} url={read ? null : modelUrl} object={read?.object} />
        ) : (
          <AssetPreview look={look} />
        )}

        <div className="d3-toolbar">
          <FilePickButton accept=".glb,.stl,.dxf,.dwg,.skp,.max,.3ds,.fbx,.obj,.blend,.rvt,.ifc,.3dm,.step,.stp" icon={Upload} size="sm" onPick={pickFile}>
            {file ? 'เปลี่ยนไฟล์ 3D' : 'อัปโหลดไฟล์ 3D'}
          </FilePickButton>
          <FilePickButton accept=".dxf" icon={FileText} size="sm" variant="ghost" onPick={(x) => setPlanFile(x)}>
            {planFile || asset?.planPath ? 'เปลี่ยนแบบ 2D (DXF)' : 'แนบแบบ 2D (DXF)'}
          </FilePickButton>
          <span className="text-xs text-gray-500">
            {file ? <><FileBox size={14} className="inline" /> {file.name}</> : asset?.sourcePath ? `ไฟล์เดิม .${asset.sourceExt}` : <><Box size={14} className="inline" /> ไม่มีไฟล์ = กล่องตามขนาด</>}
            {planFile ? ` · ${planFile.name}` : asset?.planPath ? ' · มีแบบ 2D' : ''}
          </span>
        </div>

        {kind === 'keep' && (
          <Alert tone="info">เก็บไฟล์ .{safeExt(file!.name)} ไว้กับชิ้นนี้ให้คนออกแบบโหลดไปใช้ต่อ — บนเว็บจะแสดงเป็นกล่องตามขนาด ถ้าอยากเห็นทรงจริง ส่งออกเป็น GLB หรือ STL จากโปรแกรมแล้วอัปโหลดแทน</Alert>
        )}
        {readErr && <Alert tone="error">{readErr}</Alert>}
        {read && (
          <div className="aoo-stack-sm rounded-xl bg-gray-50 p-3">
            <div className="d3-toolbar">
              <span className="text-xs text-gray-600">หน่วยในไฟล์</span>
              <Segmented value={unit} onChange={(v) => setUnit(v as FileUnit)} options={FILE_UNITS.map((u) => ({ value: u.value, label: u.value === 'in' ? 'นิ้ว' : u.value === 'm' ? 'ม.' : u.value === 'cm' ? 'ซม.' : 'มม.' }))} />
              <span className="text-xs text-gray-600">ด้านบน</span>
              <Segmented value={upAxis} onChange={(v) => setUpAxis(v as 'y' | 'z')} options={[{ value: 'y', label: 'แกน Y' }, { value: 'z', label: 'แกน Z' }]} />
            </div>
            <p className="text-sm">
              ขนาดจากไฟล์ <b>{read.sizeCm[0]} × {read.sizeCm[1]} × {read.sizeCm[2]} ซม.</b> (กว้าง × ลึก × สูง)
            </p>
            <p className="text-xs text-gray-500">ถ้าตัวเลขเพี้ยนเป็นพันเท่าหรือนอนอยู่ ให้เปลี่ยนหน่วยหรือแกนด้านบน</p>
            <Button size="sm" variant="secondary" onClick={() => setSizeOk(true)} disabled={sizeOk}>
              {sizeOk ? 'ยืนยันขนาดแล้ว' : 'ขนาดถูกต้อง'}
            </Button>
          </div>
        )}

        <div className="grid gap-3">
          <Field label="ชื่อ" required>
            <Input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="เช่น MITTZON โต๊ะทำงาน" />
          </Field>
        </div>

        <Field label="หมวด" required asDiv>
          <div className="aoo-stack-sm">
            {ASSET_GROUPS.map((g) => (
              <div key={g.value} className="d3-catgroup">
                <span className="text-xs text-gray-500">{g.label}</span>
                <div className="aoo-chips" role="group" aria-label={g.label}>
                  {ASSET_CATEGORIES.filter((c) => c.group === g.value).map((c) => (
                    <button key={c.value} type="button" className="aoo-chip" aria-pressed={f.category === c.value} onClick={() => set('category', c.value)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Field>

        <div className="grid grid-cols-3 gap-3">
          <Field label="กว้าง (ซม.)">
            <Input inputMode="decimal" value={f.w} onChange={(e) => set('w', e.target.value)} disabled={!!read} />
          </Field>
          <Field label="ลึก (ซม.)">
            <Input inputMode="decimal" value={f.d} onChange={(e) => set('d', e.target.value)} disabled={!!read} />
          </Field>
          <Field label="สูง (ซม.)">
            <Input inputMode="decimal" value={f.h} onChange={(e) => set('h', e.target.value)} disabled={!!read} />
          </Field>
        </div>
        <Field label="หมายเหตุขนาด">
          <Input value={f.sizeNote} onChange={(e) => set('sizeNote', e.target.value)} placeholder="เช่น สูงปรับได้ 129–140" />
        </Field>

        <Field label="สี" asDiv>
          <div className="d3-swatches" role="group" aria-label="สี">
            {FURNITURE_SWATCHES.map((s) => (
              <button key={s.hex} type="button" className="d3-swatch" title={s.name} aria-label={s.name} aria-pressed={f.color === s.hex} style={{ '--swatch': s.hex } as React.CSSProperties} onClick={() => set('color', s.hex)} />
            ))}
          </div>
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="ราคาขาย / ราคาซื้อ (บาท)" asDiv>
            <MoneyInput value={f.price} onValueChange={(v, t) => set('price', t.trim() === '' ? null : v)} suffix="฿" />
          </Field>
          {canSeeCost && (
            <Field label="ต้นทุน (เห็นเฉพาะคนออกแบบ)" asDiv>
              <MoneyInput value={f.cost} onValueChange={(v, t) => set('cost', t.trim() === '' ? null : v)} suffix="฿" />
            </Field>
          )}
          <Field label="ร้าน / ผู้ขาย">
            <Input value={f.vendor} onChange={(e) => set('vendor', e.target.value)} placeholder="เช่น IKEA" />
          </Field>
          <Field label="รหัสสินค้า">
            <Input value={f.code} onChange={(e) => set('code', e.target.value)} />
          </Field>
          <Field label="วัสดุ">
            <Input value={f.material} onChange={(e) => set('material', e.target.value)} />
          </Field>
          <Field label="ลิงก์สินค้า">
            <Input value={f.url} onChange={(e) => set('url', e.target.value)} placeholder="https://" inputMode="url" />
          </Field>
        </div>
        <Field label="โน้ต">
          <Textarea rows={2} value={f.note} onChange={(e) => set('note', e.target.value)} />
        </Field>

        {projectId && !asset && (
          <Field label="เก็บไว้ที่" asDiv>
            <Segmented
              value={f.scope}
              onChange={(v) => set('scope', v as Form['scope'])}
              options={[
                { value: 'library', label: 'คลังกลาง (ใช้ได้ทุกงาน)' },
                { value: 'project', label: 'เฉพาะงานนี้' },
              ]}
            />
          </Field>
        )}
      </div>
    </Modal>
  )
}

function blank(a?: D3Asset | null, cost?: number | null, projectId?: string | null): Form {
  return {
    name: a?.name ?? '',
    code: a?.code ?? '',
    category: a?.category ?? '',
    w: str(a?.widthCm ?? null),
    d: str(a?.depthCm ?? null),
    h: str(a?.heightCm ?? null),
    sizeNote: a?.sizeNote ?? '',
    material: a?.material ?? '',
    color: a?.color ?? FURNITURE_SWATCHES[0].hex,
    price: a?.price ?? null,
    cost: cost ?? null,
    vendor: a?.vendor ?? '',
    url: a?.url ?? '',
    note: a?.note ?? '',
    scope: projectId ? 'project' : 'library',
  }
}
