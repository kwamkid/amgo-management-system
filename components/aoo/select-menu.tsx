'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Plus, Search } from 'lucide-react'
import { Z } from './z-layers'
import { useMediaQuery } from '@/lib/use-media-query'

/**
 * Dropdown ของเราเอง — ไม่ใช่ <select> ของ OS
 *
 * ตัว Select ที่พอร์ตมาจาก aoosocial แต่งได้แค่ "กล่อง" ส่วนแผงที่กางออกมา
 * ยังเป็นของระบบปฏิบัติการ (แต่งไม่ได้เลย และหน้าตาไม่เข้ากับที่เหลือ)
 * ตัวนี้เรนเดอร์แผงเองผ่าน portal จึงคุมหน้าตาได้ครบ และไม่โดนตารางที่มี
 * overflow ตัดหัวตัดหาง
 *
 * รองรับคีย์บอร์ดครบ: ↑↓ เลื่อน · Enter เลือก · Esc ปิด · พิมพ์เพื่อค้นหา
 */

export type SelectOption = {
  value: string
  label: string
  /** ข้อความจาง ๆ ต่อท้าย เช่น ชื่อบริษัท */
  hint?: string
  /** จุดสีนำหน้า ใช้กับสถานะ */
  dot?: string
  /** ไอคอน/โลโก้นำหน้า (เช่น โลโก้ธนาคาร) — โชว์ทั้งในรายการและปุ่ม */
  icon?: ReactNode
  disabled?: boolean
}

export interface SelectMenuProps {
  value: string | null
  options: SelectOption[]
  onChange: (value: string | null) => void
  /** ข้อความตอนยังไม่ได้เลือก */
  placeholder?: string
  /** ให้เลือก "ไม่ระบุ" ได้ไหม — ถ้าใส่ จะมีแถวแรกเป็นการล้างค่า */
  clearable?: string | false
  /** โชว์ช่องค้นหาเมื่อตัวเลือกเยอะกว่านี้ (ค่าเริ่มต้น 7 — เจ้าของ 5 พ.ย. 69) */
  searchThreshold?: number
  /**
   * เพิ่มตัวเลือกใหม่ได้ — พิมพ์ในช่องค้นหาแล้วไม่ตรงกับอันไหน จะมีแถว
   * "+ เพิ่ม …" ให้กด · ใส่ prop นี้เมื่อไหร่ ช่องค้นหาจะโผล่เสมอ
   * เพราะมันคือช่องพิมพ์ชื่อใหม่ไปในตัว
   */
  onCreate?: (label: string) => void
  disabled?: boolean
  /**
   * md (ปริยาย) = สูง 40 ตัวหนังสือเท่า Input — ฟอร์ม/ตัวกรอง · sm = สูง 32 สำหรับในตารางหรือแถบเครื่องมือเล็ก
   * (4 พ.ย. 69: เดิมปริยายเป็น sm ฟอร์มที่ลืมส่ง md ได้ช่องเตี้ยกว่าช่องอื่นในแถวเดียวกัน)
   */
  size?: 'sm' | 'md'
  /**
   * boxed = มีกรอบเห็นชัดเหมือนช่องกรอก (ค่าเริ่มต้น — ใช้ในฟอร์ม)
   * flat  = โปร่งจนกว่าจะชี้/กด (ใช้ในตารางที่มีหลายสิบช่อง จะได้ไม่ลายตา)
   */
  variant?: 'boxed' | 'flat'
  /** เน้นกรอบแดงเมื่อยังไม่ได้เลือกแต่จำเป็นต้องเลือก */
  invalid?: boolean
  className?: string
  onKeyDown?: (e: React.KeyboardEvent) => void
  onFocus?: () => void
  triggerRef?: (el: HTMLElement | null) => void
  /**
   * Custom trigger (e.g. an avatar) instead of the boxed field — same panel/search/keys.
   * Panel aligns to the trigger's right edge. Pass `ariaLabel` with it.
   */
  trigger?: (selected: SelectOption | null, open: boolean) => ReactNode
  ariaLabel?: string
  /** ใช้ผ่าน MultiSelectMenu เท่านั้น */
  multi?: { values: string[]; onChange: (values: string[]) => void; summary?: (count: number) => string }
}

/** เลือกได้หลายตัว เมนูค้างไว้จนกดข้างนอก · ช่องค้นหาและหน้าตาเหมือน SelectMenu ทุกอย่าง */
export function MultiSelectMenu({
  values,
  onChange,
  summary,
  ...rest
}: Omit<SelectMenuProps, 'value' | 'onChange' | 'multi' | 'onCreate' | 'clearable'> & {
  values: string[]
  onChange: (values: string[]) => void
  /** ข้อความบนปุ่มเมื่อมีตัวเลือกแล้ว ปริยาย = รายชื่อคั่นจุลภาค */
  summary?: (count: number) => string
}) {
  return <SelectMenu {...rest} value={null} onChange={() => {}} multi={{ values, onChange, summary }} />
}

