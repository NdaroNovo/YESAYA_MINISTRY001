export interface Coordinates {
  latitude: number
  longitude: number
  accuracy?: number
}

const ENABLED_KEY = "ym_use_location"
const COORDS_KEY = "ym_last_location"

/** Inakumbuka kama mtumiaji ameruhusu location, na location ya mwisho iliyopatikana. */
export class LocationStorage {
  private get store(): Storage | null {
    return typeof window === "undefined" ? null : window.localStorage
  }

  get enabled(): boolean {
    return this.store?.getItem(ENABLED_KEY) !== "false"
  }

  set enabled(value: boolean) {
    this.store?.setItem(ENABLED_KEY, String(value))
  }

  get lastCoordinates(): Coordinates | null {
    try {
      const raw = this.store?.getItem(COORDS_KEY)
      return raw ? (JSON.parse(raw) as Coordinates) : null
    } catch {
      return null
    }
  }

  set lastCoordinates(value: Coordinates | null) {
    if (value) this.store?.setItem(COORDS_KEY, JSON.stringify(value))
    else this.store?.removeItem(COORDS_KEY)
  }
}

export const locationStorage = new LocationStorage()
