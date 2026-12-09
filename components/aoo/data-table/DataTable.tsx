'use client';

import { type ReactNode, Fragment, useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import {
  ArrowUp, ArrowDown, ArrowUpDown, GripVertical,
  ChevronRight as ChevronRightIcon, X as CloseIcon, Check as ConfirmIcon, Loader2 as LoadingIcon,
  Package as ProductIcon, RotateCcw as ResetIcon,
} from 'lucide-react';
import {
  DndContext, PointerSensor, useSensor, useSensors, type DragEndEvent,
  closestCenter, MeasuringStrategy,
} from '@dnd-kit/core';
import {
  SortableContext, horizontalListSortingStrategy, useSortable, arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Pagination from './TablePagination';
import ColumnSettingsDropdown from './ColumnSettingsDropdown';
import { useColumnToggle, type ColumnConfig } from './useColumnToggle';
import { NUMERIC_TEXT_INPUT_PROPS, sanitizeNumericInput } from '@/lib/numeric-input';
import { SelectMenu } from '../select-menu';
import { Tip, HelpHint } from './tips';
import { DT_TEXT, DtTextContext, useDtText, type DtText } from './strings';

// ── Types ──

export type SortDir = 'asc' | 'desc';
export type SortValue = string | number | boolean | Date | null | undefined;

const SORT_COLLATOR = new Intl.Collator(['th', 'en'], { numeric: true, sensitivity: 'base' });
const NUMERIC_RE = /^-?\d+(\.\d+)?$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2})?/;

/** Normalise a cell value: numbers (also "863.00") and dates compare as numbers, text by
 *  Thai/English alphabet with digits in numeric order ("A2" < "A10"), empty = null. */
function toSortKey(v: unknown): number | string | null {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof Date) return v.getTime();
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (!s) return null;
  if (NUMERIC_RE.test(s) && s.length < 16) return Number(s);
  if (ISO_DATE_RE.test(s)) { const t = Date.parse(s); if (!Number.isNaN(t)) return t; }
  return s;
}

/** Empty values always go last, whichever direction. */
function compareSortKeys(a: number | string | null, b: number | string | null, dir: SortDir): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  const r = typeof a === 'number' && typeof b === 'number' ? a - b : SORT_COLLATOR.compare(String(a), String(b));
  return dir === 'asc' ? r : -r;
}

function isPlainSortValue(v: unknown): boolean {
  return v == null || ['string', 'number', 'boolean'].includes(typeof v) || v instanceof Date;
}

/** Inline edit input type — controls how the cell becomes editable. */
export type EditInputType = 'text' | 'number' | 'select';

export interface EditConfig<T> {
  /** Input control to render in edit mode. */
  type: EditInputType;
  /** Current value from the row (string/number → input value). */
  getValue: (row: T) => string | number | null | undefined;
  /** Called when user commits the edit (Enter / blur outside / Save). */
  onSave: (row: T, value: string) => void | Promise<void>;
  /** For type='select' — options list. */
  options?: { value: string; label: string }[];
  /** Optional client-side validation. Return error message or null. */
  validate?: (value: string) => string | null;
}

export interface DataTableColumn<T> {
  key: string;
  /** Plain name — column settings menu, phone cards, export */
  label: string;
  /** Rich header in the table (badge, logo…) — `label` is used where text is needed */
  header?: ReactNode;
  /** Phone card: this column is the bold card title (no label) · default card = label : value rows */
  mobilePrimary?: boolean;
  /** Phone card: this cell floats at the card's bottom-right without a label (row "…" menu) */
  mobileFooterAction?: boolean;
  /** Small logo before the label (which side a column belongs to: `PlatformIcon`) · header and auto mobile cards */
  labelIcon?: ReactNode;
  /** Explanation of the column: a `HelpHint` right after the label, in the
   *  header and in auto mobile cards (a custom `mobileCardRender` places its own).
   *  Widen `defaultWidth` by ~22px in `fitWidth` tables. */
  hint?: ReactNode;
  /** Always visible — can't be toggled off */
  alwaysVisible?: boolean;
  /** Default visible (default: true) */
  defaultVisible?: boolean;
  /** Header className (e.g. 'text-right', 'text-center', 'min-w-[200px]') */
  headerClassName?: string;
  /** Cell className */
  cellClassName?: string;
  /** Render cell content */
  render: (row: T, index: number) => ReactNode;
  /** Render mobile card content (if different from table cell) */
  mobileRender?: (row: T, index: number) => ReactNode;
  /** Hide in mobile card view */
  hideMobile?: boolean;
  /** Stop click propagation on this cell (e.g. for action buttons) */
  stopPropagation?: boolean;
  /** Sort by clicking the header.
   *  - Table with `onSort` (server sorts): only columns with `sortable: true`.
   *  - Table without `onSort` holding every row (no server paging): every column whose value
   *    can be read — `sortValue`, else `row[key]` when it is a plain value — sorts itself;
   *    `sortable: false` opts a column out. Paged tables without `onSort` never sort
   *    (sorting one page of rows would mislead). */
  sortable?: boolean;
  /** Value to sort by when the cell renders something else (name + code, formatted money…). */
  sortValue?: (row: T) => SortValue;
  /** Default column width in pixels — only effective when `resizable` is on
   *  somewhere in the table. Otherwise auto. */
  defaultWidth?: number;
  /** Drag-resize this column (default: on for every column — owner 4 Nov 2569). `false` turns it off. Persists to localStorage. */
  resizable?: boolean;
  /** Allow user to drag the header to reorder this column. Persists to localStorage.
   *  Note: alwaysVisible columns (first column / actions) are typically not reorderable. */
  reorderable?: boolean;
  /** Inline cell editing config — click to edit. */
  edit?: EditConfig<T>;
  /** Horizontal alignment of header + cell content. Legacy `headerClassName`
   *  containing `text-center` / `text-right` is honoured for the header too. */
  align?: 'left' | 'center' | 'right';
  /** This column absorbs the table's leftover width (instead of the last
   *  column) and is not resizable. Use on the main text column so a narrow
   *  trailing actions column keeps its declared width. */
  grow?: boolean;
}

/** Header flex justification — from `align`, else from legacy headerClassName text-* */
function headerJustifyClass<T>(col: DataTableColumn<T>): string {
  if (col.align === 'center') return 'justify-center';
  if (col.align === 'right') return 'justify-end';
  const hc = col.headerClassName || '';
  if (/(^|\s)!?text-center(\s|$)/.test(hc)) return 'justify-center';
  if (/(^|\s)!?text-right(\s|$)/.test(hc)) return 'justify-end';
  return '';
}

/** Text alignment class for `align` (header th + body td) */
function alignTextClass<T>(col: DataTableColumn<T>): string {
  if (col.align === 'center') return 'text-center';
  if (col.align === 'right') return 'text-right';
  return '';
}

export interface DataTableProps<T> {
  /** Unique key for localStorage column toggle / widths */
  storageKey: string;
  /** Column definitions */
  columns: DataTableColumn<T>[];
  /** Data rows */
  data: T[];
  /** Every row when the page splits pages itself (fetched all, sliced in the browser): pass
   *  them here instead and DataTable sorts across all rows, then shows page `currentPage`.
   *  `data` is ignored when this is set. */
  allRows?: T[];
  /** First load — rows replaced by a spinner. For refetches pass `refreshing` instead. */
  loading?: boolean;
  /** Refetch in flight — keep the current rows visible but dimmed (spinner only when there are no rows yet).
   *  Pair with `useListFetch` (`loading={list.loading} refreshing={list.fetching}`). */
  refreshing?: boolean;
  /** Get unique row ID */
  getRowId: (row: T) => string;
  /** Row click handler */
  onRowClick?: (row: T) => void;
  /** Row className (e.g. for cancelled/opacity) */
  rowClassName?: (row: T) => string;
  /** Empty state title */
  emptyMessage?: ReactNode;
  /** Empty state line under the title */
  emptyBody?: ReactNode;
  /** Empty state button */
  emptyAction?: ReactNode;
  /** No-pager tables: show "N รายการ" in their small toolbar (off when the page pages itself) */
  showRecordCount?: boolean;
  /** Summary row under the body (desktop table only) — `<td>` cells in column order */
  footer?: ReactNode;
  /** Text of the table chrome (pagination, menus) — default Thai; pages in other languages pass theirs */
  text?: Partial<DtText>;
  /** Empty state icon */
  emptyIcon?: ReactNode;

