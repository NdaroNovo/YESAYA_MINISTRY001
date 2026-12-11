export type UserRole = "super_admin" | "jimbo_admin" | "mtaa_leader" | "church_leader" | "viewer";

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** Kanisa ambalo kiongozi amepewa (kiongozi anaweza kuwa na makanisa zaidi ya moja). */
export interface AssignedChurch {
  id: number;
  name: string;
  mtaa_name: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone: string;
  assigned_jimbo: number | null;
  assigned_jimbo_name: string;
  assigned_mtaa: number | null;
  assigned_mtaa_name: string;
  assigned_churches: AssignedChurch[];
  /** Kanisa la kwanza tu; tumia `assigned_churches` badala yake. */
  assigned_church: number | null;
  assigned_church_name: string;
  is_active: boolean;
  use_location: boolean;
  /** Akaunti mpya au nenosiri lililowekwa na msimamizi: lazima abadilishe nenosiri kwanza. */
  must_change_password: boolean;
  /** Hubadilika picha ikibadilishwa; null kama hana picha. */
  photo_version: string | null;
  last_login?: string | null;
  last_login_latitude?: string | number | null;
  last_login_longitude?: string | number | null;
  last_login_ip?: string | null;
}

/** Sehemu za wasifu ambazo mtumiaji anaweza kujihariri mwenyewe (PATCH /users/me/). */
export interface ProfileUpdate {
  username?: string;
  full_name?: string;
  email?: string;
  phone?: string;
  use_location?: boolean;
}

export interface PasswordPolicy {
  min_length: number;
  require_complexity: boolean;
}

/** GET /config/ (umma, bila kuingia). */
export interface PublicConfig {
  password_policy: PasswordPolicy;
  latest_app_version?: string;
  apk_download_url?: string;
}

export interface Jimbo {
  id: number;
  name: string;
  district: string;
  region: string;
  address: string;
  phone: string;
  email: string;
}

export interface Mtaa {
  id: number;
  jimbo: number;
  jimbo_name?: string;
  name: string;
  leader_name: string;
  phone: string;
  location: string;
  is_active: boolean;
}

export interface Church {
  id: number;
  mtaa: number;
  mtaa_name?: string;
  name: string;
  pastor_name: string;
  phone: string;
  address: string;
  member_count: number;
  is_active: boolean;
}

export interface EvangelismRecord {
  id: number;
  church: number;
  church_name?: string;
  mtaa_name?: string;
  recorded_by?: number;
  month: number;
  year: number;
  baptized: number;
  converted: number;
  visited: number;
  supported: number;
  comments: string;
  evidence?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  custom_fields?: { id?: number; label: string; value: string }[];
}

export interface OfferingType {
  id: number;
  name: string;
  slug: string;
  kind: string;
  church_percentage: string;
  field_percentage: string;
  description: string;
  is_active: boolean;
}

export interface Offering {
  id: number;
  church: number;
  church_name?: string;
  mtaa_name?: string;
  offering_type: number;
  offering_type_name?: string;
  amount: string;
  church_share: string;
  field_share: string;
  month: number;
  year: number;
  notes: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface DashboardStats {
  total_mitaa: number;
  total_churches: number;
  total_members: number;
  total_baptized: number;
  total_converted: number;
  total_visited: number;
  total_supported: number;
  total_offerings: number;
  church_share: number;
  field_share: number;
}
