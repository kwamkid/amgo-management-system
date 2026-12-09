'use client';

import { useState } from 'react';
import { Columns3 } from 'lucide-react';
import { Checkbox } from '../checkbox';
import { Popover } from '../popover';
import { Tip } from './tips';
import { useDtText } from './strings';

interface ColumnSettingsDropdownProps<T extends string> {
  configs: { key: T; label: string; alwaysVisible?: boolean }[];
  visible: Set<T>;
  toggle: (key: T) => void;
  buttonClassName?: string;
  /** kept for the aoocommerce call shape — amgo's Popover flips by itself */
  dropUp?: boolean;
}

/** Show/hide columns of a DataTable (ported from aoocommerce). */
export default function ColumnSettingsDropdown<K extends string>({
  configs,
  visible,
  toggle,
  buttonClassName,
}: ColumnSettingsDropdownProps<K>) {
  const T = useDtText();
  const [show, setShow] = useState(false);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const toggleable = configs.filter(c => !c.alwaysVisible);
  if (toggleable.length === 0) return null;

  return (
    <>
      <Tip text={T.columnSettings}>
        <button
          ref={setAnchor}
          type="button"
          onClick={() => setShow(!show)}
          className={buttonClassName || 'dt-tool-btn'}
          aria-label={T.columnSettings}
        >
          <Columns3 className="w-4 h-4" />
        </button>
      </Tip>
      <Popover open={show} onClose={() => setShow(false)} anchor={anchor} align="end" minWidth={200} ariaLabel={T.showColumns}>
        <div className="dt-menu-title">{T.showColumns}</div>
        {toggleable.map(col => (
          <label key={col.key} className="dt-menu-row">
            <Checkbox checked={visible.has(col.key)} onChange={() => toggle(col.key)} />
            <span>{col.label}</span>
          </label>
        ))}
      </Popover>
    </>
  );
}
