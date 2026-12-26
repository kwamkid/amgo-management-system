// lib/cron/schedule.ts
//
// ตารางงานตามเวลาทั้งหมดของระบบ — ที่เดียว (เจ้าของ 20 พ.ย. 69 "ปรับ cron ให้เป็นแบบกลาง ๆ")
// cron-job.org เหลืองานเดียว: GET /api/cron/tick ทุก 10 นาที · tick ดูตารางนี้ว่างานไหนถึงรอบ
// เพิ่มงานใหม่ = เพิ่มแถวที่นี่ (+ ตัวรันใน lib/cron/runner.ts) ไม่ต้องเข้า cron-job.org อีก
//
// กติกาล้วน ไม่แตะฐานข้อมูล (ทดสอบด้วย node ตรง ๆ ได้ → ห้ามใช้ '@/' alias)
//
// ── รอบ (slot) ────────────────────────────────────────────────────────
// daily  'HH:MM' (+ until)  → รอบละวัน · tick แรกที่เลยเวลา (และยังไม่เลย until) ได้ทำ
//                             tick หายไปบางรอบก็ตามทันในวันเดียวกัน · ไม่ข้ามไปทำวันถัดไป
// every  N นาที              → รอบละ N นาทีนับจากเที่ยงคืนไทย · tick แรกในช่วงนั้นได้ทำ
// ล็อกรอบอยู่ที่ cron_runs (primary key job+slot) — tick ซ้ำ/ชนกันได้ทำแค่ครั้งเดียว
//
// ── inline / http ─────────────────────────────────────────────────────
// inline = เรียกฟังก์ชันใน tick เลย (งานเบา ไม่เสีย invocation เพิ่ม)
// http   = ยิงไปที่ route ของงานนั้น (งานหนัก มีเวลา maxDuration ของตัวเอง)
// whenQueued = ยิงเฉพาะตอนมีงานค้างในคิว (ปกติงานเริ่มเองตอนลงคิว — tick เป็นตัวสำรอง)

export type CronWhen = { daily: string; until?: string } | { every: number }

/**
 * Groups (owner 2026-11-23, same as aoocommerce lib/cron/groups.ts): cron-job.org has one job per
 * group → GET /api/cron/<group> every 10 min with "Notify on failure" on, so a failure e-mail names
 * the group. /api/cron/tick = every group at once (kept for testing / transition).
 */
export const CRON_GROUPS = {
  people: 'คน (กะ · เตือน · วันเกิด · เงินเดือน)',
  web: 'เว็บลูกค้า (ตรวจ · ล่ม · หมดอายุ · คิวงานเว็บ)',
  data: 'ข้อมูล (SEO · ยอดขาย · ล้างรูป)',
} as const
export type CronGroup = keyof typeof CRON_GROUPS
export const isCronGroup = (g: string): g is CronGroup => g in CRON_GROUPS

export interface CronJob {
  key: string
  label: string
  group: CronGroup
  when: CronWhen
  run: 'inline' | { http: string }
  whenQueued?: boolean
}

