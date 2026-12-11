"use client"

import { Suspense, useState } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Church as ChurchIcon, MapPin, Pencil, Plus, Users } from "lucide-react"
import { LoadingState, PageHeader, SearchBox, StatCard } from "@/components/shared/page-parts"
import { NotFoundCard, StructureInfo } from "@/components/structure/structure-info"
import { useChurchForm } from "@/components/structure/church-form"
import { useJimboForm } from "@/components/structure/jimbo-form"
import { useMtaaForm } from "@/components/structure/mtaa-form"
import { ChurchesTable, MitaaTable } from "@/components/structure/structure-tables"
import { Button } from "@/components/ui/button"
import { FormError, Select } from "@/components/ui/form-controls"
import { Tabs } from "@/components/ui/tabs"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePagedList } from "@/hooks/use-paged-list"
import { useResource } from "@/hooks/use-resource"
import { useResourceList } from "@/hooks/use-resource-list"
import { churchService, jimboService, mtaaService } from "@/lib/api/services"
import { formatNumber } from "@/lib/format"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"

type Tab = "mitaa" | "churches"

export default function JimboDetailPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <JimboDetail />
    </Suspense>
  )
}

/** Jimbo moja: taarifa zake, Mitaa yake na Makanisa yake (yote ndani ya jimbo hili tu). */
function JimboDetail() {
  const params = useParams<{ jimboId: string }>()
  const jimboId = Number(params.jimboId) || null
  const router = useRouter()
  const searchParams = useSearchParams()
  const tab: Tab = searchParams.get("tab") === "churches" ? "churches" : "mitaa"
  const { can } = useAuth()
  const { t } = useI18n()

  const jimbo = useResource(jimboService, jimboId)
  const [search, setSearch] = useState("")
  const [mtaaFilter, setMtaaFilter] = useState("")
  const query = useDebouncedValue(search)

  const mitaa = usePagedList(mtaaService, { jimbo: jimboId ?? -1, search: tab === "mitaa" ? query : "" })
  const churches = usePagedList(churchService, { jimbo: jimboId ?? -1, mtaa: mtaaFilter, search: tab === "churches" ? query : "" })
  const { data: mitaaOptions } = useResourceList(mtaaService, { jimbo: jimboId ?? -1 }, { enabled: !!jimboId })

  const reloadAll = () => {
    jimbo.reload()
    mitaa.reload()
    churches.reload()
  }
  const jimboForm = useJimboForm(reloadAll)
  const mtaaForm = useMtaaForm(reloadAll)
  const churchForm = useChurchForm(reloadAll)

  const setTab = (next: Tab) => {
    setSearch("")
    router.replace(`/jimbo/${jimboId}${next === "churches" ? "?tab=churches" : ""}`)
  }

  if (jimbo.loading && !jimbo.data) return <LoadingState />
  if (jimbo.notFound || !jimbo.data) return <NotFoundCard message={t.jimbo.notFound} backHref="/jimbo" backLabel={t.jimbo.backToList} />
  const data = jimbo.data

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: t.jimbo.title, href: "/jimbo" }, { label: data.name }]}
        title={data.name}
        subtitle={[data.region, data.district].filter(Boolean).join(" · ") || undefined}
        action={
          <>
            {can("jimbo_admin") && (
              <Button variant="outline" onClick={() => jimboForm.openEdit(data)}>
                <Pencil /> {t.common.edit}
              </Button>
            )}
            {tab === "mitaa" && can("jimbo_admin") && (
              <Button variant="gold" onClick={() => mtaaForm.openNew(data.id)}>
                <Plus /> {t.mitaa.add}
              </Button>
            )}
            {tab === "churches" && can("mtaa_leader") && (
              <Button variant="gold" onClick={() => churchForm.openNew({ jimbo: data.id, mtaa: Number(mtaaFilter) || undefined })}>
                <Plus /> {t.churches.add}
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <StatCard title={t.nav.mitaa} value={formatNumber(data.mitaa_count)} icon={MapPin} />
        <StatCard title={t.nav.churches} value={formatNumber(data.church_count)} icon={ChurchIcon} color="bg-gold-50 text-gold-700" />
        <StatCard title={t.fields.members} value={formatNumber(data.member_count)} icon={Users} color="bg-emerald-50 text-emerald-700" />
        <StructureInfo
          items={[
            { label: t.fields.phone, value: data.phone },
            { label: t.fields.email, value: data.email },
          ]}
        />
      </div>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { key: "mitaa", label: t.nav.mitaa, icon: MapPin, count: data.mitaa_count },
          { key: "churches", label: t.nav.churches, icon: ChurchIcon, count: data.church_count },
        ]}
      />

      <FormError message={tab === "mitaa" ? mitaa.error : churches.error} />
      {tab === "mitaa" ? (
        <MitaaTable
          rows={mitaa.rows}
          loading={mitaa.loading}
          pagination={mitaa.pagination}
          showJimbo={false}
          onOpen={(m) => router.push(`/jimbo/${data.id}/mitaa/${m.id}`)}
          onEdit={can("jimbo_admin") ? mtaaForm.openEdit : undefined}
          onDelete={can("jimbo_admin") ? mtaaForm.remove : undefined}
          toolbar={<SearchBox value={search} onChange={setSearch} placeholder={t.mitaa.search} />}
        />
      ) : (
        <ChurchesTable
          rows={churches.rows}
          loading={churches.loading}
          pagination={churches.pagination}
          showJimbo={false}
          onEdit={can("mtaa_leader") ? churchForm.openEdit : undefined}
          onDelete={can("mtaa_leader") ? churchForm.remove : undefined}
          onOpen={(c) => router.push(`/jimbo/${data.id}/mitaa/${c.mtaa}`)}
          toolbar={
            <>
              <SearchBox value={search} onChange={setSearch} placeholder={t.churches.search} />
              <Select value={mtaaFilter} onChange={(e) => setMtaaFilter(e.target.value)} className="sm:w-56" aria-label={t.fields.mtaa}>
                <option value="">{t.common.allMitaa}</option>
                {mitaaOptions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            </>
          }
        />
      )}

      {jimboForm.modal}
      {mtaaForm.modal}
      {churchForm.modal}
    </>
  )
}
