"use client"

import { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { EMPTY_LOCATION, type LocationValue } from "@/components/shared/location-cascade"
import type { RecordFilterValues } from "@/components/shared/record-filters"
import { usePagedList } from "@/hooks/use-paged-list"
import { churchService } from "@/lib/api/services"

/** Mahali pa kuanzia kwenye fomu mpya: vichujio vilivyochaguliwa (Jimbo/Mtaa/Kanisa). */
export function locationFromFilters(filters: RecordFilterValues): LocationValue {
  return { ...EMPTY_LOCATION, jimbo: filters.jimbo, mtaa: filters.mtaa, church: filters.church }
}

/** Mahali pa taarifa iliyopo (kwa kuihariri). */
export function locationOfRecord(record: { jimbo: number; mtaa: number; church: number }): LocationValue {
  return { ...EMPTY_LOCATION, jimbo: String(record.jimbo), mtaa: String(record.mtaa), church: String(record.church) }
}

/** Je, mtumiaji ana angalau kanisa moja analoweza kuliingizia taarifa? (ombi dogo la ukurasa 1, mstari 1) */
export function useHasChurches() {
  const { count, loading } = usePagedList(churchService, {}, 1)
  return { hasChurches: count > 0, loading }
}

/** Fungua fomu mpya moja kwa moja URL ikiwa na `?new=1` (kutoka vitufe vya Dashboard). */
export function useOpenFormFromQuery(enabled: boolean, open: () => void) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const requested = searchParams.get("new") === "1"

  useEffect(() => {
    if (requested && enabled) {
      open()
      router.replace(window.location.pathname)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requested, enabled])
}
