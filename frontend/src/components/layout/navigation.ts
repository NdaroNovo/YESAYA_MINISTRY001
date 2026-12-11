import {
  Banknote,
  Building2,
  Church,
  ClipboardList,
  FileText,
  HeartHandshake,
  LayoutDashboard,
  MapPin,
  Settings,
  Smartphone,
  Users,
} from "lucide-react"
import type { Messages } from "@/i18n/sw"
import type { Role } from "@/types/api"

export interface NavItem {
  href: string
  /** Ufunguo wa jina lake kwenye `t.nav` */
  labelKey: keyof Messages["nav"]
  icon: React.ComponentType<{ className?: string }>
  /** Role ya chini kabisa inayoruhusiwa kuona ukurasa huu */
  minimumRole: Role
}

export interface NavGroup {
  /** Ufunguo wa kichwa cha kundi kwenye `t.nav` (bila kichwa kwa kundi la kwanza) */
  titleKey?: keyof Messages["nav"]
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard, minimumRole: "viewer" }],
  },
  {
    titleKey: "groupStructure",
    items: [
      { href: "/jimbo", labelKey: "jimbo", icon: Building2, minimumRole: "viewer" },
      { href: "/mitaa", labelKey: "mitaa", icon: MapPin, minimumRole: "viewer" },
      { href: "/churches", labelKey: "churches", icon: Church, minimumRole: "viewer" },
    ],
  },
  {
    titleKey: "groupRecords",
    items: [
      { href: "/evangelism", labelKey: "evangelism", icon: HeartHandshake, minimumRole: "viewer" },
      { href: "/offerings", labelKey: "offerings", icon: Banknote, minimumRole: "viewer" },
      { href: "/reports", labelKey: "reports", icon: FileText, minimumRole: "viewer" },
    ],
  },
  {
    titleKey: "groupAdmin",
    items: [
      { href: "/users", labelKey: "users", icon: Users, minimumRole: "jimbo_admin" },
      { href: "/audit-logs", labelKey: "auditLogs", icon: ClipboardList, minimumRole: "jimbo_admin" },
      { href: "/settings", labelKey: "settings", icon: Settings, minimumRole: "viewer" },
      { href: "/download", labelKey: "download", icon: Smartphone, minimumRole: "viewer" },
    ],
  },
]

/** Kurasa zisizo kwenye menyu lakini zenye ruhusa/kichwa (mf. Wasifu, kwenye menyu ya mtumiaji juu kulia). */
const EXTRA_ITEMS: NavItem[] = [{ href: "/profile", labelKey: "profile", icon: Users, minimumRole: "viewer" }]

export const NAV_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((group) => group.items), ...EXTRA_ITEMS]

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
}
