"use client"

import { useCallback, useState } from "react"
import { FileText } from "lucide-react"
import { ReportView } from "@/components/reports/report-view"
import { EMPTY_LOCATION, LocationCascade, type LocationLevel, type LocationValue } from "@/components/shared/location-cascade"
import { LoadingState, PageHeader } from "@/components/shared/page-parts"
import { PeriodFilter } from "@/components/shared/period-filter"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FormError, Select } from "@/components/ui/form-controls"
import { usePeriod } from "@/hooks/use-period"
import { useResourceList } from "@/hooks/use-resource-list"
import { describePeriod, periodRange } from "@/lib/period"
import { churchService, evangelismService, jimboService, mtaaService, offeringService, offeringTypeService } from "@/lib/api/services"
import type { ResourceService } from "@/lib/api/resource-service"
import { errorMessage } from "@/lib/error-message"
import { ChurchReport } from "@/lib/reports/church-report"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"

type ReportLevel = "jimbo" | "mtaa" | "church"

const LEVELS: ReportLevel[] = ["jimbo", "mtaa", "church"]

/** Ngazi za kuchagua kwa kila aina ya ripoti (Jimbo → Mtaa → Kanisa). */
const CASCADE: Record<ReportLevel, LocationLevel[]> = {
  jimbo: ["jimbo"],
  mtaa: ["jimbo", "mtaa"],
  church: ["jimbo", "mtaa", "church"],
}

const SERVICES: Record<ReportLevel, ResourceService<{ name: string }>> = {
  jimbo: jimboService,
  mtaa: mtaaService,
  church: churchService,
}

export default function ReportsPage() {
  const { user } = useAuth()
  const { t } = useI18n()
  const { data: offeringTypes } = useResourceList(offeringTypeService)

  const defaultLevel: ReportLevel =
    user?.role === "church_leader" ? "church" : user?.role === "mtaa_leader" ? "mtaa" : "jimbo"
  const [level, setLevel] = useState<ReportLevel>(defaultLevel)
  const [location, setLocation] = useState<LocationValue>(EMPTY_LOCATION)
  const onLocationChange = useCallback((next: LocationValue) => setLocation(next), [])
  const entityId = location[level]
  const [period, setPeriod] = usePeriod()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<ChurchReport | null>(null)


  const generate = async () => {
    if (!entityId) return
    setLoading(true)
    setError(null)
    try {
      const filters = { [level]: entityId, ...periodRange(period) }
      const [evangelism, offerings] = await Promise.all([evangelismService.list(filters), offeringService.list(filters)])
      const { name } = await SERVICES[level].get(Number(entityId))
      setReport(new ChurchReport(`${t.reports.levels[level]}: ${name}`, describePeriod(period), evangelism, offerings, offeringTypes))
    } catch (e) {
      setError(errorMessage(e, t.reports.failed))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="print:hidden">
        <PageHeader title={t.reports.title} subtitle={t.reports.subtitle} />
      </div>

      <Card className="print:hidden">
        <CardContent className="grid grid-cols-2 gap-3 lg:grid-cols-6 lg:items-end">
          <div className="col-span-2 space-y-1 lg:col-span-6">
            <span className="block text-[0.8125rem] font-medium text-navy-600">{t.period.label}</span>
            <PeriodFilter value={period} onChange={setPeriod} />
          </div>
          <Field label={t.reports.level}>
            <Select value={level} onChange={(e) => setLevel(e.target.value as ReportLevel)}>
              {LEVELS.map((value) => (
                <option key={value} value={value}>
                  {t.reports.levels[value]}
                </option>
              ))}
            </Select>
          </Field>
          <LocationCascade levels={CASCADE[level]} value={location} onChange={onLocationChange} required={CASCADE[level]} />
          <Button variant="gold" className="col-span-2 lg:col-span-1" onClick={generate} disabled={!entityId || loading}>
            <FileText /> {loading ? t.reports.generating : t.reports.generate}
          </Button>
        </CardContent>
      </Card>

      <FormError message={error} />
      {loading && <LoadingState />}
      {!loading && report && user && <ReportView report={report} user={user} />}
    </div>
  )
}
