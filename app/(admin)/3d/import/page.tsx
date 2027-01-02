'use client'

// Amgo 3D — "นำเข้าไฟล์": pick the program by its logo → how to export (2D plan / 3D model) →
// drop a file (owner 2 Jan 2027 · spec §5.1, 03_IMPORT.md). Text comes from lib/constants/d3ImportGuide.json.
// Round 1: the guide, copy-to-chat, and a wrong-extension check that explains how to convert.
// Saving GLB/STL into the furniture library comes in round 2 (d3_assets).

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Box, ClipboardCopy, ExternalLink, FileUp, Shapes, Sofa, Upload } from 'lucide-react'
import * as icons from 'simple-icons'
import { Button, Alert } from '@/components/aoo'
import { PageHeader, SectionCard } from '@/components/shared'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import guide from '@/lib/constants/d3ImportGuide.json'
import AssetModal from '@/components/d3/AssetModal'
import { fileKind } from '@/lib/d3/modelFile'

type App = (typeof guide.apps)[number]
type Steps = { format: string; steps: string[] } | null

function AppLogo({ app }: { app: App }) {
  const key = app.logo && app.logo.source === 'simple-icons' ? (app.logo as { key: string }).key : null
  const icon = key ? (icons as unknown as Record<string, { path: string; hex: string; title: string } | undefined>)[key] : undefined
  // no official file yet → the name only (never draw a look-alike logo)
  if (!icon) return <Shapes size={32} className="text-gray-400" aria-hidden />
  return (
    <svg viewBox="0 0 24 24" className="d3-logo" role="img" aria-label={icon.title} fill={`#${icon.hex}`}>
      <path d={icon.path} />
    </svg>
  )
}

const copyText = (app: App) =>
  [
    `วิธีส่งออกไฟล์จาก ${app.name} ให้ Amgo 3D`,
    ...(app.plan2d ? [`แปลน 2D → ${app.plan2d.format}`, ...app.plan2d.steps.map((s, i) => `ข้อ ${i + 1}) ${s}`)] : []),
    ...(app.model3d ? [`โมเดล 3D → ${app.model3d.format}`, ...app.model3d.steps.map((s, i) => `ข้อ ${i + 1}) ${s}`)] : []),
    ...app.notes.map((n) => `• ${n}`),
  ].join('\n')

