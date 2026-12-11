import { languageState } from "@/i18n/language"
import { appConfig } from "@/lib/config"
import { locationStorage, type LocationStorage } from "@/lib/storage/location-storage"
import { tokenStorage, type TokenStorage } from "@/lib/storage/token-storage"
import { ApiError, NetworkError } from "./api-error"

export type QueryParams = Record<string, string | number | boolean | null | undefined>

/**
 * Mteja wa API ya FastAPI.
 * - Anaongeza token (Authorization), lugha (Accept-Language) na location (X-Location-*) kwenye kila request.
 * - Token ikiisha, anaomba mpya kwa refresh token kisha anarudia request mara moja.
 */
export class ApiClient {
  private refreshing: Promise<string | null> | null = null
  private onSessionExpired: () => void = () => {}
  private onPasswordChangeRequired: () => void = () => {}

  constructor(
    private readonly baseUrl: string,
    private readonly tokens: TokenStorage,
    private readonly location: LocationStorage,
  ) {}

  setSessionExpiredHandler(handler: () => void) {
    this.onSessionExpired = handler
  }

  /** Server ikijibu `password_change_required`, mtumiaji apelekwe kubadilisha nenosiri kwanza. */
  setPasswordChangeRequiredHandler(handler: () => void) {
    this.onPasswordChangeRequired = handler
  }

  get<T>(path: string, params?: QueryParams) {
    return this.request<T>("GET", path, { params })
  }

  post<T>(path: string, body?: unknown) {
    return this.request<T>("POST", path, { body })
  }

  patch<T>(path: string, body: unknown) {
    return this.request<T>("PATCH", path, { body })
  }

  put<T>(path: string, body: unknown) {
    return this.request<T>("PUT", path, { body })
  }

  /** Pakua faili (mf. picha ya mtumiaji) kwa token; inarudisha Blob. */
  getBlob(path: string, params?: QueryParams) {
    return this.request<Blob>("GET", path, { params, binary: true })
  }

  delete(path: string) {
    return this.request<void>("DELETE", path)
  }

  private async request<T>(
    method: string,
    path: string,
    options: { params?: QueryParams; body?: unknown; binary?: boolean } = {},
    isRetry = false,
  ): Promise<T> {
    let response: Response
    try {
      response = await fetch(this.buildUrl(path, options.params), {
        method,
        headers: this.buildHeaders(),
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      })
    } catch {
      throw new NetworkError()
    }

    const isAuthCall = path.startsWith("/auth/")
    if (response.status === 401 && !isAuthCall && !isRetry) {
      const newToken = await this.refreshAccessToken()
      if (newToken) return this.request<T>(method, path, options, true)
      this.tokens.clear()
      this.onSessionExpired()
    }

    if (options.binary && response.ok) return (await response.blob()) as T
    const data = await this.readBody(response)
    if (!response.ok) {
      if (response.status === 403 && (data as { code?: string } | undefined)?.code === "password_change_required") {
        this.onPasswordChangeRequired()
      }
      throw new ApiError(response.status, data)
    }
    return data as T
  }

  private buildUrl(path: string, params?: QueryParams): string {
    const query = new URLSearchParams()
    Object.entries(params ?? {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") query.set(key, String(value))
    })
    const queryString = query.toString()
    return `${this.baseUrl}${path}${queryString ? `?${queryString}` : ""}`
  }

  private buildHeaders(): HeadersInit {
    const headers: Record<string, string> = { "Content-Type": "application/json", "Accept-Language": languageState.saved }
    const token = this.tokens.accessToken
    if (token) headers.Authorization = `Bearer ${token}`
    const coords = this.location.enabled ? this.location.lastCoordinates : null
    if (coords) {
      headers["X-Location-Lat"] = coords.latitude.toFixed(6)
      headers["X-Location-Lng"] = coords.longitude.toFixed(6)
    }
    return headers
  }

  private async readBody(response: Response): Promise<unknown> {
    if (response.status === 204) return undefined
    const text = await response.text()
    try {
      return text ? JSON.parse(text) : undefined
    } catch {
      return text
    }
  }

  /** Maombi kadhaa yakipata 401 kwa wakati mmoja, refresh inafanyika mara moja tu. */
  private refreshAccessToken(): Promise<string | null> {
    const refresh = this.tokens.refreshToken
    if (!refresh) return Promise.resolve(null)
    this.refreshing ??= this.post<{ access: string; refresh: string }>("/auth/refresh/", { refresh })
      .then((data) => {
        this.tokens.saveTokens(data.access, data.refresh)
        return data.access
      })
      .catch(() => null)
      .finally(() => {
        this.refreshing = null
      })
    return this.refreshing
  }
}

export const api = new ApiClient(appConfig.apiUrl, tokenStorage, locationStorage)
