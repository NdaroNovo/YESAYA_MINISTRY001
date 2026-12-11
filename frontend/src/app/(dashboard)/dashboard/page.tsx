"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Activity, Banknote, Building2, CheckCircle2, Church, Circle, Droplets, HeartHandshake, MapPin, Users } from "lucide-react"
import { PeriodFilter } from "@/components/shared/period-filter"
import { LoadingState, PageHeader, StatCard } from "@/components/shared/page-parts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FormError } from "@/components/ui/form-controls"
import { usePeriod } from "@/hooks/use-period"
import { systemService } from "@/lib/api/services"
import { describePeriod, periodRange } from "@/lib/period"
import { errorMessage } from "@/lib/error-message"
import { formatMoney, formatNumber, monthName, monthShortName, timeAgo } from "@/lib/format"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"
import type { DashboardStats } from "@/types/api"

export default function DashboardPage() {
  const { user, can } = useAuth()
  const { t } = useI18n()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [period, setPeriod] = usePeriod()
  const range = periodRange(period)
  const periodText = describePeriod(period)

  useEffect(() => {
    let active = true
    systemService
      .dashboardStats(range)
      .then((next) => active && setStats(next))
      .catch((e) => active && setError(errorMessage(e, t.dashboard.loadFailed)))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.date_from, range.date_to])

  if (error) return <FormError message={error} />
  if (!stats) return <LoadingState />

  const chartData = stats.trend.map((point) => ({ ...point, name: trendLabel(point.key, stats.trend_unit) }))
  const hasOfferings = stats.trend.some((point) => point.offerings > 0)
  const isSuperAdmin = can("super_admin")
  const setupSteps = [
    // Majimbo husajiliwa na Super Admin; Jimbo Admin anaanzia kwenye mitaa ya jimbo lake.
    ...(isSuperAdmin ? [{ done: stats.total_jimbo > 0, label: t.dashboard.setupJimbo, href: "/jimbo" }] : []),
    { done: stats.total_mitaa > 0, label: t.dashboard.setupMitaa, href: "/mitaa" },
    { done: stats.total_churches > 0, label: t.dashboard.setupChurches, href: "/churches" },
    { done: Number(stats.total_offerings) > 0, label: t.dashboard.setupOfferings, href: "/offerings" },
  ]
  const showSetup = can("jimbo_admin") && setupSteps.some((step) => !step.done)

  return (
    <div className="space-y-4">
      <PageHeader
        title={t.dashboard.welcome(user?.full_name || user?.username || "")}
        subtitle={t.dashboard.overview(periodText)}
      />

      <PeriodFilter value={period} onChange={setPeriod} className="rounded-lg border bg-white p-2 shadow-sm" />

      {showSetup && (
        <Card className="border-gold-300 bg-gold-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t.dashboard.setupTitle}</CardTitle>
            <CardDescription>{t.dashboard.setupSubtitle}</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {setupSteps.map((step, index) => (
              <Link key={step.href} href={step.href} className="flex items-center gap-2 rounded-md bg-white px-3 py-2 text-sm hover:shadow-sm">
                {step.done ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                <span className={step.done ? "text-muted-foreground line-through" : "font-medium text-navy"}>
                  {index + 1}. {step.label}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
        <StatCard title={t.nav.jimbo} value={formatNumber(stats.total_jimbo)} icon={Building2} href="/jimbo" />
        <StatCard title={t.dashboard.mitaa} value={formatNumber(stats.total_mitaa)} icon={MapPin} color="bg-blue-100 text-blue-600" href="/mitaa" />
        <StatCard title={t.dashboard.churches} value={formatNumber(stats.total_churches)} icon={Church} color="bg-gold-100 text-gold-600" href="/churches" />
        <StatCard title={t.dashboard.members} value={formatNumber(stats.total_members)} icon={Users} color="bg-green-100 text-green-600" />
        <StatCard
          title={t.dashboard.monthOfferings(monthName(stats.current_month))}
          value={formatMoney(stats.month_offerings)}
          icon={Banknote}
          color="bg-purple-100 text-purple-600"
          note={t.dashboard.yearTotal(stats.year, formatMoney(stats.year_offerings))}
        />
        <StatCard
          title={t.dashboard.baptized}
          value={formatNumber(stats.total_baptized)}
          icon={Droplets}
          color="bg-cyan-100 text-cyan-600"
          note={periodText}
        />
        <StatCard
          title={t.dashboard.converted}
          value={formatNumber(stats.total_converted)}
          icon={HeartHandshake}
          color="bg-pink-100 text-pink-600"
          note={periodText}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t.dashboard.periodChart(periodText)}</CardTitle>
            <CardDescription>
              {t.dashboard.chartSummary(
                formatMoney(stats.total_offerings),
                formatMoney(stats.church_share),
                formatMoney(stats.field_share),
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            {hasOfferings ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ left: 0, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" fontSize={11} tickLine={false} />
                    <YAxis fontSize={11} tickLine={false} width={48} tickFormatter={compactNumber} />
                    <Tooltip formatter={(value) => formatMoney(Number(value))} />
                    <Bar dataKey="offerings" name={t.dashboard.offerings} fill="#d4af37" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">
                {t.dashboard.noOfferingsPeriod(periodText)}
              </p>
            )}
            {stats.offerings_by_type.length > 0 && (
              <div className="mt-4 space-y-2 px-2 sm:px-0">
                {stats.offerings_by_type.map((type) => (
                  <div key={type.name} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{type.name}</span>
                    <span className="font-medium">{formatMoney(type.total)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="h-4 w-4 text-gold" /> {t.dashboard.recentActivity}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recent_activity.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{t.dashboard.noActivity}</p>
            ) : (
              <div className="space-y-2">
                {stats.recent_activity.map((activity) => (
                  <div key={activity.id} className="rounded-lg bg-muted/50 p-3">
                    <p className="text-sm font-medium text-navy">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {activity.user_name || t.dashboard.system} · {timeAgo(activity.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {can("church_leader") && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <QuickLink href="/offerings?new=1" className="bg-gold text-white hover:bg-gold-600">{t.dashboard.quickOfferings}</QuickLink>
          <QuickLink href="/evangelism?new=1" className="bg-navy text-white hover:bg-navy-700">{t.dashboard.quickEvangelism}</QuickLink>
          <QuickLink href="/reports" className="bg-green-600 text-white hover:bg-green-700">{t.dashboard.quickReport}</QuickLink>
          <QuickLink href="/churches" className="border bg-white text-navy hover:bg-muted">{t.dashboard.churches}</QuickLink>
        </div>
      )}
    </div>
  )
}

function QuickLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={`rounded-md px-4 py-3 text-center text-sm font-medium ${className}`}>
      {children}
    </Link>
  )
}

/** Lebo ya mhimili wa grafu: "11 Des" (siku) au "Des 26" (mwezi). */
function trendLabel(key: string, unit: "day" | "month"): string {
  const [year, month, day] = key.split("-").map(Number)
  return unit === "day" ? `${day} ${monthShortName(month)}` : `${monthShortName(month)} ${String(year).slice(2)}`
}

function compactNumber(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`
  if (value >= 1e3) return `${Math.round(value / 1e3)}K`
  return String(value)
}
