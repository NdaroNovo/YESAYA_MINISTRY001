"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Plus } from "lucide-react"
import { LoadingState, PageHeader, SearchBox } from "@/components/shared/page-parts"
import { useChurchForm } from "@/components/structure/church-form"
import { ChurchesTable } from "@/components/structure/structure-tables"
import { Button } from "@/components/ui/button"
import { FormError, Select } from "@/components/ui/form-controls"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePagedList } from "@/hooks/use-paged-list"
import { useResourceList } from "@/hooks/use-resource-list"
import { churchService, jimboService, mtaaService } from "@/lib/api/services"
import { formatNumber } from "@/lib/format"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"

export default function ChurchesPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ChurchesScreen />
    </Suspense>
  )
}

/** Makanisa yote ya eneo la mtumiaji, yakichujwa kwa Jimbo → Mtaa (pia kupitia URL: ?jimbo=1&mtaa=2). */
function ChurchesScreen() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { can } = useAuth()
  const { t } = useI18n()
  const canEdit = can("mtaa_leader")
  const jimbo = searchParams.get("jimbo") || ""
  const mtaa = searchParams.get("mtaa") || ""
  const [search, setSearch] = useState("")
  const query = useDebouncedValue(search)

  const { data: jimbos } = useResourceList(jimboService)
  const { data: mitaa } = useResourceList(mtaaService, { jimbo })
  const list = usePagedList(churchService, { jimbo, mtaa, search: query })
  const form = useChurchForm(list.reload)

  const setFilters = (next: { jimbo?: string; mtaa?: string }) => {
    const params = new URLSearchParams()
    if (next.jimbo) params.set("jimbo", next.jimbo)
    if (next.mtaa) params.set("mtaa", next.mtaa)
    router.replace(params.size ? `/churches?${params}` : "/churches")
  }

  return (
    <>
      <PageHeader
        title={t.churches.title}
        subtitle={t.churches.subtitle(formatNumber(list.count))}
        action={
          canEdit && (
            <Button variant="gold" onClick={() => form.openNew({ jimbo: Number(jimbo) || undefined, mtaa: Number(mtaa) || undefined })} disabled={jimbos.length === 0}>
              <Plus /> {t.churches.add}
            </Button>
          )
        }
      />
      <FormError message={list.error} />
      <ChurchesTable
        rows={list.rows}
        loading={list.loading}
        pagination={list.pagination}
        showJimbo={jimbos.length !== 1}
        onOpen={(c) => router.push(`/jimbo/${c.jimbo}/mitaa/${c.mtaa}`)}
        onEdit={canEdit ? form.openEdit : undefined}
        onDelete={canEdit ? form.remove : undefined}
        toolbar={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder={t.churches.search} />
            {jimbos.length > 1 && (
              <Select value={jimbo} onChange={(e) => setFilters({ jimbo: e.target.value })} className="sm:w-52" aria-label={t.fields.jimbo}>
                <option value="">{t.mitaa.allJimbos}</option>
                {jimbos.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name}
                  </option>
                ))}
              </Select>
            )}
            {mitaa.length > 1 && (
              <Select value={mtaa} onChange={(e) => setFilters({ jimbo, mtaa: e.target.value })} className="sm:w-52" aria-label={t.fields.mtaa}>
                <option value="">{t.common.allMitaa}</option>
                {mitaa.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            )}
          </>
        }
      />
      {form.modal}
    </>
  )
}
