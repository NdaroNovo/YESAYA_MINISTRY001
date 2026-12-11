"use client"

import { useCallback, useEffect, useState } from "react"
import { defaultPeriod, PERIOD_PRESETS, type PeriodValue } from "@/lib/period"

const STORAGE_KEY = "ym_period"
const EVENT = "ym-period-change"

function readStored(): PeriodValue | null {
  try {
    const raw = typeof window === "undefined" ? null : window.sessionStorage.getItem(STORAGE_KEY)
    const value = raw ? (JSON.parse(raw) as PeriodValue) : null
    return value && PERIOD_PRESETS.includes(value.preset) ? value : null
  } catch {
    return null
  }
}

/**
 * Kipindi kilichochaguliwa (siku/wiki/mwezi/mwaka/maalum). Kinashirikiwa na kurasa zote za kazi
 * (Dashboard, Uinjilisti, Matoleo, Ripoti) kwa muda wa kikao: ukibadilisha hapa, kurasa nyingine zinafuata.
 */
export function usePeriod(fallback: PeriodValue["preset"] = "month") {
  const [period, setPeriodState] = useState<PeriodValue>(() => readStored() ?? defaultPeriod(fallback))

  useEffect(() => {
    const sync = () => {
      const stored = readStored()
      if (stored) setPeriodState(stored)
    }
    window.addEventListener(EVENT, sync)
    return () => window.removeEventListener(EVENT, sync)
  }, [])

  const setPeriod = useCallback((next: PeriodValue) => {
    setPeriodState(next)
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // sessionStorage haipatikani: kipindi kinabaki kwenye ukurasa huu tu
    }
    window.dispatchEvent(new Event(EVENT))
  }, [])

  return [period, setPeriod] as const
}
