// การ์ดเนื้อหามาตรฐาน — look in `.aoo-section` (globals.css): same frame as .aoo-card, padding --card-pad, no shadow (brand book v2)
//
// กติกา: หน้าไหนต้องการกล่องหุ้มเนื้อหา ใช้ตัวนี้เสมอ ห้ามเขียน div rounded-xl
// มือเปล่า — เจ้าของทัก 13 ส.ค. 69 ว่า container แต่ละหน้าไม่เหมือนกัน

import type { ReactNode } from 'react'

export default function SectionCard({
  title,
  description,
  children,
  className = '',
  flushMobile = false,
  flush = false,
  actions,
}: {
  /** หัวข้อของกล่อง (ไม่ใส่ = ไม่มีแถวหัว) */
  title?: ReactNode
  /** คำอธิบายบรรทัดเล็กใต้หัวข้อ */
  description?: ReactNode
  children: ReactNode
  className?: string
  /** No frame on phones (< md): use when the content is a DataGrid/list that turns into its own
   *  cards on mobile, so phones never show a card inside a card (owner 25 Dec 2569). */
  flushMobile?: boolean
  /** No frame at any width: heading + content sit on the page. Use when the content (a DataGrid) already
   *  has its own frame and header band, so desktop does not show a frame inside a frame (owner 25 Dec 2569). */
  flush?: boolean
  /** small controls on the right of the title row (view toggle, button) — owner 26 Dec 2569 */
  actions?: ReactNode
}) {
  const frame = flush
    ? ''
    : flushMobile
    ? 'aoo-section aoo-section--flush-mobile'
    : 'aoo-section'
  return (
    <section className={`${frame} ${className}`}>
      {/* เป็น div ไม่ใช่ p — หลายหน้าส่งแถวหัวข้อที่มีปุ่ม/ป้ายเข้ามา ถ้าเป็น p
          แล้วมี div ซ้อนข้างในจะเป็น HTML ที่ไม่ถูกต้อง (React ฟ้อง hydration error) */}
      {(title || actions) && (
        <div className={`aoo-card-head ${description ? 'mb-1' : 'mb-3'}`}>
          {title && <div className="aoo-card-title">{title}</div>}
          {actions && <div className="aoo-card-actions">{actions}</div>}
        </div>
      )}
      {description && <p className="aoo-card-desc mb-3">{description}</p>}
      {children}
    </section>
  )
}
