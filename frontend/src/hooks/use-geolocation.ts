"use client"

import { useCallback, useEffect, useState } from "react"
import { languageState } from "@/i18n/language"
import { locationStorage, type Coordinates } from "@/lib/storage/location-storage"

interface GeolocationState {
  enabled: boolean
  coordinates: Coordinates | null
  loading: boolean
  error: string | null
}

/** Location ya kivinjari (GPS) — hiari; mtumiaji anaweza kuizima kwenye Wasifu. */
export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({ enabled: true, coordinates: null, loading: false, error: null })

  const capture = useCallback((): Promise<Coordinates | null> => {
    return new Promise((resolve) => {
      if (!locationStorage.enabled || !navigator.geolocation) {
        resolve(null)
        return
      }
      setState((s) => ({ ...s, loading: true, error: null }))
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const coordinates = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy }
          locationStorage.lastCoordinates = coordinates
          setState((s) => ({ ...s, coordinates, loading: false }))
          resolve(coordinates)
        },
        (err) => {
          setState((s) => ({ ...s, loading: false, error: err.message || languageState.messages.location.failed }))
          resolve(null)
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
      )
    })
  }, [])

  const toggle = useCallback(() => {
    const enabled = !locationStorage.enabled
    locationStorage.enabled = enabled
    if (!enabled) locationStorage.lastCoordinates = null
    setState((s) => ({ ...s, enabled, coordinates: enabled ? s.coordinates : null, error: null }))
    if (enabled) capture()
  }, [capture])

  useEffect(() => {
    const enabled = locationStorage.enabled
    setState((s) => ({ ...s, enabled, coordinates: locationStorage.lastCoordinates }))
    if (enabled) capture()
  }, [capture])

  return { ...state, capture, toggle }
}

/** Location kwa ajili ya kuhifadhi pamoja na taarifa (latitude/longitude zenye desimali 6). */
export function locationPayload(coordinates: Coordinates | null) {
  if (!coordinates) return {}
  return {
    latitude: Number(coordinates.latitude.toFixed(6)),
    longitude: Number(coordinates.longitude.toFixed(6)),
  }
}
