import type { Role } from "@/types/api"

/** Roles kwa mpangilio wa ngazi (ya chini kwanza). Majina yake yako kwenye `t.roles`. */
export const ROLES: Role[] = ["viewer", "church_leader", "mtaa_leader", "jimbo_admin", "super_admin"]

/** Je, role hii iko ngazi ya `minimum` au juu yake? */
export function roleAtLeast(role: Role | undefined | null, minimum: Role): boolean {
  if (!role) return false
  return ROLES.indexOf(role) >= ROLES.indexOf(minimum)
}
