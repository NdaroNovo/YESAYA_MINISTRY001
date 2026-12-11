import type { User, UserRole } from "../types";
import { getMessages } from "../i18n";

/** Jina la mwezi (1-12) kwa lugha ya sasa; namba isiyojulikana inarudisha "". */
export function monthName(month: number): string {
  return getMessages().months[month] || "";
}

/** Chaguo za miezi 1-12 kwa SelectPicker, kwa lugha ya sasa. */
export function monthOptions(): { label: string; value: string }[] {
  return getMessages().months.slice(1).map((label, i) => ({ label, value: (i + 1).toString() }));
}

export function formatMoney(amount: number | string | undefined): string {
  const val = typeof amount === "string" ? parseFloat(amount) : amount;
  if (val === undefined || val === null || isNaN(val)) return "0";
  return val.toLocaleString(getMessages().common.numberLocale, { maximumFractionDigits: 2 });
}

/** "1234567.5" -> "1,234,567.5": koma za maelfu wakati wa kuandika kiasi. */
export function groupThousands(raw: string): string {
  const [whole, decimals] = raw.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
}

/** Maandishi yoyote -> namba safi ya kutuma API ("1,000,000.50" -> "1000000.50"). */
export function cleanAmount(text: string): string {
  const [whole = "", ...rest] = text.replace(/[^\d.]/g, "").split(".");
  const digits = whole.replace(/^0+(?=\d)/, "");
  return rest.length ? `${digits || "0"}.${rest.join("").slice(0, 2)}` : digits;
}

export function getRoleLabel(role: string): string {
  return getMessages().roles[role] || role;
}

// Lazima zilingane na backend/core/permissions.py (ROLE_LEVELS)
const ROLE_LEVELS: Record<UserRole, number> = {
  viewer: 0,
  church_leader: 1,
  mtaa_leader: 2,
  jimbo_admin: 3,
  super_admin: 4,
};

/** Je, mtumiaji ana role hii au zaidi? (mf. Mtaa/Jimbo = jimbo_admin, Kanisa = mtaa_leader, Taarifa = church_leader) */
export function roleAtLeast(user: User | null | undefined, role: UserRole): boolean {
  if (!user) return false;
  return (ROLE_LEVELS[user.role] ?? -1) >= ROLE_LEVELS[role];
}

/** Geuza kosa la API kuwa ujumbe unaosomeka (kwa lugha ya sasa; ujumbe wa server unaonyeshwa kama ulivyo). */
export function apiErrorMessage(err: any, fallback: string): string {
  const { errors } = getMessages();
  if (!err?.response) {
    return errors.network;
  }
  const { status, data } = err.response;
  if (status === 403) return data?.detail || errors.forbidden;
  if (status === 401) return errors.sessionExpired;
  if (data && typeof data === "object") {
    if (typeof data.detail === "string") return data.detail;
    const messages = Object.values(data).flat().filter((m) => typeof m === "string");
    if (messages.length) return messages.join("\n");
  }
  return fallback;
}

/**
 * Kanisa la kuchaguliwa mwanzoni kwenye fomu. Kiongozi anaweza kuwa na makanisa kadhaa
 * (`assigned_churches`): kama ana moja tu, lichague; kama orodha inayoonekana ina kanisa moja tu, lichague;
 * vinginevyo "" ili mtumiaji achague mwenyewe.
 */
export function defaultChurchId(user: User | null | undefined, churches: { id: number }[]): string {
  const visible = new Set(churches.map((c) => c.id));
  const assigned = (user?.assigned_churches ?? []).filter((c) => visible.has(c.id));
  if (assigned.length === 1) return assigned[0].id.toString();
  if (assigned.length === 0 && churches.length === 1) return churches[0].id.toString();
  return "";
}

/** Kitambulisho cha kwanza kati ya `candidates` kilichopo kwenye `items` (kama string), au "". */
export function firstExistingId(
  items: { id: number }[],
  ...candidates: (string | number | null | undefined)[]
): string {
  for (const candidate of candidates) {
    if (candidate === null || candidate === undefined || candidate === "") continue;
    const id = candidate.toString();
    if (items.some((item) => item.id.toString() === id)) return id;
  }
  return "";
}
