// Full DataTable (aoocommerce port, 9 Dec 2569): column resize/reorder/hide · sort · pagination with rows per page ·
// selection · inline edit · sub-rows · phone cards. The light table stays at components/shared/DataTable.
export { default as DataGrid } from './DataTable'
export type { DataTableColumn as DataGridColumn, DataTableProps as DataGridProps, SortDir, EditConfig, RowExpandControl } from './DataTable'
export { RECORDS_PER_PAGE_OPTIONS, DEFAULT_RECORDS_PER_PAGE } from './TablePagination'
export { default as ColumnSettingsDropdown } from './ColumnSettingsDropdown'
export { useColumnToggle } from './useColumnToggle'
export type { DtText } from './strings'
