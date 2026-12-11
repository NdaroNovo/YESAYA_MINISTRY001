/** Mwonekano wa ripoti aliouchagua mtumiaji (font, rangi, sahihi) unakumbukwa kwenye kifaa chake. */

export type SignaturePosition = "left" | "center" | "right"

export const REPORT_FONTS = {
  sans: 'Inter, "Segoe UI", Roboto, Arial, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", serif',
  classic: '"Palatino Linotype", Palatino, "Book Antiqua", serif',
  humanist: '"Trebuchet MS", "Gill Sans", "Segoe UI", sans-serif',
  mono: 'Consolas, "Courier New", monospace',
} as const

export type ReportFont = keyof typeof REPORT_FONTS

export const REPORT_COLORS = ["#0f172a", "#1e3a8a", "#14532d", "#7f1d1d", "#4c1d95", "#9a6b00", "#111827"] as const

/** Ukubwa wa karatasi na ukubwa wa maandishi unaofaa kila mmoja wakati wa kuchapisha. */
export const PAGE_SIZES = {
  A4: { fontPx: 11 },
  A5: { fontPx: 8.5 },
  A3: { fontPx: 13 },
  letter: { fontPx: 11 },
  legal: { fontPx: 11 },
} as const

export type PageSize = keyof typeof PAGE_SIZES
export type PageOrientation = "portrait" | "landscape"

export interface ReportPreferences {
  pageSize: PageSize
  orientation: PageOrientation
  font: ReportFont
  color: string
  /** Picha ya sahihi (PNG yenye mandharinyuma wazi) */
  signature: string | null
  /** Logo ya ripoti (mf. ya kanisa); `null` = logo ya mfumo */
  logo: string | null
  /** Jina la taasisi juu ya kichwa; tupu = jina la mfumo */
  orgName: string
  signaturePosition: SignaturePosition
  signerName: string
  signerTitle: string
}

export const DEFAULT_REPORT_PREFERENCES: ReportPreferences = {
  pageSize: "A4",
  orientation: "portrait",
  font: "sans",
  color: REPORT_COLORS[0],
  signature: null,
  logo: null,
  orgName: "",
  signaturePosition: "left",
  signerName: "",
  signerTitle: "",
}

const key = (userId: number | string) => `ym_report_prefs:${userId}`

export const reportPreferences = {
  load(userId: number | string): ReportPreferences {
    try {
      const raw = typeof window === "undefined" ? null : window.localStorage.getItem(key(userId))
      const saved = raw ? (JSON.parse(raw) as Partial<ReportPreferences>) : {}
      const merged = { ...DEFAULT_REPORT_PREFERENCES, ...saved }
      return {
        ...merged,
        font: merged.font in REPORT_FONTS ? merged.font : "sans",
        pageSize: merged.pageSize in PAGE_SIZES ? merged.pageSize : "A4",
      }
    } catch {
      return DEFAULT_REPORT_PREFERENCES
    }
  },
  save(userId: number | string, preferences: ReportPreferences): boolean {
    try {
      window.localStorage.setItem(key(userId), JSON.stringify(preferences))
      return true
    } catch {
      return false
    }
  },
}
