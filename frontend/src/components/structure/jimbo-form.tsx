"use client"

import { useMemo } from "react"
import { Field, FormError, FormSection, Input, Textarea } from "@/components/ui/form-controls"
import { Modal } from "@/components/ui/modal"
import { locationOptions } from "@/components/shared/location-cascade"
import { useCrudForm } from "@/hooks/use-crud-form"
import { useResourceList } from "@/hooks/use-resource-list"
import { jimboService } from "@/lib/api/services"
import { useI18n } from "@/providers/language-provider"
import type { Jimbo } from "@/types/api"

const EMPTY_FORM = { region: "", district: "", name: "", phone: "", email: "", address: "" }

/**
 * Fomu ya kusajili/kuhariri Jimbo, kwa mpangilio: Mkoa → Wilaya → Jina → Mawasiliano.
 * Mkoa na wilaya vinapendekezwa kutoka majimbo yaliyopo (lakini mtumiaji anaweza kuandika mpya).
 */
export function useJimboForm(onSaved: () => void) {
  const { t } = useI18n()
  const crud = useCrudForm(jimboService, EMPTY_FORM, onSaved)
  const { data: jimbos } = useResourceList(jimboService, undefined, { enabled: crud.open })
  const { regions, districts } = useMemo(() => locationOptions(jimbos, crud.form.region), [jimbos, crud.form.region])

  const openEdit = (jimbo: Jimbo) =>
    crud.openEdit(jimbo.id, {
      region: jimbo.region,
      district: jimbo.district,
      name: jimbo.name,
      phone: jimbo.phone,
      email: jimbo.email,
      address: jimbo.address,
    })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    crud.save(crud.form, crud.editingId ? t.jimbo.updated : t.jimbo.created)
  }

  const modal = (
    <Modal
      open={crud.open}
      title={crud.editingId ? t.jimbo.edit : t.jimbo.add}
      description={t.forms.orderHint}
      onClose={crud.close}
        draft={crud.draft}
      formId="jimbo-form"
      saving={crud.saving}
      size="lg"
    >
      <form id="jimbo-form" onSubmit={submit} className="space-y-4">
        <FormSection title={t.forms.location}>
          <Field label={t.fields.region}>
            <Input list="jimbo-regions" value={crud.form.region} onChange={(e) => crud.setField("region", e.target.value)} placeholder={t.forms.regionPlaceholder} />
            <datalist id="jimbo-regions">
              {regions.map((region) => (
                <option key={region} value={region} />
              ))}
            </datalist>
          </Field>
          <Field label={t.fields.district}>
            <Input list="jimbo-districts" value={crud.form.district} onChange={(e) => crud.setField("district", e.target.value)} placeholder={t.forms.districtPlaceholder} />
            <datalist id="jimbo-districts">
              {districts.map((district) => (
                <option key={district} value={district} />
              ))}
            </datalist>
          </Field>
        </FormSection>

        <FormSection title={t.forms.jimboDetails} columns={1}>
          <Field label={t.jimbo.name} required>
            <Input required value={crud.form.name} onChange={(e) => crud.setField("name", e.target.value)} />
          </Field>
        </FormSection>

        <FormSection title={t.forms.contacts}>
          <Field label={t.fields.phone}>
            <Input type="tel" value={crud.form.phone} onChange={(e) => crud.setField("phone", e.target.value)} />
          </Field>
          <Field label={t.fields.email}>
            <Input type="email" value={crud.form.email} onChange={(e) => crud.setField("email", e.target.value)} />
          </Field>
          <Field label={t.fields.address} className="sm:col-span-2">
            <Textarea rows={2} value={crud.form.address} onChange={(e) => crud.setField("address", e.target.value)} />
          </Field>
        </FormSection>
        <FormError message={crud.error} />
      </form>
    </Modal>
  )

  return {
    openNew: () => crud.openNew(),
    openEdit,
    remove: (jimbo: Jimbo) => crud.remove(jimbo.id, t.jimbo.confirmDelete(jimbo.name)),
    modal,
  }
}
