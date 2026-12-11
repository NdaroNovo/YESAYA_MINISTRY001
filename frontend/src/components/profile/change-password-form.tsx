"use client"

import { useState } from "react"
import { toast } from "@/components/feedback/toaster"
import { Button } from "@/components/ui/button"
import { Field, FormError, Input } from "@/components/ui/form-controls"
import { usePasswordPolicy } from "@/hooks/use-password-policy"
import type { Messages } from "@/i18n/sw"
import { authService } from "@/lib/api/services"
import { errorMessage } from "@/lib/error-message"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"
import type { PasswordPolicy } from "@/types/api"

const EMPTY_PASSWORDS = { current: "", next: "", confirm: "" }

/**
 * Ukaguzi wa haraka kwa sera ya server (GET /api/config/) kabla ya kutuma.
 * Server inakagua tena kwa vyovyote vile, hivyo sera isipopakiwa tunakagua kulingana tu.
 */
function passwordProblem(passwords: typeof EMPTY_PASSWORDS, policy: PasswordPolicy | null, t: Messages): string | null {
  const p = t.profile
  const password = passwords.next
  if (!passwords.current) return p.enterCurrent
  if (policy) {
    if (password.length < policy.min_length) return p.tooShort(policy.min_length)
    if (policy.require_complexity) {
      if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) return p.needCase
      if (!/[0-9]/.test(password)) return p.needDigit
      if (!/[^A-Za-z0-9]/.test(password)) return p.needSymbol
    }
  }
  if (password === passwords.current) return p.sameAsCurrent
  if (password !== passwords.confirm) return p.mismatch
  return null
}

/** Fomu ya kubadilisha nenosiri (Wasifu na ukurasa wa lazima wa mara ya kwanza). */
export function ChangePasswordForm({ onChanged, submitLabel }: { onChanged?: () => void; submitLabel?: string }) {
  const { refreshUser } = useAuth()
  const { t } = useI18n()
  const policy = usePasswordPolicy()
  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setPassword = (field: keyof typeof EMPTY_PASSWORDS, value: string) =>
    setPasswords((current) => ({ ...current, [field]: value }))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const problem = passwordProblem(passwords, policy, t)
    if (problem) {
      setError(problem)
      return
    }
    setSaving(true)
    setError(null)
    try {
      await authService.changePassword(passwords.current, passwords.next)
      await refreshUser()
      toast(t.profile.changed)
      setPasswords(EMPTY_PASSWORDS)
      onChanged?.()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label={t.profile.currentPassword} required>
        <Input type="password" autoComplete="current-password" value={passwords.current} onChange={(e) => setPassword("current", e.target.value)} />
      </Field>
      <Field label={t.profile.newPassword} required hint={policy ? t.users.passwordHint(policy.min_length, policy.require_complexity) : undefined}>
        <Input type="password" autoComplete="new-password" value={passwords.next} onChange={(e) => setPassword("next", e.target.value)} />
      </Field>
      <Field label={t.profile.confirmPassword} required>
        <Input type="password" autoComplete="new-password" value={passwords.confirm} onChange={(e) => setPassword("confirm", e.target.value)} />
      </Field>
      <FormError message={error} />
      <Button type="submit" variant="navy" disabled={saving} className="w-full sm:w-auto">
        {saving ? t.profile.changing : submitLabel ?? t.profile.changePassword}
      </Button>
    </form>
  )
}
