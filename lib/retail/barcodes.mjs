// The Mall group barcodes (owner 26 Dec 2569): one article per brand × price step, not one per product.
// Plain ESM so both the /retail page (TS) and scripts/retail-barcodes.mjs (node) use the same label rules.

/**
 * Price step of a The Mall article name: _NOR / _N / _NORMAL = ราคาปกติ · _10 / _10% = ลด 10% ·
 * _P110 / _P140-50 / _SPECIAL_P1 = The Mall promotion code (meaning not published → shown as is).
 * @param {string | null | undefined} name
 * @returns {string}
 */
export function articleStep(name) {
  const n = String(name ?? '').toUpperCase()
  if (/(_N|_NOR|_NORMAL)$/.test(n) || /_0?NORMAL/.test(n)) return 'ราคาปกติ'
  const d = /_(\d{2})%?$/.exec(n)
  if (d) return `ลด ${d[1]}%`
  const p = /_(?:SPECIAL_)?(P\d+(?:-\d+)?)$/.exec(n)
  if (p) return `โปร ${p[1]}${/SPECIAL/.test(n) ? ' (พิเศษ)' : ''}`
  return ''
}
