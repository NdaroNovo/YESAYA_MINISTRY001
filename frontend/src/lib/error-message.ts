import { languageState } from "@/i18n/language"
import type { Messages } from "@/i18n/sw"
import { ApiError, NetworkError } from "@/lib/api/api-error"

/** Jina la sehemu ya fomu inayorudishwa na API -> lebo yake. */
const FIELD_LABEL_KEYS: Record<string, keyof Messages["fields"]> = {
  name: "name",
  username: "username",
  password: "password",
  email: "email",
  jimbo: "jimbo",
  mtaa: "mtaa",
  church: "church",
  amount: "amount",
  month: "month",
  record_date: "date",
  year: "year",
  offering_type: "offeringType",
  region: "region",
  district: "district",
  assigned_jimbo: "jimbo",
  assigned_mtaa: "mtaa",
  assigned_church: "church",
  assigned_churches: "church",
  new_password: "password",
  slug: "slug",
  member_count: "members",
  church_percentage: "churchPercentage",
  field_percentage: "fieldPercentage",
}

/**
 * Geuza kosa lolote (la API au la mtandao) kuwa ujumbe unaosomeka kwa lugha ya sasa.
 * Ujumbe wa API tayari uko kwenye lugha sahihi (Accept-Language).
 */
export function errorMessage(error: unknown, fallback?: string): string {
  const t = languageState.messages
  if (error instanceof NetworkError) return t.errors.network
  if (!(error instanceof ApiError)) return fallback ?? t.errors.generic

  const data = error.data
  if (error.status === 403) {
    const detail = (data as { detail?: string } | undefined)?.detail
    return detail || t.errors.noPermission
  }
  if (data && typeof data === "object") {
    const parts = Object.entries(data as Record<string, unknown>).map(([field, value]) => {
      const message = Array.isArray(value) ? value.join(" ") : String(value)
      if (field === "detail" || field === "non_field_errors") return message
      const labelKey = FIELD_LABEL_KEYS[field]
      return `${labelKey ? t.fields[labelKey] : field}: ${message}`
    })
    if (parts.length) return parts.join("\n")
  }
  return fallback ?? t.errors.generic
}
