// GET /api/retail?chain=central&brand=hape&from=YYYY-MM-DD — one brand's stock, sales (from `from`) and GP for /retail
// Access: lib/services/retail/retailRead.ts retailGuard (admin · manager · brand manager own brands; GP = admin + own-brand managers)
import { NextRequest, NextResponse } from 'next/server'
import { isRetailChain } from '@/lib/constants/retailBrands'
import { loadRetailBrand, retailGuard } from '@/lib/services/retail/retailRead'

export async function GET(req: NextRequest) {
  const acc = await retailGuard()
  if (acc instanceof NextResponse) return acc
  const p = req.nextUrl.searchParams
  const chain = p.get('chain') ?? 'central'
  if (!isRetailChain(chain)) return NextResponse.json({ error: 'chain' }, { status: 400 })
  const brand = p.get('brand') ?? acc.brands[0]
  if (!acc.brands.includes(brand)) return NextResponse.json({ error: 'Forbidden', access: acc }, { status: 403 })
  const from = /^\d{4}-\d{2}-\d{2}$/.test(p.get('from') ?? '') ? (p.get('from') as string) : new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10)
  try {
    const data = await loadRetailBrand(chain, brand, from, acc.gpBrands.includes(brand), acc.profit)
    return NextResponse.json({ access: acc, from, ...data })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
