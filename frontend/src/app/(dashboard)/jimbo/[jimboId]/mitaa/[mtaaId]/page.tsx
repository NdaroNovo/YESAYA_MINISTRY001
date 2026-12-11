"use client"

import { useState } from "react"
import { useParams } from "next/navigation"
import { Church as ChurchIcon, Pencil, Plus, Users } from "lucide-react"
import { LoadingState, PageHeader, SearchBox, StatCard } from "@/components/shared/page-parts"
import { NotFoundCard, StructureInfo } from "@/components/structure/structure-info"
import { useChurchForm } from "@/components/structure/church-form"
import { useMtaaForm } from "@/components/structure/mtaa-form"
import { ChurchesTable } from "@/components/structure/structure-tables"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-controls"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePagedList } from "@/hooks/use-paged-list"
import { useResource } from "@/hooks/use-resource"
import { churchService, mtaaService } from "@/lib/api/services"
import { formatNumber } from "@/lib/format"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"

/** Mtaa mmoja ndani ya jimbo: taarifa zake na makanisa yake tu. */
export default function MtaaDetailPage() {
  const params = useParams<{ jimboId: string; mtaaId: string }>()
  const jimboId = Number(params.jimboId)
  const mtaaId = Number(params.mtaaId) || null
  const { can } = useAuth()
  const { t } = useI18n()

  const mtaa = useResource(mtaaService, mtaaId)
  const [search, setSearch] = useState("")
  const query = useDebouncedValue(search)
  const churches = usePagedList(churchService, { mtaa: mtaaId ?? -1, search: query })

  const reloadAll = () => {
    mtaa.reload()
    churches.reload()
  }
  const mtaaForm = useMtaaForm(reloadAll)
  const churchForm = useChurchForm(reloadAll)

  if (mtaa.loading && !mtaa.data) return <LoadingState />
  // Mtaa usio wa jimbo hili haufunguliwi hapa: taarifa za majimbo hazichanganyiki.
  if (mtaa.notFound || !mtaa.data || mtaa.data.jimbo !== jimboId) {
    return <NotFoundCard message={t.mitaa.notFound} backHref={`/jimbo/${jimboId}`} backLabel={t.mitaa.backToJimbo} />
  }
  const data = mtaa.data

  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: t.jimbo.title, href: "/jimbo" },
          { label: data.jimbo_name, href: `/jimbo/${data.jimbo}` },
          { label: data.name },
        ]}
        title={data.name}
        subtitle={t.mitaa.inJimbo(data.jimbo_name)}
        action={
          <>
            {can("jimbo_admin") && (
              <Button variant="outline" onClick={() => mtaaForm.openEdit(data)}>
                <Pencil /> {t.common.edit}
              </Button>
            )}
            {can("mtaa_leader") && (
              <Button variant="gold" onClick={() => churchForm.openNew({ jimbo: data.jimbo, mtaa: data.id })}>
                <Plus /> {t.churches.add}
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <StatCard title={t.nav.churches} value={formatNumber(data.church_count)} icon={ChurchIcon} color="bg-gold-50 text-gold-700" />
        <StatCard title={t.fields.members} value={formatNumber(data.member_count)} icon={Users} color="bg-emerald-50 text-emerald-700" />
        <StructureInfo
          className="col-span-2"
          items={[
            { label: t.mitaa.leader, value: data.leader_name },
            { label: t.fields.phone, value: data.phone },
            { label: t.mitaa.area, value: data.location },
          ]}
        />
      </div>

      <FormError message={churches.error} />
      <ChurchesTable
        rows={churches.rows}
        loading={churches.loading}
        pagination={churches.pagination}
        showJimbo={false}
        showMtaa={false}
        onEdit={can("mtaa_leader") ? churchForm.openEdit : undefined}
        onDelete={can("mtaa_leader") ? churchForm.remove : undefined}
        toolbar={<SearchBox value={search} onChange={setSearch} placeholder={t.churches.search} />}
      />

      {mtaaForm.modal}
      {churchForm.modal}
    </>
  )
}
