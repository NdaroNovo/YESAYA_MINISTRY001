"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { SearchBox } from "@/components/shared/page-parts"
import { Select } from "@/components/ui/form-controls"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useResourceList } from "@/hooks/use-resource-list"
import { churchService, jimboService, mtaaService } from "@/lib/api/services"
import { useI18n } from "@/providers/language-provider"
import type { AssignedChurch } from "@/types/api"

/**
 * Chagua kanisa moja au zaidi (ruhusa ya Kiongozi wa Kanisa).
 * Orodha inachujwa kwa Jimbo → Mtaa → jina, ili kupata kanisa sahihi hata yakiwa mengi.
 */
export function ChurchPicker({ value, onChange }: { value: AssignedChurch[]; onChange: (next: AssignedChurch[]) => void }) {
  const { t } = useI18n()
  const [jimbo, setJimbo] = useState("")
  const [mtaa, setMtaa] = useState("")
  const [search, setSearch] = useState("")
  const query = useDebouncedValue(search)
  const { data: jimbos } = useResourceList(jimboService)
  const { data: mitaa } = useResourceList(mtaaService, { jimbo }, { enabled: !!jimbo })
  const { data: churches, loading } = useResourceList(churchService, { jimbo, mtaa, search: query })
  const selected = new Set(value.map((c) => c.id))

  const toggle = (church: AssignedChurch) =>
    onChange(selected.has(church.id) ? value.filter((c) => c.id !== church.id) : [...value, church])

  return (
    <div className="space-y-2 sm:col-span-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((church) => (
            <span key={church.id} className="inline-flex items-center gap-1 rounded-full bg-navy-50 py-0.5 pl-2.5 pr-1 text-xs text-navy-700 ring-1 ring-navy-100">
              {church.name}
              <span className="text-muted-foreground">· {church.mtaa_name}</span>
              <button type="button" onClick={() => toggle(church)} className="rounded-full p-0.5 hover:bg-navy-100" aria-label={t.common.delete}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-md border">
        <div className="grid grid-cols-1 gap-2 border-b bg-slate-50 p-2 sm:grid-cols-3">
          <Select value={jimbo} onChange={(e) => { setJimbo(e.target.value); setMtaa("") }} aria-label={t.fields.jimbo}>
            <option value="">{t.mitaa.allJimbos}</option>
            {jimbos.map((j) => (
              <option key={j.id} value={j.id}>
                {j.name}
              </option>
            ))}
          </Select>
          <Select value={mtaa} onChange={(e) => setMtaa(e.target.value)} disabled={!jimbo} aria-label={t.fields.mtaa}>
            <option value="">{jimbo ? t.common.allMitaa : t.common.chooseJimboFirst}</option>
            {mitaa.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
          <SearchBox value={search} onChange={setSearch} placeholder={t.churches.search} className="sm:w-auto" />
        </div>
        <ul className="scrollbar-thin max-h-56 divide-y overflow-y-auto">
          {churches.map((church) => (
            <li key={church.id}>
              <label className="flex cursor-pointer items-center gap-2.5 px-3 py-1.5 text-sm hover:bg-muted/50">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-navy"
                  checked={selected.has(church.id)}
                  onChange={() => toggle({ id: church.id, name: church.name, mtaa_name: church.mtaa_name })}
                />
                <span className="min-w-0 flex-1 truncate font-medium text-navy">{church.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {church.jimbo_name} · {church.mtaa_name}
                </span>
              </label>
            </li>
          ))}
          {!loading && churches.length === 0 && <li className="px-3 py-4 text-center text-xs text-muted-foreground">{t.churches.empty}</li>}
        </ul>
      </div>
      <p className="text-xs text-muted-foreground">{t.users.churchesSelected(value.length)}</p>
    </div>
  )
}
