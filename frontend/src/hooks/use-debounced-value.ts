"use client"

import { useEffect, useState } from "react"

/** Thamani inayobadilika baada ya mtumiaji kuacha kuandika kwa `delay` ms (mf. kisanduku cha kutafuta). */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
