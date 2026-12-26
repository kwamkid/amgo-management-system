// POST /api/bot/retail-feed — retail chain stock / sales / GP billing from the Hermes VPS (owner 25 Dec 2569)
//   superadmin key only (Jarvis key, /root/central_connect.py). Send ≤ 3,000 rows per call.
//   { chain, kind: 'stock',   date, part, last, rows: [{ storeNo, storeName, brandCode, sku, name, barcode, model, color, size, price, qty }] }
//   { chain, kind: 'sales',   last, rows: [{ date, storeNo, storeName, brandCode, sku, name, barcode, price, qty, gross, discount }] }
//   { chain, kind: 'billing', periodFrom, periodTo, part, last, rows: [{ storeNo, storeName, brandCode, upc, name, reference,
//       gpRegularPct, gpSpecialPct, qty, gross, discPromotion, discVip, discCoupon, gpAmount, shareDisc, netPayment, tradeDisc }] }
//   { chain, kind: 'tickets', from, to, part, last, rows: [{ date, storeNo, ticket, brandCode, sku, barcode, name, salesType, qty,
//       unitPrice, gross, discount, discountShare, tender, net, discounts }] } — receipt lines; part 0 replaces every line from..to
//   → { ok, saved, skipped } (skipped = brand code not ours). Page: /retail
import type { NextRequest } from 'next/server'
import { apiError, apiJson, authBotApi, readJson, untyped } from '@/lib/services/bot/botApi'
import { isYmd } from '@/lib/services/bot/botTasks'
import { isRetailChain } from '@/lib/constants/retailBrands'
import { ingestBilling, ingestSales, ingestStock, ingestTickets } from '@/lib/services/retail/retailFeed'
import { retailTag } from '@/lib/services/retail/retailRead'
import { revalidateTag } from 'next/cache'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  const a = await authBotApi(request)
  if ('error' in a) return a.error
  if (a.caller.scope !== 'superadmin') return apiError(403, 'ใช้ได้เฉพาะกุญแจ superadmin')
  const body = await readJson(request)
  if (!body) return apiError(400, 'body ต้องเป็น JSON object')
  const chain = String(body.chain ?? '')
  if (!isRetailChain(chain)) return apiError(400, 'chain ไม่รู้จัก')
  const rows = body.rows
  if (!Array.isArray(rows) || rows.length > 3000) return apiError(400, 'rows ต้องเป็น array ไม่เกิน 3,000 แถว')
  const part = Number(body.part ?? 0)
  const last = body.last !== false
  const sb = untyped(a.caller.sb)
  // new data in → clear the /retail server cache of this chain (lib/services/retail/retailRead.ts loadRetailBrand)
  const done = (r: object) => { if (last) revalidateTag(retailTag(chain), { expire: 0 }); return apiJson({ ok: true, ...r }) }
  try {
    if (body.kind === 'stock') {
      if (!isYmd(body.date)) return apiError(400, 'date ต้องเป็น YYYY-MM-DD')
      return done(await ingestStock(sb, chain, body.date as string, rows, part, last))
    }
    if (body.kind === 'sales') return done(await ingestSales(sb, chain, rows, last))
    if (body.kind === 'billing') {
      if (!isYmd(body.periodFrom) || !isYmd(body.periodTo)) return apiError(400, 'periodFrom / periodTo ต้องเป็น YYYY-MM-DD')
      return done(await ingestBilling(sb, chain, body.periodFrom as string, body.periodTo as string, rows, part, last))
    }
    if (body.kind === 'tickets') {
      if (!isYmd(body.from) || !isYmd(body.to)) return apiError(400, 'from / to ต้องเป็น YYYY-MM-DD')
      return done(await ingestTickets(sb, chain, body.from as string, body.to as string, rows, part, last))
    }
    return apiError(400, 'kind ต้องเป็น stock / sales / billing / tickets')
  } catch (e) {
    await sb.from('retail_feed_runs').insert({ chain, kind: String(body.kind), ok: false, note: (e as Error).message.slice(0, 500) })
    return apiError(500, (e as Error).message)
  }
}
