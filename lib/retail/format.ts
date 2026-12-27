// Number/date formatting shared by the /retail page and its all-brands overview.
export const n0 = (v: number) => Math.round(v).toLocaleString('th-TH')
export const n1 = (v: number) => v.toLocaleString('th-TH', { maximumFractionDigits: 1 })
export const baht = (v: number) => `${Math.round(v).toLocaleString('th-TH')} ฿`
export const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : '-')
export const isoDaysAgo = (d: number) => new Date(Date.now() + 7 * 3600e3 - d * 864e5).toISOString().slice(0, 10)
export const thDate = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' }) : '-')
/** short Thai weekday of an ISO date, e.g. 'ส.' */
export const thWeekday = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('th-TH', { weekday: 'short', timeZone: 'UTC' })
