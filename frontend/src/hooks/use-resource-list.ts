"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { QueryParams } from "@/lib/api/api-client"
import type { ResourceService } from "@/lib/api/resource-service"
import { languageState } from "@/i18n/language"
import { errorMessage } from "@/lib/error-message"

/**
 * Pakua orodha nzima ya rasilimali (kwa orodha fupi kama za kuchagua kwenye fomu).
 * Inapakia upya vichujio (`params`) vinapobadilika; `enabled: false` inasimamisha upakuaji.
 */
export function useResourceList<T>(service: ResourceService<T>, params?: QueryParams, options: { enabled?: boolean } = {}) {
  const enabled = options.enabled ?? true
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState<string | null>(null)
  const paramsKey = JSON.stringify(params ?? {})
  const requestId = useRef(0)

  const reload = useCallback(async () => {
    const id = ++requestId.current
    if (!enabled) {
      setData([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const rows = await service.list(JSON.parse(paramsKey) as QueryParams)
      if (id === requestId.current) setData(rows)
    } catch (e) {
      if (id === requestId.current) setError(errorMessage(e, languageState.messages.common.loadFailed))
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [service, paramsKey, enabled])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, loading, error, reload }
}