  // ── Pagination ──
  // All optional: leave them out and DataGrid pages the rows itself (pass every row as `data` or `allRows`).
  currentPage?: number;
  totalPages?: number;
  totalRecords?: number;
  recordsPerPage?: number;
  onPageChange?: (page: number) => void;
  onRecordsPerPageChange?: (limit: number) => void;
  /** Rows per page when DataGrid pages itself (default 20) */
  defaultRecordsPerPage?: number;
  /** Self paging: back to page 1 whenever this changes (search text, filters) */
  pageResetKey?: string;
  /** Preferred: combined handler for limit + page reset in one call (avoids
   *  stale closure issues when state is URL-based). When provided, used
   *  instead of onRecordsPerPageChange + onPageChange(1). */
  onLimitChange?: (limit: number, page: number) => void;
  loadTime?: number | null;
  /** Hide pagination entirely (e.g. small embedded tables). */
  hidePagination?: boolean;

  // ── Selection (optional) ──
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  /** แถวไหนติ๊กได้ (ไม่ส่ง = ติ๊กได้ทุกแถว) — แถวที่ติ๊กไม่ได้ช่องจะจางและกดไม่ลง
   *  และ "เลือกทั้งหมด" จะข้ามให้เอง (ตารางพรีวิวสต็อก: แถวที่ไม่มีอะไรให้ทำ) */
  isRowSelectable?: (row: T) => boolean;
  /** why a row can't be ticked — Tooltip on its disabled checkbox (only rows `isRowSelectable` refuses) */
  rowSelectHint?: (row: T) => string | null;

  /** บังคับให้ความกว้างที่ประกาศไว้เป็นจริง (`table-layout: fixed`) — เนื้อหายาวจะถูกตัด
   *  ไม่ดันคอลัมน์บานจนตารางล้นจอ
   *
   *  ค่าเริ่มต้นของตารางทั้งระบบคือ `auto` (คอลัมน์โตตามเนื้อหา) ซึ่งเหมาะกับหน้า list
   *  ที่อยากให้อ่านข้อความเต็ม ๆ · ตารางที่ต้อง **พอดีจอเดียว** (เครื่องมือตรวจก่อนลงมือ
   *  อย่างพรีวิวสต็อก) ให้เปิดอันนี้ แล้วช่องข้อความใส่ `truncate` เอง */
  fitWidth?: boolean;

  /** Header follows the page scroll, first column stays put when scrolling sideways · no scroll box of
   *  its own · needs a table without tick boxes or expand arrows */
  sticky?: boolean;

  /** ขอบเขตของช่องติ๊กบนหัวตาราง — ไม่ส่ง = แถวในหน้านี้ (พฤติกรรมเดิม)
   *  ตารางที่แบ่งหน้าแล้วอยากให้ "ติ๊กหัวตาราง" หมายถึงทุกแถวที่กรองอยู่ (ไม่ใช่แค่หน้านี้)
   *  ให้ส่งชุดเต็มมา — ไม่งั้นผู้ใช้นึกว่าติ๊กครบแล้วทั้งที่ได้แค่หน้าเดียว */
  selectAllScope?: T[];

  // ── Mobile card custom render (optional — overrides auto card) ──
  /** `expand` is passed when the table has `renderExpanded` — lets a custom
   *  card place its own "show details" button (no generic toggle is drawn). */
  mobileCardRender?: (row: T, index: number, expand?: RowExpandControl) => ReactNode;
  /** Tighter padding around each mobile card, for one-line rows */
  mobileCompact?: boolean;

  // ── Extra content in pagination footer ──
  paginationChildren?: ReactNode;

  // ── Sort (external/controlled) ──
  /** Active sort column key. */
  sortBy?: string;
  /** Active sort direction. */
  sortDir?: SortDir;
  /** Called when user clicks a sortable header. Toggles asc → desc → unsort. */
  onSort?: (key: string, dir: SortDir | null) => void;

  // ── Sub-rows (optional) ──
  /** Child rows shown under a row behind a chevron (collapsed by default).
   *  Rendered with the same columns; not selectable, not inline-editable.
   *  Desktop table only — mobile cards render their own via `mobileCardRender`. */
  getSubRows?: (row: T) => T[] | null | undefined;

  // ── Expanded row panel (optional) ──
  /** Free-form detail panel under a row behind a chevron (collapsed by default) —
   *  desktop: one full-width row after the row · mobile: under the card.
   *  Unlike `getSubRows` it is not tied to the columns. */
  renderExpanded?: (row: T) => ReactNode;
  /** Which rows have a panel (default: every row). */
  isExpandable?: (row: T) => boolean;
  /** Controlled expanded row ids (omit = internal state). Pair with `onToggleExpand`
   *  — e.g. keep a single id to allow only one open row at a time. */
  expandedIds?: Set<string>;
  onToggleExpand?: (id: string) => void;
  /** The page draws its own open/close control inside a cell (e.g. "2 options ▾" under the name)
   *  → no chevron column, so every page of the table keeps the same columns. Needs `expandedIds` + `onToggleExpand`. */
  expandToggleInCell?: boolean;
}

/** Expand state handed to `mobileCardRender` when `renderExpanded` is set. */
export interface RowExpandControl {
  expanded: boolean;
  toggle: () => void;
}

// ── Component ──

