"use client"

import { useCallback, useEffect, useState } from "react"
import type { ResourceService } from "@/lib/api/resource-service"
import { languageState } from "@/i18n/language"
import { ApiError } from "@/lib/api/api-error"
import { errorMessage } from "@/lib/error-message"

/** Pakua rasilimali moja kwa kitambulisho chake (mf. Jimbo #3). `notFound` ni kweli ikiwa haipo au hairuhusiwi. */
export function useResource<T>(service: ResourceService<T>, id: number | null) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)

  const reload = useCallback(async () => {
    if (!id) {
      setNotFound(true)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      setData(await service.get(id))
      setNotFound(false)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setNotFound(true)
      else setError(errorMessage(e, languageState.messages.common.loadFailed))
    } finally {
      setLoading(false)
    }
  }, [service, id])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, loading, error, notFound, reload }
}
