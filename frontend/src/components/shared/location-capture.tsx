"use client"

import { MapPin, MapPinOff, RefreshCw } from "lucide-react"
import { useGeolocation } from "@/hooks/use-geolocation"
import { useI18n } from "@/providers/language-provider"

/** Kadi ya kuwasha/kuzima location na kuonyesha location ya sasa. */
export function LocationCapture() {
  const { enabled, coordinates, loading, error, capture, toggle } = useGeolocation()
  const { t } = useI18n()

  return (
    <div className="rounded-lg border bg-card p-4 text-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className={`h-4 w-4 ${enabled ? "text-green-600" : "text-muted-foreground"}`} />
          <span className="font-medium text-navy">{t.fields.location}</span>
        </div>
        <label className="flex cursor-pointer items-center gap-2">
          <span className="text-muted-foreground">{t.location.useLocation}</span>
          <input type="checkbox" checked={enabled} onChange={toggle} />
        </label>
      </div>

      <div className="mt-3 space-y-1">
        {!enabled ? (
          <p className="text-muted-foreground">{t.location.disabled}</p>
        ) : loading ? (
          <p className="flex items-center gap-2 text-muted-foreground">
            <RefreshCw className="h-3 w-3 animate-spin" /> {t.location.finding}
          </p>
        ) : error ? (
          <div className="flex items-start gap-2 text-red-500">
            <MapPinOff className="mt-0.5 h-4 w-4" />
            <div>
              <p>{error}</p>
              <button type="button" onClick={() => capture()} className="mt-1 text-xs text-navy underline">
                {t.location.retry}
              </button>
            </div>
          </div>
        ) : coordinates ? (
          <div className="text-green-700">
            <p>Latitude: {coordinates.latitude.toFixed(6)}</p>
            <p>Longitude: {coordinates.longitude.toFixed(6)}</p>
            {coordinates.accuracy && (
              <p className="text-muted-foreground">{t.location.accuracy(Math.round(coordinates.accuracy))}</p>
            )}
          </div>
        ) : (
          <p className="text-muted-foreground">{t.location.notFound}</p>
        )}
      </div>
    </div>
  )
}
