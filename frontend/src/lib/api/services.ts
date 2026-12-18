/** Services za kila rasilimali ya API; kurasa zinazitumia badala ya kuandika URL kila mahali. */

import type {
  AuditLogEntry,
  Church,
  DashboardStats,
  EvangelismRecord,
  HealthStatus,
  Jimbo,
  LoginResponse,
  Mtaa,
  Offering,
  OfferingType,
  PublicConfig,
  User,
} from "@/types/api"
import { api } from "./api-client"
import { ResourceService } from "./resource-service"

export const jimboService = new ResourceService<Jimbo>("/jimbo/")
export const mtaaService = new ResourceService<Mtaa>("/mitaa/")
export const churchService = new ResourceService<Church>("/churches/")
export const evangelismService = new ResourceService<EvangelismRecord>("/evangelism/")
export const offeringService = new ResourceService<Offering>("/offerings/")
export const offeringTypeService = new ResourceService<OfferingType>("/offering-types/")
export const userService = new ResourceService<User>("/users/")
export const auditLogService = new ResourceService<AuditLogEntry>("/audit-logs/")

export const authService = {
  login: (username: string, password: string) => api.post<LoginResponse>("/auth/login/", { username, password }),
  me: () => api.get<User>("/users/me/"),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post<{ detail: string }>("/change-password/", { current_password: currentPassword, new_password: newPassword }),
}

/** Taarifa za mtumiaji aliyeingia: wasifu na picha. */
export interface ProfileChanges {
  username?: string
  full_name?: string
  email?: string
  phone?: string
  use_location?: boolean
}

export const profileService = {
  update: (changes: ProfileChanges) => api.patch<User>("/users/me/", changes),
  uploadPhoto: (dataUrl: string) => api.put<User>("/users/me/photo/", { image: dataUrl }),
  removePhoto: () => api.delete("/users/me/photo/"),
  /** Mwongozo wa mara ya kwanza umeonekana: usionyeshwe tena (kwenye kifaa chochote) */
  completeTour: () => api.post<User>("/users/me/tour-complete/", {}),
  /** Picha ya mtumiaji yeyote anayeruhusiwa kumwona (inahitaji token, hivyo inapakuliwa kama Blob). */
  photo: (userId: number, version: string) => api.getBlob(`/users/${userId}/photo/`, { v: version }),
}

export const systemService = {
  health: () => api.get<HealthStatus>("/health/"),
  config: () => api.get<PublicConfig>("/config/"),
  dashboardStats: (range?: { date_from?: string; date_to?: string }) => api.get<DashboardStats>("/dashboard-stats/", { ...range }),
}
