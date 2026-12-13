'use client'

// Ready-made email to copy (owner 14 Dec 2569): pick a language → see subject + body → copy each into the mail app.
// Look lives in `.aoo-msg*` (globals.css). Used by /materials; any page with prepared customer emails can reuse it.
import { useState } from 'react'
import { Copy } from 'lucide-react'
import { Button, Modal } from '@/components/aoo'
import { useToast } from '@/hooks/useToast'
import Segmented from './Segmented'

export interface EmailText {
  subject: string
  body: string
}

export interface EmailCopyModalProps {
  open: boolean
  onClose: () => void
  title: string
  /** languages that have a text, in tab order */
  langs: { value: string; label: string }[]
  text: (lang: string) => EmailText | undefined
}

export default function EmailCopyModal({ open, onClose, title, langs, text }: EmailCopyModalProps) {
  const { showToast } = useToast()
  const [lang, setLang] = useState(langs[0]?.value ?? 'th')
  const t = text(lang)
  const copy = async (s: string, what: string) => {
    await navigator.clipboard.writeText(s)
    showToast(`คัดลอก${what}แล้ว`)
  }
  return (
    <Modal open={open} onClose={onClose} title={title} description="เลือกภาษา แล้วคัดลอกหัวเรื่องกับเนื้อความไปวางในอีเมล · แก้ชื่อผู้รับ/ผู้ส่งตรง …" maxWidth={720}>
      <div className="aoo-msg">
        {langs.length > 1 && <Segmented value={lang} onChange={setLang} options={langs} />}
        {t && (
          <>
            <div className="aoo-msg__block">
              <div className="aoo-msg__head">
                <span className="aoo-msg__label">หัวเรื่อง</span>
                <Button variant="secondary" size="sm" icon={Copy} onClick={() => copy(t.subject, 'หัวเรื่อง')}>คัดลอก</Button>
              </div>
              <div className="aoo-msg__text">{t.subject}</div>
            </div>
            <div className="aoo-msg__block">
              <div className="aoo-msg__head">
                <span className="aoo-msg__label">เนื้อความ</span>
                <Button variant="primary" size="sm" icon={Copy} onClick={() => copy(t.body, 'เนื้อความ')}>คัดลอก</Button>
              </div>
              <div className="aoo-msg__text">{t.body}</div>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
