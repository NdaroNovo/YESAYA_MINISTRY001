"use client"

import { usePathname } from "next/navigation"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LanguageSwitcher } from "@/components/shared/language-switcher"
import { appConfig } from "@/lib/config"
import { useI18n } from "@/providers/language-provider"
import { findNavItem } from "./navigation"
import { UserMenu } from "./user-menu"

export function Header({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { t } = useI18n()
  const pathname = usePathname()
  const navItem = findNavItem(pathname)

  return (
    <header className="sticky top-0 z-30 flex h-12 items-center justify-between gap-2 border-b bg-white/95 px-3 backdrop-blur md:px-5 print:hidden">
      <div className="flex min-w-0 items-center gap-1.5">
        <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={onToggleSidebar} aria-label={t.nav.openMenu}>
          <Menu />
        </Button>
        <p className="truncate text-sm font-medium text-navy-600">{navItem ? t.nav[navItem.labelKey] : appConfig.name}</p>
      </div>
      <div className="flex items-center gap-1.5">
        <div data-tour="language">
          <LanguageSwitcher />
        </div>
        <div data-tour="user-menu">
          <UserMenu />
        </div>
      </div>
    </header>
  )
}
