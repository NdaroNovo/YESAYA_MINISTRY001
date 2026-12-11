"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "@/components/feedback/toaster"
import type { ResourceService } from "@/lib/api/resource-service"
import { languageState } from "@/i18n/language"
import { errorMessage } from "@/lib/error-message"
import { formDrafts } from "@/lib/storage/form-draft-storage"

const AUTOSAVE_DELAY_MS = 400

/** Hali ya rasimu ya fomu iliyo wazi (inaonyeshwa juu ya fomu kwenye Modal). */
export interface DraftState {
  /** Muda rasimu ilipohifadhiwa (ms) */
  savedAt: number
  /** `true` kama rasimu ya zamani imerejeshwa wakati fomu inafunguliwa */
  restored: boolean
  discard: () => void
}

/**
 * Hali ya fomu ya kuongeza/kuhariri ndani ya Modal, pamoja na kuhifadhi na kufuta kupitia `service`.
 * Kila mabadiliko yanahifadhiwa kama rasimu kwenye kifaa: mtumiaji akifunga fomu au kutoka kwenye mfumo
 * na kurudi, anaikuta (kwa saa `appConfig.formDraftHours`). Rasimu inafutwa ikihifadhiwa au akiifuta mwenyewe.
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
  const [draftInfo, setDraftInfo] = useState<{ savedAt: number; restored: boolean } | null>(null)

  // Fomu ilivyokuwa ilipofunguliwa: rasimu inahifadhiwa tu kama kuna kilichobadilika.
  const initialRef = useRef<F>(emptyForm)
  const draftKeyRef = useRef("")
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // Rasimu iliyohifadhiwa mwisho: kufungua rasimu bila kuibadilisha hakuongezi muda wake wa kuishi.
  const lastSavedRef = useRef("")

  useEffect(() => formDrafts.clearAll(true), [])

  const draftKey = (id: number | null) => `${service.endpoint}${id ?? "new"}`

  const begin = useCallback(
    (id: number | null, values: F) => {
      const key = `${service.endpoint}${id ?? "new"}`
      const draft = formDrafts.load<Partial<F>>(key)
      initialRef.current = values
      draftKeyRef.current = key
      const next = draft ? { ...values, ...draft.data } : values
      lastSavedRef.current = draft ? JSON.stringify(next) : ""
      setForm(next)
      setDraftInfo(draft ? { savedAt: draft.savedAt, restored: true } : null)
      setEditingId(id)
      setError(null)
      setOpen(true)
    },
    [service.endpoint],
  )

  // Hifadhi rasimu kila fomu inapobadilika (baada ya kusita kidogo).
  useEffect(() => {
    if (!open) return
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      const json = JSON.stringify(form)
      if (json === lastSavedRef.current) return
      lastSavedRef.current = json
      if (json === JSON.stringify(initialRef.current)) {
        formDrafts.clear(draftKeyRef.current)
        setDraftInfo(null)
      } else {
        const savedAt = formDrafts.save(draftKeyRef.current, form)
        setDraftInfo((current) => ({ savedAt, restored: current?.restored ?? false }))
      }
    }, AUTOSAVE_DELAY_MS)
    return () => clearTimeout(timerRef.current)
  }, [form, open])

  const setField = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }, [])

  const openNew = useCallback((overrides?: Partial<F>) => begin(null, { ...emptyForm, ...overrides }), [begin, emptyForm])

  const openEdit = useCallback((id: number, values: F) => begin(id, values), [begin])

  const close = useCallback(() => setOpen(false), [])

  /** Futa rasimu na urudishe fomu ilivyokuwa ilipofunguliwa. */
  const discardDraft = useCallback(() => {
    clearTimeout(timerRef.current)
    formDrafts.clear(draftKeyRef.current)
    setForm(initialRef.current)
    setDraftInfo(null)
  }, [])

  const save = useCallback(
    async (payload: Record<string, unknown>, successMessage = languageState.messages.common.saved) => {
      setSaving(true)
      setError(null)
      try {
        if (editingId) await service.update(editingId, payload)
        else await service.create(payload)
        clearTimeout(timerRef.current)
        formDrafts.clear(draftKey(editingId))
        setDraftInfo(null)
        setOpen(false)
        toast(successMessage)
        onSaved()
      } catch (e) {
        setError(errorMessage(e))
      } finally {
        setSaving(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editingId, service, onSaved],
  )

  const remove = useCallback(
    async (id: number, confirmText: string) => {
      if (!window.confirm(confirmText)) return
      try {
        await service.remove(id)
        formDrafts.clear(draftKey(id))
        toast(languageState.messages.common.deleted)
        onSaved()
      } catch (e) {
        toast(errorMessage(e), "error")
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [service, onSaved],
  )

  const draft: DraftState | null = draftInfo && open ? { ...draftInfo, discard: discardDraft } : null

  return { open, form, setField, editingId, saving, error, openNew, openEdit, close, save, remove, draft }
}
