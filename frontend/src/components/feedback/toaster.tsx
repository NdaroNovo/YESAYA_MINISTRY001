"use client"

import { useEffect, useState } from "react"
import { AlertCircle, CheckCircle2 } from "lucide-react"

type ToastKind = "success" | "error"

interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

const TOAST_EVENT = "ym-toast"

/** Onyesha ujumbe mfupi juu ya skrini kutoka sehemu yoyote ya app. */
export function toast(message: string, kind: ToastKind = "success") {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, kind } }))
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => {
    const handler = (event: Event) => {
      const { message, kind } = (event as CustomEvent<{ message: string; kind: ToastKind }>).detail
      const id = Date.now() + Math.random()
      setItems((current) => [...current, { id, message, kind }])
      setTimeout(() => setItems((current) => current.filter((t) => t.id !== id)), 4000)
    }
    window.addEventListener(TOAST_EVENT, handler)
    return () => window.removeEventListener(TOAST_EVENT, handler)
  }, [])

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4 print:hidden">
      {items.map((item) => (
        <div
          key={item.id}
          className={`pointer-events-auto flex max-w-md items-start gap-2 whitespace-pre-line rounded-lg px-4 py-3 text-sm text-white shadow-lg ${
            item.kind === "success" ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {item.kind === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          {item.message}
        </div>
      ))}
    </div>
  )
}
