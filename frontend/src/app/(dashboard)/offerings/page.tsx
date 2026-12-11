"use client"

import { Suspense, useCallback, useState } from "react"
import Link from "next/link"
import { Check, HandCoins, Plus } from "lucide-react"
import { DataTable } from "@/components/shared/data-table"
import { EMPTY_LOCATION, LocationCascade, type LocationValue } from "@/components/shared/location-cascade"
import { LoadingState, Notice, PageHeader, RowActions, SummaryBox } from "@/components/shared/page-parts"
import { PeriodFilter } from "@/components/shared/period-filter"
import { RecordFilters, type RecordFilterValues } from "@/components/shared/record-filters"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { Field, FormError, FormSection, MoneyInput, Select, Textarea } from "@/components/ui/form-controls"
import { Modal } from "@/components/ui/modal"
import { useCrudForm } from "@/hooks/use-crud-form"
import { locationFromFilters, locationOfRecord, useHasChurches, useOpenFormFromQuery } from "@/hooks/use-record-form"
import { locationPayload, useGeolocation } from "@/hooks/use-geolocation"
import { usePeriod } from "@/hooks/use-period"
import { useResourceList } from "@/hooks/use-resource-list"
import { periodRange } from "@/lib/period"
import { offeringService, offeringTypeService } from "@/lib/api/services"
import { appConfig } from "@/lib/config"
import { cn } from "@/lib/cn"
import { formatMoney, recordDateLabel, recordDateValue, todayIso } from "@/lib/format"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"
import type { Offering } from "@/types/api"

const EMPTY_FORM = {
  location: EMPTY_LOCATION as LocationValue,
  record_date: "",
  offering_type: "",
  amount: "",
  notes: "",
}

const EMPTY_FILTERS: RecordFilterValues = { jimbo: "", mtaa: "", church: "" }

export default function OfferingsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <OfferingsScreen />
    </Suspense>
  )
}

