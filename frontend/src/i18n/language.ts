import { en } from "./en"
import { sw, type Messages } from "./sw"

export type Language = "sw" | "en"

export const LANGUAGES: { code: Language; label: string }[] = [
  { code: "sw", label: "Kiswahili" },
  { code: "en", label: "English" },
]

const CATALOGS: Record<Language, Messages> = { sw, en }
const STORAGE_KEY = "ym_language"
const DEFAULT_LANGUAGE: Language = "sw"

let current: Language = DEFAULT_LANGUAGE

function isLanguage(value: unknown): value is Language {
  return value === "sw" || value === "en"
}

/**
 * Lugha ya sasa kwa code isiyo ya React (mf. ApiClient, errorMessage, format).
 * Components zitumie `useI18n()` ili zichore upya lugha ikibadilika.
 */
export const languageState = {
  get language(): Language {
    return current
  },

  get messages(): Messages {
    return CATALOGS[current]
  },

  /**
   * Lugha aliyochagua mtumiaji (imehifadhiwa kwenye kivinjari; ikikosekana: Kiswahili).
   * ApiClient inaitumia moja kwa moja, hivyo hata maombi ya kwanza kabisa yanatumwa kwa lugha sahihi.
   */
  get saved(): Language {
    if (typeof window === "undefined") return DEFAULT_LANGUAGE
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return isLanguage(saved) ? saved : DEFAULT_LANGUAGE
  },

  set(language: Language) {
    current = language
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, language)
      document.documentElement.lang = language
    }
  },
}

export function messagesFor(language: Language): Messages {
  return CATALOGS[language]
}
