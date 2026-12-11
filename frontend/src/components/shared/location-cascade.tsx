"use client"

import { useEffect, useMemo } from "react"
import { Field, Select } from "@/components/ui/form-controls"
import { useResourceList } from "@/hooks/use-resource-list"
import { churchService, jimboService, mtaaService } from "@/lib/api/services"
import { useI18n } from "@/providers/language-provider"
import type { Jimbo } from "@/types/api"

export type LocationLevel = "region" | "district" | "jimbo" | "mtaa" | "church"

export interface LocationValue {
  region: string
  district: string
  jimbo: string
  mtaa: string
  church: string
}

export const EMPTY_LOCATION: LocationValue = { region: "", district: "", jimbo: "", mtaa: "", church: "" }

const ORDER: LocationLevel[] = ["region", "district", "jimbo", "mtaa", "church"]

/** Mkoa na wilaya zinazotumika kwenye majimbo (bila kurudia, kwa mpangilio wa alfabeti). */
export function locationOptions(jimbos: Jimbo[], region = "") {
  const unique = (values: string[]) => Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b))
  return {
    regions: unique(jimbos.map((j) => j.region)),
    districts: unique(jimbos.filter((j) => !region || j.region === region).map((j) => j.district)),
  }
}

/**
 * Chagua mahali kwa mpangilio: Mkoa → Wilaya → Jimbo → Mtaa → Kanisa.
 * Kila ngazi inachuja inayofuata, hivyo taarifa za jimbo moja hazichanganyiki na nyingine.
 * Ngazi yenye chaguo moja tu inachaguliwa yenyewe (mf. kiongozi wa kanisa moja).
 */
export function LocationCascade({
  levels,
  value,
  onChange,
  required = [],
  disabled = [],
}: {
  levels: LocationLevel[]
  value: LocationValue
  onChange: (next: LocationValue) => void
  required?: LocationLevel[]
  disabled?: LocationLevel[]
}) {
  const { t } = useI18n()
  const uses = (level: LocationLevel) => levels.includes(level)
  const { data: jimbos } = useResourceList(jimboService)
  const { data: mitaa } = useResourceList(mtaaService, { jimbo: value.jimbo }, { enabled: uses("mtaa") && !!value.jimbo })
  const { data: churches } = useResourceList(churchService, { mtaa: value.mtaa }, { enabled: uses("church") && !!value.mtaa })

  const { regions, districts } = useMemo(() => locationOptions(jimbos, value.region), [jimbos, value.region])
  const jimboOptions = jimbos.filter(
    (j) => (!value.region || j.region === value.region) && (!value.district || j.district === value.district),
  )

  /** Badilisha ngazi moja na kufuta zilizo chini yake. */
  const set = (level: LocationLevel, next: string) => {
    const index = ORDER.indexOf(level)
    const cleared = Object.fromEntries(ORDER.slice(index + 1).map((l) => [l, ""])) as Partial<LocationValue>
    onChange({ ...value, ...cleared, [level]: next })
  }

  // Ukihariri: jaza mkoa na wilaya kutoka kwenye jimbo lililochaguliwa.
  useEffect(() => {
    if (!value.jimbo || value.region || value.district) return
    const jimbo = jimbos.find((j) => String(j.id) === value.jimbo)
    if (jimbo && (jimbo.region || jimbo.district)) onChange({ ...value, region: jimbo.region, district: jimbo.district })
  }, [jimbos, value, onChange])

  // Chaguo moja tu -> lichague lenyewe.
  useEffect(() => {
    if (uses("jimbo") && !value.jimbo && jimboOptions.length === 1) set("jimbo", String(jimboOptions[0].id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jimboOptions.length, value.jimbo])
  useEffect(() => {
    if (uses("mtaa") && value.jimbo && !value.mtaa && mitaa.length === 1) set("mtaa", String(mitaa[0].id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mitaa, value.jimbo, value.mtaa])
  useEffect(() => {
    if (uses("church") && value.mtaa && !value.church && churches.length === 1) set("church", String(churches[0].id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [churches, value.mtaa, value.church])

  const isRequired = (level: LocationLevel) => required.includes(level)
  const isDisabled = (level: LocationLevel) => disabled.includes(level)

  return (
    <>
      {uses("region") && (
        <Field label={t.fields.region} required={isRequired("region")}>
          <Select value={value.region} onChange={(e) => set("region", e.target.value)} disabled={isDisabled("region")} required={isRequired("region")}>
            <option value="">{t.common.allRegions}</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {uses("district") && (
        <Field label={t.fields.district} required={isRequired("district")}>
          <Select value={value.district} onChange={(e) => set("district", e.target.value)} disabled={isDisabled("district")} required={isRequired("district")}>
            <option value="">{t.common.allDistricts}</option>
            {districts.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {uses("jimbo") && (
        <Field label={t.fields.jimbo} required={isRequired("jimbo")}>
          <Select value={value.jimbo} onChange={(e) => set("jimbo", e.target.value)} disabled={isDisabled("jimbo")} required={isRequired("jimbo")}>
            <option value="">{t.common.chooseJimbo}</option>
            {jimboOptions.map((j) => (
              <option key={j.id} value={j.id}>
                {j.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {uses("mtaa") && (
        <Field label={t.fields.mtaa} required={isRequired("mtaa")}>
          <Select
            value={value.mtaa}
            onChange={(e) => set("mtaa", e.target.value)}
            disabled={isDisabled("mtaa") || !value.jimbo}
            required={isRequired("mtaa")}
          >
            <option value="">{value.jimbo ? t.common.chooseMtaa : t.common.chooseJimboFirst}</option>
            {mitaa.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {uses("church") && (
        <Field label={t.fields.church} required={isRequired("church")}>
          <Select
            value={value.church}
            onChange={(e) => set("church", e.target.value)}
            disabled={isDisabled("church") || !value.mtaa}
            required={isRequired("church")}
          >
            <option value="">{value.mtaa ? t.common.chooseChurch : t.common.chooseMtaaFirst}</option>
            {churches.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
    </>
  )
}
