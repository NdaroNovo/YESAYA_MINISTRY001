import { AppShell } from "@/components/layout/app-shell"

/** Kurasa zote zilizo ndani ya (dashboard) zinahitaji mtumiaji aliyeingia. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>
}
