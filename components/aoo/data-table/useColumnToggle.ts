import { useState, useCallback, useEffect } from 'react';

export interface ColumnConfig<T extends string = string> {
  key: T;
  label: string;
  defaultVisible?: boolean;
  alwaysVisible?: boolean;
}

/**
 * Hook for column toggle (show/hide columns in list pages).
 * Persists to localStorage with a unique storage key per page.
 *
 * เก็บเป็น `{ fp, visible }` โดย fp = ชื่อคอลัมน์ทั้งหมดตามลำดับที่ประกาศ (เหมือน dt-order ของ
 * DataTable) — schema เปลี่ยน (เพิ่ม/ลบคอลัมน์ในโค้ด) = fp ไม่ตรง → คอลัมน์ที่มีอยู่ใน fp เดิมคงตามที่ผู้ใช้เลือก
 * คอลัมน์ใหม่ใช้ค่าเริ่มต้นของมัน — ไม่งั้นคอลัมน์ใหม่จะ **ซ่อนอยู่เงียบ ๆ** สำหรับทุกคนที่เคยกดเปิด/ปิด
 * (เจอตอนเพิ่มคอลัมน์ "สำเร็จ/ตอบกลับ" ในหน้าบรอดแคสต์ 2026-09-09) และห้ามล้างที่ผู้ใช้เลือกไว้ทั้งชุด
 * (เพิ่มคอลัมน์คอลเลกชันหน้าสินค้า 2026-11-05) · ค่าเก่าแบบ array เปล่า = รีเซ็ตครั้งเดียว
 *
 * Usage:
 * ```tsx
 * const COLUMNS = [
 *   { key: 'name', label: 'ชื่อ', alwaysVisible: true },
 *   { key: 'phone', label: 'เบอร์โทร', defaultVisible: true },
 *   { key: 'address', label: 'ที่อยู่', defaultVisible: false },
 * ];
 * const { isCol, visibleColumns, toggleColumn, configs } = useColumnToggle('my-page', COLUMNS);
 *
 * // In table header:
 * {isCol('phone') && <th>เบอร์โทร</th>}
 *
 * // In Pagination children:
 * <ColumnSettingsDropdown configs={configs} visible={visibleColumns} toggle={toggleColumn} dropUp />
 * ```
 */
export function useColumnToggle<T extends string>(
  storageKey: string,
  columns: ColumnConfig<T>[],
) {
  const fingerprint = columns.map(c => c.key).join(',');

  // Defaults on the first render (server and client agree), the saved choice after mount —
  // reading localStorage in the initial state caused a hydration mismatch (aoo-techstack DATATABLE.md).
  const [visibleColumns, setVisibleColumns] = useState<Set<T>>(
    () => new Set(columns.filter(c => c.defaultVisible !== false).map(c => c.key)),
  );
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) return;
      const parsed = JSON.parse(stored) as { fp?: string; visible?: T[] } | T[];
      if (Array.isArray(parsed) || typeof parsed.fp !== 'string' || !Array.isArray(parsed.visible)) return;
      // Always include alwaysVisible columns
      const always = columns.filter(c => c.alwaysVisible).map(c => c.key);
      if (parsed.fp === fingerprint) { setVisibleColumns(new Set([...parsed.visible, ...always])); return; }
      const known = new Set(parsed.fp.split(','));
      const picked = new Set(parsed.visible);
      setVisibleColumns(new Set([
        ...columns.filter(c => known.has(c.key) ? picked.has(c.key) : c.defaultVisible !== false).map(c => c.key),
        ...always,
      ]));
    } catch { /* ignore */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once per page key / column set
  }, [storageKey, fingerprint]);

  const toggleColumn = useCallback((key: T) => {
    setVisibleColumns(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem(storageKey, JSON.stringify({ fp: fingerprint, visible: [...next] }));
      return next;
    });
  }, [storageKey, fingerprint]);

  const isCol = useCallback((key: T) => visibleColumns.has(key), [visibleColumns]);

  return {
    visibleColumns,
    toggleColumn,
    isCol,
    configs: columns,
  };
}
