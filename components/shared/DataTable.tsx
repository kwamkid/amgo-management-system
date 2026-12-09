'use client'

import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { DataGrid, type DataGridColumn } from '@/components/aoo/data-table'

/**
 * DataTable — the older column API, now drawn by the ONE central table `DataGrid`
 * (components/aoo/data-table, owner 9 Dec 2569: "ทุกตัวใช้ของกลางหมด").
 * Every page on it gets the same table: resize/reorder/hide columns, phone cards, empty state.
 * New pages: use `DataGrid` directly (label/render/defaultWidth, built-in paging). Pages here keep
 * paging themselves (TableFooter), so the grid's own pager is off.
 *
 * <DataTable
 *   columns={[
 *     { key: 'name', header: 'ชื่อ', cell: (r) => r.full_name },
 *     { key: 'hours', header: 'ชั่วโมง', align: 'right', cell: (r) => r.total_hours },
 *   ]}
 *   rows={records}
 *   rowKey={(r) => r.id}
 * />
 */

export type Column<T> = {
  key: string
  header: ReactNode
  cell: (row: T, index: number) => ReactNode
  align?: 'left' | 'right' | 'center'
  /** default width (px) */
  width?: number
  /** not shown in the phone card */
  hideOnMobile?: boolean
  /** first column sticks when scrolling sideways (whole table becomes `sticky`) */
  sticky?: boolean
  /** bold title of the phone card — default: the first column */
  mobilePrimary?: boolean
  /** label in the phone card / column menu when `header` is not text */
  mobileLabel?: string
  /** floats at the card's bottom-right without a label — row "…" menu */
  mobileFooterAction?: boolean
  /** makes the header clickable to sort: asc → desc → original order, empty values last */
  sortValue?: (row: T) => string | number | null | undefined
}

export type SortState = { key: string; dir: 'asc' | 'desc' } | null

/** Sort rows by a column's sortValue — for pages that slice pages themselves and must sort first */
export function sortRows<T>(rows: T[], columns: Column<T>[], sort: SortState): T[] {
  if (!sort) return rows
  const col = columns.find((c) => c.key === sort.key)
  if (!col?.sortValue) return rows

  const dir = sort.dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const va = col.sortValue!(a)
    const vb = col.sortValue!(b)
    if (va == null && vb == null) return 0
    if (va == null) return 1
    if (vb == null) return -1
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
    return String(va).localeCompare(String(vb), 'th') * dir
  })
}

export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  emptyTitle = 'ยังไม่มีข้อมูล',
  emptyBody,
  emptyAction,
  onRowClick,
  rowClassName,
  footer,
  sort,
  onSortChange,
  storageKey,
}: {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T, index: number) => string
  loading?: boolean
  emptyTitle?: ReactNode
  emptyBody?: ReactNode
  emptyAction?: ReactNode
  onRowClick?: (row: T) => void
  rowClassName?: (row: T) => string | undefined
  footer?: ReactNode
  /** sort + onSortChange together = the page sorts (it pages itself) · none = the table sorts all rows */
  sort?: SortState
  onSortChange?: (sort: SortState) => void
  /** where column widths/order are remembered — default: this page's path + its column keys */
  storageKey?: string
}) {
  const pathname = usePathname()
  const hasPrimary = columns.some((c) => c.mobilePrimary)
  const gridColumns = useMemo<DataGridColumn<T>[]>(
    () =>
      columns.map((c, i) => {
        const text = typeof c.header === 'string' ? c.header : undefined
        return {
          key: c.key,
          label: c.mobileLabel ?? (text || c.key),
          header: text === undefined || text === '' ? c.header : undefined,
          render: c.cell,
          align: c.align,
          defaultWidth: c.width,
          hideMobile: c.hideOnMobile,
          mobilePrimary: c.mobilePrimary || (!hasPrimary && i === 0 && !c.mobileFooterAction),
          mobileFooterAction: c.mobileFooterAction,
          // the old table sorted only columns with sortValue
          sortable: !!c.sortValue,
          sortValue: c.sortValue,
          // name / menu columns stay on
          alwaysVisible: i === 0 || !text || c.mobileFooterAction,
        }
      }),
    [columns, hasPrimary],
  )
  const index = useMemo(() => new Map(rows.map((r, i) => [r, i])), [rows])

  return (
    <DataGrid<T>
      storageKey={storageKey ?? `${pathname}:${columns.map((c) => c.key).join(',')}`}
      columns={gridColumns}
      data={rows}
      getRowId={(r) => rowKey(r, index.get(r) ?? 0)}
      loading={loading}
      hidePagination
      showRecordCount={false}
      sticky={columns.some((c) => c.sticky)}
      onRowClick={onRowClick}
      rowClassName={rowClassName ? (r) => rowClassName(r) ?? '' : undefined}
      emptyMessage={emptyTitle}
      emptyBody={emptyBody}
      emptyAction={emptyAction}
      footer={footer}
      {...(onSortChange
        ? {
            sortBy: sort?.key,
            sortDir: sort?.dir,
            onSort: (key: string, dir: 'asc' | 'desc' | null) => onSortChange(dir ? { key, dir } : null),
          }
        : {})}
    />
  )
}
