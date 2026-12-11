import { appConfig } from "@/lib/config"

const PREFIX = "ym_draft:"

export interface FormDraft<F> {
  data: F
  savedAt: number
}

/** Sehemu za fomu zisizohifadhiwa kwenye rasimu kamwe (mf. nenosiri). */
const SENSITIVE = /password/i

/**
 * Rasimu za fomu zilizojazwa lakini hazijahifadhiwa: zinakaa kwenye kifaa (localStorage)
 * ili mtumiaji akitoka na kurudi azikute, na zinafutika zenyewe baada ya `appConfig.formDraftHours`.
 */
export class FormDraftStorage {
  private get store(): Storage | null {
    return typeof window === "undefined" ? null : window.localStorage
  }

  private get maxAgeMs(): number {
    return appConfig.formDraftHours * 60 * 60 * 1000
  }

  load<F>(key: string): FormDraft<F> | null {
    try {
      const raw = this.store?.getItem(PREFIX + key)
      if (!raw) return null
      const draft = JSON.parse(raw) as FormDraft<F>
      if (Date.now() - draft.savedAt > this.maxAgeMs) {
        this.clear(key)
        return null
      }
      return draft
    } catch {
      this.clear(key)
      return null
    }
  }

  save<F extends Record<string, unknown>>(key: string, data: F): number {
    const safe = Object.fromEntries(Object.entries(data).filter(([field]) => !SENSITIVE.test(field)))
    const savedAt = Date.now()
    try {
      this.store?.setItem(PREFIX + key, JSON.stringify({ data: safe, savedAt }))
    } catch {
      // Hifadhi imejaa: rasimu ni msaada tu, fomu inaendelea kufanya kazi.
    }
    return savedAt
  }

  clear(key: string): void {
    this.store?.removeItem(PREFIX + key)
  }

  /** Inafuta rasimu zote zilizopitwa na muda (au zote kabisa, mf. wakati wa kutoka). */
  clearAll(onlyExpired = false): void {
    const store = this.store
    if (!store) return
    const keys = Array.from({ length: store.length }, (_, i) => store.key(i)).filter((k): k is string => !!k?.startsWith(PREFIX))
    keys.forEach((key) => {
      if (!onlyExpired) return store.removeItem(key)
      this.load(key.slice(PREFIX.length)) // load inafuta iliyopitwa na muda
    })
  }

  hoursToLive(): number {
    return appConfig.formDraftHours
  }
}

export const formDrafts = new FormDraftStorage()
