// โลโก้ธนาคาร + ตัวย่อ (SCB, KBANK …) — ใช้ทุกที่ที่โชว์ธนาคาร (เจ้าของ 27 พ.ย. 69: อยากเห็นโลโก้ ไม่ใช่ชื่อเต็ม)
// BankLogo = รูปอย่างเดียว (ใส่เป็น icon ของ SelectMenu) · BankBadge = รูป + ตัวย่อ

import { getBank } from '@/lib/constants/banks'
import { Logo, type LogoSize } from '@/components/aoo'

export function BankLogo({ bank, size = 'sm' }: { bank: string | null | undefined; size?: LogoSize }) {
  const b = getBank(bank)
  if (!b) return null
  return <Logo src={b.logo} alt={b.code} size={size} />
}

export default function BankBadge({ bank, size = 'sm' }: { bank: string | null | undefined; size?: LogoSize }) {
  const b = getBank(bank)
  if (!b) return null
  return (
    <span className="inline-flex items-center gap-1 align-middle" title={b.nameTh}>
      <BankLogo bank={bank} size={size} />
      <span className="text-xs font-semibold text-gray-700">{b.code}</span>
    </span>
  )
}
