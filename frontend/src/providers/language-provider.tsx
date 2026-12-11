"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { languageState, messagesFor, type Language } from "@/i18n/language"
import type { Messages } from "@/i18n/sw"

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  /** Maandishi ya lugha ya sasa, mf. `t.nav.dashboard` */
  t: Messages
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

/** Lugha ya web (Kiswahili / English); chaguo la mtumiaji linahifadhiwa kwenye kivinjari. */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(languageState.language)

  useEffect(() => {
    // Server inachora kwa lugha ya msingi; lugha iliyohifadhiwa inawekwa baada ya kufunguka.
    const saved = languageState.saved
    languageState.set(saved)
    setLanguageState(saved)
  }, [])

  const setLanguage = useCallback((next: Language) => {
    languageState.set(next)
    setLanguageState(next)
  }, [])

  const value = useMemo(() => ({ language, setLanguage, t: messagesFor(language) }), [language, setLanguage])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useI18n(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) throw new Error("useI18n lazima itumike ndani ya <LanguageProvider>")
  return context
}
