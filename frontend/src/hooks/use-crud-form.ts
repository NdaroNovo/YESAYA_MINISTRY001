"use client"

import { useCallback, useState } from "react"
import { toast } from "@/components/feedback/toaster"
import type { ResourceService } from "@/lib/api/resource-service"
import { languageState } from "@/i18n/language"
import { errorMessage } from "@/lib/error-message"

/**
 * Hali ya fomu ya kuongeza/kuhariri ndani ya Modal, pamoja na kuhifadhi na kufuta kupitia `service`.
 * `onSaved` inaitwa baada ya mabadiliko kufanikiwa (mf. kupakia orodha upya).
 */
export function useCrudForm<F extends Record<string, unknown>, T>(
  service: ResourceService<T>,
  emptyForm: F,
  onSaved: () => void,
) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<F>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setField = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }, [])

  const openNew = useCallback(
    (overrides?: Partial<F>) => {
      setForm({ ...emptyForm, ...overrides })
      setEditingId(null)
      setError(null)
      setOpen(true)
    },
    [emptyForm],
  )

  const openEdit = useCallback((id: number, values: F) => {
    setForm(values)
    setEditingId(id)
    setError(null)
    setOpen(true)
  }, [])

  const close = useCallback(() => setOpen(false), [])

  const save = useCallback(
    async (payload: Record<string, unknown>, successMessage = languageState.messages.common.saved) => {
      setSaving(true)
      setError(null)
      try {
        if (editingId) await service.update(editingId, payload)
        else await service.create(payload)
        setOpen(false)
        toast(successMessage)
        onSaved()
      } catch (e) {
        setError(errorMessage(e))
      } finally {
        setSaving(false)
      }
    },
    [editingId, service, onSaved],
  )

  const remove = useCallback(
    async (id: number, confirmText: string) => {
      if (!window.confirm(confirmText)) return
      try {
        await service.remove(id)
        toast(languageState.messages.common.deleted)
        onSaved()
      } catch (e) {
        toast(errorMessage(e), "error")
      }
    },
    [service, onSaved],
  )

  return { open, form, setField, editingId, saving, error, openNew, openEdit, close, save, remove }
}
