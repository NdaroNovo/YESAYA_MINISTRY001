"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"
import { PageHeader, SearchBox } from "@/components/shared/page-parts"
import { useMtaaForm } from "@/components/structure/mtaa-form"
import { MitaaTable } from "@/components/structure/structure-tables"
import { Button } from "@/components/ui/button"
import { FormError, Select } from "@/components/ui/form-controls"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePagedList } from "@/hooks/use-paged-list"
import { useResourceList } from "@/hooks/use-resource-list"
import { jimboService, mtaaService } from "@/lib/api/services"
import { formatNumber } from "@/lib/format"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"

/** Mitaa yote ya eneo la mtumiaji; kubonyeza mtaa kunafungua makanisa yake ndani ya jimbo lake. */
export default function MitaaPage() {
  const router = useRouter()
  const { can } = useAuth()
  const { t } = useI18n()
  const canEdit = can("jimbo_admin")
  const [search, setSearch] = useState("")
  const [jimbo, setJimbo] = useState("")
  const query = useDebouncedValue(search)
  const { data: jimbos } = useResourceList(jimboService)
  const list = usePagedList(mtaaService, { jimbo, search: query })
  const form = useMtaaForm(list.reload)

  return (
    <>
      <PageHeader
        title={t.mitaa.title}
        subtitle={t.mitaa.subtitle(formatNumber(list.count))}
        action={
          canEdit && (
            <Button variant="gold" onClick={() => form.openNew(Number(jimbo) || undefined)} disabled={jimbos.length === 0}>
              <Plus /> {t.mitaa.add}
            </Button>
          )
        }
      />
      <FormError message={list.error} />
      <MitaaTable
        rows={list.rows}
        loading={list.loading}
        pagination={list.pagination}
        showJimbo={jimbos.length !== 1}
        onOpen={(m) => router.push(`/jimbo/${m.jimbo}/mitaa/${m.id}`)}
        onEdit={canEdit ? form.openEdit : undefined}
        onDelete={canEdit ? form.remove : undefined}
        toolbar={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder={t.mitaa.search} />
            {jimbos.length > 1 && (
              <Select value={jimbo} onChange={(e) => setJimbo(e.target.value)} className="sm:w-56" aria-label={t.fields.jimbo}>
                <option value="">{t.mitaa.allJimbos}</option>
                {jimbos.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name}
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
