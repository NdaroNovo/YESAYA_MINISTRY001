import { formatLongDate, formatShortDate, monthName, parseIsoDate, toIsoDate, todayIso } from "@/lib/format"
import { languageState } from "@/i18n/language"

/** Kipindi cha kuchuja taarifa: siku, wiki, mwezi, mwaka au kipindi maalum (tarehe hadi tarehe). */
export type PeriodPreset = "day" | "week" | "month" | "year" | "custom"

export const PERIOD_PRESETS: PeriodPreset[] = ["day", "week", "month", "year", "custom"]

export interface PeriodValue {
  preset: PeriodPreset
  /** Tarehe ya marejeo ("YYYY-MM-DD"): siku/wiki/mwezi/mwaka unaoikalia tarehe hii */
  anchor: string
  /** Kwa kipindi maalum tu */
  from: string
  to: string
}

export interface DateRange {
  date_from: string
  date_to: string
}

export function defaultPeriod(preset: PeriodPreset = "month"): PeriodValue {
  const today = todayIso()
  return { preset, anchor: today, from: today.slice(0, 8) + "01", to: today }
}

const atNoon = (year: number, month: number, day: number) => new Date(year, month, day, 12)

/** Tarehe ya kuanzia na ya mwisho za kipindi (zikijumuishwa). */
export function periodRange(value: PeriodValue): DateRange {
  if (value.preset === "custom") {
    const [from, to] = value.from <= value.to ? [value.from, value.to] : [value.to, value.from]
    return { date_from: from, date_to: to }
  }
  const anchor = parseIsoDate(value.anchor) ?? new Date()
  const year = anchor.getFullYear()
  const month = anchor.getMonth()
  switch (value.preset) {
    case "day":
      return { date_from: toIsoDate(anchor), date_to: toIsoDate(anchor) }
    case "week": {
      const monday = atNoon(year, month, anchor.getDate() - ((anchor.getDay() + 6) % 7)) // wiki inaanza Jumatatu
      const sunday = atNoon(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
      return { date_from: toIsoDate(monday), date_to: toIsoDate(sunday) }
    }
    case "month":
      return { date_from: toIsoDate(atNoon(year, month, 1)), date_to: toIsoDate(atNoon(year, month + 1, 0)) }
    case "year":
      return { date_from: `${year}-01-01`, date_to: `${year}-12-31` }
  }
}

/** Sogeza kipindi nyuma (-1) au mbele (+1): siku/wiki/mwezi/mwaka mmoja. */
export function shiftPeriod(value: PeriodValue, direction: -1 | 1): PeriodValue {
  const anchor = parseIsoDate(value.anchor) ?? new Date()
  const [y, m, d] = [anchor.getFullYear(), anchor.getMonth(), anchor.getDate()]
  const next = {
    day: atNoon(y, m, d + direction),
    week: atNoon(y, m, d + 7 * direction),
    month: atNoon(y, m + direction, 1),
    year: atNoon(y + direction, 0, 1),
    custom: anchor,
  }[value.preset]
  return { ...value, anchor: toIsoDate(next) }
}

/** Je, kipindi kinajumuisha leo? (kitufe cha "mbele" kinazimwa: hakuna taarifa za baadaye) */
export function includesToday(value: PeriodValue): boolean {
  const { date_to } = periodRange(value)
  return date_to >= todayIso()
}

/** Maelezo ya kipindi, mf. "Desemba 2026", "8 – 14 Des 2026", "Alhamisi, 11 Desemba 2026". */
export function describePeriod(value: PeriodValue): string {
  const { date_from, date_to } = periodRange(value)
  const start = parseIsoDate(date_from)!
  switch (value.preset) {
    case "day":
      return formatLongDate(date_from)
    case "month":
      return `${monthName(start.getMonth() + 1)} ${start.getFullYear()}`
    case "year":
      return `${languageState.messages.period.yearOf} ${start.getFullYear()}`
    default:
      return date_from === date_to ? formatShortDate(date_from) : `${formatShortDate(date_from)} – ${formatShortDate(date_to)}`
  }
}
