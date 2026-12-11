"use client"

import { Suspense, useCallback, useState } from "react"
import Link from "next/link"
import { BookOpen, Droplets, HandHeart, House, Plus, Sparkles } from "lucide-react"
import { DataTable } from "@/components/shared/data-table"
import { LocationDisplay } from "@/components/shared/location-display"
import { EMPTY_LOCATION, LocationCascade, type LocationValue } from "@/components/shared/location-cascade"
import { LoadingState, Notice, PageHeader, RowActions, SummaryBox } from "@/components/shared/page-parts"
import { PeriodFilter } from "@/components/shared/period-filter"
import { RecordFilters, type RecordFilterValues } from "@/components/shared/record-filters"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { CountStepper, FormError, FormSection, Textarea } from "@/components/ui/form-controls"
import { Modal } from "@/components/ui/modal"
import { useCrudForm } from "@/hooks/use-crud-form"
import { locationFromFilters, locationOfRecord, useHasChurches, useOpenFormFromQuery } from "@/hooks/use-record-form"
import { locationPayload, useGeolocation } from "@/hooks/use-geolocation"
import { usePeriod } from "@/hooks/use-period"
import { useResourceList } from "@/hooks/use-resource-list"
import { periodRange } from "@/lib/period"
import { evangelismService } from "@/lib/api/services"
import { formatNumber, recordDateLabel, recordDateValue, todayIso } from "@/lib/format"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"
import type { EvangelismRecord } from "@/types/api"

/** Idadi za uinjilisti; majina yake yako kwenye `t.evangelism[key]`. */
const COUNT_FIELDS = ["baptized", "converted", "visited", "supported"] as const

type CountKey = (typeof COUNT_FIELDS)[number]

const COUNT_ICONS: Record<CountKey, React.ReactNode> = {
  baptized: <Droplets />,
  converted: <Sparkles />,
  visited: <House />,
  supported: <HandHeart />,
}

const EMPTY_FORM = {
  location: EMPTY_LOCATION as LocationValue,
  record_date: "",
  baptized: "0",
  converted: "0",
  visited: "0",
  supported: "0",
  comments: "",
}

const EMPTY_FILTERS: RecordFilterValues = { jimbo: "", mtaa: "", church: "" }

export default function EvangelismPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <EvangelismScreen />
    </Suspense>
  )
}

