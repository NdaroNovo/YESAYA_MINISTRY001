"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ChevronDown, Compass, KeyRound, LogOut, UserCircle } from "lucide-react"
import { startOnboardingTour } from "@/components/onboarding/onboarding-tour"
import { UserAvatar } from "@/components/shared/user-avatar"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"

/** Menyu ya mtumiaji juu kulia: Wasifu, Badilisha nenosiri na Toka. */
export function UserMenu() {
  const { user, logout } = useAuth()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("mousedown", close)
      document.removeEventListener("keydown", close)
    }
  }, [open])

  if (!user) return null
  const name = user.full_name || user.username

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-md py-1 pl-1 pr-1.5 hover:bg-muted"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <UserAvatar userId={user.id} version={user.photo_version} name={name} size="sm" />
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-[10rem] truncate text-[0.8125rem] font-medium text-navy">{name}</span>
          <span className="block text-[0.6875rem] text-muted-foreground">{t.roles[user.role]}</span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-1 w-60 overflow-hidden rounded-lg border bg-white shadow-lg">
          <div className="flex items-center gap-2.5 border-b px-3 py-2.5">
            <UserAvatar userId={user.id} version={user.photo_version} name={name} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-navy">{name}</p>
              <p className="truncate text-xs text-muted-foreground">@{user.username}</p>
            </div>
          </div>
          <div className="p-1">
            <MenuLink href="/profile" icon={UserCircle} label={t.nav.profile} onSelect={() => setOpen(false)} />
            <MenuLink href="/profile#password" icon={KeyRound} label={t.profile.changePassword} onSelect={() => setOpen(false)} />
            <button
              role="menuitem"
              onClick={() => {
                setOpen(false)
                startOnboardingTour()
              }}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-navy-700 hover:bg-muted"
            >
              <Compass className="h-4 w-4" />
              {t.tour.replay}
            </button>
          </div>
          <div className="border-t p-1">
            <button
              role="menuitem"
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              {t.common.signOut}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function MenuLink({
  href,
  icon: Icon,
  label,
  onSelect,
}: {
  href: string
  icon: React.ComponentType<{ className?: string }>
  label: string
  onSelect: () => void
}) {
  return (
    <Link role="menuitem" href={href} onClick={onSelect} className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-navy-700 hover:bg-muted">
      <Icon className="h-4 w-4 text-muted-foreground" />
      {label}
    </Link>
  )
}
