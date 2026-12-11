"use client"

import { useCallback } from "react"
import { EMPTY_LOCATION, LocationCascade, type LocationValue } from "@/components/shared/location-cascade"
import { Field, FormError, FormSection, Input, Textarea } from "@/components/ui/form-controls"
import { Modal } from "@/components/ui/modal"
import { useCrudForm } from "@/hooks/use-crud-form"
import { churchService } from "@/lib/api/services"
import { useI18n } from "@/providers/language-provider"
import type { Church } from "@/types/api"

const EMPTY_FORM = {
  location: EMPTY_LOCATION as LocationValue,
  name: "",
  member_count: "0",
  pastor_name: "",
  phone: "",
  address: "",
}

/** Fomu ya Kanisa: Mkoa → Wilaya → Jimbo → Mtaa → taarifa za kanisa → mchungaji na mawasiliano. */
export function useChurchForm(onSaved: () => void) {
  const { t } = useI18n()
  const crud = useCrudForm(churchService, EMPTY_FORM, onSaved)
  const setLocation = useCallback((location: LocationValue) => crud.setField("location", location), [crud.setField])

  const openNew = (preset: { jimbo?: number; mtaa?: number } = {}) =>
    crud.openNew({
      location: { ...EMPTY_LOCATION, jimbo: preset.jimbo ? String(preset.jimbo) : "", mtaa: preset.mtaa ? String(preset.mtaa) : "" },
    })

  const openEdit = (church: Church) =>
    crud.openEdit(church.id, {
      location: { ...EMPTY_LOCATION, jimbo: String(church.jimbo), mtaa: String(church.mtaa) },
      name: church.name,
      member_count: String(church.member_count),
      pastor_name: church.pastor_name,
      phone: church.phone,
      address: church.address,
    })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const { location, member_count, ...fields } = crud.form
    crud.save(
      { ...fields, mtaa: Number(location.mtaa), member_count: Number(member_count || 0) },
      crud.editingId ? t.churches.updated : t.churches.created,
    )
  }

  const modal = (
    <Modal
      open={crud.open}
      title={crud.editingId ? t.churches.edit : t.churches.add}
      description={t.forms.orderHint}
      onClose={crud.close}
        draft={crud.draft}
      formId="church-form"
      saving={crud.saving}
      size="lg"
    >
      <form id="church-form" onSubmit={submit} className="space-y-4">
        <FormSection title={t.forms.location}>
          <LocationCascade
            levels={["region", "district", "jimbo", "mtaa"]}
            value={crud.form.location}
            onChange={setLocation}
            required={["jimbo", "mtaa"]}
          />
        </FormSection>
        <FormSection title={t.forms.churchDetails}>
          <Field label={t.churches.name} required>
            <Input required value={crud.form.name} onChange={(e) => crud.setField("name", e.target.value)} />
          </Field>
          <Field label={t.churches.memberCount}>
            <Input
              type="number"
              min={0}
              inputMode="numeric"
              value={crud.form.member_count}
              onChange={(e) => crud.setField("member_count", e.target.value)}
            />
          </Field>
        </FormSection>
        <FormSection title={t.forms.pastorContacts}>
          <Field label={t.churches.pastor}>
            <Input value={crud.form.pastor_name} onChange={(e) => crud.setField("pastor_name", e.target.value)} />
          </Field>
          <Field label={t.fields.phone}>
            <Input type="tel" value={crud.form.phone} onChange={(e) => crud.setField("phone", e.target.value)} />
          </Field>
          <Field label={t.fields.address} className="sm:col-span-2">
            <Textarea rows={2} value={crud.form.address} onChange={(e) => crud.setField("address", e.target.value)} />
          </Field>
        </FormSection>
        <FormError message={crud.error} />
      </form>
    </Modal>
  )

  return { openNew, openEdit, remove: (church: Church) => crud.remove(church.id, t.churches.confirmDelete(church.name)), modal }
}
