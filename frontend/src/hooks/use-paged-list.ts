"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { QueryParams } from "@/lib/api/api-client"
import type { ResourceService } from "@/lib/api/resource-service"
import { languageState } from "@/i18n/language"
import { errorMessage } from "@/lib/error-message"

export const PAGE_SIZES = [25, 50, 100] as const

export interface Pagination {
  page: number
  pageSize: number
  count: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

/**
 * Orodha yenye kurasa kutoka server: inapakua ukurasa mmoja tu kwa wakati (inafaa kwa data nyingi).
 * Vichujio (`params`) vikibadilika, inarudi ukurasa wa kwanza.
 */
export function usePagedList<T>(service: ResourceService<T>, params: QueryParams = {}, initialPageSize: number = PAGE_SIZES[0]) {
  const [rows, setRows] = useState<T[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const paramsKey = JSON.stringify(params)
  const requestId = useRef(0)

  useEffect(() => setPage(1), [paramsKey, pageSize])

  const reload = useCallback(async () => {
    const id = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const result = await service.page({ ...(JSON.parse(paramsKey) as QueryParams), page, page_size: pageSize })
      if (id !== requestId.current) return
      setRows(result.results)
      setCount(result.count)
    } catch (e) {
      if (id === requestId.current) setError(errorMessage(e, languageState.messages.common.loadFailed))
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [service, paramsKey, page, pageSize])

  useEffect(() => {
    reload()
  }, [reload])

  const pagination: Pagination = { page, pageSize, count, onPageChange: setPage, onPageSizeChange: setPageSize }
  return { rows, count, loading, error, reload, pagination }
}
