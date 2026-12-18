"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { X } from "lucide-react"
import { BrandLogo } from "@/components/shared/brand-logo"
import { cn } from "@/lib/cn"
import { appConfig } from "@/lib/config"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"
import { NAV_GROUPS } from "./navigation"

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname()
  const { can } = useAuth()
  const { t } = useI18n()

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-full w-64 flex-col bg-navy-900 text-white transition-transform duration-200 md:w-56 md:translate-x-0 print:hidden",
        open ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="flex h-12 items-center gap-2.5 border-b border-white/10 px-4">
        <BrandLogo className="h-7 w-7" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.8125rem] font-semibold leading-tight">{appConfig.name}</p>
          <p className="truncate text-[0.6875rem] text-navy-300">{t.common.systemName}</p>
        </div>
        <button onClick={onClose} className="rounded p-1 text-navy-200 hover:bg-white/10 md:hidden" aria-label={t.nav.closeMenu}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
        {NAV_GROUPS.map((group, index) => {
          const items = group.items.filter((item) => can(item.minimumRole))
          if (items.length === 0) return null
          return (
            <div key={group.titleKey ?? index}>
              {group.titleKey && (
                <p className="mb-1 px-2.5 text-[0.625rem] font-semibold uppercase tracking-wider text-navy-400">{t.nav[group.titleKey]}</p>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      data-tour={`nav:${item.href}`}
                      onClick={onClose}
                      className={cn(
                        "relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[0.8125rem] transition-colors",
                        active ? "bg-white/10 font-medium text-white" : "text-navy-200 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-gold" />}
                      <item.icon className={cn("h-4 w-4", active ? "text-gold" : "text-navy-300")} />
                      {t.nav[item.labelKey]}
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>
    </aside>
  )
}