function StepList({ title, s }: { title: string; s: Steps }) {
  if (!s) return null
  return (
    <div className="aoo-stack-sm">
      <p className="font-semibold text-gray-800">
        {title} → ไฟล์ <span className="text-[var(--accent)]">.{s.format.toLowerCase()}</span>
      </p>
      <ol className="list-decimal space-y-1 pl-5 text-gray-700">
        {s.steps.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ol>
    </div>
  )
}

export default function D3ImportPage() {
  const router = useRouter()
  const { userData } = useAuth()
  const { showToast } = useToast()
  const [appId, setAppId] = useState<string | null>(null)
  const [check, setCheck] = useState<{ name: string; kind: 'ok' | 'later' | 'convert' | 'unknown'; app?: App } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (userData && !userData.canCreate3d) router.push('/unauthorized')
  }, [userData, router])

  const app = guide.apps.find((a) => a.id === appId) ?? null
  const accept1 = useMemo(() => [...guide.accept_phase1.plan, ...guide.accept_phase1.model], [])

  const onFile = (f: File | undefined) => {
    if (!f) return
    setFile(f)
    const ext = `.${f.name.split('.').pop()?.toLowerCase() ?? ''}`
    if (accept1.includes(ext)) return setCheck({ name: f.name, kind: 'ok' })
    const owner = guide.apps.find((a) => (a.native as string[]).includes(ext))
    if (owner) {
      setAppId(owner.id)
      return setCheck({ name: f.name, kind: 'convert', app: owner })
    }
    if (guide.accept_phase2.includes(ext)) return setCheck({ name: f.name, kind: 'later' })
    setCheck({ name: f.name, kind: 'unknown' })
  }

  return (
    <div className="aoo-stack">
      <PageHeader title="นำเข้าไฟล์" description="จำง่าย ๆ: แปลน 2D ใช้ DXF · โมเดล 3D ใช้ GLB ถ้าไม่มีใช้ STL" icon={Upload} backHref="/3d" />

      <SectionCard title="ขั้น 1 เลือกโปรแกรมที่ใช้">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
          {guide.apps.map((a) => (
            <button
              key={a.id}
              type="button"
              className="aoo-tile flex flex-col items-center gap-2 rounded-xl p-3 text-center"
              aria-pressed={appId === a.id}
              onClick={() => setAppId(a.id)}
            >
              <AppLogo app={a} />
              <span className="text-xs text-gray-700">{a.name}</span>
            </button>
          ))}
        </div>
      </SectionCard>

      {app && (
        <SectionCard
          title={`ขั้น 2 วิธีส่งออกจาก ${app.name}`}
          actions={
            <Button
              variant="secondary"
              size="sm"
              icon={ClipboardCopy}
              onClick={async () => {
                await navigator.clipboard.writeText(copyText(app))
                showToast('คัดลอกแล้ว ส่งให้คนเขียนแบบทางแชตได้เลย')
              }}
            >
              คัดลอกวิธีทำ
            </Button>
          }
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <StepList title="แปลน 2D" s={app.plan2d} />
            <StepList title="โมเดล 3D" s={app.model3d} />
          </div>
          {app.notes.length > 0 && (
            <ul className="mt-3 space-y-1 rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
              {app.notes.map((n, i) => (
                <li key={i}>• {n}</li>
              ))}
            </ul>
          )}
          {app.ref && (
            <a href={app.ref} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-gray-500 underline">
              <ExternalLink size={12} /> คู่มือของโปรแกรม
            </a>
          )}
        </SectionCard>
      )}

      <SectionCard title="ขั้น 3 ลากไฟล์มาวาง">
        <div className="aoo-stack-sm">
          <button
            type="button"
            className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-gray-200 p-6 text-gray-500"
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              onFile(e.dataTransfer.files?.[0])
            }}
          >
            <FileUp size={28} />
            <span>แตะเพื่อเลือกไฟล์ หรือลากมาวาง · รับ {accept1.join(' ')}</span>
          </button>
          <input ref={input} type="file" hidden onChange={(e) => onFile(e.target.files?.[0])} />

          {check?.kind === 'ok' && file && (
            <Alert tone={fileKind(file.name) === 'unknown' ? 'warning' : 'success'} title={check.name}>
              {fileKind(file.name) === 'plan'
                ? 'แปลน DXF — การวาด/นำเข้าแปลนบ้านจาก DXF มาในขั้นถัดไป ตอนนี้แนบเป็น "แบบ 2D" ของเฟอร์นิเจอร์ได้'
                : fileKind(file.name) === 'unknown'
                  ? 'ไฟล์ .gltf มักแยกเป็นหลายไฟล์ ให้ส่งออกเป็น GLB (ไฟล์เดียว) แทน'
                  : 'ไฟล์ใช้ได้ — บันทึกเข้าคลังเฟอร์นิเจอร์ได้เลย จะให้เลือกหน่วย ดูตัวอย่าง และยืนยันขนาดก่อนบันทึก'}
              {fileKind(file.name) !== 'unknown' && (
                <div className="mt-2">
                  <Button size="sm" icon={Sofa} onClick={() => setSaving(true)}>บันทึกเข้าคลังเฟอร์นิเจอร์</Button>
                </div>
              )}
            </Alert>
          )}
          {check?.kind === 'convert' && check.app && (
            <Alert tone="warning" title={`${check.name} เป็นไฟล์ต้นฉบับของ ${check.app.name}`}>
              เว็บเปิดไฟล์นี้ตรง ๆ ไม่ได้ ต้องส่งออกก่อน — ดูวิธีของ {check.app.name} ด้านบน
              {check.app.plan2d && ` (แปลน → ${check.app.plan2d.format})`}
              {check.app.model3d && ` (โมเดล → ${check.app.model3d.format})`}
              {file && fileKind(file.name) === 'keep' && (
                <div className="mt-2">
                  <Button size="sm" variant="secondary" icon={Sofa} onClick={() => setSaving(true)}>เก็บไฟล์นี้ไว้กับเฟอร์นิเจอร์ในคลัง (แสดงเป็นกล่องตามขนาด)</Button>
                </div>
              )}
            </Alert>
          )}
          {check?.kind === 'later' && (
            <Alert tone="warning" title={check.name}>
              ไฟล์ชนิดนี้รองรับในรอบสอง ตอนนี้ให้ส่งออกเป็น GLB หรือ STL แทน
            </Alert>
          )}
          {check?.kind === 'unknown' && (
            <Alert tone="error" title={check.name}>
              ไม่รู้จักไฟล์ชนิดนี้ — เลือกโปรแกรมที่ใช้ในขั้น 1 แล้วทำตามวิธีส่งออก
            </Alert>
          )}
        </div>
      </SectionCard>

      {saving && file && (
        <AssetModal
          open
          onClose={() => setSaving(false)}
          canSeeCost={!!userData?.canCreate3d}
          ownerId={userData?.id ?? ''}
          initialFile={file}
          onSaved={() => router.push('/3d/library')}
        />
      )}

      <p className="flex items-center gap-1 text-xs text-gray-400">
        <Box size={12} /> โลโก้และชื่อโปรแกรมเป็นเครื่องหมายการค้าของเจ้าของแต่ละราย Amgo ไม่ได้เป็นพันธมิตรกับโปรแกรมเหล่านี้
      </p>
    </div>
  )
}
