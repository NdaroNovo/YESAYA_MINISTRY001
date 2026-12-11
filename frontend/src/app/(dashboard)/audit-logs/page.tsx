"use client"

import { useState } from "react"
import { DataTable } from "@/components/shared/data-table"
import { LocationDisplay } from "@/components/shared/location-display"
import { PageHeader } from "@/components/shared/page-parts"
import { Badge, type BadgeTone } from "@/components/ui/badge"
import { FormError, Select } from "@/components/ui/form-controls"
import { PeriodFilter } from "@/components/shared/period-filter"
import { usePagedList } from "@/hooks/use-paged-list"
import { usePeriod } from "@/hooks/use-period"
import { periodRange } from "@/lib/period"
import { auditLogService } from "@/lib/api/services"
import { formatDateTime } from "@/lib/format"
import { useI18n } from "@/providers/language-provider"

const ACTION_TONES: Record<string, BadgeTone> = { LOGIN: "neutral", CREATE: "green", UPDATE: "blue", DELETE: "red" }

/** Kumbukumbu za vitendo (Jimbo Admin anaona za watumiaji wa jimbo lake tu; server inachuja). */
export default function AuditLogsPage() {
  const { t, language } = useI18n()
  const actionLabels = t.auditLogs.actions
  const [action, setAction] = useState("")
  // `language`: maelezo ya kumbukumbu yanatoka server kwa lugha iliyochaguliwa, hivyo yapakiwe upya.
  const [period, setPeriod] = usePeriod()
  const list = usePagedList(auditLogService, { action, lang: language, ...periodRange(period) }, 50)

  return (
    <>
      <PageHeader title={t.auditLogs.title} subtitle={t.auditLogs.subtitle(list.count)} />
      <PeriodFilter value={period} onChange={setPeriod} className="rounded-lg border bg-white p-2 shadow-sm" />
      <FormError message={list.error} />
      <DataTable
        rows={list.rows}
        loading={list.loading}
        pagination={list.pagination}
        rowKey={(r) => r.id}
        emptyMessage={t.auditLogs.empty}
        toolbar={
          <Select value={action} onChange={(e) => setAction(e.target.value)} className="sm:w-56" aria-label={t.auditLogs.action}>
            <option value="">{t.auditLogs.allActions}</option>
            {Object.entries(actionLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        }
        mobileTitle={(r) => r.description}
        columns={[
          { header: t.auditLogs.time, cell: (r) => formatDateTime(r.created_at), className: "whitespace-nowrap" },
          { header: t.auditLogs.user, cell: (r) => <span className="font-medium text-navy">{r.user_name || "—"}</span> },
          { header: t.auditLogs.action, cell: (r) => <Badge tone={ACTION_TONES[r.action] ?? "neutral"}>{actionLabels[r.action] || r.action}</Badge> },
          { header: t.fields.description, cell: (r) => r.description, hideOnMobile: true },
          { header: "IP", cell: (r) => <span className="font-mono text-xs">{r.ip_address || "—"}</span>, hideOnMobile: true },
          {
            header: t.fields.location,
            cell: (r) => <LocationDisplay latitude={r.latitude} longitude={r.longitude} />,
            hideOnMobile: true,
          },
        ]}
      />
    </>
  )
}
