"use client"

import { MapPin } from "lucide-react"
import { useI18n } from "@/providers/language-provider"

/** Onyesha latitude/longitude kama link ya Google Maps. */
export function LocationDisplay({
  latitude,
  longitude,
}: {
  latitude: number | string | null | undefined
  longitude: number | string | null | undefined
}) {
  const { t } = useI18n()
  const lat = latitude != null ? Number(latitude) : NaN
  const lng = longitude != null ? Number(longitude) : NaN

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <MapPin className="h-3 w-3" /> {t.location.notShared}
      </span>
    )
  }

  return (
    <a
      href={`https://www.google.com/maps?q=${lat},${lng}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
    >
      <MapPin className="h-3 w-3" />
      {lat.toFixed(6)}, {lng.toFixed(6)}
    </a>
  )
}
