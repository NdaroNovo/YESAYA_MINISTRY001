import { languageState } from "@/i18n/language"
import { appConfig } from "@/lib/config"

export const CURRENT_YEAR = new Date().getFullYear()
export const CURRENT_MONTH = new Date().getMonth() + 1
export const YEARS = Array.from({ length: 8 }, (_, i) => CURRENT_YEAR - i)
export const MONTH_NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1)

/** Jina la mwezi (1-12) kwa lugha ya sasa. */
export function monthName(month: number): string {
  return languageState.messages.months[month] ?? ""
}

export function monthShortName(month: number): string {
  return languageState.messages.monthsShort[month] ?? ""
}

export function periodLabel(month: number, year: number): string {
  return `${monthName(month)} ${year}`
}

export function formatMoney(value: number | string | null | undefined): string {
  return `${appConfig.currency} ${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`
}

export function formatNumber(value: number | string | null | undefined): string {
  return Number(value || 0).toLocaleString("en-US")
}

export function formatDate(value: Date = new Date()): string {
  return value.toLocaleDateString("en-GB")
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—"
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function timeAgo(value: string): string {
  const time = languageState.messages.time
  const seconds = (Date.now() - new Date(value).getTime()) / 1000
  if (seconds < 60) return time.justNow
  if (seconds < 3600) return time.minutesAgo(Math.floor(seconds / 60))
  if (seconds < 86400) return time.hoursAgo(Math.floor(seconds / 3600))
  if (seconds < 172800) return time.yesterday
  return time.daysAgo(Math.floor(seconds / 86400))
}

// ---------- Tarehe (ISO "YYYY-MM-DD", saa za kifaa) ----------

const pad = (value: number) => String(value).padStart(2, "0")

/** Tarehe kama "YYYY-MM-DD" bila kubadilishwa na saa za dunia (timezone). */
export function toIsoDate(value: Date): string {
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}

export function todayIso(): string {
  return toIsoDate(new Date())
}

/** "YYYY-MM-DD" -> Date ya saa sita mchana (inaepuka kuruka siku kwa sababu ya timezone). */
export function parseIsoDate(value: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "")
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12) : null
}

/** "Alhamisi, 11 Desemba 2026" / "Thursday, 11 December 2026" */
export function formatLongDate(value: string | null | undefined): string {
  const date = parseIsoDate(value)
  if (!date) return ""
  const t = languageState.messages
  return `${t.weekdays[date.getDay()]}, ${date.getDate()} ${t.months[date.getMonth() + 1]} ${date.getFullYear()}`
}

/** "11 Des 2026" */
export function formatShortDate(value: string | null | undefined): string {
  const date = parseIsoDate(value)
  if (!date) return ""
  return `${date.getDate()} ${monthShortName(date.getMonth() + 1)} ${date.getFullYear()}`
}

/** Tarehe ya taarifa kwenye jedwali: tarehe kamili ikiwepo, vinginevyo mwezi na mwaka (taarifa za zamani). */
export function recordDateLabel(record: { record_date?: string | null; month: number; year: number }): string {
  return record.record_date ? formatShortDate(record.record_date) : periodLabel(record.month, record.year)
}

/** Tarehe ya kuweka kwenye fomu ya kuhariri: tarehe iliyohifadhiwa, au siku ya kwanza ya mwezi kwa taarifa za zamani. */
export function recordDateValue(record: { record_date?: string | null; month: number; year: number }): string {
  return record.record_date ?? `${record.year}-${pad(record.month)}-01`
}
