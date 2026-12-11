"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"
import { locationOptions } from "@/components/shared/location-cascade"
import { PageHeader, SearchBox } from "@/components/shared/page-parts"
import { useJimboForm } from "@/components/structure/jimbo-form"
import { JimboTable } from "@/components/structure/structure-tables"
import { Button } from "@/components/ui/button"
import { FormError, Select } from "@/components/ui/form-controls"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePagedList } from "@/hooks/use-paged-list"
import { useResourceList } from "@/hooks/use-resource-list"
import { jimboService } from "@/lib/api/services"
import { formatNumber } from "@/lib/format"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"

/** Orodha ya Majimbo: Mkoa → Wilaya → Jimbo. Kubonyeza jimbo kunafungua mitaa na makanisa yake. */
export default function JimboListPage() {
  const router = useRouter()
  const { can } = useAuth()
  const { t } = useI18n()
  const [search, setSearch] = useState("")
  const [region, setRegion] = useState("")
  const [district, setDistrict] = useState("")
  const query = useDebouncedValue(search)

  const list = usePagedList(jimboService, { search: query, region, district })
  const { data: allJimbos, reload: reloadOptions } = useResourceList(jimboService)
  const { regions, districts } = useMemo(() => locationOptions(allJimbos, region), [allJimbos, region])
  const reload = () => {
    list.reload()
    reloadOptions()
  }
  const form = useJimboForm(reload)
  const isSuperAdmin = can("super_admin")

  return (
    <>
      <PageHeader
        title={t.jimbo.title}
        subtitle={t.jimbo.subtitle(formatNumber(list.count))}
        action={
          isSuperAdmin && (
            <Button variant="gold" onClick={form.openNew}>
              <Plus /> {t.jimbo.add}
            </Button>
          )
        }
      />
      <FormError message={list.error} />
      <JimboTable
        rows={list.rows}
        loading={list.loading}
        pagination={list.pagination}
        onOpen={(jimbo) => router.push(`/jimbo/${jimbo.id}`)}
        onEdit={can("jimbo_admin") ? form.openEdit : undefined}
        onDelete={isSuperAdmin ? form.remove : undefined}
        toolbar={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder={t.jimbo.search} />
            <Select
              value={region}
              onChange={(e) => {
                setRegion(e.target.value)
                setDistrict("")
              }}
              className="sm:w-48"
              aria-label={t.fields.region}
            >
              <option value="">{t.common.allRegions}</option>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
            <Select value={district} onChange={(e) => setDistrict(e.target.value)} className="sm:w-48" aria-label={t.fields.district}>
              <option value="">{t.common.allDistricts}</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </>
        }
      />
      {form.modal}
    </>
  )
}
