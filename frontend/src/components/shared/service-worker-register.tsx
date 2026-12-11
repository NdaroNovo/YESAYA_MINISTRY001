"use client"

import { useEffect } from "react"

/** Inaandikisha service worker (inahitajika ili mfumo usakinishwe kama app na ufunguke bila mtandao). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Bila https (mf. anwani ya IP kwenye WiFi) kivinjari kinakataa; mfumo unaendelea kufanya kazi kawaida.
    })
  }, [])

  return null
}
