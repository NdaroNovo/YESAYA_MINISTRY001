"use client"

import Link from "next/link"
import { ArrowRight, CheckCircle2, Download, Monitor, MonitorDown, ShieldCheck, Smartphone, TabletSmartphone } from "lucide-react"
import { BrandLogo } from "@/components/shared/brand-logo"
import { LanguageSwitcher } from "@/components/shared/language-switcher"
import { Button, buttonClasses } from "@/components/ui/button"
import { cn } from "@/lib/cn"
import { appConfig } from "@/lib/config"
import { useAppInstall, type DeviceKind } from "@/hooks/use-app-install"
import { useI18n } from "@/providers/language-provider"

/**
 * Ukurasa wa umma wa kupata app kwenye kila kifaa:
 * Android (APK au PWA), iPhone/iPad (Add to Home Screen), kompyuta (Install kwenye Chrome/Edge/Safari).
 * Maelekezo ya kifaa alichonacho mtumiaji yanaonyeshwa kwanza.
 */
export default function DownloadPage() {
  const { t } = useI18n()
  const { device, installed, canInstall, install } = useAppInstall()

  const sections: Record<DeviceKind, React.ReactNode> = {
    android: (
      <PlatformCard key="android" icon={Smartphone} title={t.download.androidTitle} highlighted={device === "android"}>
        <a href={appConfig.apkUrl} download className={buttonClasses("gold", "default")}>
          <Download className="mr-2 h-4 w-4" /> {t.download.androidApk(appConfig.appVersion)}
        </a>
        <p className="mt-2 text-xs text-muted-foreground">{t.download.androidApkNote}</p>
        <Steps steps={t.download.androidSteps} />
        <p className="mt-3 text-xs text-muted-foreground">{t.download.androidWebAlternative}</p>
      </PlatformCard>
    ),
    ios: (
      <PlatformCard key="ios" icon={TabletSmartphone} title={t.download.iosTitle} highlighted={device === "ios"}>
        <Steps steps={t.download.iosSteps} />
      </PlatformCard>
    ),
    desktop: (
      <PlatformCard key="desktop" icon={Monitor} title={t.download.desktopTitle} highlighted={device === "desktop"}>
        <Steps steps={t.download.desktopSteps} />
      </PlatformCard>
    ),
  }
  const order: DeviceKind[] = [device, ...(["android", "ios", "desktop"] as DeviceKind[]).filter((kind) => kind !== device)]

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4">
          <Link href="/" className="flex items-center gap-3">
            <BrandLogo className="h-10 w-10" />
            <span className="hidden font-bold sm:inline">{appConfig.name}</span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher tone="dark" />
            <Link href="/login" className="flex items-center gap-1 text-sm text-navy-200 hover:text-white">
              {t.download.signInOnWeb} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <section className="rounded-xl border bg-white p-6 text-center shadow-sm sm:p-10">
          <MonitorDown className="mx-auto h-14 w-14 text-gold" />
          <h1 className="mt-4 text-2xl font-bold text-navy sm:text-3xl">{t.download.title}</h1>
          <p className="mt-2 text-muted-foreground">{t.download.subtitle}</p>
          <p className="mt-4 text-sm font-medium text-navy">{t.download.detected(t.download.devices[device])}</p>

          {installed ? (
            <p className="mt-4 inline-flex items-center gap-2 rounded-md bg-green-50 px-4 py-2 text-sm text-green-700">
              <CheckCircle2 className="h-4 w-4" /> {t.download.installed}
            </p>
          ) : (
            canInstall && (
              <Button variant="gold" size="lg" className="mt-6" onClick={install}>
                <Download className="mr-2 h-5 w-5" /> {t.download.installNow}
              </Button>
            )
          )}
        </section>

        {order.map((kind) => sections[kind])}

        <p className="flex items-start gap-2 rounded-md bg-gold-50 p-3 text-xs">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" />
          <span>
            {t.download.trustNote} {t.download.httpsNote}
          </span>
        </p>
      </main>
    </div>
  )
}

function PlatformCard({
  icon: Icon,
  title,
  highlighted,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  highlighted: boolean
  children: React.ReactNode
}) {
  return (
    <section className={cn("rounded-xl border bg-white p-6 shadow-sm", highlighted && "border-gold ring-2 ring-gold/30")}>
      <h2 className="mb-4 flex items-center gap-2 font-semibold text-navy">
        <Icon className="h-5 w-5 text-gold" /> {title}
      </h2>
      {children}
    </section>
  )
}

function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  )
}
