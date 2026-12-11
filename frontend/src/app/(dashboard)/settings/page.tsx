"use client"

import { useEffect, useState } from "react"
import { Plus, Server, Settings } from "lucide-react"
import { DataTable } from "@/components/shared/data-table"
import { LoadingState, PageHeader, RowActions } from "@/components/shared/page-parts"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FormError, Input, Textarea } from "@/components/ui/form-controls"
import { Modal } from "@/components/ui/modal"
import { useCrudForm } from "@/hooks/use-crud-form"
import { useResourceList } from "@/hooks/use-resource-list"
import { offeringTypeService, systemService } from "@/lib/api/services"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"
import type { HealthStatus, OfferingType } from "@/types/api"

const EMPTY_FORM = { name: "", slug: "", church_percentage: "0", field_percentage: "100", description: "" }

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
}

export default function SettingsPage() {
  const { can } = useAuth()
  const { t } = useI18n()
  const canEdit = can("super_admin")
  const { data: types, loading, error, reload } = useResourceList(offeringTypeService)
  const crud = useCrudForm(offeringTypeService, EMPTY_FORM, reload)
  const [health, setHealth] = useState<HealthStatus | null>(null)

  useEffect(() => {
    systemService.health().then(setHealth).catch(() => setHealth(null))
  }, [])

  const churchPercentage = Number(crud.form.church_percentage || 0)
  const fieldPercentage = Number(crud.form.field_percentage || 0)
  const totalIs100 = churchPercentage + fieldPercentage === 100

  /** Asilimia moja ikibadilishwa, nyingine inajazwa ili jumla iwe 100. */
  const setPercentage = (field: "church_percentage" | "field_percentage", value: string) => {
    const other = field === "church_percentage" ? "field_percentage" : "church_percentage"
    crud.setField(field, value)
    crud.setField(other, String(Math.max(0, 100 - Number(value || 0))))
  }

  const editType = (type: OfferingType) =>
    crud.openEdit(type.id, {
      name: type.name,
      slug: type.slug,
      church_percentage: String(Number(type.church_percentage)),
      field_percentage: String(Number(type.field_percentage)),
      description: type.description,
    })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const payload: Record<string, unknown> = {
      name: crud.form.name,
      church_percentage: churchPercentage,
      field_percentage: fieldPercentage,
      description: crud.form.description,
    }
    if (!crud.editingId) {
      payload.slug = crud.form.slug || slugify(crud.form.name)
      payload.kind = "custom"
    }
    crud.save(payload, t.settings.saved)
  }

  return (
    <div className="space-y-4">
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} />

      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-gold-600" /> {t.settings.typesTitle}
            </CardTitle>
            <CardDescription>{t.settings.typesSubtitle}</CardDescription>
          </div>
          {canEdit && (
            <Button variant="gold" onClick={() => crud.openNew()}>
              <Plus /> {t.settings.addType}
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <FormError message={error} />
          {loading ? (
            <LoadingState />
          ) : (
            <DataTable
              bare
              rows={types}
              rowKey={(type) => type.id}
              mobileTitle={(type) => type.name}
              columns={[
                { header: t.settings.type, cell: (type) => <span className="font-medium">{type.name}</span>, hideOnMobile: true },
                { header: t.fields.church, align: "right", cell: (type) => `${Number(type.church_percentage)}%` },
                { header: t.fields.jimbo, align: "right", cell: (type) => `${Number(type.field_percentage)}%` },
                { header: t.fields.description, cell: (type) => type.description || "—", hideOnMobile: true },
              ]}
              actions={
                canEdit
                  ? (type) => (
                      <RowActions
                        onEdit={() => editType(type)}
                        onDelete={() => crud.remove(type.id, t.settings.confirmDelete(type.name))}
                      />
                    )
                  : undefined
              }
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Server className="h-5 w-5 text-gold" /> {t.settings.systemStatus}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p>
            {t.settings.server}:{" "}
            {health?.status === "ok" ? (
              <span className="font-medium text-green-600">{t.settings.serverUp}</span>
            ) : (
              <span className="font-medium text-red-600">{t.settings.serverDown}</span>
            )}
          </p>
          {health && <p>{t.settings.appVersion(health.latest_app_version)}</p>}
          <p>{t.settings.backupNote}</p>
        </CardContent>
      </Card>

      <Modal
        open={crud.open}
        title={crud.editingId ? t.settings.editType : t.settings.newType}
        onClose={crud.close}
        draft={crud.draft}
        formId="offering-type-form"
        saving={crud.saving}
        saveDisabled={!totalIs100}
      >
        <form id="offering-type-form" onSubmit={submit} className="space-y-4">
          <Field label={t.settings.typeName} required>
            <Input required value={crud.form.name} onChange={(e) => crud.setField("name", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.settings.churchPercent} required>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={crud.form.church_percentage}
                onChange={(e) => setPercentage("church_percentage", e.target.value)}
              />
            </Field>
            <Field label={t.settings.fieldPercent} required>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={crud.form.field_percentage}
                onChange={(e) => setPercentage("field_percentage", e.target.value)}
              />
            </Field>
          </div>
          {!totalIs100 && <p className="text-xs text-red-600">{t.settings.mustTotal100}</p>}
          <Field label={t.fields.description}>
            <Textarea value={crud.form.description} onChange={(e) => crud.setField("description", e.target.value)} />
          </Field>
          <FormError message={crud.error} />
        </form>
      </Modal>
    </div>
  )
}
