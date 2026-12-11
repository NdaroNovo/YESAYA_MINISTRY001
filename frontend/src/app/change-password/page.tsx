"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { LogOut, ShieldCheck } from "lucide-react"
import { ChangePasswordForm } from "@/components/profile/change-password-form"
import { BrandLogo } from "@/components/shared/brand-logo"
import { LanguageSwitcher } from "@/components/shared/language-switcher"
import { LoadingState } from "@/components/shared/page-parts"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { appConfig } from "@/lib/config"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"

/**
 * Mtumiaji mpya (au aliyewekewa nenosiri na msimamizi) anaanzia hapa:
 * hawezi kuendelea kwenye mfumo mpaka abadilishe nenosiri la muda.
 */
export default function ChangePasswordPage() {
  const router = useRouter()
  const { user, ready, logout } = useAuth()
  const { t } = useI18n()

  useEffect(() => {
    if (!ready) return
    if (!user) router.replace("/login")
    else if (!user.must_change_password) router.replace("/dashboard")
  }, [ready, user, router])

  if (!ready || !user || !user.must_change_password) return <LoadingState />

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="flex h-12 items-center justify-between border-b bg-white px-4">
        <div className="flex items-center gap-2">
          <BrandLogo className="h-7 w-7" />
          <span className="text-sm font-semibold text-navy">{appConfig.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut /> {t.common.signOut}
          </Button>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center p-4 sm:items-center">
        <Card className="w-full max-w-md p-6">
          <div className="mb-5 flex items-start gap-3">
            <div className="rounded-lg bg-gold-50 p-2 text-gold-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-navy">{t.firstLogin.title(user.full_name || user.username)}</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">{t.firstLogin.subtitle}</p>
            </div>
          </div>
          <ChangePasswordForm submitLabel={t.firstLogin.submit} onChanged={() => router.replace("/dashboard")} />
        </Card>
      </main>
    </div>
  )
}
