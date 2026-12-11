"use client"

import Link from "next/link"
import { ChevronRight, Loader2, Pencil, Search, Trash2 } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/form-controls"
import { cn } from "@/lib/cn"
import { useI18n } from "@/providers/language-provider"

type IconComponent = React.ComponentType<{ className?: string }>

export function PageHeader({
  title,
  subtitle,
  action,
  breadcrumbs,
}: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  action?: React.ReactNode
  breadcrumbs?: Crumb[]
}) {
  return (
    <div className="space-y-1.5">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-tight text-navy md:text-xl">{title}</h1>
          {subtitle && <p className="text-[0.8125rem] text-muted-foreground">{subtitle}</p>}
        </div>
        {action && <div className="flex flex-wrap gap-2 print:hidden">{action}</div>}
      </div>
    </div>
  )
}

export interface Crumb {
  label: string
  href?: string
}

/** Njia ya ukurasa: Majimbo › Jimbo X › Mtaa Y */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground print:hidden">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-1">
          {index > 0 && <ChevronRight className="h-3 w-3 text-slate-300" />}
          {item.href ? (
            <Link href={item.href} className="hover:text-navy hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-navy-600">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

export function LoadingState() {
  const { t } = useI18n()
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" /> {t.common.loading}
    </div>
  )
}

export function EmptyState({ icon: Icon, message, action }: { icon: IconComponent; message: string; action?: React.ReactNode }) {
  return (
    <Card className="px-6 py-10 text-center text-sm text-muted-foreground">
      <Icon className="mx-auto mb-3 h-9 w-9 text-slate-300" />
      <p>{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  )
}

export function RowActions({ onEdit, onDelete }: { onEdit?: () => void; onDelete?: () => void }) {
  const { t } = useI18n()
  return (
    <>
      {onEdit && (
        <button onClick={onEdit} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy" aria-label={t.common.edit} title={t.common.edit}>
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
      {onDelete && (
        <button onClick={onDelete} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={t.common.delete} title={t.common.delete}>
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </>
  )
}

/** Takwimu moja ndogo (mf. "Makanisa 24"). */
export function StatCard({
  title,
  value,
  icon: Icon,
  color = "bg-navy-50 text-navy-600",
  note,
  href,
}: {
  title: string
  value: React.ReactNode
  icon?: IconComponent
  color?: string
  note?: string
  href?: string
}) {
  const body = (
    <Card className={cn("flex items-center gap-3 px-3.5 py-3", href && "transition-colors hover:border-gold-300")}>
      {Icon && (
        <div className={cn("shrink-0 rounded-md p-2", color)}>
          <Icon className="h-4 w-4" />
        </div>
      )}
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{title}</p>
        <p className="tabular truncate text-lg font-semibold leading-tight text-navy">{value}</p>
        {note && <p className="truncate text-[0.6875rem] text-muted-foreground">{note}</p>}
      </div>
    </Card>
  )
  return href ? <Link href={href}>{body}</Link> : body
}

/** Kisanduku kidogo cha jumla (mf. "Jumla ya Matoleo"). */
export function SummaryBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-white px-3 py-2">
      <p className="text-[0.6875rem] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="tabular text-base font-semibold text-navy">{value}</p>
    </div>
  )
}

/** Taarifa moja yenye lebo (mf. kwenye kadi ya Jimbo au Wasifu). */
export function InfoItem({ label, value, className }: { label: string; value?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-[0.6875rem] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-medium text-navy">{value || "—"}</p>
    </div>
  )
}

/** Ujumbe wa kumwelekeza mtumiaji afanye hatua fulani kwanza. */
export function Notice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-md border border-gold-200 bg-gold-50 px-3 py-2 text-sm text-gold-900">{children}</p>
}

/** Kisanduku cha kutafuta kwenye toolbar ya jedwali. */
export function SearchBox({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  className?: string
}) {
  return (
    <div className={cn("relative min-w-0 sm:w-64", className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-8" />
    </div>
  )
}
