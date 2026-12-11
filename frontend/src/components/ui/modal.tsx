"use client"

import { useEffect } from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/cn"
import { useI18n } from "@/providers/language-provider"
import { Button } from "./button"

const SIZES = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" } as const

interface ModalProps {
  open: boolean
  title: string
  description?: string
  /** Ikoni ndogo pembeni ya kichwa (mf. <HandHeart />) */
  icon?: React.ReactNode
  onClose: () => void
  children: React.ReactNode
  size?: keyof typeof SIZES
  /** Kitambulisho cha `<form>` ndani ya modal; kikitolewa, vitufe vya Ghairi/Hifadhi vinaongezwa */
  formId?: string
  saving?: boolean
  saveDisabled?: boolean
  saveLabel?: string
}

export function Modal({ open, title, description, icon, onClose, children, size = "md", formId, saving, saveDisabled, saveLabel }: ModalProps) {
  const { t } = useI18n()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose()
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-navy-900/40 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn("relative flex max-h-[94vh] w-full flex-col rounded-t-xl bg-white shadow-2xl sm:rounded-xl", SIZES[size])}
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-3.5">
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold-50 text-gold-700 ring-1 ring-gold-200 [&_svg]:h-[18px] [&_svg]:w-[18px]">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-navy">{title}</h2>
              {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
            </div>
          </div>
          <button onClick={onClose} className="-mr-1 rounded-md p-1 text-muted-foreground hover:bg-muted" aria-label={t.common.close}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {formId && (
          <div className="flex justify-end gap-2 border-t bg-muted/30 px-5 py-3">
            <Button variant="outline" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button variant="navy" type="submit" form={formId} disabled={saving || saveDisabled}>
              {saving ? t.common.saving : saveLabel ?? t.common.save}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
