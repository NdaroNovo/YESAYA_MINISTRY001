import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type Language = "sw" | "en";

interface LanguageState {
  language: Language;
  setLanguage: (language: Language) => void;
}

/** Lugha iliyochaguliwa; inahifadhiwa AsyncStorage na kurudishwa app ikiwashwa. */
export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: "sw",
      setLanguage: (language) => set({ language }),
    }),
    {
      name: "yesaya.language",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ language: state.language }),
    }
  )
);
