"use client"

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/cn"
import { formatLongDate, parseIsoDate, toIsoDate, todayIso } from "@/lib/format"
import { useI18n } from "@/providers/language-provider"

type View = "days" | "months" | "years"

const PANEL_WIDTH = 296
const PANEL_HEIGHT = 340
const YEARS_PER_PAGE = 12

interface DatePickerProps {
  /** Tarehe kama "YYYY-MM-DD" */
  value: string
  onChange: (value: string) => void
  /** Tarehe ya mwisho inayoruhusiwa (mf. leo: taarifa haziwezi kuwa za baadaye) */
  max?: string
  min?: string
  id?: string
  disabled?: boolean
}

/**
 * Kuchagua tarehe kwa njia ya kisasa: kisanduku kimoja kinaonyesha siku, mwezi na mwaka pamoja.
 * Kubonyeza kunafungua kalenda: bonyeza jina la mwezi kuchagua mwezi, mwaka kuchagua mwaka; "Leo" inarudi leo.
 */
export function DatePicker({ value, onChange, max, min, id, disabled }: DatePickerProps) {
  const { t } = useI18n()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<View>("days")
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const selected = parseIsoDate(value)
  const [cursor, setCursor] = useState(() => selected ?? new Date())
  const today = todayIso()

  const isAllowed = useCallback((iso: string) => (!max || iso <= max) && (!min || iso >= min), [max, min])

  const openPanel = () => {
    setCursor(selected ?? new Date())
    setView("days")
    setOpen(true)
  }

  // Weka kalenda chini ya kisanduku (au juu yake kama nafasi ya chini haitoshi), juu ya modal.
  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const below = window.innerHeight - rect.bottom
    const top = below < PANEL_HEIGHT + 8 && rect.top > PANEL_HEIGHT + 8 ? rect.top - PANEL_HEIGHT - 6 : rect.bottom + 6
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - PANEL_WIDTH - 8)
    setPosition({ top, left })
  }, [])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      const target = event.target as Node
      if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener("mousedown", close)
    document.addEventListener("keydown", onKey, true)
    window.addEventListener("resize", place)
    window.addEventListener("scroll", place, true)
    return () => {
      document.removeEventListener("mousedown", close)
      document.removeEventListener("keydown", onKey, true)
      window.removeEventListener("resize", place)
      window.removeEventListener("scroll", place, true)
    }
  }, [open, place])

  const pick = (iso: string) => {
    if (!isAllowed(iso)) return
    onChange(iso)
    setOpen(false)
    triggerRef.current?.focus()
  }

  const year = cursor.getFullYear()
  const month = cursor.getMonth()

  /** Siku za mwezi kwenye gridi ya wiki (Jumatatu kwanza), pamoja na nafasi tupu mwanzoni. */
  const days = useMemo(() => {
    const leading = (new Date(year, month, 1).getDay() + 6) % 7
    const count = new Date(year, month + 1, 0).getDate()
    return [...Array<null>(leading).fill(null), ...Array.from({ length: count }, (_, i) => toIsoDate(new Date(year, month, i + 1, 12)))]
  }, [year, month])

  const firstYear = year - (year % YEARS_PER_PAGE)
  const shift = (amount: number) => {
    if (view === "days") setCursor(new Date(year, month + amount, 1, 12))
    else if (view === "months") setCursor(new Date(year + amount, month, 1, 12))
    else setCursor(new Date(year + amount * YEARS_PER_PAGE, month, 1, 12))
  }
  // Mwezi wa mwisho unaoruhusiwa (kwa kuzima kitufe cha "mbele")
  const maxDate = parseIsoDate(max)
  const nextDisabled =
    !!maxDate &&
    (view === "days"
      ? new Date(year, month + 1, 1) > maxDate
      : view === "months"
        ? year + 1 > maxDate.getFullYear()
        : firstYear + YEARS_PER_PAGE > maxDate.getFullYear())

  const weekdays = [...t.weekdaysShort.slice(1), t.weekdaysShort[0]]
  const isToday = value === today

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openPanel())}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "flex h-10 w-full items-center gap-2.5 rounded-md border border-input bg-white px-3 text-left shadow-sm transition-colors",
          "hover:border-navy-300 focus-visible:border-navy-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15",
          open && "border-navy-400 ring-2 ring-ring/15",
          disabled && "cursor-not-allowed bg-muted opacity-70",
        )}
      >
        <CalendarDays className="h-4 w-4 shrink-0 text-gold-600" />
        <span className={cn("min-w-0 flex-1 truncate text-sm", value ? "text-navy" : "text-muted-foreground")}>
          {value ? formatLongDate(value) : t.datePicker.choose}
        </span>
        {isToday && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[0.6875rem] font-medium text-emerald-700 ring-1 ring-emerald-200">{t.datePicker.today}</span>}
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label={t.datePicker.choose}
            style={{ top: position.top, left: position.left, width: PANEL_WIDTH }}
            className="fixed z-[60] rounded-xl border bg-white p-3 shadow-2xl"
          >
            <div className="mb-2 flex items-center justify-between">
              <button type="button" onClick={() => shift(-1)} className="rounded-md p-1.5 hover:bg-muted" aria-label={t.common.previous}>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-1 text-sm font-semibold text-navy">
                {view !== "years" && (
                  <button type="button" onClick={() => setView(view === "months" ? "days" : "months")} className="rounded-md px-2 py-1 hover:bg-muted">
                    {view === "days" ? t.months[month + 1] : year}
                  </button>
                )}
                {view === "days" && (
                  <button type="button" onClick={() => setView("years")} className="rounded-md px-2 py-1 hover:bg-muted">
                    {year}
                  </button>
                )}
                {view === "years" && (
                  <span className="px-2 py-1">
                    {firstYear} – {firstYear + YEARS_PER_PAGE - 1}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => shift(1)}
                disabled={nextDisabled}
                className="rounded-md p-1.5 hover:bg-muted disabled:opacity-30"
                aria-label={t.common.next}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {view === "days" && (
              <>
                <div className="grid grid-cols-7 text-center text-[0.6875rem] font-medium uppercase text-muted-foreground">
                  {weekdays.map((day) => (
                    <span key={day} className="py-1">
                      {day}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0.5">
                  {days.map((iso, index) =>
                    iso === null ? (
                      <span key={`blank-${index}`} />
                    ) : (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => pick(iso)}
                        disabled={!isAllowed(iso)}
                        className={cn(
                          "tabular h-9 rounded-md text-sm transition-colors disabled:cursor-not-allowed disabled:text-slate-300",
                          iso === value
                            ? "bg-navy font-semibold text-white"
                            : iso === today
                              ? "font-semibold text-gold-700 ring-1 ring-inset ring-gold-300 hover:bg-gold-50"
                              : "text-navy-700 hover:bg-muted",
                        )}
                      >
                        {Number(iso.slice(8))}
                      </button>
                    ),
                  )}
                </div>
              </>
            )}

            {view === "months" && (
              <div className="grid grid-cols-3 gap-1.5 py-1">
                {t.monthsShort.slice(1).map((name, index) => {
                  const allowed = !maxDate || new Date(year, index, 1) <= maxDate
                  const active = selected?.getFullYear() === year && selected.getMonth() === index
                  return (
                    <button
                      key={name}
                      type="button"
                      disabled={!allowed}
                      onClick={() => {
                        setCursor(new Date(year, index, 1, 12))
                        setView("days")
                      }}
                      className={cn(
                        "h-11 rounded-md text-sm transition-colors disabled:text-slate-300",
                        active ? "bg-navy font-semibold text-white" : "text-navy-700 hover:bg-muted",
                      )}
                    >
                      {name}
                    </button>
                  )
                })}
              </div>
            )}

            {view === "years" && (
              <div className="grid grid-cols-3 gap-1.5 py-1">
                {Array.from({ length: YEARS_PER_PAGE }, (_, i) => firstYear + i).map((option) => {
                  const allowed = !maxDate || option <= maxDate.getFullYear()
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={!allowed}
                      onClick={() => {
                        setCursor(new Date(option, month, 1, 12))
                        setView("months")
                      }}
                      className={cn(
                        "tabular h-11 rounded-md text-sm transition-colors disabled:text-slate-300",
                        selected?.getFullYear() === option ? "bg-navy font-semibold text-white" : "text-navy-700 hover:bg-muted",
                      )}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
            )}

            <div className="mt-2 flex items-center justify-between border-t pt-2">
              <button type="button" onClick={() => pick(today)} disabled={!isAllowed(today)} className="rounded-md px-2 py-1 text-sm font-medium text-gold-700 hover:bg-gold-50">
                {t.datePicker.today}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted">
                {t.common.close}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