export default function DataTable<T>({
  storageKey,
  columns,
  data: dataProp,
  allRows,
  loading: loadingProp = false,
  refreshing = false,
  getRowId,
  onRowClick,
  rowClassName,
  emptyMessage,
  emptyBody,
  emptyAction,
  text,
  footer,
  showRecordCount = true,
  emptyIcon,
  currentPage: currentPageProp,
  totalPages: totalPagesProp,
  totalRecords: totalRecordsProp,
  recordsPerPage: recordsPerPageProp,
  onPageChange: onPageChangeProp,
  onRecordsPerPageChange: onRecordsPerPageChangeProp,
  defaultRecordsPerPage = 20,
  pageResetKey,
  onLimitChange: onLimitChangeProp,
  loadTime,
  hidePagination: hidePaginationProp = false,
  selectedIds,
  onSelectionChange,
  isRowSelectable,
  rowSelectHint,
  fitWidth = false,
  sticky = false,
  selectAllScope,
  mobileCardRender,
  mobileCompact = false,
  paginationChildren,
  sortBy,
  sortDir,
  onSort,
  getSubRows,
  renderExpanded,
  isExpandable,
  expandedIds,
  onToggleExpand,
  expandToggleInCell,
}: DataTableProps<T>) {
  const T: DtText = useMemo(() => ({ ...DT_TEXT, ...text }), [text]);
  // ── Self paging: no `currentPage` given → DataGrid holds page + rows per page, every row is in `data`/`allRows` ──
  const selfPaged = currentPageProp === undefined;
  const [ownPage, setOwnPage] = useState(1);
  const [ownPerPage, setOwnPerPage] = useState(defaultRecordsPerPage);
  const [seenResetKey, setSeenResetKey] = useState(pageResetKey);
  if (seenResetKey !== pageResetKey) { setSeenResetKey(pageResetKey); setOwnPage(1); }
  const allRowsEff = selfPaged && !hidePaginationProp ? (allRows ?? dataProp) : allRows;
  const recordsPerPage = recordsPerPageProp ?? ownPerPage;
  const totalRecords = totalRecordsProp ?? (allRowsEff ?? dataProp).length;
  const totalPages = totalPagesProp ?? Math.max(1, Math.ceil(totalRecords / recordsPerPage));
  // a filter that shrinks the list never leaves the page past the end
  const currentPage = selfPaged ? Math.min(ownPage, totalPages) : currentPageProp;
  const onPageChange = onPageChangeProp ?? setOwnPage;
  const onRecordsPerPageChange = onRecordsPerPageChangeProp ?? setOwnPerPage;
  const onLimitChange = onLimitChangeProp ?? (selfPaged ? (limit: number, page: number) => { setOwnPerPage(limit); setOwnPage(page); } : undefined);
  // one page of rows or fewer → no pager (tiny lists, examples)
  const hidePagination = hidePaginationProp || (selfPaged && recordsPerPage === defaultRecordsPerPage && totalRecords <= recordsPerPage);
  // ── Local sort (no `onSort`, every row is here) ──
  const [localSort, setLocalSort] = useState<{ key: string; dir: SortDir } | null>(null);
  const sourceRows = allRowsEff ?? dataProp;
  const holdsAllRows = !!allRowsEff || hidePagination || totalRecords <= dataProp.length;
  const readSortValue = (col: DataTableColumn<T>) =>
    col.sortValue ?? ((row: T) => (row as Record<string, unknown>)[col.key] as SortValue);
  const isColSortable = (col: DataTableColumn<T>): boolean => {
    if (onSort) return !!col.sortable;
    if (!holdsAllRows || col.sortable === false) return false;
    if (col.sortValue) return true;
    // row[key] must be a plain value somewhere (columns like "actions" / "nameCode" aren't fields)
    return sourceRows.some(r => {
      const v = (r as Record<string, unknown>)[col.key];
      return v != null && isPlainSortValue(v);
    }) && sourceRows.every(r => isPlainSortValue((r as Record<string, unknown>)[col.key]));
  };
  const activeSortKey = onSort ? sortBy : localSort?.key;
  const activeSortDir = onSort ? sortDir : localSort?.dir;
  // rows shown on this page — everything below renders `data`
  const data = useMemo(() => {
    let rows = sourceRows;
    const col = !onSort && localSort && holdsAllRows ? columns.find(c => c.key === localSort.key) : undefined;
    if (col && localSort) {
      const read = readSortValue(col);
      rows = rows
        .map((row, i) => ({ row, i, k: toSortKey(read(row)) }))
        .sort((a, b) => compareSortKeys(a.k, b.k, localSort.dir) || a.i - b.i)
        .map(x => x.row);
    }
    if (allRowsEff && !hidePagination) {
      const from = (currentPage - 1) * recordsPerPage;
      rows = rows.slice(from, from + recordsPerPage);
    }
    return rows;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceRows, localSort, onSort, holdsAllRows, columns, allRowsEff, hidePagination, currentPage, recordsPerPage]);

  // refetch with nothing to show yet → still the spinner (not a flash of "empty")
  const loading = loadingProp || (refreshing && data.length === 0);
  const dimRows = refreshing && !loading;
  // ── Column toggle ──
  const colConfigs: ColumnConfig[] = columns.map(c => ({
    key: c.key,
    label: c.label,
    alwaysVisible: c.alwaysVisible,
    defaultVisible: c.defaultVisible,
  }));
  const { isCol, visibleColumns, toggleColumn, configs } = useColumnToggle(storageKey, colConfigs);

  // ── Column reorder (localStorage persist) ──
  // Same as widths: don't seed from localStorage during initial render —
  // server can't read it, and the order needs to match between SSR and client.
  const orderStorageKey = `dt-order:${storageKey}`;
  // Fingerprint = declared column keys in declared order. If the schema
  // changes (column added / removed / reordered in code), the fingerprint
  // changes → we reset user-saved order to the declared array order.
  // Within the same schema, user reorder is honored.
  const schemaFingerprint = columns.map(c => c.key).join(',');
  const [colOrder, setColOrder] = useState<string[]>(columns.map(c => c.key));
  const [orderHydrated, setOrderHydrated] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(orderStorageKey);
      const parsed = saved ? JSON.parse(saved) : null;
      // New format: { fp: string, order: string[] }. Legacy: bare array.
      if (parsed && !Array.isArray(parsed) && parsed.fp === schemaFingerprint && Array.isArray(parsed.order)) {
        const validSaved = (parsed.order as string[]).filter(k => columns.some(c => c.key === k));
        if (validSaved.length === columns.length) setColOrder(validSaved);
      }
      // Otherwise (legacy format OR fingerprint mismatch) → keep declared array order
    } catch { /* noop */ }
    setOrderHydrated(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderStorageKey, schemaFingerprint]);
  useEffect(() => {
    if (!orderHydrated) return;
    localStorage.setItem(orderStorageKey, JSON.stringify({ fp: schemaFingerprint, order: colOrder }));
  }, [colOrder, orderStorageKey, orderHydrated, schemaFingerprint]);

  // Apply saved order to incoming columns
  const orderedColumns = colOrder
    .map(k => columns.find(c => c.key === k))
    .filter((c): c is DataTableColumn<T> => !!c);

  // @dnd-kit setup — gives us the "FLIP" animation where adjacent columns
  // slide out of the way live while dragging, instead of a final snap.
  const dndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  // The click the browser fires after a reorder drag or a resize must not sort the column.
  const suppressClickUntil = useRef(0);
  const swallowNextClick = () => { suppressClickUntil.current = Date.now() + 300; };
  const handleDragEnd = (e: DragEndEvent) => {
    swallowNextClick();
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setColOrder(prev => {
      const oldIdx = prev.indexOf(String(active.id));
      const newIdx = prev.indexOf(String(over.id));
      if (oldIdx < 0 || newIdx < 0) return prev;
      return arrayMove(prev, oldIdx, newIdx);
    });
  };

  const visibleCols = orderedColumns.filter(c => isCol(c.key));
  const startIdx = (currentPage - 1) * recordsPerPage;
  const endIdx = Math.min(startIdx + data.length, totalRecords);

  // ── Column widths (localStorage persist) ──
  // IMPORTANT: do NOT seed from localStorage during initial render — server
  // doesn't have access to localStorage so it would mismatch on hydration.
  // We load in useEffect after mount instead.
  const widthStorageKey = `dt-widths:${storageKey}`;
  const [colWidths, setColWidths] = useState<Record<string, number>>({});
  const [widthsHydrated, setWidthsHydrated] = useState(false);
  // ความกว้างที่จำไว้ผูกกับชุดคอลัมน์ (fp) — หน้าเพิ่ม/ลบคอลัมน์แล้วต้องทิ้งของเก่า ไม่งั้นคอลัมน์ใหม่ได้ px
  // ต่อท้ายผลรวมเดิมจนตารางล้นจอ (เพิ่มคอลัมน์ "ระดับ" หน้าลูกค้า 30 ก.ย. 2026) · กลับไปแบ่ง % ให้พอดีจอ
  const widthFingerprint = columns.map(c => c.key).join(',');
  useEffect(() => {
    try {
      const saved = localStorage.getItem(widthStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { fp?: string; widths?: Record<string, number> } | Record<string, number>;
        if (typeof parsed.fp === 'string') {
          if (parsed.fp === widthFingerprint && parsed.widths && typeof parsed.widths === 'object') {
            setColWidths(parsed.widths as Record<string, number>);
          }
        } else if (visibleCols.every(c => typeof (parsed as Record<string, number>)[c.key] === 'number')) {
          // รูปแบบเก่า (ไม่มี fp) — ใช้ต่อได้ถ้าครบทุกคอลัมน์ที่เห็นอยู่ · ขาดตัวไหน = มีคอลัมน์ใหม่ → ทิ้ง
          setColWidths(parsed as Record<string, number>);
        }
      }
    } catch { /* noop */ }
    setWidthsHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- โหลดครั้งเดียวตอน mount ต่อ key
  }, [widthStorageKey, widthFingerprint]);
  useEffect(() => {
    if (!widthsHydrated) return; // skip the first render so we don't overwrite
    // ว่าง = ใช้ค่าตั้งต้น (% พอดีจอ) — ลบทิ้งแทนการเขียน {} ค้างไว้
    if (Object.keys(colWidths).length === 0) localStorage.removeItem(widthStorageKey);
    else localStorage.setItem(widthStorageKey, JSON.stringify({ fp: widthFingerprint, widths: colWidths }));
  }, [colWidths, widthStorageKey, widthsHydrated, widthFingerprint]);

  // ── Resize drag state ──
  // Ref to the <thead><tr> so we can snapshot every <th>'s actual rendered
  // width when the user starts dragging.
  // @dnd-kit generates internal IDs (DndDescribedBy-N) that drift between SSR
  // and CSR. Render the DndContext + sortable headers only after mount so the
  // IDs are consistent — first paint shows plain <th>s without drag/resize,
  // then upgrades after hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // `sticky`: the header follows the PAGE scroll. CSS sticky can't — the overflow-x wrapper that gives
  // the sideways scroll is also a vertical scroll box, so the header would stick to that box instead.
  // Moving the header cells down keeps them in the same table, so they still scroll sideways with it.
  useEffect(() => {
    const row = headerRowRef.current;
    if (!sticky || !row) return;
    const table = row.closest('table');
    let scroller: HTMLElement | null = row.parentElement;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    // the wrapper of the table itself scrolls sideways only — skip it
    while (scroller && table && scroller.contains(table) && scroller.scrollHeight <= scroller.clientHeight + 1) {
      let next: HTMLElement | null = scroller.parentElement;
      while (next && !/(auto|scroll)/.test(getComputedStyle(next).overflowY)) next = next.parentElement;
      scroller = next;
    }
    let frame = 0;
    const place = () => {
      frame = 0;
      if (!table) return;
      const top = scroller ? scroller.getBoundingClientRect().top : 0;
      const box = table.getBoundingClientRect();
      const offset = Math.max(0, Math.min(top - box.top, box.height - row.offsetHeight * 2));
      const value = offset > 0 ? `translateY(${offset}px)` : '';
      row.querySelectorAll('th').forEach(th => { (th as HTMLElement).style.transform = value; });
      row.classList.toggle('is-floating', offset > 0);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(place); };
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    place();
    return () => {
      target.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  // `mounted`: the first paint is a plain table without this ref — wait for the real one
  }, [sticky, mounted, data.length]);

  const headerRowRef = useRef<HTMLTableRowElement | null>(null);


  // (Removed) the post-mount snapshot useEffect. It captured offsetWidth at
  // mount, which was the BROWSER-STRETCHED width (due to old minWidth: 100%)
  // — leading to ridiculous defaults like 459px for a 110px column and
  // persisting them to localStorage. With explicit `width: totalWidth`, the
  // table now renders at the sum of declared widths exactly; no snapshot needed.
  /** Reset all column widths + order back to defaults (one-click recovery). */
  const resetLayout = () => {
    setColWidths({});
    setColOrder(columns.map(c => c.key));
    try {
      localStorage.removeItem(widthStorageKey);
      localStorage.removeItem(orderStorageKey);
    } catch { /* noop */ }
  };

  const dragRef = useRef<{ key: string; startX: number; startWidth: number; minWidth: number } | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);

  const startResize = (key: string, startX: number, startWidth: number, pointerId: number, handle: HTMLElement) => {
    if (dragRef.current) return;
    const ths = headerRowRef.current
      ? Array.from(headerRowRef.current.querySelectorAll('th[data-col-key]')) as HTMLElement[]
      : [];
    // Like spreadsheets: only this column changes, columns to its left never move; the filler at
    // the end gives or takes the room, past that the table grows and scrolls sideways.
    dragRef.current = { key, startX, startWidth, minWidth: columnFloor(key) };
    setDragKey(key);

    // First resize: freeze every other column at its rendered px width so only this one moves.
    if (Object.keys(colWidths).length === 0) {
      const snapshot: Record<string, number> = {};
      for (const th of ths) snapshot[th.dataset.colKey!] = th.offsetWidth;
      setColWidths(snapshot);
    }

    try { handle.setPointerCapture(pointerId); } catch { /* old browser */ }
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const { key: k, startX: x0, startWidth: w0, minWidth } = drag;
      // floor: label readable / numbers whole (columnFloor) · ≤1200px: a slip can't go absurdly wide
      const next = Math.round(Math.min(1200, Math.max(minWidth, w0 + e.clientX - x0)));
      setColWidths(w => ({ ...w, [k]: next }));
    };
    const onUp = () => {
      // releasing the grip over the header fires a click there — it must not sort (owner 4 Nov 2569)
      swallowNextClick();
      dragRef.current = null;
      setDragKey(null);
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  };

  /** Double-click on a column edge = fit the column to its content (as in Excel / Sheets):
   *  the widest of the label and the cells on screen, laid out on one line, 80–480px. */
  /** Width a column needs, measured on a hidden copy of its header + the cells on screen:
   *  `fit` = everything on one line (double-click fit) · `min` = the narrowest it can go with
   *  parts wrapping but no number cut (floor of a numeric column). Includes cell padding. */
  const measureColumn = (key: string, mode: 'fit' | 'min', headerOnly = false): number | null => {
    const th = headerRowRef.current?.querySelector(`th[data-col-key="${window.CSS.escape(key)}"]`) as HTMLTableCellElement | null;
    const table = th?.closest('table');
    if (!th || !table?.parentElement) return null;
    const probe = document.createElement('table');
    probe.className = table.className.replace(/\btable-fixed\b/, '');
    probe.style.cssText = `position:absolute;visibility:hidden;left:-99999px;top:0;table-layout:auto;width:${mode === 'min' ? '1px' : 'auto'}${mode === 'fit' ? ';white-space:nowrap' : ''}`;
    const body = document.createElement('tbody');
    const cells: Element[] = headerOnly ? [th] : [th, ...Array.from(table.querySelectorAll(':scope > tbody > tr.data-tr'))
      .slice(0, 100)
      .map(tr => (tr as HTMLTableRowElement).cells[th.cellIndex])
      .filter((c): c is HTMLTableCellElement => !!c)];
    for (const cell of cells) {
      const tr = document.createElement('tr');
      const copy = cell.cloneNode(true) as HTMLElement;
      copy.style.width = 'auto';
      copy.style.transform = '';
      if (mode === 'fit') copy.querySelectorAll<HTMLElement>('*').forEach(el => { el.style.whiteSpace = 'nowrap'; el.style.webkitLineClamp = 'unset'; });
      tr.appendChild(copy);
      body.appendChild(tr);
    }
    probe.appendChild(body);
    table.parentElement.appendChild(probe);
    // +4px: sub-pixel text widths otherwise wrap the last word back onto a second line
    const width = Math.ceil(probe.getBoundingClientRect().width + 4);
    probe.remove();
    return width;
  };

  /** Nothing is ever cut mid-word or mid-number (owner 4 Nov 2569): a column can't go narrower than
   *  its longest unbreakable piece (a price, a word, a code part) — text and money made of parts
   *  (`.price-parts`) wrap onto more lines instead. Capped at 240px so one freak word can't lock a
   *  column wide; past that the cell clips. */
  const columnFloor = (key: string): number =>
    Math.min(240, Math.max(80, measureColumn(key, 'min') ?? 80));

  /** Double-click on a column edge = fit the column to its content (as in Excel / Sheets):
   *  the widest of the label and the cells on screen, laid out on one line, 80–480px. */
  const autoFitColumn = (key: string) => {
    const measured = measureColumn(key, 'fit');
    if (measured == null) return;
    const fitted = Math.min(480, Math.max(columnFloor(key), measured));
    const row = headerRowRef.current;
    setColWidths(w => {
      // first touch: freeze the others first, like a drag does
      const base: Record<string, number> = Object.keys(w).length ? { ...w } : {};
      if (!Object.keys(w).length) row?.querySelectorAll<HTMLElement>('th[data-col-key]').forEach(c => { base[c.dataset.colKey!] = c.offsetWidth; });
      return { ...base, [key]: fitted };
    });
  };

  // Saved widths narrower than a column's floor (saved before this rule, or the data changed) are
  // widened back on render, so nothing is ever shown cut.
  const floorKey = visibleCols.map(c => `${c.key}:${colWidths[c.key] ?? ''}`).join(',');
  useLayoutEffect(() => {
    if (!Object.keys(colWidths).length) return;
    const bumps: Record<string, number> = {};
    for (const col of visibleCols) {
      const w = colWidths[col.key];
      if (w == null) continue;
      const floor = columnFloor(col.key);
      if (w < floor) bumps[col.key] = floor;
    }
    if (Object.keys(bumps).length) setColWidths(prev => ({ ...prev, ...bumps }));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- re-check when the rows or numeric widths change
  }, [data, floorKey, mounted]);

  // `fitWidth` before any resize: columns share the container by % of `defaultWidth`. With many columns
  // a share falls under what the column needs, and in fixed layout the header labels then run over each
  // other (owner 30 Nov 2569, VAT register · 16 columns). When any header label would not fit its share,
  // every column gets px = its floor + its share of the room left, and the table scrolls sideways when
  // the floors alone are wider than the container. Enough room for all = the % widths stay.
  const [fitPx, setFitPx] = useState<Record<string, number> | null>(null);
  /** Width of the tick-box / expand columns (they carry no `data-col-key`) */
  const [fitExtra, setFitExtra] = useState(0);
  const [fitBoxWidth, setFitBoxWidth] = useState(0);
  const fitActive = fitWidth && Object.keys(colWidths).length === 0;
  useEffect(() => {
    const box = headerRowRef.current?.closest('table')?.parentElement;
    if (!fitActive || !box || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setFitBoxWidth(box.clientWidth));
    ro.observe(box);
    return () => ro.disconnect();
  }, [fitActive, mounted]);
  const fitColsKey = visibleCols.map(c => `${c.key}:${c.defaultWidth ?? 100}`).join(',');
  useLayoutEffect(() => {
    const box = headerRowRef.current?.closest('table')?.parentElement;
    let next: Record<string, number> | null = null;
    if (fitActive && box && visibleCols.length) {
      const extra = Array.from(headerRowRef.current?.querySelectorAll<HTMLElement>(':scope > th:not([data-col-key])') ?? [])
        .reduce((sum, th) => sum + th.offsetWidth, 0);
      setFitExtra(extra);
      const room = box.clientWidth - extra;
      const total = visibleCols.reduce((sum, c) => sum + (c.defaultWidth ?? 100), 0);
      const shares = visibleCols.map(c => ({ key: c.key, share: (c.defaultWidth ?? 100) / total }));
      // Trigger = a header label no longer fits. Cells narrower than their text are normal in a fit
      // table (pages truncate long names on purpose), so they alone never switch the layout.
      if (room > 0 && shares.some(c => c.share * room < (measureColumn(c.key, 'min', true) ?? 0))) {
        const cols = shares.map(c => ({ ...c, floor: columnFloor(c.key) }));
        const spare = Math.max(0, room - cols.reduce((sum, c) => sum + c.floor, 0));
        next = Object.fromEntries(cols.map(c => [c.key, Math.floor(c.floor + spare * c.share)]));
      }
    }
    setFitPx(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- re-measure when rows, columns or the container width change
  }, [data, fitColsKey, fitActive, fitBoxWidth, mounted]);

  /**
   * Column width strategy:
   *   - No user resize yet → return PERCENTAGE (defaultWidth share of total).
   *     With width: 100% on table, percentages sum to 100% = container exactly.
   *     Columns proportionally fill the container, no empty spacer.
   *   - After user resizes any column → ALL columns switch to fixed px widths
   *     (snapshotted in startResize) so subsequent resizes only affect one
   *     column without cascading.
   */
  const totalDefaultWidth = visibleCols.reduce(
    (sum, col) => sum + (col.defaultWidth ?? 100),
    0,
  );
  const hasUserResized = Object.keys(colWidths).length > 0;
  /** After a resize the widths are the user's, so the table honours them exactly (table-layout:
   *  fixed, content clipped) — in auto layout the browser treats them as hints and re-spreads the
   *  room by content, so a dragged column snaps to another width (owner 4 Nov 2569). */
  const fixedLayout = fitWidth || hasUserResized;
  /** Column that absorbs the leftover width. Default = the last visible column
   *  (legacy behaviour); a visible `grow` column takes that role instead so the
   *  last column keeps its declared/resized width. */
  const growKey = visibleCols.find(c => c.grow)?.key;
  const isSlackCol = (col: DataTableColumn<T>, idx: number) =>
    growKey ? col.key === growKey : idx === visibleCols.length - 1;
  const getColWidth = (col: DataTableColumn<T>): number | string | undefined => {
    if (colWidths[col.key] != null) return colWidths[col.key];
    if (fitPx?.[col.key] != null) return fitPx[col.key];
    if (hasUserResized) return col.defaultWidth; // unlikely; snapshot covers it
    if (col.defaultWidth == null) return undefined;
    return `${((col.defaultWidth ?? 100) / totalDefaultWidth) * 100}%`;
  };

  // ── Sort handlers ──
  const handleSortClick = (key: string) => {
    if (onSort) {
      if (sortBy !== key) onSort(key, 'asc');
      else if (sortDir === 'asc') onSort(key, 'desc');
      else onSort(key, null);
      return;
    }
    setLocalSort(prev => !prev || prev.key !== key ? { key, dir: 'asc' }
      : prev.dir === 'asc' ? { key, dir: 'desc' } : null);
  };

  // ── Inline edit state ──
  const [editing, setEditing] = useState<{ rowId: string; key: string } | null>(null);
  const isEditing = (rowId: string, key: string) =>
    editing?.rowId === rowId && editing?.key === key;
  const startEdit = (rowId: string, key: string) => setEditing({ rowId, key });
  const stopEdit = useCallback(() => setEditing(null), []);

  // ── Selection helpers ──
  const hasSelection = !!selectedIds && !!onSelectionChange;
  // ไม่ส่ง isRowSelectable = ทุกแถวติ๊กได้ (พฤติกรรมเดิมของทุกหน้าที่ใช้อยู่)
  const scopeRows = selectAllScope ?? data;
  const selectableRows = isRowSelectable ? scopeRows.filter(isRowSelectable) : scopeRows;
  const allSelected =
    hasSelection && selectableRows.length > 0 && selectableRows.every(r => selectedIds!.has(getRowId(r)));
  /** ติ๊ก/ถอดเฉพาะแถวในขอบเขต — ไม่ล้างทั้งชุด เพราะแถวที่เลือกไว้จากหน้า/ตัวกรองอื่น
   *  ต้องไม่หายไปเงียบ ๆ (ของเดิมติ๊กหัวตารางหน้า 2 แล้วหน้า 1 หลุดหมด) */
  const toggleAll = () => {
    if (!onSelectionChange || !selectedIds) return;
    const next = new Set(selectedIds);
    for (const row of selectableRows) {
      const id = getRowId(row);
      if (allSelected) next.delete(id); else next.add(id);
    }
    onSelectionChange(next);
  };
  /** Shift + click = every row between the last ticked one and this one gets this row's new state (rows in view order) */
  const lastToggledRef = useRef<string | null>(null);
  const toggleRow = (id: string, range = false) => {
    if (!onSelectionChange || !selectedIds) return;
    const next = new Set(selectedIds);
    const on = !next.has(id);
    const ids = data.map(getRowId);
    const from = range && lastToggledRef.current ? ids.indexOf(lastToggledRef.current) : -1;
    const to = ids.indexOf(id);
    if (from >= 0 && to >= 0) {
      for (const row of data.slice(Math.min(from, to), Math.max(from, to) + 1)) {
        if (isRowSelectable && !isRowSelectable(row)) continue;
        if (on) next.add(getRowId(row)); else next.delete(getRowId(row));
      }
      window.getSelection()?.removeAllRanges();
    } else if (on) next.add(id); else next.delete(id);
    lastToggledRef.current = id;
    onSelectionChange(next);
  };

  // ── Sub-rows / expanded panel (expand/collapse) ──
  const hasSubRows = !!getSubRows;
  const hasPanel = !!renderExpanded;
  const [internalExpanded, setInternalExpanded] = useState<Set<string>>(() => new Set());
  const isControlledExpand = !!expandedIds && !!onToggleExpand;
  const expanded = isControlledExpand ? expandedIds! : internalExpanded;
  const toggleExpanded = (id: string) => {
    if (isControlledExpand) { onToggleExpand!(id); return; }
    setInternalExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const rowHasPanel = (row: T) => hasPanel && (isExpandable ? isExpandable(row) : true);
  /** Chevron column only when a row on this page can open — an always-empty column showed up as a blank gap
   *  whenever the table had spare width (products page 4 of a search: 10 Nov 2569) */
  const hasExpandCol = (hasSubRows || hasPanel) && !expandToggleInCell
    && data.some(row => rowHasPanel(row) || (getSubRows?.(row)?.length ?? 0) > 0);
  // phone card layout (columns flagged mobilePrimary / mobileFooterAction)
  const primaryCol = visibleCols.find(c => c.mobilePrimary);
  const footerCol = visibleCols.find(c => c.mobileFooterAction);
  const cardCols = visibleCols.filter(c => c !== primaryCol && c !== footerCol && !c.hideMobile);
  const bodyColSpan = visibleCols.length + (hasSelection ? 1 : 0) + (hasExpandCol ? 1 : 0) + (Object.keys(colWidths).length > 0 ? 1 : 0);

  return (
    <DtTextContext.Provider value={T}>
      {/* Desktop Table — DndContext mounted on client only (see `mounted` above)
          to avoid hydration mismatch on @dnd-kit's accessibility IDs. */}
      {mounted ? (
      <DndContext
        sensors={dndSensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        onDragCancel={swallowNextClick}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      >
      {/*
       * Layout strategy for resizable tables:
       *   - table-layout: fixed                   → widths are honoured exactly
       *   - width: max-content (NOT w-full)       → table = sum of column widths
       *   - outer div: overflow-x-auto            → scrolls horizontally if sum > container
       * With w-full the browser auto-stretches columns to fill 100% of the
       * container, breaking single-column resize (every drag triggers a global
       * re-flow that appears to move neighbouring columns).
       */}
      {(() => {
        // minWidth = sum of declared/resized widths. When container is wider
        // than sum → table stretches to 100% (last col absorbs slack). When
        // container is narrower → table holds at sum px and overflow-x-auto
        // on the outer div produces a horizontal scrollbar.
        const minTableWidth = visibleCols.reduce((sum, col) => {
          const w = colWidths[col.key];
          return sum + (typeof w === 'number' ? w : (col.defaultWidth ?? 100));
        }, 0) + (hasSelection ? 40 : 0) + (hasExpandCol ? 32 : 0);
        return (
      <div className="hidden md:block relative">
        {dimRows && <div className="data-refresh-bar" aria-hidden="true" />}
        <div className={`overflow-x-auto ${sticky ? 'data-table-sticky' : ''}`}>
        <div className="data-table-wrap">
          <table
            /*
             * Width strategy:
             *   - Table is always width: 100% (fills container).
             *   - minWidth = sum of column widths → enables horizontal scroll
             *     when container is narrower than declared total.
             *   - The LAST visible column has NO declared width → it absorbs
             *     remaining space and stays pinned to the right edge when
             *     container > sum.
             */
            className={`w-full ${fixedLayout ? 'table-fixed' : ''}`}
            // before any resize: no floor — % widths fit the screen, columns shrink to their content
            style={hasUserResized ? { minWidth: minTableWidth }
              : fitPx ? { minWidth: Object.values(fitPx).reduce((sum, w) => sum + w, 0) + fitExtra }
              : undefined}
          >
            <thead className="data-thead">
              <tr ref={headerRowRef}>
                <SortableContext items={visibleCols.map(c => c.key)} strategy={horizontalListSortingStrategy}>
                  {hasExpandCol && <th className="data-th w-8 !px-0" aria-hidden="true" />}
                  {hasSelection && (
                    <th className="data-th w-10">
                      <input type="checkbox" checked={allSelected} onChange={toggleAll}
                        className="w-4 h-4 rounded border-gray-300 dark:border-slate-500 text-primary focus:ring-primary accent-primary" />
                    </th>
                  )}
                  {visibleCols.map((col, idx) => {
                    const isSlack = isSlackCol(col, idx);
                    return (
                      <SortableHeader
                        key={col.key}
                        col={col}
                        // Before any resize the slack column (last, or `grow`) has no width and
                        // absorbs the room left. After one, every column is fixed px and the filler
                        // cell at the end takes the rest — like a spreadsheet.
                        width={isSlack && !hasUserResized ? undefined : getColWidth(col)}
                        resizable={col.resizable !== false}
                        isSorted={activeSortKey === col.key}
                        sortDir={activeSortDir}
                        onSortClick={isColSortable(col) ? () => {
                          if (Date.now() < suppressClickUntil.current) return;
                          handleSortClick(col.key);
                        } : undefined}
                        onResize={(startX, startWidth, pointerId, handle) => startResize(col.key, startX, startWidth, pointerId, handle)}
                        onResetWidth={() => autoFitColumn(col.key)}
                        isResizeActive={dragKey === col.key}
                      />
                    );
                  })}
                </SortableContext>
                {/* after a resize: empty filler takes the room left, so a column grows to the right
                    and nothing to its left moves (owner 4 Nov 2569: dragging price right moved its left edge) */}
                {hasUserResized && <th className="data-th !p-0" aria-hidden="true" />}
              </tr>
            </thead>
            <tbody className={`data-tbody${dimRows ? ' opacity-50 transition-opacity' : ''}`} aria-busy={dimRows || undefined}>
              {loading ? (
                <tr><td colSpan={bodyColSpan} className="py-16 text-center">
                  <LoadingIcon className="w-6 h-6 text-primary animate-spin mx-auto" />
                </td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan={bodyColSpan} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-2">
                    {emptyIcon || <ProductIcon className="dt-empty-icon" />}
                    <p className="dt-empty-title">{emptyMessage ?? T.empty}</p>
                    {emptyBody && <p className="dt-empty-body">{emptyBody}</p>}
                    {emptyAction && <div className="mt-2">{emptyAction}</div>}
                  </div>
                </td></tr>
              ) : data.map((row, idx) => {
                const rowId = getRowId(row);
                const subRows = getSubRows?.(row) || [];
                const withPanel = rowHasPanel(row);
                const canExpand = subRows.length > 0 || withPanel;
                const isOpen = canExpand && expanded.has(rowId);
                return (
                  <Fragment key={rowId}>
                  <tr
                    className={`data-tr ${onRowClick ? 'cursor-pointer' : ''} ${rowClassName?.(row) || ''}`}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {hasExpandCol && (
                      <td className="data-td w-8 !px-0 text-center">
                        {canExpand && (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); toggleExpanded(rowId); }}
                            aria-expanded={isOpen}
                            aria-label={subRows.length > 0
                              ? (isOpen ? T.hideOptions : T.showOptions)
                              : (isOpen ? T.hideDetails : T.showDetails)}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-700 transition-colors"
                          >
                            <ChevronRightIcon className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                          </button>
                        )}
                      </td>
                    )}
                    {hasSelection && (
                      <td className="data-td w-10" onClick={e => e.stopPropagation()}>
                        {(() => {
                          const off = isRowSelectable ? !isRowSelectable(row) : false;
                          const box = (
                            <input type="checkbox" checked={selectedIds!.has(rowId)} onChange={() => {}} onClick={e => toggleRow(rowId, e.shiftKey)}
                              disabled={off}
                              className="w-4 h-4 rounded border-gray-300 dark:border-slate-500 text-primary focus:ring-primary accent-primary disabled:opacity-40 disabled:cursor-not-allowed" />
                          );
                          const hint = off && rowSelectHint ? rowSelectHint(row) : null;
                          return hint ? <Tip text={hint} box="inline-flex">{box}</Tip> : box;
                        })()}
                      </td>
                    )}
                    {visibleCols.map(col => {
                      const editable = !!col.edit;
                      const inEdit = editable && isEditing(rowId, col.key);
                      return (
                        <td
                          key={col.key}
                          className={`data-td ${alignTextClass(col)} ${fixedLayout ? 'overflow-hidden' : ''} ${col.cellClassName || ''} ${editable && !inEdit ? 'cursor-pointer hover:bg-amber-50 dark:hover:bg-amber-900/10' : ''}`}
                          onClick={
                            col.stopPropagation
                              ? (e) => e.stopPropagation()
                              : editable
                                ? (e) => { e.stopPropagation(); if (!inEdit) startEdit(rowId, col.key); }
                                : undefined
                          }
                        >
                          {inEdit && col.edit
                            ? <EditCell row={row} config={col.edit} onDone={stopEdit} />
                            : col.render(row, idx)}
                        </td>
                      );
                    })}
                    {hasUserResized && <td className="data-td !p-0" aria-hidden="true" />}
                  </tr>
                  {isOpen && subRows.map((sub, subIdx) => (
                    <tr
                      key={getRowId(sub)}
                      className={`data-tr data-tr-sub ${onRowClick ? 'cursor-pointer' : ''} ${rowClassName?.(sub) || ''}`}
                      onClick={onRowClick ? () => onRowClick(sub) : undefined}
                    >
                      {hasExpandCol && <td className="data-td w-8 !px-0" />}
                      {hasSelection && <td className="data-td w-10" />}
                      {visibleCols.map(col => (
                        <td
                          key={col.key}
                          className={`data-td ${alignTextClass(col)} ${fixedLayout ? 'overflow-hidden' : ''} ${col.cellClassName || ''}`}
                          onClick={col.stopPropagation ? (e) => e.stopPropagation() : undefined}
                        >
                          {col.render(sub, subIdx)}
                        </td>
                      ))}
                      {hasUserResized && <td className="data-td !p-0" aria-hidden="true" />}
                    </tr>
                  ))}
                  {isOpen && withPanel && (
                    <tr className="data-tr-sub">
                      <td colSpan={bodyColSpan} className={`data-td ${fixedLayout ? 'overflow-hidden' : ''}`}>
                        {renderExpanded!(row)}
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
            {footer && <tfoot className="data-tfoot"><tr>{footer}</tr></tfoot>}
          </table>
        </div>
        </div>
        {/* ซ่อนแถบแบ่งหน้า = ปุ่มรีเซ็ตคอลัมน์กับเมนูซ่อนคอลัมน์หายไปด้วย (มันอยู่ในแถบนั้น)
            ตารางที่ไม่แบ่งหน้าจึงต้องมีแถบเล็ก ๆ ของตัวเอง ไม่งั้นผู้ใช้หาปุ่มไม่เจอ */}
        {hidePagination && (
          <div className="dt-toolbar">
            <span className="helper-text mr-auto">{showRecordCount ? T.recordCount(totalRecords) : null}</span>
            <Tip text={T.resetLayoutTitle}>
              <button
                type="button"
                onClick={resetLayout}
                aria-label={T.resetLayout}
                className="dt-tool-btn"
              >
                <ResetIcon className="w-4 h-4" />
              </button>
            </Tip>
            <ColumnSettingsDropdown configs={configs} visible={visibleColumns} toggle={toggleColumn} dropUp />
          </div>
        )}
        {!hidePagination && (
          <Pagination
            currentPage={currentPage} totalPages={totalPages} totalRecords={totalRecords}
            startIdx={startIdx} endIdx={endIdx} recordsPerPage={recordsPerPage}
            setRecordsPerPage={onRecordsPerPageChange}
            setPage={onPageChange}
            onLimitChange={onLimitChange}
            loadTime={loadTime}
          >
            {paginationChildren}
            <Tip text={T.resetLayoutTitle}>
              <button
                type="button"
                onClick={resetLayout}
                aria-label={T.resetLayout}
                className="dt-tool-btn"
              >
                <ResetIcon className="w-4 h-4" />
              </button>
            </Tip>
            <ColumnSettingsDropdown configs={configs} visible={visibleColumns} toggle={toggleColumn} dropUp />
          </Pagination>
        )}
      </div>
      );
      })()}
      </DndContext>
      ) : (
        /* SSR / pre-mount fallback — plain table without DndContext.
           Hydration matches because no @dnd-kit-generated IDs exist yet.
           User briefly sees a non-interactive header (~1 paint) then it upgrades. */
        <div className="hidden md:block">
          <div className="data-table-wrap">
            <table className="w-full"><thead className="data-thead"><tr>
              {hasExpandCol && <th className="data-th w-8 !px-0" aria-hidden="true" />}
              {visibleCols.map(col => (
                <th key={col.key} className={`data-th ${alignTextClass(col)} ${col.headerClassName || ''}`}><span className="inline-flex items-center gap-1.5">{col.labelIcon}{col.header ?? col.label}</span></th>
              ))}
            </tr></thead></table>
          </div>
        </div>
      )}

      {/* Mobile Cards */}
      <div className={`md:hidden relative data-cards${dimRows ? ' opacity-50 transition-opacity' : ''}`} aria-busy={dimRows || undefined}>
        {dimRows && <div className="data-refresh-bar" aria-hidden="true" />}
        {loading ? (
          <div className="flex justify-center py-16"><LoadingIcon className="w-6 h-6 text-primary animate-spin" /></div>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16">
            {emptyIcon || <ProductIcon className="dt-empty-icon" />}
            <p className="dt-empty-title">{emptyMessage ?? T.empty}</p>
            {emptyBody && <p className="dt-empty-body">{emptyBody}</p>}
            {emptyAction && <div className="mt-2">{emptyAction}</div>}
          </div>
        ) : (
          <div className="data-cards-list">
            {data.map((row, idx) => {
              const rowId = getRowId(row);
              const withPanel = rowHasPanel(row);
              const isOpen = withPanel && expanded.has(rowId);
              const expand: RowExpandControl | undefined = withPanel
                ? { expanded: isOpen, toggle: () => toggleExpanded(rowId) }
                : undefined;
              const card = (
                <div
                  key={rowId}
                  className={`${mobileCompact ? 'px-3 py-2' : 'p-4'} ${onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-700/50' : ''} ${rowClassName?.(row) || ''}`}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {mobileCardRender ? mobileCardRender(row, idx, expand) : primaryCol ? (
                    // card with a title: bold title · the rest in two columns (label over value) · "…" bottom-right
                    <div className="data-card">
                      <div className="data-card-title">{primaryCol.mobileRender ? primaryCol.mobileRender(row, idx) : primaryCol.render(row, idx)}</div>
                      {cardCols.length > 0 && (
                        <div className="data-card-grid">
                          {cardCols.map(col => (
                            <div key={col.key} className="min-w-0">
                              <p className="data-card-label">{col.label}</p>
                              <div className="data-card-value">{col.mobileRender ? col.mobileRender(row, idx) : col.render(row, idx)}</div>
                            </div>
                          ))}
                        </div>
                      )}
                      {footerCol && (
                        <div className="data-card-action" onClick={e => e.stopPropagation()}>{footerCol.render(row, idx)}</div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {visibleCols.filter(c => !c.hideMobile).map(col => (
                        <div key={col.key} className="flex items-start justify-between gap-2">
                          <span className="data-card-label">
                            <span className="inline-flex items-center gap-1">{col.labelIcon}{col.label}</span>
                            {col.hint && <HelpHint>{col.hint}</HelpHint>}
                          </span>
                          <span className="data-text text-right">{col.mobileRender ? col.mobileRender(row, idx) : col.render(row, idx)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Auto card + no row click → draw the toggle ourselves
                      (custom cards place their own via the `expand` arg) */}
                  {expand && !mobileCardRender && !onRowClick && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); expand.toggle(); }}
                      aria-expanded={isOpen}
                      className="mt-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      <ChevronRightIcon className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                      {isOpen ? T.hideDetails : T.showDetails}
                    </button>
                  )}
                </div>
              );
              if (!withPanel) return card;
              return (
                <div key={rowId}>
                  {card}
                  {isOpen && (
                    <div className="data-tr-sub px-4 pb-4 pt-3 border-t border-gray-100 dark:border-slate-700">
                      {renderExpanded!(row)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {!hidePagination && (
          <Pagination
            currentPage={currentPage} totalPages={totalPages} totalRecords={totalRecords}
            startIdx={startIdx} endIdx={endIdx} recordsPerPage={recordsPerPage}
            setRecordsPerPage={onRecordsPerPageChange}
            setPage={onPageChange}
            onLimitChange={onLimitChange}
            loadTime={loadTime}
          >
            <ColumnSettingsDropdown configs={configs} visible={visibleColumns} toggle={toggleColumn} dropUp />
          </Pagination>
        )}
      </div>
    </DtTextContext.Provider>
  );
}

/* ============================================================
 * SortableHeader — one <th> wrapped with @dnd-kit/sortable.
 * Renders: grip handle (if reorderable) + label + sort arrow (right side)
 *          + resize handle (if resizable).
 *
 * Only the GRIP triggers a drag; clicking the rest of the cell still works
 * for sort (we apply listeners to the grip only).
 * ============================================================ */
function SortableHeader<T>({
  col, width, isSorted, sortDir, onSortClick, onResize, onResetWidth, isResizeActive, resizable: resizableOverride,
}: {
  col: DataTableColumn<T>;
  /** number = px (after user resize); string = '%' (initial proportional layout). */
  width?: number | string;
  isSorted: boolean;
  sortDir?: SortDir;
  onSortClick?: () => void;
  onResize: (startX: number, startWidth: number, pointerId: number, handle: HTMLElement) => void;
  onResetWidth: () => void;
  isResizeActive: boolean;
  /** Override col.resizable from the parent (e.g. last column disables resize). */
  resizable?: boolean;
}) {
  const resizable = resizableOverride ?? col.resizable;
  const sortable = useSortable({ id: col.key, disabled: !col.reorderable });
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = sortable;

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    width,
    opacity: isDragging ? 0.4 : undefined,
    zIndex: isDragging ? 20 : undefined,
  };

  // Compact header (owner 3–4 Nov 2569): label + a thin divider between columns (always on, so
  // each column and its edge can be seen). The divider is the resize grip: wide hit area, turns
  // orange on hover (drag = width · double-click = fit content). Sort arrow right after the label:
  // the sorted column keeps it, others show it faintly on hover. Reorder = the ⠿ grip that shows
  // on hover in the cell's left padding (dragging the whole cell kept catching sort clicks).
  return (
    <th
      ref={setNodeRef}
      data-col-key={col.key}
      style={style}
      className={`data-th group relative ${alignTextClass(col)} ${col.headerClassName || ''} ${onSortClick ? 'cursor-pointer select-none' : ''}`}
      onClick={onSortClick}
      {...attributes}
    >
      {col.reorderable && (
        <button
          type="button"
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          className="dt-reorder-grip"
          aria-label={`Reorder ${col.label}`}
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
      )}
      {/* justify-* from `align` / legacy headerClassName text-* — the flex
          wrapper otherwise ignores text-align and pins the label left. */}
      <div className={`flex items-center gap-1 ${headerJustifyClass(col)}`}>
        {/* No `truncate` — the label stays whole and sets the column's minimum (see .data-th min-width). */}
        {col.labelIcon && <span className="flex-shrink-0 inline-flex mr-0.5">{col.labelIcon}</span>}
        <span className="whitespace-nowrap">{col.header ?? col.label}</span>
        {/* HelpHint stops the click, so it never triggers the th's sort. */}
        {col.hint && <HelpHint leading align={col.align === 'right' ? 'right' : 'left'}>{col.hint}</HelpHint>}
        {/* right after the label, so it's clear which column is sorted */}
        {onSortClick && (
          <span className={`flex-shrink-0 transition-opacity ${isSorted ? '' : 'opacity-0 group-hover:opacity-100'}`} aria-hidden="true">
            {isSorted
              ? sortDir === 'asc'
                ? <ArrowUp className="w-3.5 h-3.5 text-primary" />
                : <ArrowDown className="w-3.5 h-3.5 text-primary" />
              : <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" />}
          </span>
        )}
      </div>
      {resizable && (
        <span
          onPointerDown={(e) => {
            // own gesture: not a reorder drag (listeners on the th) and not a sort click
            e.stopPropagation();
            e.preventDefault();
            const th = e.currentTarget.closest('th') as HTMLElement;
            onResize(e.clientX, th.offsetWidth, e.pointerId, e.currentTarget);
          }}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => { e.stopPropagation(); onResetWidth(); }}
          className={`dt-resize-handle ${isResizeActive ? 'dt-resize-handle--active' : ''}`}
          role="separator"
          aria-orientation="vertical"
          aria-label={`Resize ${col.label}`}
        >
          <span className="dt-resize-handle-line" />
        </span>
      )}
    </th>
  );
}

/* ============================================================
 * EditCell — inline editor inside a <td>. Renders the appropriate input
 * based on edit.type, handles Enter/Esc, validates, calls onSave.
 * ============================================================ */
function EditCell<T>({ row, config, onDone }: { row: T; config: EditConfig<T>; onDone: () => void }) {
  const T = useDtText();
  const initial = config.getValue(row);
  const [value, setValue] = useState<string>(initial == null ? '' : String(initial));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  // รับค่าที่จะบันทึกเข้ามาตรง ๆ ได้ — dropdown บันทึกทันทีที่เลือก จึงรอ state รอบถัดไปไม่ได้
  const commit = async (nextValue: string = value) => {
    if (saving) return;
    const err = config.validate?.(nextValue) || null;
    if (err) { setError(err); return; }
    if (nextValue === (initial == null ? '' : String(initial))) {
      onDone();
      return;
    }
    setSaving(true);
    try {
      await config.onSave(row, nextValue);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : T.saveFailed);
      setSaving(false);
    }
  };

  const cancel = () => onDone();

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); void commit(); }
    else if (e.key === 'Escape') { e.preventDefault(); cancel(); }
  };

  const inputClass = `w-full px-2 py-1 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary ${
    error ? 'border-red-400' : 'border-gray-300 dark:border-slate-600'
  } bg-white dark:bg-slate-700 text-gray-900 dark:text-white`;

  return (
    <div className="flex items-center gap-1">
      {config.type === 'select' ? (
        // กางรายการทันทีที่เปิดเซลล์ แล้ว "เลือก = บันทึก" — dropdown ในตารางไม่ควรต้องกดยืนยันซ้ำ
        // Escape ที่ FormSelect กินไปปิดรายการจะมี defaultPrevented ติดมา จึงไม่ปิดโหมดแก้ไขซ้อน
        // (กดอีกครั้งตอนรายการปิดแล้วถึงจะออกจากโหมดแก้ไข)
        <div
          className="flex-1 min-w-0"
          onKeyDown={(e) => { if (!e.defaultPrevented) handleKey(e); }}
        >
          <SelectMenu
            size="sm"
            disabled={saving}
            value={value}
            onChange={(v) => { const next = v ?? ''; setValue(next); void commit(next); }}
            options={(config.options || []).map(o => ({ value: o.value, label: o.label }))}
          />
        </div>
      ) : (
        // ช่องตัวเลขเป็น type="text" + inputMode="decimal" กรองผ่าน sanitizeNumericInput —
        // ห้าม type="number" (ล้อเมาส์/แทร็กแพดเปลี่ยนค่าเงียบ ๆ ขณะ focus · กติกาเดียวกับ NumberInput)
        <input
          ref={el => { inputRef.current = el; }}
          {...(config.type === 'number' ? NUMERIC_TEXT_INPUT_PROPS : { type: 'text' as const })}
          value={value}
          onChange={(e) => {
            if (config.type !== 'number') { setValue(e.target.value); return; }
            const next = sanitizeNumericInput(e.target.value, { allowNegative: true });
            if (next !== null) setValue(next);
          }}
          onKeyDown={handleKey}
          disabled={saving}
          className={inputClass}
        />
      )}
      {/* dropdown บันทึกเองตอนเลือก จึงไม่มีปุ่มยืนยัน เหลือแค่ตัวหมุนตอนกำลังบันทึก */}
      {config.type === 'select' ? (
        saving && <LoadingIcon className="w-4 h-4 flex-shrink-0 animate-spin text-emerald-600" />
      ) : (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); void commit(); }}
          disabled={saving}
          className="flex-shrink-0 p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded"
          aria-label={T.save}
        >
          {saving ? <LoadingIcon className="w-4 h-4 animate-spin" /> : <ConfirmIcon className="w-4 h-4" />}
        </button>
      )}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); cancel(); }}
        disabled={saving}
        className="flex-shrink-0 p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700 rounded"
        aria-label={T.cancel}
      >
        <CloseIcon className="w-4 h-4" />
      </button>
      {error && (
        <span className="absolute mt-8 text-xs text-red-600 dark:text-red-400 bg-white dark:bg-slate-800 px-2 py-1 rounded shadow-sm border border-red-200">
          {error}
        </span>
      )}
    </div>
  );
}