export const CRON_JOBS: CronJob[] = [
  // คน
  { key: 'auto-checkout', label: 'ปิดกะให้คนที่ลืมเช็คเอาท์', group: 'people', when: { daily: '00:05', until: '06:00' }, run: 'inline' },
  { key: 'checkout-reminder', label: 'เตือนให้เช็คเอาท์ (push)', group: 'people', when: { every: 30 }, run: 'inline' },
  { key: 'task-reminders', label: 'เตือนงานรายวัน (push)', group: 'people', when: { daily: '08:30', until: '20:00' }, run: 'inline' },
  { key: 'birthday', label: 'อวยพรวันเกิด (Discord)', group: 'people', when: { daily: '09:30', until: '21:00' }, run: 'inline' },
  // ตัดยอดต้องจบในวันนั้น — ข้ามเที่ยงคืนแล้ว "วันนี้" เปลี่ยน ห้ามตามทำ
  { key: 'payroll-cutoff', label: 'ตัดยอดเงินเดือน', group: 'people', when: { daily: '23:30', until: '23:59' }, run: 'inline' },
  { key: 'cleanup-photos', label: 'ลบรูปเก่าเกิน 60 วัน + เสียงเก่า', group: 'data', when: { daily: '03:30', until: '08:00' }, run: { http: '/api/cron/cleanup-photos' } },
  // เว็บ
  { key: 'web-nightly', label: 'ตรวจเว็บประจำคืน', group: 'web', when: { daily: '02:00', until: '06:00' }, run: { http: '/api/web/nightly' } },
  { key: 'web-expiry', label: 'เตือนวันหมดอายุ โดเมน/โฮสต์/SSL', group: 'web', when: { daily: '09:00', until: '18:00' }, run: { http: '/api/web/expiry' } },
  { key: 'web-uptime', label: 'เช็คเว็บล่ม', group: 'web', when: { every: 180 }, run: { http: '/api/web/uptime' } },
  { key: 'web-jobs', label: 'ไล่คิวงานเว็บ + คิวกลาง (สำรอง)', group: 'web', when: { every: 10 }, run: { http: '/api/web/jobs/next' }, whenQueued: true },
  // แผนการตลาด — ยอดขาย aoo + โพสต์ + ผู้ติดตาม/reach 7 วันล่าสุด → marketing_metric_daily
  // 06:30 = หลัง aoosocial เก็บ snapshot ของเมื่อวาน (06:00)
  { key: 'marketing-sales', label: 'ดึงยอดขาย aoo เข้าแผนการตลาด', group: 'data', when: { daily: '06:30', until: '12:00' }, run: { http: '/api/cron/marketing-sales' } },
  // ห้าง: push แจ้งเตือนสต็อก (หมด·ยังขายได้ + ใกล้หมด) — หลัง Central ฟีด 07:30 · ลงคิวห้างละงาน
  { key: 'retail-alerts', label: 'แจ้งเตือนสต็อกห้าง (push)', group: 'data', when: { daily: '08:00', until: '12:00' }, run: { http: '/api/cron/retail-alerts' } },
  // SEO
  { key: 'seo-daily', label: 'SEO รายวัน: GSC + อันดับ + AEO + Bing', group: 'data', when: { daily: '04:00', until: '08:00' }, run: { http: '/api/cron/seo/gsc-daily' } },
]

const BKK_OFFSET_MS = 7 * 3_600_000
const pad = (n: number) => String(n).padStart(2, '0')
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** เวลาไทยตอนนี้: วันที่ + นาทีนับจากเที่ยงคืน */
export function bangkokNow(now: Date): { date: string; min: number } {
  const t = new Date(now.getTime() + BKK_OFFSET_MS)
  return {
    date: `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`,
    min: t.getUTCHours() * 60 + t.getUTCMinutes(),
  }
}

/** รอบปัจจุบันของงานนี้ — null = ยังไม่ถึง / เลยกรอบเวลาของวันนี้แล้ว */
export function slotFor(job: CronJob, now: Date): string | null {
  const { date, min } = bangkokNow(now)
  if ('daily' in job.when) {
    if (min < toMin(job.when.daily)) return null
    if (job.when.until && min > toMin(job.when.until)) return null
    return date
  }
  const start = Math.floor(min / job.when.every) * job.when.every
  return `${date}T${pad(Math.floor(start / 60))}:${pad(start % 60)}`
}

/** งานที่อยู่ในรอบตอนนี้ (ยังไม่รู้ว่าทำไปหรือยัง — ล็อกที่ cron_runs ตัดสิน) */
export function currentSlots(now: Date, jobs: CronJob[] = CRON_JOBS): { job: CronJob; slot: string }[] {
  return jobs.flatMap((job) => {
    const slot = slotFor(job, now)
    return slot ? [{ job, slot }] : []
  })
}
