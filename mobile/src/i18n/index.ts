import { sw } from "./sw";
import { en, type Messages } from "./en";
import { useLanguageStore, type Language } from "./languageStore";

export type { Messages, Language };

const catalogs: Record<Language, Messages> = { sw, en };

/** Hook kwa components: `const { t } = useI18n(); t.login.title` */
export function useI18n() {
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  return { t: catalogs[language], language, setLanguage };
}

/** Lugha ya sasa, kwa code isiyo component (axios interceptors, helpers). */
export function getLanguage(): Language {
  return useLanguageStore.getState().language;
}

/** Maandishi ya lugha ya sasa, kwa code isiyo component. */
export function getMessages(): Messages {
  return catalogs[getLanguage()];
}
