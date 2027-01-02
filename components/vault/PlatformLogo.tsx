// โลโก้แพลตฟอร์มของหน้า /vault — ไฟล์อยู่ public/platforms/ ใช้ร่วมกับแท็บกรอง
// Shopee · Lazada · TikTok · TikTok Shop จาก aoocommerce · ที่เหลือจาก simple-icons (CC0)
// แพลตฟอร์มที่เพิ่มเองไม่มีไฟล์ จึงเป็นตัวย่อบนพื้นเทา

import type { VaultPlatform } from '@/lib/vault/platforms'
import { Logo, type LogoSize } from '@/components/aoo'

const PX: Record<LogoSize, number> = { xs: 16, sm: 20, md: 28, lg: 36, xl: 44, '2xl': 96 }

export default function PlatformLogo({ platform, size = 'lg' }: { platform: VaultPlatform; size?: LogoSize }) {
  if (platform.logo) return <Logo src={platform.logo} alt={platform.label} size={size} />
  // typed-in platform: short name on its colour, same box size as a logo
  const px = PX[size]
  return (
    <svg width={px} height={px} viewBox="0 0 32 32" role="img" aria-label={platform.label} className="shrink-0">
      <rect width="32" height="32" rx="7" fill={platform.color} />
      <text x="16" y="21" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">
        {platform.short}
      </text>
    </svg>
  )
}
