"use client"

import { Select } from "@/components/ui/form-controls"
import { useResourceList } from "@/hooks/use-resource-list"
import { churchService, jimboService, mtaaService } from "@/lib/api/services"
import { MONTH_NUMBERS, YEARS, monthName } from "@/lib/format"
import { useI18n } from "@/providers/language-provider"

export interface RecordFilterValues {
  jimbo: string
  mtaa: string
  church: string
  year: string
  month: string
}

/**
 * Vichujio vya taarifa (Uinjilisti/Matoleo): Jimbo → Mtaa → Kanisa → Mwaka → Mwezi.
 * Kila ngazi inaonyesha tu vilivyo ndani ya ngazi iliyo juu yake; ngazi yenye chaguo moja tu inafichwa.
 */
export function RecordFilters({ value, onChange }: { value: RecordFilterValues; onChange: (next: RecordFilterValues) => void }) {
  const { t } = useI18n()
  const { data: jimbos } = useResourceList(jimboService)
  const { data: mitaa } = useResourceList(mtaaService, { jimbo: value.jimbo })
  const { data: churches } = useResourceList(churchService, { jimbo: value.jimbo, mtaa: value.mtaa })

  return (
    <>
      {jimbos.length > 1 && (
        <Select
          value={value.jimbo}
          onChange={(e) => onChange({ ...value, jimbo: e.target.value, mtaa: "", church: "" })}
          className="sm:w-48"
          aria-label={t.fields.jimbo}
        >
          <option value="">{t.mitaa.allJimbos}</option>
          {jimbos.map((j) => (
            <option key={j.id} value={j.id}>
              {j.name}
            </option>
          ))}
        </Select>
      )}
      {mitaa.length > 1 && (
        <Select value={value.mtaa} onChange={(e) => onChange({ ...value, mtaa: e.target.value, church: "" })} className="sm:w-44" aria-label={t.fields.mtaa}>
          <option value="">{t.common.allMitaa}</option>
          {mitaa.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      )}
      {churches.length > 1 && (
        <Select value={value.church} onChange={(e) => onChange({ ...value, church: e.target.value })} className="sm:w-48" aria-label={t.fields.church}>
          <option value="">{t.common.allChurches}</option>
          {churches.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      )}
      <Select value={value.year} onChange={(e) => onChange({ ...value, year: e.target.value })} className="sm:w-32" aria-label={t.fields.year}>
        <option value="">{t.common.allYears}</option>
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </Select>
      <MonthSelect value={value.month} onChange={(month) => onChange({ ...value, month })} emptyLabel={t.common.allMonths} className="sm:w-36" />
    </>
  )
}

export function MonthSelect({
  value,
  onChange,
  emptyLabel,
  className,
}: {
  value: string
  onChange: (month: string) => void
  emptyLabel?: string
  className?: string
}) {
  const { t } = useI18n() // chora upya lugha ikibadilika
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} className={className} aria-label={t.fields.month}>
      {emptyLabel && <option value="">{emptyLabel}</option>}
      {MONTH_NUMBERS.map((month) => (
        <option key={month} value={month}>
          {monthName(month)}
        </option>
      ))}
    </Select>
  )
}

export function YearSelect({ value, onChange }: { value: string; onChange: (year: string) => void }) {
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      {YEARS.map((y) => (
        <option key={y} value={y}>
          {y}
        </option>
      ))}
    </Select>
  )
}
