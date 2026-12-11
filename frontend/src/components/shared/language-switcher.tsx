"use client"

import { Languages } from "lucide-react"
import { LANGUAGES } from "@/i18n/language"
import { cn } from "@/lib/cn"
import { useI18n } from "@/providers/language-provider"

/** Kitufe cha SW | EN. `tone="dark"` kwa sehemu zenye rangi ya navy. */
export function LanguageSwitcher({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const { language, setLanguage, t } = useI18n()

  return (
    <div
      role="group"
      aria-label={t.common.language}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border p-0.5 text-xs",
        tone === "dark" ? "border-white/20" : "border-border bg-white",
        className,
      )}
    >
      <Languages className={cn("mx-1 h-3.5 w-3.5", tone === "dark" ? "text-navy-200" : "text-muted-foreground")} />
      {LANGUAGES.map((option) => {
        const active = option.code === language
        return (
          <button
            key={option.code}
            type="button"
            title={option.label}
            aria-pressed={active}
            onClick={() => setLanguage(option.code)}
            className={cn(
              "rounded px-2 py-1 font-semibold uppercase transition-colors",
              active
                ? "bg-gold text-navy"
                : tone === "dark"
                  ? "text-navy-100 hover:bg-navy-700"
                  : "text-muted-foreground hover:bg-muted",
            )}
          >
            {option.code}
          </button>
        )
      })}
    </div>
  )
}
