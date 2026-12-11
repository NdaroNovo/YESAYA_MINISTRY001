"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Church, Eye, EyeOff, Lock, Smartphone, User } from "lucide-react"
import { BrandLogo } from "@/components/shared/brand-logo"
import { LanguageSwitcher } from "@/components/shared/language-switcher"
import { LocationCapture } from "@/components/shared/location-capture"
import { Button } from "@/components/ui/button"
import { FormError, Input } from "@/components/ui/form-controls"
import type { Messages } from "@/i18n/sw"
import { ApiError, NetworkError } from "@/lib/api/api-error"
import { useAuth } from "@/providers/auth-provider"
import { appConfig } from "@/lib/config"
import { useI18n } from "@/providers/language-provider"

export default function LoginPage() {
  return (
    <Suspense>
      <LoginScreen />
    </Suspense>
  )
}

function LoginScreen() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, ready, login } = useAuth()
  const { t } = useI18n()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const nextPath = safeInternalPath(searchParams.get("next"))

  useEffect(() => {
    if (ready && user) router.replace(nextPath)
  }, [ready, user, nextPath, router])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!username.trim() || !password) {
      setError(t.login.missingFields)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await login(username.trim(), password)
    } catch (e) {
      setError(loginErrorMessage(e, t))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 items-center justify-center overflow-hidden bg-navy p-12 lg:flex">
        <div className="absolute inset-0 bg-gradient-to-br from-navy to-navy-800" />
        <div className="relative z-10 max-w-md text-center text-white">
          <BrandLogo className="mx-auto mb-6 h-24 w-24 text-4xl" />
          <h1 className="mb-4 text-4xl font-bold">{appConfig.name}</h1>
          <p className="text-lg text-navy-100">{t.login.welcome}</p>
        </div>
      </div>

      <div className="flex w-full items-center justify-center bg-white p-6 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-end">
            <LanguageSwitcher />
          </div>
          <div className="mb-8 text-center lg:hidden">
            <BrandLogo inverted className="mx-auto mb-4 h-16 w-16 text-2xl" />
            <h1 className="text-2xl font-bold text-navy">{appConfig.name}</h1>
          </div>

          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-navy">{t.login.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t.login.subtitle}</p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-navy">{t.fields.username}</span>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                  placeholder={t.login.usernamePlaceholder}
                  className="pl-10"
                />
              </div>
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-navy">{t.fields.password}</span>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder={t.login.passwordPlaceholder}
                  className="pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-navy"
                  aria-label={showPassword ? t.login.hidePassword : t.login.showPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <p className="text-xs text-muted-foreground">
              {t.login.forgotPassword}
            </p>

            <LocationCapture />
            <FormError message={error} />

            <Button type="submit" variant="gold" className="h-11 w-full" disabled={submitting}>
              {submitting ? t.login.signingIn : t.common.signIn}
            </Button>
          </form>

          <Link href="/download" className="mt-6 flex items-center justify-center gap-2 text-sm text-gold-700 hover:underline">
            <Smartphone className="h-4 w-4" /> {t.login.getApp}
          </Link>

          <p className="mt-8 flex items-center justify-center gap-1 text-center text-xs text-muted-foreground">
            <Church className="h-3 w-3" />© {new Date().getFullYear()} {appConfig.name}. {t.common.allRightsReserved}
          </p>
        </div>
      </div>
    </div>
  )
}

/** Ruhusu kurudi kwenye ukurasa wa ndani tu (si tovuti nyingine). */
function safeInternalPath(path: string | null): string {
  return path && /^\/(?![/\\])/.test(path) ? path : "/dashboard"
}

function loginErrorMessage(error: unknown, t: Messages): string {
  if (error instanceof NetworkError) return t.login.networkError
  if (error instanceof ApiError && (error.status === 401 || error.status === 400)) return t.login.invalidLogin
  return t.login.serverError
}
