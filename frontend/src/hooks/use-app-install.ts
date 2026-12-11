"use client"

import { useCallback, useEffect, useState } from "react"

export type DeviceKind = "android" | "ios" | "desktop"

/** Tukio la kivinjari (Chrome/Edge) linaloruhusu kuonyesha dirisha la "Install". */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

function detectDevice(): DeviceKind {
  const agent = navigator.userAgent
  // iPadOS mpya inajitambulisha kama Mac yenye skrini ya kugusa.
  const isIpad = /Macintosh/.test(agent) && navigator.maxTouchPoints > 1
  if (/iPhone|iPad|iPod/.test(agent) || isIpad) return "ios"
  if (/Android/.test(agent)) return "android"
  return "desktop"
}

function isRunningAsApp(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return iosStandalone || window.matchMedia("(display-mode: standalone)").matches
}

/**
 * Kusakinisha mfumo kama app (PWA).
 * - Android / Windows / Mac / Linux (Chrome, Edge): `install()` inaonyesha dirisha la kivinjari.
 * - iPhone / iPad: Safari haina dirisha hilo; mtumiaji anatumia Share → "Add to Home Screen".
 */
export function useAppInstall() {
  const [device, setDevice] = useState<DeviceKind>("desktop")
  const [installed, setInstalled] = useState(false)
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    setDevice(detectDevice())
    setInstalled(isRunningAsApp())

    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
    }
    window.addEventListener("beforeinstallprompt", onPrompt)
    window.addEventListener("appinstalled", onInstalled)
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt)
      window.removeEventListener("appinstalled", onInstalled)
    }
  }, [])

  const install = useCallback(async () => {
    if (!promptEvent) return
    await promptEvent.prompt()
    const { outcome } = await promptEvent.userChoice
    if (outcome === "accepted") setInstalled(true)
    setPromptEvent(null)
  }, [promptEvent])

  return { device, installed, canInstall: promptEvent !== null && !installed, install }
}
