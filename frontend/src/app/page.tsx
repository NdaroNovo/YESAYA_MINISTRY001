"use client"

import Link from "next/link"
import { Banknote, Church, FileText, HeartHandshake, MonitorSmartphone, ShieldCheck, Smartphone } from "lucide-react"
import { BrandLogo } from "@/components/shared/brand-logo"
import { LanguageSwitcher } from "@/components/shared/language-switcher"
import { buttonClasses } from "@/components/ui/button"
import { appConfig } from "@/lib/config"
import { useI18n } from "@/providers/language-provider"

/** Icons za vipengele, kwa mpangilio uleule wa `t.home.features`. */
const FEATURE_ICONS = [Church, HeartHandshake, Banknote, FileText, ShieldCheck, MonitorSmartphone]

/** Ukurasa wa mwanzo (wa umma). */
export default function HomePage() {
  const { t } = useI18n()

  return (
    <div className="min-h-screen bg-white">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-10 w-10" />
            <span className="font-bold">{appConfig.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher tone="dark" />
            <Link href="/login" className={buttonClasses("gold", "sm")}>
              {t.common.signIn}
            </Link>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 text-center sm:pt-16">
          <h1 className="text-3xl font-bold sm:text-5xl">{t.home.title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-navy-200 sm:text-lg">{t.home.subtitle}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/login" className={buttonClasses("gold", "lg")}>
              {t.home.enterSystem}
            </Link>
            <Link href="/download" className={buttonClasses("outline", "lg", "border-white/30 bg-transparent text-white hover:bg-navy-700")}>
              <Smartphone className="mr-2 h-4 w-4" /> {t.home.getApp}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
        {t.home.features.map((feature, index) => {
          const Icon = FEATURE_ICONS[index]
          return (
            <div key={feature.title} className="rounded-lg border p-5">
              <Icon className="h-6 w-6 text-gold" />
              <h2 className="mt-3 font-semibold text-navy">{feature.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{feature.text}</p>
            </div>
          )
        })}
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {appConfig.name}. {t.common.allRightsReserved}
      </footer>
    </div>
  )
}