function OfferingsScreen() {
  const { can } = useAuth()
  const { t } = useI18n()
  const canEdit = can("church_leader")
  const location = useGeolocation()
  const [filters, setFilters] = useState<RecordFilterValues>(EMPTY_FILTERS)
  const [period, setPeriod] = usePeriod()
  const [typeFilter, setTypeFilter] = useState("")
  const { hasChurches, loading: checkingChurches } = useHasChurches()
  const { data: types } = useResourceList(offeringTypeService)
  const { data: offerings, loading, error, reload } = useResourceList(offeringService, { ...filters, ...periodRange(period) })
  const crud = useCrudForm(offeringService, EMPTY_FORM, reload)
  const setLocation = useCallback((value: LocationValue) => crud.setField("location", value), [crud.setField])

  const openNew = () => crud.openNew({ location: locationFromFilters(filters), record_date: todayIso() })
  useOpenFormFromQuery(canEdit && hasChurches, openNew)

  const rows = typeFilter ? offerings.filter((o) => String(o.offering_type) === typeFilter) : offerings
  const totals = {
    amount: rows.reduce((sum, o) => sum + Number(o.amount), 0),
    church: rows.reduce((sum, o) => sum + Number(o.church_share), 0),
    field: rows.reduce((sum, o) => sum + Number(o.field_share), 0),
  }

  const selectedType = types.find((type) => String(type.id) === crud.form.offering_type)
  const amount = Number(crud.form.amount || 0)

  const editOffering = (offering: Offering) =>
    crud.openEdit(offering.id, {
      location: locationOfRecord(offering),
      offering_type: String(offering.offering_type),
      amount: String(Number(offering.amount)),
      record_date: recordDateValue(offering),
      notes: offering.notes,
    })

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const coordinates = location.enabled ? await location.capture() : null
    crud.save(
      {
        church: Number(crud.form.location.church),
        offering_type: Number(crud.form.offering_type),
        amount: crud.form.amount,
        record_date: crud.form.record_date || todayIso(),
        notes: crud.form.notes,
        ...locationPayload(coordinates),
      },
      crud.editingId ? t.offerings.updated : t.offerings.created,
    )
  }

  return (
    <>
      <PageHeader
        title={t.offerings.title}
        subtitle={t.offerings.subtitle}
        action={
          canEdit && (
            <Button variant="gold" onClick={openNew} disabled={!hasChurches}>
              <Plus /> {t.offerings.add}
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

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <SummaryBox label={t.offerings.total} value={formatMoney(totals.amount)} />
        <SummaryBox label={t.offerings.churchShare} value={formatMoney(totals.church)} />
        <SummaryBox label={t.offerings.fieldShare} value={formatMoney(totals.field)} />
      </div>

      <FormError message={error} />
      <DataTable
        rows={rows}
        loading={loading}
        rowKey={(o) => o.id}
        emptyMessage={t.offerings.empty}
        toolbar={
          <>
            <RecordFilters value={filters} onChange={setFilters} />
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="sm:w-52" aria-label={t.offerings.type}>
              <option value="">{t.offerings.allTypes}</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </Select>
          </>
        }
        mobileTitle={(o) => (
          <>
            {o.church_name}
            <span className="block text-xs font-normal text-muted-foreground">
              {o.offering_type_name} · {recordDateLabel(o)}
            </span>
          </>
        )}
        columns={[
          { header: t.fields.date, cell: (o) => recordDateLabel(o), hideOnMobile: true, className: "whitespace-nowrap" },
          { header: t.fields.jimbo, cell: (o) => o.jimbo_name, hideOnMobile: true },
          { header: t.fields.mtaa, cell: (o) => o.mtaa_name, hideOnMobile: true },
          { header: t.fields.church, cell: (o) => <span className="font-medium text-navy">{o.church_name}</span>, hideOnMobile: true },
          { header: t.offerings.type, cell: (o) => o.offering_type_name, hideOnMobile: true },
          { header: t.fields.amount, align: "right", cell: (o) => <span className="font-semibold text-navy">{formatMoney(o.amount)}</span> },
          { header: t.offerings.churchColumn, align: "right", cell: (o) => formatMoney(o.church_share) },
          { header: t.offerings.fieldColumn, align: "right", cell: (o) => formatMoney(o.field_share) },
        ]}
        footer={
          <tr>
            <td className="border-t px-3 py-2" colSpan={5}>
              {t.common.total}
            </td>
            <td className="border-t px-3 py-2 text-right">{formatMoney(totals.amount)}</td>
            <td className="border-t px-3 py-2 text-right">{formatMoney(totals.church)}</td>
            <td className="border-t px-3 py-2 text-right">{formatMoney(totals.field)}</td>
            {canEdit && <td className="border-t" />}
          </tr>
        }
        actions={
          canEdit
            ? (o) => (
                <RowActions
                  onEdit={() => editOffering(o)}
                  onDelete={() => crud.remove(o.id, t.offerings.confirmDelete(formatMoney(o.amount), o.offering_type_name, o.church_name))}
                />
              )
            : undefined
        }
      />

      <Modal
        open={crud.open}
        title={crud.editingId ? t.offerings.edit : t.offerings.add}
        description={t.forms.orderHint}
        icon={<HandCoins />}
        onClose={crud.close}
        draft={crud.draft}
        formId="offering-form"
        saving={crud.saving || location.loading}
        size="lg"
      >
        <form id="offering-form" onSubmit={submit} className="space-y-3">
          <FormSection step={1} title={t.forms.location} description={t.forms.locationHint} columns={3}>
            <LocationCascade levels={["jimbo", "mtaa", "church"]} value={crud.form.location} onChange={setLocation} required={["jimbo", "mtaa", "church"]} />
          </FormSection>
          <FormSection step={2} title={t.forms.recordDate} description={t.forms.recordDateHint} columns={1}>
            <div className="sm:max-w-sm">
              <DatePicker value={crud.form.record_date} onChange={(value) => crud.setField("record_date", value)} max={todayIso()} />
            </div>
          </FormSection>
          <FormSection step={3} title={t.offerings.typeInput} description={t.forms.offeringTypeHint} columns={1}>
            <div role="radiogroup" aria-label={t.offerings.typeInput} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {types.map((type) => {
                const active = String(type.id) === crud.form.offering_type
                return (
                  <button
                    key={type.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => crud.setField("offering_type", String(type.id))}
                    className={cn(
                      "flex items-start gap-2.5 rounded-lg border bg-white px-3 py-2.5 text-left shadow-sm transition-colors",
                      active ? "border-navy ring-2 ring-navy/15" : "hover:border-navy-300",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                        active ? "border-navy bg-navy text-white" : "border-slate-300",
                      )}
                    >
                      {active && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-navy">{type.name}</span>
                      <span className="tabular block text-xs text-muted-foreground">
                        {t.offerings.churchPart(Number(type.church_percentage))} · {t.offerings.fieldPart(Number(type.field_percentage))}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            {/* Kisanduku kilichofichwa kinahakikisha kivinjari kinakataa kuhifadhi bila aina ya toleo */}
            <Select
              required
              tabIndex={-1}
              aria-hidden
              value={crud.form.offering_type}
              onChange={(e) => crud.setField("offering_type", e.target.value)}
              className="pointer-events-none absolute h-px w-px opacity-0"
            >
              <option value="">{t.offerings.chooseType}</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </Select>
          </FormSection>
          <FormSection step={4} title={t.offerings.amountInput(appConfig.currency)} columns={1}>
            <MoneyInput
              required
              currency={appConfig.currency}
              placeholder="0"
              aria-label={t.offerings.amountInput(appConfig.currency)}
              value={crud.form.amount}
              onValueChange={(value) => crud.setField("amount", value)}
            />
            {selectedType && amount > 0 && (
              <div className="grid grid-cols-2 overflow-hidden rounded-lg border bg-white text-sm">
                <div className="border-r px-3 py-2">
                  <p className="text-xs text-muted-foreground">{t.offerings.churchPart(Number(selectedType.church_percentage))}</p>
                  <p className="tabular font-semibold text-navy">{formatMoney((amount * Number(selectedType.church_percentage)) / 100)}</p>
                </div>
                <div className="px-3 py-2">
                  <p className="text-xs text-muted-foreground">{t.offerings.fieldPart(Number(selectedType.field_percentage))}</p>
                  <p className="tabular font-semibold text-navy">{formatMoney((amount * Number(selectedType.field_percentage)) / 100)}</p>
                </div>
                <div className="col-span-2 flex h-1.5">
                  <span className="bg-navy" style={{ width: `${Number(selectedType.church_percentage)}%` }} />
                  <span className="flex-1 bg-gold-400" />
                </div>
              </div>
            )}
            <Field label={t.fields.notes}>
              <Textarea rows={2} placeholder={t.forms.notesPlaceholder} value={crud.form.notes} onChange={(e) => crud.setField("notes", e.target.value)} />
            </Field>
          </FormSection>
          <p className="text-xs text-muted-foreground">{location.enabled ? t.location.willBeSaved : t.location.off}</p>
          <FormError message={crud.error} />
        </form>
      </Modal>
    </>
  )
}