const H = { sm: 32, md: 40 }

/** ค่าประจำแถว "เพิ่มตัวเลือกใหม่" — ไม่มีทางชนกับค่าจริงที่ไหน */
const CREATE = '__aoo_select_create__'

export function SelectMenu({
  value,
  options,
  onCreate,
  onChange,
  placeholder = 'เลือก',
  clearable = false,
  searchThreshold = 7,
  disabled,
  size = 'md',
  variant = 'boxed',
  invalid,
  className,
  onKeyDown,
  onFocus,
  triggerRef,
  trigger,
  ariaLabel,
  multi,
}: SelectMenuProps) {
  const [open, setOpen] = useState(false)
  const hasTrigger = !!trigger
  const [hover, setHover] = useState(false)
  const [query, setQuery] = useState('')
  // ช่องค้นหาถูกโฟกัสให้อัตโนมัติตอนกางเมนู — ต้องมีกรอบบอกด้วยว่ากำลังโฟกัสอยู่
  const [searchFocus, setSearchFocus] = useState(false)
  const [cursor, setCursor] = useState(0)
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null)
  // Phones: the list opens as a bottom sheet (full width) — a dropdown ran off the screen edge (owner 1 Jan 2570)
  const isPhone = useMediaQuery('(max-width: 639.98px)')

  const btnRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)

  const selected = options.find((o) => o.value === value) ?? null
  const isPicked = (v: string | null) => (multi ? !!v && multi.values.includes(v) : v === value)
  const picked = multi ? options.filter((o) => multi.values.includes(o.value)) : []
  const hasValue = multi ? picked.length > 0 : !!selected
  const buttonText = multi
    ? picked.length
      ? (multi.summary?.(picked.length) ?? picked.map((o) => o.label).join(', '))
      : placeholder
    : selected
      ? selected.label
      : placeholder
  // มี onCreate = ช่องค้นหาต้องมีเสมอ มันคือช่องพิมพ์ชื่อหมวดใหม่ไปในตัว
  const showSearch = !!onCreate || options.length > searchThreshold

  const rows: (SelectOption | { value: null; label: string })[] = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = q
      ? options.filter(
          (o) => o.label.toLowerCase().includes(q) || (o.hint?.toLowerCase().includes(q) ?? false)
        )
      : options
    const base = clearable ? [{ value: null, label: clearable }, ...filtered] : filtered
    // พิมพ์แล้วไม่ตรงกับตัวเลือกไหนเลย → เสนอให้เพิ่มเป็นตัวเลือกใหม่
    const typed = query.trim()
    const exists = options.some((o) => o.label.trim().toLowerCase() === typed.toLowerCase())
    return onCreate && typed && !exists
      ? [...base, { value: CREATE, label: `เพิ่ม “${typed}”` }]
      : base
  }, [options, query, clearable, onCreate])

  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
    setSearchFocus(false)
    setPos(null)
  }, [])

  /* ---- วางตำแหน่งแผง ------------------------------------------- */
  useLayoutEffect(() => {
    if (!open) return
    if (isPhone) {
      setPos({ top: 0, left: 0, width: 0 })
      return
    }
    const place = () => {
      const b = btnRef.current
      if (!b) return
      const r = b.getBoundingClientRect()
      const panelH = panelRef.current?.offsetHeight ?? 280
      const pad = 8
      // ที่ว่างข้างล่างไม่พอ → พลิกขึ้นบน
      const below = window.innerHeight - r.bottom
      const top = below < panelH + pad && r.top > below ? r.top - panelH - 4 : r.bottom + 4
      const width = hasTrigger ? Math.min(340, window.innerWidth - 2 * pad) : Math.max(r.width, 200)
      const want = hasTrigger ? r.right - width : r.left
      const left = Math.min(Math.max(pad, want), window.innerWidth - width - pad)
      setPos({ top, left, width })
    }
    place()
    // รอบแรกแผงยังไม่เรนเดอร์ (panelRef null) เลยใช้ค่าเดา 280 — ถ้าพลิกขึ้นบน
    // เมนูสั้น ๆ จะลอยสูงเกินจริง → พอแผงโผล่แล้ววัดความสูงจริงและวางซ้ำหนึ่งรอบ
    const raf = requestAnimationFrame(place)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, rows.length, hasTrigger, isPhone])

  /* ---- ปิดเมื่อคลิกข้างนอก / กด Esc ---------------------------- */
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (btnRef.current?.contains(t) || panelRef.current?.contains(t)) return
      close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
        btnRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [open, close])

  // โฟกัสช่องค้นหาทันทีที่เมนูกางออก — พิมพ์ได้เลยไม่ต้องกดซ้ำ
  //
  // ⚠️ ต้องรอ pos ก่อน: แผงเมนูวาดเมื่อคำนวณตำแหน่งเสร็จ (pos && createPortal)
  // ถ้าดูแค่ open ตอนนั้น searchRef ยังว่าง โฟกัสหลุดไปเฉย ๆ
  // focusedOnce กันโฟกัสซ้ำตอน pos ถูกคำนวณใหม่ (เลื่อนจอ/ปรับขนาด)
  const focusedOnce = useRef(false)
  useEffect(() => {
    if (!open) {
      focusedOnce.current = false
      return
    }
    if (showSearch && pos && !focusedOnce.current && !isPhone) {
      searchRef.current?.focus()
      focusedOnce.current = true
    }
  }, [open, showSearch, pos, isPhone])

  // เปิดมาให้เคอร์เซอร์อยู่ที่ตัวที่เลือกไว้ ไม่ใช่บนสุดเสมอ
  useEffect(() => {
    if (!open) return
    const i = rows.findIndex((r) => r.value === value)
    setCursor(i >= 0 ? i : 0)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (v: string | null) => {
    if (multi) {
      if (v) multi.onChange(multi.values.includes(v) ? multi.values.filter((x) => x !== v) : [...multi.values, v])
      return
    }
    if (v === CREATE) {
      onCreate?.(query.trim())
      close()
      btnRef.current?.focus()
      return
    }
    onChange(v)
    close()
    btnRef.current?.focus()
  }

  const onPanelKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setCursor((c) => Math.min(rows.length - 1, c + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setCursor((c) => Math.max(0, c - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const row = rows[cursor]
      if (row && !('disabled' in row && row.disabled)) pick(row.value)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setCursor(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setCursor(rows.length - 1)
    }
  }

  return (
    <>
      <button
        type="button"
        ref={(el) => {
          btnRef.current = el
          triggerRef?.(el)
        }}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        onFocus={onFocus}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            setOpen(true)
            return
          }
          onKeyDown?.(e)
        }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={className}
        style={trigger ? {
          display: 'inline-flex',
          padding: 0,
          border: 0,
          borderRadius: 999,
          background: 'none',
          boxShadow: open ? 'var(--shadow-focus)' : 'none',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          outline: 'none',
        } : {
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          width: '100%',
          height: H[size],
          padding: size === 'md' ? '0 10px 0 12px' : '0 8px 0 10px',
          borderRadius: 'var(--r-md)',
          // boxed เห็นกรอบตลอด · flat โปร่งจนกว่าจะชี้หรือกด
          border: `1px solid ${
            invalid
              ? 'var(--ruby-300)'
              : open
                ? 'var(--accent)'
                : variant === 'boxed'
                  ? 'var(--border-2)'
                  : hover
                    ? 'var(--border-2)'
                    : 'transparent'
          }`,
          background: invalid
            ? 'var(--ruby-50)'
            : open || variant === 'boxed'
              ? 'var(--bg-surface)'
              : hover
                ? 'var(--bg-surface)'
                : 'transparent',
          boxShadow: open ? 'var(--shadow-focus)' : 'none',
          transition: 'border-color var(--dur-fast) var(--ease-out), background var(--dur-fast) var(--ease-out)',
          fontFamily: 'var(--font-sans)',
          fontSize: size === 'md' ? 'var(--fs-body)' : 'var(--fs-caption)',
          color: hasValue ? 'var(--fg-1)' : 'var(--fg-4)',
          textAlign: 'left',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          outline: 'none',
        }}
      >
        {trigger ? trigger(selected, open) : (<>
        {selected?.dot && <Dot color={selected.dot} />}
        {selected?.icon && <span style={{ display: 'inline-flex', flexShrink: 0 }}>{selected.icon}</span>}
        {/* multi: show the picked options' icons (e.g. people avatars), overlapping, up to 3 */}
        {multi && picked.some((o) => o.icon) && (
          <span style={{ display: 'inline-flex', flexShrink: 0 }}>
            {picked
              .filter((o) => o.icon)
              .slice(0, 3)
              .map((o, i) => (
                <span
                  key={o.value}
                  style={{ display: 'inline-flex', marginLeft: i ? -6 : 0, borderRadius: 999, boxShadow: '0 0 0 2px var(--bg-surface)' }}
                >
                  {o.icon}
                </span>
              ))}
          </span>
        )}
        <span
          style={{
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {buttonText}
        </span>
        <ChevronDown size={15} style={{ color: 'var(--fg-3)', flexShrink: 0 }} />
        </>)}
      </button>

      {open &&
        pos &&
        createPortal(
          <>
          {isPhone && <div className="aoo-select-scrim" style={{ zIndex: Z.dropdownInModal }} aria-hidden />}
          <div
            ref={panelRef}
            role="listbox"
            aria-multiselectable={!!multi}
            onKeyDown={onPanelKey}
            className={isPhone ? 'aoo-select-sheet' : undefined}
            style={isPhone ? { zIndex: Z.dropdownInModal } : {
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              minWidth: pos.width,
              maxWidth: 340,
              maxHeight: 320,
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-2)',
              borderRadius: 'var(--r-lg)',
              boxShadow: 'var(--shadow-lg)',
              padding: 4,
              zIndex: Z.dropdownInModal,
              animation: 'aooFadeInUp var(--dur-med) var(--ease-out)',
            }}
          >
            {isPhone && (
              <>
                <div className="aoo-action-sheet__grip" aria-hidden />
                <p className="aoo-select-sheet__title">{ariaLabel ?? placeholder}</p>
              </>
            )}
            {showSearch && (
              <div style={{ position: 'relative', padding: '2px 2px 6px' }}>
                <Search
                  size={14}
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: 11,
                    color: 'var(--fg-4)',
                    pointerEvents: 'none',
                  }}
                />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setCursor(0)
                  }}
                  placeholder="ค้นหา"
                  onFocus={() => setSearchFocus(true)}
                  onBlur={() => setSearchFocus(false)}
                  style={{
                    width: '100%',
                    height: 32,
                    padding: '0 8px 0 30px',
                    borderRadius: 'var(--r-sm)',
                    // เดิมพื้นเป็น --bg-sunken (สีจม) ทั้งที่พิมพ์ได้และถูกโฟกัสอยู่
                    // อ่านเป็น "ช่องปิดใช้งาน" (เจ้าของทัก 29 ส.ค. 69)
                    border: `1px solid ${searchFocus ? 'var(--accent)' : 'var(--border-2)'}`,
                    background: 'var(--bg-surface)',
                    boxShadow: searchFocus ? 'var(--shadow-focus)' : 'none',
                    transition:
                      'border-color var(--dur-fast) var(--ease-out), box-shadow var(--dur-fast) var(--ease-out)',
                    fontFamily: 'var(--font-sans)',
                    fontSize: 'var(--fs-body)', // ต่ำกว่า 16px iPhone จะซูมจอตอนแตะช่อง
                    color: 'var(--fg-1)',
                    outline: 'none',
                  }}
                />
              </div>
            )}

            <div style={{ overflowY: 'auto', minHeight: 0 }}>
              {rows.length === 0 && (
                <p
                  style={{
                    padding: '10px 12px',
                    fontSize: 'var(--fs-caption)',
                    color: 'var(--fg-3)',
                    margin: 0,
                  }}
                >
                  ไม่พบตัวเลือก
                </p>
              )}

              {rows.map((row, i) => {
                const isSel = isPicked(row.value)
                const isCur = i === cursor
                const opt = row as SelectOption
                return (
                  <button
                    key={row.value ?? '__clear__'}
                    type="button"
                    role="option"
                    aria-selected={isSel}
                    disabled={'disabled' in row ? row.disabled : false}
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => pick(row.value)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      width: '100%',
                      padding: '7px 10px',
                      border: 'none',
                      borderRadius: 'var(--r-sm)',
                      background: isCur ? 'var(--warm-150)' : 'transparent',
                      color:
                        row.value === CREATE
                          ? 'var(--accent)'
                          : row.value === null
                            ? 'var(--fg-3)'
                            : 'var(--fg-1)',
                      fontFamily: 'var(--font-sans)',
                      fontSize: 'var(--fs-body)',
                      fontWeight: isSel ? 600 : 400,
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    {row.value === CREATE && <Plus size={14} style={{ flexShrink: 0 }} />}
                    {opt.dot && <Dot color={opt.dot} />}
                    {opt.icon && <span style={{ display: 'inline-flex', flexShrink: 0 }}>{opt.icon}</span>}
                    <span
                      style={{
                        flex: 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {row.label}
                      {opt.hint && (
                        <span style={{ color: 'var(--fg-3)', fontWeight: 400 }}> · {opt.hint}</span>
                      )}
                    </span>
                    {isSel && <Check size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
                  </button>
                )
              })}
            </div>
          </div>
          </>,
          document.body
        )}
    </>
  )
}

function Dot({ color }: { color: string }): ReactNode {
  return (
    <span
      aria-hidden
      style={{
        width: 7,
        height: 7,
        borderRadius: '50%',
        background: color,
        flexShrink: 0,
      }}
    />
  )
}
