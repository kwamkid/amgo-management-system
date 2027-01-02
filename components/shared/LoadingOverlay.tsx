'use client'

// Saving a batch (import, bulk approve, many rows) — blocks the screen so nobody presses twice, shows progress.
// Part of the central loading kit (see TechLoader.tsx). Look = globals.css `.aoo-loader-overlay*`.
import { Button, Progress } from '@/components/aoo'
import { LoaderFriends } from './TechLoader'

export default function LoadingOverlay({
  open,
  title,
  message,
  progress,
  onCancel,
  cancelLabel = 'ยกเลิก',
}: {
  open: boolean
  title: string
  message?: string
  /** 0–100; leave out when the length is unknown */
  progress?: number
  onCancel?: () => void
  cancelLabel?: string
}) {
  if (!open) return null
  return (
    <div className="aoo-loader-overlay" role="alertdialog" aria-busy="true" aria-label={title}>
      <div className="aoo-loader-overlay__card">
        <LoaderFriends size="md" />
        <p className="aoo-loader-overlay__title">{title}</p>
        {message && <p className="aoo-loader__label">{message}</p>}
        {progress != null && (
          <div className="aoo-loader-overlay__bar">
            <Progress value={progress} />
            <span>{Math.round(progress)}%</span>
          </div>
        )}
        <p className="aoo-loader-overlay__warn">อย่าเพิ่งปิดหน้านี้</p>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
      </div>
    </div>
  )
}
