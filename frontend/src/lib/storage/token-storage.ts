import type { SessionUser } from "@/types/api"

const ACCESS_KEY = "ym_access_token"
const REFRESH_KEY = "ym_refresh_token"
const USER_KEY = "ym_user"

/** Inahifadhi tokens na taarifa za mtumiaji kwenye localStorage ya kivinjari. */
export class TokenStorage {
  private get store(): Storage | null {
    return typeof window === "undefined" ? null : window.localStorage
  }

  get accessToken(): string | null {
    return this.store?.getItem(ACCESS_KEY) ?? null
  }

  get refreshToken(): string | null {
    return this.store?.getItem(REFRESH_KEY) ?? null
  }

  get user(): SessionUser | null {
    try {
      const raw = this.store?.getItem(USER_KEY)
      return raw ? (JSON.parse(raw) as SessionUser) : null
    } catch {
      return null
    }
  }

  saveTokens(access: string, refresh?: string) {
    this.store?.setItem(ACCESS_KEY, access)
    if (refresh) this.store?.setItem(REFRESH_KEY, refresh)
  }

  saveUser(user: SessionUser) {
    this.store?.setItem(USER_KEY, JSON.stringify(user))
  }

  clear() {
    this.store?.removeItem(ACCESS_KEY)
    this.store?.removeItem(REFRESH_KEY)
    this.store?.removeItem(USER_KEY)
  }
}

export const tokenStorage = new TokenStorage()
