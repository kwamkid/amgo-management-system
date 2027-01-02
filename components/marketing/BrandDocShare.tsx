'use client'

// Share a brand book / marketing plan (owner 2 Jan 2570): admin picks who may open it —
// brand team only · everyone in the company · anyone with the link (public /b/<token>).
import { useState } from 'react'
import { Building2, Copy, Globe, Lock, RefreshCw } from 'lucide-react'
import { Button, ChoiceTiles, Input, Modal } from '@/components/aoo'
import { useToast } from '@/hooks/useToast'
import {
  BRAND_DOC_SHARE_MODES,
  brandDocPublicUrl,
  setBrandDocShare,
  type BrandDocKind,
  type BrandDocShareMode,
} from '@/lib/services/brandDocService'

const ICON = { internal: Lock, staff: Building2, public: Globe } as const

export function BrandDocShare({
  open,
  onClose,
  brand,
  kind,
  mode,
  token,
  onChange,
}: {
  open: boolean
  onClose: () => void
  brand: string
  kind: BrandDocKind
  mode: BrandDocShareMode
  token: string | null
  onChange: (mode: BrandDocShareMode, token: string | null) => void
}) {
  const { showToast } = useToast()
  const [busy, setBusy] = useState(false)

  const save = async (next: BrandDocShareMode, rotate = false) => {
    setBusy(true)
    try {
      const out = await setBrandDocShare(brand, kind, next, rotate)
      onChange(out.mode, out.token)
      showToast(rotate ? 'สร้างลิงก์ใหม่แล้ว ลิงก์เก่าใช้ไม่ได้' : 'บันทึกการแชร์แล้ว')
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const link = mode === 'public' && token ? brandDocPublicUrl(token) : typeof window === 'undefined' ? '' : window.location.href.split('#')[0]
  const copy = () =>
    navigator.clipboard?.writeText(link).then(
      () => showToast('คัดลอกลิงก์แล้ว'),
      () => showToast('คัดลอกไม่ได้', 'error'),
    )

  return (
    <Modal open={open} onClose={onClose} title="แชร์" description="เลือกว่าใครเปิดเอกสารนี้ได้" maxWidth={560}>
      <div className="aoo-stack-sm">
        <ChoiceTiles
          ariaLabel="ใครเปิดได้"
          columns={1}
          mobileColumns={1}
          value={mode}
          onChange={(v) => v !== mode && !busy && save(v as BrandDocShareMode)}
          options={BRAND_DOC_SHARE_MODES.map((m) => ({ value: m.mode, label: m.label, hint: m.hint, icon: ICON[m.mode] }))}
        />
        <div className="flex items-center gap-2">
          <Input value={link} readOnly aria-label="ลิงก์" className="flex-1" />
          <Button variant="primary" icon={Copy} onClick={copy} disabled={!link}>
            คัดลอก
          </Button>
        </div>
        {mode === 'public' ? (
          <Button variant="ghost" icon={RefreshCw} loading={busy} onClick={() => save('public', true)}>
            สร้างลิงก์ใหม่ (ลิงก์เก่าจะเปิดไม่ได้)
          </Button>
        ) : null}
      </div>
    </Modal>
  )
}
