"use client"

import { useCallback } from "react"
import { EMPTY_LOCATION, LocationCascade, type LocationValue } from "@/components/shared/location-cascade"
import { Field, FormError, FormSection, Input } from "@/components/ui/form-controls"
import { Modal } from "@/components/ui/modal"
import { useCrudForm } from "@/hooks/use-crud-form"
import { mtaaService } from "@/lib/api/services"
import { useI18n } from "@/providers/language-provider"
import type { Mtaa } from "@/types/api"

const EMPTY_FORM = { location: EMPTY_LOCATION as LocationValue, name: "", location_name: "", leader_name: "", phone: "" }

/** Fomu ya Mtaa: Mkoa → Wilaya → Jimbo → taarifa za mtaa → kiongozi. */
export function useMtaaForm(onSaved: () => void) {
  const { t } = useI18n()
  const crud = useCrudForm(mtaaService, EMPTY_FORM, onSaved)
  const setLocation = useCallback((location: LocationValue) => crud.setField("location", location), [crud.setField])

  const openNew = (jimboId?: number) =>
    crud.openNew({ location: { ...EMPTY_LOCATION, jimbo: jimboId ? String(jimboId) : "" } })

  const openEdit = (mtaa: Mtaa) =>
    crud.openEdit(mtaa.id, {
      location: { ...EMPTY_LOCATION, region: mtaa.jimbo_region, district: mtaa.jimbo_district, jimbo: String(mtaa.jimbo) },
      name: mtaa.name,
      location_name: mtaa.location,
      leader_name: mtaa.leader_name,
      phone: mtaa.phone,
    })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const { location, location_name, ...fields } = crud.form
    crud.save({ ...fields, location: location_name, jimbo: Number(location.jimbo) }, crud.editingId ? t.mitaa.updated : t.mitaa.created)
  }

  const modal = (
    <Modal
      open={crud.open}
      title={crud.editingId ? t.mitaa.edit : t.mitaa.add}
      description={t.forms.orderHint}
      onClose={crud.close}
        draft={crud.draft}
      formId="mtaa-form"
      saving={crud.saving}
      size="lg"
    >
      <form id="mtaa-form" onSubmit={submit} className="space-y-4">
        <FormSection title={t.forms.location} columns={3}>
          <LocationCascade levels={["region", "district", "jimbo"]} value={crud.form.location} onChange={setLocation} required={["jimbo"]} />
        </FormSection>
        <FormSection title={t.forms.mtaaDetails}>
          <Field label={t.mitaa.name} required>
            <Input required value={crud.form.name} onChange={(e) => crud.setField("name", e.target.value)} />
          </Field>
          <Field label={t.mitaa.areaInput}>
            <Input value={crud.form.location_name} onChange={(e) => crud.setField("location_name", e.target.value)} />
          </Field>
        </FormSection>
        <FormSection title={t.forms.leader}>
          <Field label={t.mitaa.leaderName}>
            <Input value={crud.form.leader_name} onChange={(e) => crud.setField("leader_name", e.target.value)} />
          </Field>
          <Field label={t.fields.phone}>
            <Input type="tel" value={crud.form.phone} onChange={(e) => crud.setField("phone", e.target.value)} />
          </Field>
        </FormSection>
        <FormError message={crud.error} />
      </form>
    </Modal>
  )

  return { openNew, openEdit, remove: (mtaa: Mtaa) => crud.remove(mtaa.id, t.mitaa.confirmDelete(mtaa.name)), modal }
}
