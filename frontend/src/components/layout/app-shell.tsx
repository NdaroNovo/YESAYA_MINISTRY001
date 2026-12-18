"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { OnboardingTour } from "@/components/onboarding/onboarding-tour"
import { LoadingState } from "@/components/shared/page-parts"
import { useAuth } from "@/providers/auth-provider"
import { Header } from "./header"
import { findNavItem } from "./navigation"
import { Sidebar } from "./sidebar"

/**
 * Mpangilio wa kurasa za ndani ya mfumo (Sidebar + Header).
 * - Asiyeingia -> /login
 * - Mwenye nenosiri la muda -> /change-password (abadilishe kwanza ndipo aendelee)
 * - Ukurasa usioruhusiwa kwa role yake -> /dashboard
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, ready, can } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const navItem = findNavItem(pathname)
  const allowed = !navItem || can(navItem.minimumRole)
  const mustChangePassword = !!user?.must_change_password

  useEffect(() => {
    if (!ready) return
    if (!user) router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    else if (mustChangePassword) router.replace("/change-password")
    else if (!allowed) router.replace("/dashboard")
  }, [ready, user, allowed, mustChangePassword, pathname, router])

  if (!ready || !user || !allowed || mustChangePassword) return <LoadingState />

  return (
    <div className="min-h-screen print:bg-white">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-navy-900/40 md:hidden" onClick={() => setSidebarOpen(false)} />}
      <div className="md:ml-56 print:ml-0">
        <Header onToggleSidebar={() => setSidebarOpen((open) => !open)} />
        <main className="mx-auto max-w-[96rem] space-y-4 p-3 pb-10 md:p-5 print:p-0">{children}</main>
      </div>
      <OnboardingTour onSidebarChange={setSidebarOpen} />
    </div>
  )
}
