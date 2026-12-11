"use client"

import { useEffect, useRef, useState } from "react"
import { Camera, KeyRound, LogOut, ShieldCheck, Trash2, UserCog } from "lucide-react"
import { toast } from "@/components/feedback/toaster"
import { ChangePasswordForm } from "@/components/profile/change-password-form"
import { LanguageSwitcher } from "@/components/shared/language-switcher"
import { LocationCapture } from "@/components/shared/location-capture"
import { InfoItem, PageHeader } from "@/components/shared/page-parts"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FormError, Input, Toggle } from "@/components/ui/form-controls"
import { profileService } from "@/lib/api/services"
import { errorMessage } from "@/lib/error-message"
import { formatDateTime } from "@/lib/format"
import { resizeImageToDataUrl } from "@/lib/image-resize"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"
import type { User } from "@/types/api"

function formFrom(user: User | null) {
  return {
    username: user?.username ?? "",
    full_name: user?.full_name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    use_location: user?.use_location ?? true,
  }
}

/** Wasifu: mtumiaji anahariri taarifa zake zote (isipokuwa role na eneo), picha na nenosiri. */
export default function ProfilePage() {
  const { user, logout, updateUser, refreshUser } = useAuth()
  const { t } = useI18n()
  const [form, setForm] = useState(() => formFrom(user))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => setForm(formFrom(user)), [user])

  // Kiungo "#password" kutoka menyu ya juu kinaleta fomu ya nenosiri.
  useEffect(() => {
    if (window.location.hash === "#password") document.getElementById("password")?.scrollIntoView({ behavior: "smooth" })
  }, [])

  if (!user) return null
  const name = user.full_name || user.username
  const changed = JSON.stringify(form) !== JSON.stringify(formFrom(user))

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      updateUser(await profileService.update({ ...form, username: form.username.trim() }))
      toast(t.profile.saved)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      updateUser(await profileService.uploadPhoto(await resizeImageToDataUrl(file)))
      toast(t.profile.photoSaved)
    } catch (e) {
      toast(errorMessage(e, t.profile.photoInvalid), "error")
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ""
    }
  }

  const removePhoto = async () => {
    if (!window.confirm(t.profile.confirmRemovePhoto)) return
    try {
      await profileService.removePhoto()
      await refreshUser()
    } catch (e) {
      toast(errorMessage(e), "error")
    }
  }

  const area = [
    user.assigned_jimbo_name && { label: t.fields.jimbo, value: user.assigned_jimbo_name },
    user.assigned_mtaa_name && { label: t.fields.mtaa, value: user.assigned_mtaa_name },
    (user.assigned_churches ?? []).length > 0 && {
      label: t.nav.churches,
      value: user.assigned_churches.map((c) => `${c.name} (${c.mtaa_name})`).join(", "),
    },
  ].filter(Boolean) as { label: string; value: string }[]

  return (
    <>
      <PageHeader
        title={t.profile.title}
        subtitle={t.profile.subtitle}
        action={
          <Button variant="outline" onClick={logout} className="text-red-600 hover:bg-red-50">
            <LogOut /> {t.common.signOut}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[20rem_1fr]">
        {/* Kushoto: picha, jukumu na eneo la ruhusa (havihaririwi na mtumiaji) */}
        <div className="space-y-4">
          <Card>
            <CardContent className="flex flex-col items-center gap-3 pt-6 text-center">
              <div className="relative">
                <UserAvatar userId={user.id} version={user.photo_version} name={name} size="lg" />
                <button
                  onClick={() => fileInput.current?.click()}
                  disabled={uploading}
                  className="absolute -bottom-1 -right-1 rounded-full border-2 border-white bg-navy p-1.5 text-white shadow hover:bg-navy-700 disabled:opacity-60"
                  aria-label={t.profile.changePhoto}
                  title={t.profile.changePhoto}
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => uploadPhoto(e.target.files?.[0])}
                />
              </div>
              <div>
                <p className="font-semibold text-navy">{name}</p>
                <p className="text-xs text-muted-foreground">@{user.username}</p>
              </div>
              <Badge tone="navy">{t.roles[user.role]}</Badge>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => fileInput.current?.click()} disabled={uploading}>
                  <Camera /> {uploading ? t.common.saving : t.profile.changePhoto}
                </Button>
                {user.photo_version && (
                  <Button variant="danger-ghost" size="sm" onClick={removePhoto}>
                    <Trash2 /> {t.profile.removePhoto}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gold-600" /> {t.profile.access}
              </CardTitle>
              <CardDescription>{t.profile.accessHint}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <InfoItem label={t.profile.role} value={t.roles[user.role]} />
              {area.length > 0 ? (
                area.map((item) => (
                  <div key={item.label}>
                    <p className="text-[0.6875rem] uppercase tracking-wide text-muted-foreground">{item.label}</p>
                    <p className="text-sm font-medium text-navy">{item.value}</p>
                  </div>
                ))
              ) : (
                <InfoItem label={t.users.area} value={t.users.everywhere} />
              )}
              <InfoItem label={t.users.lastLogin} value={user.last_login ? formatDateTime(user.last_login) : "—"} />
            </CardContent>
          </Card>
        </div>

        {/* Kulia: taarifa zinazohaririwa, nenosiri na mapendeleo */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCog className="h-4 w-4 text-gold-600" /> {t.profile.userInfo}
              </CardTitle>
              <CardDescription>{t.profile.editHint}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveProfile} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label={t.fields.username} required>
                  <Input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
                </Field>
                <Field label={t.profile.fullName}>
                  <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                </Field>
                <Field label={t.fields.email}>
                  <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </Field>
                <Field label={t.fields.phone}>
                  <Input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </Field>
                <div className="sm:col-span-2">
                  <Toggle
                    checked={form.use_location}
                    onChange={(checked) => setForm({ ...form, use_location: checked })}
                    label={t.location.useLocation}
                    description={t.profile.useLocationHint}
                  />
                </div>
                <div className="sm:col-span-2">
                  <FormError message={error} />
                </div>
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <Button variant="outline" onClick={() => setForm(formFrom(user))} disabled={!changed || saving}>
                    {t.common.cancel}
                  </Button>
                  <Button type="submit" variant="navy" disabled={!changed || saving}>
                    {saving ? t.common.saving : t.common.save}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card id="password" className="scroll-mt-16">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-gold-600" /> {t.profile.changePassword}
              </CardTitle>
            </CardHeader>
            <CardContent className="max-w-md">
              <ChangePasswordForm />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.profile.preferences}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-navy">{t.common.language}</span>
                <LanguageSwitcher />
              </div>
              <LocationCapture />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