function EvangelismScreen() {
  const { can } = useAuth()
  const { t } = useI18n()
  const canEdit = can("church_leader")
  const location = useGeolocation()
  const [filters, setFilters] = useState<RecordFilterValues>(EMPTY_FILTERS)
  const [period, setPeriod] = usePeriod()
  const { hasChurches, loading: checkingChurches } = useHasChurches()
  const { data: records, loading, error, reload } = useResourceList(evangelismService, { ...filters, ...periodRange(period) })
  const crud = useCrudForm(evangelismService, EMPTY_FORM, reload)
  const setLocation = useCallback((value: LocationValue) => crud.setField("location", value), [crud.setField])

  const openNew = () => crud.openNew({ location: locationFromFilters(filters), record_date: todayIso() })
  useOpenFormFromQuery(canEdit && hasChurches, openNew)

  const totals = Object.fromEntries(
    COUNT_FIELDS.map((key) => [key, records.reduce((sum, r) => sum + (r[key] || 0), 0)]),
  ) as Record<CountKey, number>

  const editRecord = (record: EvangelismRecord) =>
    crud.openEdit(record.id, {
      location: locationOfRecord(record),
      record_date: recordDateValue(record),
      baptized: String(record.baptized),
      converted: String(record.converted),
      visited: String(record.visited),
      supported: String(record.supported),
      comments: record.comments,
    })

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const coordinates = location.enabled ? await location.capture() : null
    crud.save(
      {
        church: Number(crud.form.location.church),
        record_date: crud.form.record_date || todayIso(),
        baptized: Number(crud.form.baptized || 0),
        converted: Number(crud.form.converted || 0),
        visited: Number(crud.form.visited || 0),
        supported: Number(crud.form.supported || 0),
        comments: crud.form.comments,
        ...locationPayload(coordinates),
      },
      crud.editingId ? t.evangelism.updated : t.evangelism.created,
    )
  }

  return (
    <>
      <PageHeader
        title={t.evangelism.title}
        subtitle={t.evangelism.subtitle}
        action={
          canEdit && (
            <Button variant="gold" onClick={openNew} disabled={!hasChurches}>
              <Plus /> {t.evangelism.add}
            </Button>
          )
        }
      />

      {canEdit && !hasChurches && !checkingChurches && (
        <Notice>
          {t.common.noChurchYet}{" "}
          <Link href="/churches" className="font-medium underline">
            {t.common.addChurchFirst}
          </Link>{" "}
          {t.common.firstSuffix}
        </Notice>
      )}

      <PeriodFilter value={period} onChange={setPeriod} className="rounded-lg border bg-white p-2 shadow-sm" />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {COUNT_FIELDS.map((key) => (
          <SummaryBox key={key} label={t.evangelism[key]} value={formatNumber(totals[key])} />
        ))}
      </div>

      <FormError message={error} />
      <DataTable
        rows={records}
        loading={loading}
        rowKey={(r) => r.id}
        emptyMessage={t.evangelism.empty}
        toolbar={<RecordFilters value={filters} onChange={setFilters} />}
        mobileTitle={(r) => (
          <>
            {r.church_name}
            <span className="block text-xs font-normal text-muted-foreground">
              {r.mtaa_name} · {recordDateLabel(r)}
            </span>
          </>
        )}
        columns={[
          { header: t.fields.date, cell: (r) => recordDateLabel(r), hideOnMobile: true, className: "whitespace-nowrap" },
          { header: t.fields.jimbo, cell: (r) => r.jimbo_name, hideOnMobile: true },
          { header: t.fields.mtaa, cell: (r) => r.mtaa_name, hideOnMobile: true },
          { header: t.fields.church, cell: (r) => <span className="font-medium text-navy">{r.church_name}</span>, hideOnMobile: true },
          ...COUNT_FIELDS.map((key) => ({
            header: t.evangelism[key],
            align: "right" as const,
            cell: (r: EvangelismRecord) => formatNumber(r[key]),
          })),
          {
            header: t.fields.location,
            cell: (r) => <LocationDisplay latitude={r.latitude} longitude={r.longitude} />,
            hideOnMobile: true,
          },
        ]}
        footer={
          <tr>
            <td className="border-t px-3 py-2" colSpan={4}>
              {t.common.total}
            </td>
            {COUNT_FIELDS.map((key) => (
              <td key={key} className="border-t px-3 py-2 text-right">
                {formatNumber(totals[key])}
              </td>
            ))}
            <td className="border-t" colSpan={canEdit ? 2 : 1} />
          </tr>
        }
        actions={
          canEdit
            ? (r) => (
                <RowActions
                  onEdit={() => editRecord(r)}
                  onDelete={() => crud.remove(r.id, t.evangelism.confirmDelete(r.church_name, recordDateLabel(r)))}
                />
              )
            : undefined
        }
      />

      <Modal
        open={crud.open}
        title={crud.editingId ? t.evangelism.edit : t.evangelism.new}
        description={t.forms.orderHint}
        icon={<BookOpen />}
        onClose={crud.close}
        draft={crud.draft}
        formId="evangelism-form"
        saving={crud.saving || location.loading}
        size="lg"
      >
        <form id="evangelism-form" onSubmit={submit} className="space-y-3">
          <FormSection step={1} title={t.forms.location} description={t.forms.locationHint} columns={3}>
            <LocationCascade levels={["jimbo", "mtaa", "church"]} value={crud.form.location} onChange={setLocation} required={["jimbo", "mtaa", "church"]} />
          </FormSection>
          <FormSection step={2} title={t.forms.recordDate} description={t.forms.recordDateHint} columns={1}>
            <div className="sm:max-w-sm">
              <DatePicker value={crud.form.record_date} onChange={(value) => crud.setField("record_date", value)} max={todayIso()} />
            </div>
          </FormSection>
          <FormSection step={3} title={t.forms.figures} description={t.forms.figuresHint} columns={4}>
            {COUNT_FIELDS.map((key) => (
              <CountStepper
                key={key}
                label={t.evangelism[key]}
                icon={COUNT_ICONS[key]}
                value={crud.form[key]}
                onChange={(value) => crud.setField(key, value)}
              />
            ))}
          </FormSection>
          <FormSection step={4} title={t.fields.comments} columns={1}>
            <Textarea
              rows={2}
              aria-label={t.fields.comments}
              placeholder={t.forms.notesPlaceholder}
              value={crud.form.comments}
              onChange={(e) => crud.setField("comments", e.target.value)}
            />
          </FormSection>
          <p className="text-xs text-muted-foreground">{location.enabled ? t.location.willBeSaved : t.location.off}</p>
          <FormError message={crud.error} />
        </form>
      </Modal>
    </>
  )
}
