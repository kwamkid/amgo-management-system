'use client'

// Furniture card — library page and the "add furniture" picker in the 3D tab.

import { Archive, Armchair, Bed, Box, Columns3, Grid2x2, Lamp, Leaf, LayoutPanelLeft, Monitor, Package, Sofa, Star, Store, Table2, Tv } from 'lucide-react'
import { categoryLabel, sizeText, thb, type D3Asset } from '@/lib/services/d3AssetService'

export const CATEGORY_ICON: Record<string, typeof Box> = {
  table: Table2,
  chair: Armchair,
  sofa: Sofa,
  bed: Bed,
  cabinet: Archive,
  lamp: Lamp,
  decor: Leaf,
  appliance: Tv,
  booth_wall: LayoutPanelLeft,
  booth_truss: Columns3,
  booth_floor: Grid2x2,
  booth_counter: Store,
  booth_shelf: Archive,
  booth_podium: Package,
  booth_sign: Monitor,
  other: Box,
}

export function AssetCard({ a, fav, onOpen, onStar, action }: { a: D3Asset; fav?: boolean; onOpen: () => void; onStar?: () => void; action?: React.ReactNode }) {
  const Icon = CATEGORY_ICON[a.category] ?? Box
  return (
    <div className="d3-asset">
      <button type="button" className="d3-asset__main" onClick={onOpen}>
        <span className="d3-asset__cover" style={{ '--swatch': a.color } as React.CSSProperties}>
          <Icon size={36} />
          {a.modelKind === 'glb' && <span className="d3-asset__badge">3D</span>}
        </span>
        <span className="d3-asset__body">
          <span className="block truncate font-semibold text-gray-800">{a.name}</span>
          <span className="block truncate text-xs text-gray-500">{categoryLabel(a.category)}{sizeText(a) ? ` · ${sizeText(a)}` : ''}</span>
          <span className="block truncate text-xs text-gray-400">
            {a.price != null ? thb(a.price) : ''}
            {a.vendor ? `${a.price != null ? ' · ' : ''}${a.vendor}` : ''}
          </span>
        </span>
      </button>
      {onStar && (
        <button type="button" className="d3-asset__star" aria-pressed={!!fav} aria-label={fav ? 'เลิกชอบ' : 'ชอบ'} onClick={onStar}>
          <Star size={18} />
        </button>
      )}
      {action}
    </div>
  )
}
