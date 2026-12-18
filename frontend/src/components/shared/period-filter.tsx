"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { DatePicker } from "@/components/ui/date-picker"
import { cn } from "@/lib/cn"
import { todayIso } from "@/lib/format"
import { defaultPeriod, describePeriod, includesToday, PERIOD_PRESETS, shiftPeriod, type PeriodValue } from "@/lib/period"
import { useI18n } from "@/providers/language-provider"

/**
 * Kichagua kipindi: Siku · Wiki · Mwezi · Mwaka · Maalum.
 * Kwa siku/wiki/mwezi/mwaka kuna mishale ya kwenda kipindi kilichopita/kinachofuata; Maalum ni tarehe hadi tarehe.
 */
export function PeriodFilter({ value, onChange, className }: { value: PeriodValue; onChange: (next: PeriodValue) => void; className?: string }) {
  const { t } = useI18n()
  const p = t.period
  const today = todayIso()
  const atNow = includesToday(value)

  const choose = (preset: PeriodValue["preset"]) => {
    if (preset === value.preset) return
    onChange(preset === "custom" ? { ...value, preset } : { ...defaultPeriod(preset), from: value.from, to: value.to, anchor: value.anchor })
  }

  return (
    <div data-tour="period" className={cn("flex flex-wrap items-center gap-2", className)}>
      <div role="tablist" aria-label={p.label} className="inline-flex rounded-md border bg-slate-50 p-0.5">
        {PERIOD_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            role="tab"
            aria-selected={value.preset === preset}
            onClick={() => choose(preset)}
            className={cn(
              "rounded px-2.5 py-1 text-[0.8125rem] transition-colors",
              value.preset === preset ? "bg-navy font-medium text-white shadow-sm" : "text-navy-600 hover:bg-white",
            )}
          >
            {p.presets[preset]}
          </button>
        ))}
      </div>

      {value.preset === "custom" ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{p.from}</span>
          <div className="w-52">
            <DatePicker value={value.from} max={today} onChange={(from) => onChange({ ...value, from })} />
          </div>
          <span className="text-xs text-muted-foreground">{p.to}</span>
          <div className="w-52">
            <DatePicker value={value.to} max={today} onChange={(to) => onChange({ ...value, to })} />
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange(shiftPeriod(value, -1))}
            className="rounded-md border bg-white p-1.5 text-navy-600 hover:bg-muted"
            aria-label={p.previous}
            title={p.previous}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[9.5rem] px-2 text-center text-sm font-medium text-navy">{describePeriod(value)}</span>
          <button
            type="button"
            onClick={() => onChange(shiftPeriod(value, 1))}
            disabled={atNow}
            className="rounded-md border bg-white p-1.5 text-navy-600 hover:bg-muted disabled:opacity-30"
            aria-label={p.next}
            title={p.next}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {!atNow && (
            <button type="button" onClick={() => onChange({ ...value, anchor: today })} className="ml-1 rounded-md px-2 py-1 text-xs font-medium text-gold-700 hover:bg-gold-50">
              {p.current}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
