'use client';

import { ChevronsLeft, ChevronsRight, ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon } from 'lucide-react';
import { ReactNode } from 'react';
import { SelectMenu } from '../select-menu';
import { Tip as Tooltip } from './tips';
import { useDtText } from './strings';

/**
 * GLOBAL enum for records-per-page across every list/data table.
 * **ห้ามใช้ค่าอื่นนอกจากนี้** — ถ้าผ่านค่าอื่น dropdown จะแสดง placeholder
 * "-- เลือก --" เพราะไม่ match option ใดๆ.
 */
export const RECORDS_PER_PAGE_OPTIONS = [20, 50, 100, 200] as const;
export type RecordsPerPage = typeof RECORDS_PER_PAGE_OPTIONS[number];
/** Default records-per-page when initialising state. */
export const DEFAULT_RECORDS_PER_PAGE: RecordsPerPage = 20;

function getPageNumbers(currentPage: number, totalPages: number): (number | string)[] {
  const pages: (number | string)[] = [];
  if (totalPages <= 3) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    const start = Math.max(1, currentPage - 1);
    const end = Math.min(totalPages, currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 1) pages.push('...');
    if (end < totalPages) pages.push(totalPages);
    if (start > 2) pages.unshift('...');
    if (start > 1) pages.unshift(1);
  }
  return pages;
}

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  startIdx: number;
  endIdx: number;
  recordsPerPage: number;
  /** Setter for records-per-page. Page reset is the caller's responsibility
   *  if `onLimitChange` is not provided — but using `onLimitChange` is preferred
   *  because it delivers the new limit and the reset page in a single update
   *  (avoids stale-snapshot bugs when the state lives in the URL). */
  setRecordsPerPage: (v: number) => void;
  setPage: (v: number) => void;
  /** Preferred handler: receives both the new limit and the page to reset to
   *  (always 1) in one call. When provided, the records-per-page dropdown uses
   *  this instead of calling setRecordsPerPage + setPage separately. */
  onLimitChange?: (limit: number, page: number) => void;
  loadTime?: number | null;
  children?: ReactNode;
  /** ขนาดหน้าคงที่ (เช่นโมดัลส่งสินค้า หน้าละ 10) — ไม่วาดตัวเลือกจำนวนต่อหน้า */
  hidePageSize?: boolean;
  /** Rows on screen are not the counted records (one product, several option rows): no "1-10 of N" */
  hideRange?: boolean;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalRecords,
  startIdx,
  endIdx,
  recordsPerPage,
  setRecordsPerPage,
  setPage,
  onLimitChange,
  loadTime,
  children,
  hidePageSize,
  hideRange,
}: PaginationProps) {
  const DT_TEXT = useDtText();
  if (totalRecords <= 0) return null;

  return (
    <div className="data-pagination">
      <div className="dt-page-info">
        {!hideRange && <span>{DT_TEXT.range(startIdx + 1, endIdx, totalRecords)}</span>}
        {/* Trigger sized to fit a 3-digit number ("100" · "200") + chevron: FormSelect spends ~50px on
            padding (px-3) · gap · chevron · border, so 72px clipped "100" to "1…"; 88px leaves ~38px for the text.
            Dropdown popup itself uses minWidth: triggerWidth so options can grow wider. */}
        {!hidePageSize && (<>
        <div className="dt-page-size">
          <SelectMenu
            size="sm"
            value={String(recordsPerPage)}
            onChange={(val) => {
              const next = Number(val ?? DEFAULT_RECORDS_PER_PAGE);
              if (onLimitChange) onLimitChange(next, 1);
              else { setRecordsPerPage(next); setPage(1); }
            }}
            options={RECORDS_PER_PAGE_OPTIONS.map(n => ({ value: String(n), label: String(n) }))}
          />
        </div>
        <span>{DT_TEXT.perPage}</span>
        </>)}
        {loadTime != null && (
          <span className="dt-page-load">({loadTime.toFixed(1)}s)</span>
        )}
      </div>
      <div className="flex items-center gap-2">
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <Tooltip text={DT_TEXT.first} box="inline-flex">
            <button onClick={() => setPage(1)} disabled={currentPage === 1} className="dt-tool-btn" aria-label={DT_TEXT.first}>
              <ChevronsLeft className="w-4 h-4" />
            </button>
          </Tooltip>
          <Tooltip text={DT_TEXT.prev} box="inline-flex">
            <button onClick={() => setPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="dt-tool-btn" aria-label={DT_TEXT.prev}>
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
          </Tooltip>
          <div className="flex items-center gap-1">
            {getPageNumbers(currentPage, totalPages).map((page, index) => {
              if (page === '...') return <span key={`e-${index}`} className="dt-page-gap">...</span>;
              return (
                <button
                  key={page}
                  onClick={() => setPage(page as number)}
                  type="button"
                  aria-current={currentPage === page ? 'page' : undefined}
                  className="dt-page-btn"
                >
                  {page}
                </button>
              );
            })}
          </div>
          <Tooltip text={DT_TEXT.next} box="inline-flex">
            <button onClick={() => setPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} className="dt-tool-btn" aria-label={DT_TEXT.next}>
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </Tooltip>
          <Tooltip text={DT_TEXT.last} box="inline-flex">
            <button onClick={() => setPage(totalPages)} disabled={currentPage === totalPages} className="dt-tool-btn" aria-label={DT_TEXT.last}>
              <ChevronsRight className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      )}
      {children}
      </div>
    </div>
  );
}
