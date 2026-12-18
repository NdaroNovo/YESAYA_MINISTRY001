"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Compass, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/cn"
import { profileService } from "@/lib/api/services"
import type { Messages } from "@/i18n/sw"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"

type StepKey = keyof Messages["tour"]["steps"]

interface TourStep {
  key: StepKey
  /** Thamani ya `data-tour` ya kipengele kinachoelekezwa; bila target = kadi katikati ya skrini */
  target?: string
  placement?: "right" | "bottom"
}

/** Hatua zote kwa mpangilio; zile ambazo kipengele chake hakipo (mf. role haina ukurasa huo) zinarukwa. */
const STEPS: TourStep[] = [
  { key: "welcome" },
  { key: "jimbo", target: "nav:/jimbo", placement: "right" },
  { key: "mitaa", target: "nav:/mitaa", placement: "right" },
  { key: "churches", target: "nav:/churches", placement: "right" },
  { key: "users", target: "nav:/users", placement: "right" },
  { key: "evangelism", target: "nav:/evangelism", placement: "right" },
  { key: "offerings", target: "nav:/offerings", placement: "right" },
  { key: "reports", target: "nav:/reports", placement: "right" },
  { key: "settings", target: "nav:/settings", placement: "right" },
  { key: "period", target: "period", placement: "bottom" },
  { key: "language", target: "language", placement: "bottom" },
  { key: "userMenu", target: "user-menu", placement: "bottom" },
  { key: "done" },
]

const START_EVENT = "ym:start-tour"
const SESSION_DONE_KEY = "ym_tour_done"
const CARD_WIDTH = 320
const GAP = 14
const MOBILE_BREAKPOINT = 768

/** Anzisha mwongozo upya (mf. kutoka menyu ya wasifu). */
export function startOnboardingTour() {
  window.dispatchEvent(new Event(START_EVENT))
}

const findTarget = (target?: string) => (target ? document.querySelector<HTMLElement>(`[data-tour="${target}"]`) : null)

interface Layout {
  spot: DOMRect | null
  card: { top: number; left: number }
  arrow: { side: "left" | "top" | "bottom"; offset: number } | null
}

/**
 * Mwongozo wa hatua za kuanza: unaonyeshwa mara ya kwanza mtumiaji anapoingia (baada ya kubadilisha nenosiri).
 * Kila hatua inaangazia sehemu ya mfumo, ikiwa na mshale na ujumbe mfupi. Ukimalizika au ukirukwa,
 * server inakumbuka (`tour_completed`) hivyo hauonekani tena, hata kwenye kifaa kingine.
 */
export function OnboardingTour({ onSidebarChange }: { onSidebarChange: (open: boolean) => void }) {
  const { user, updateUser } = useAuth()
  const { t } = useI18n()
  const [steps, setSteps] = useState<TourStep[] | null>(null)
  const [index, setIndex] = useState(0)
  const [layout, setLayout] = useState<Layout | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const begin = useCallback(() => {
    // Hatua ambazo kipengele chake hakipo kwa mtumiaji huyu (role/ukurasa) zinarukwa.
    setSteps(STEPS.filter((step) => !step.target || findTarget(step.target)))
    setIndex(0)
  }, [])

  // Mara ya kwanza: subiri ukurasa upakie, kisha anza.
  useEffect(() => {
    if (!user || user.must_change_password || user.tour_completed) return
    if (sessionStorage.getItem(SESSION_DONE_KEY) === String(user.id)) return
    const timer = setTimeout(begin, 700)
    return () => clearTimeout(timer)
  }, [user, begin])

  useEffect(() => {
    window.addEventListener(START_EVENT, begin)
    return () => window.removeEventListener(START_EVENT, begin)
  }, [begin])

  const step = steps?.[index]

  const finish = useCallback(async () => {
    setSteps(null)
    onSidebarChange(false)
    if (!user || user.tour_completed) return
    sessionStorage.setItem(SESSION_DONE_KEY, String(user.id))
    try {
      updateUser(await profileService.completeTour())
    } catch {
      // Hata server isipopatikana sasa, mwongozo haurudi kwenye kikao hiki (sessionStorage).
    }
  }, [user, updateUser, onSidebarChange])

  // Pima mahali pa kipengele na weka kadi + mshale kando yake.
  const measure = useCallback(() => {
    if (!step) return
    const element = findTarget(step.target)
    const card = cardRef.current
    const cardHeight = card?.offsetHeight ?? 180
    const cardWidth = Math.min(CARD_WIDTH, window.innerWidth - 24)
    const rect = element?.getBoundingClientRect()
    const visible = rect && rect.width > 0 && rect.right > 0 && rect.left < window.innerWidth

    if (!rect || !visible) {
      setLayout({
        spot: null,
        card: { top: Math.max(12, (window.innerHeight - cardHeight) / 2), left: (window.innerWidth - cardWidth) / 2 },
        arrow: null,
      })
      return
    }

    const clampLeft = (value: number) => Math.min(Math.max(12, value), window.innerWidth - cardWidth - 12)
    const clampTop = (value: number) => Math.min(Math.max(12, value), window.innerHeight - cardHeight - 12)
    const roomRight = window.innerWidth - rect.right - GAP - 12 >= cardWidth

    if (step.placement === "right" && roomRight) {
      const top = clampTop(rect.top + rect.height / 2 - cardHeight / 2)
      setLayout({
        spot: rect,
        card: { top, left: rect.right + GAP },
        arrow: { side: "left", offset: rect.top + rect.height / 2 - top },
      })
      return
    }

    const below = window.innerHeight - rect.bottom - GAP >= cardHeight + 12
    const left = clampLeft(rect.left + rect.width / 2 - cardWidth / 2)
    const top = below ? rect.bottom + GAP : clampTop(rect.top - GAP - cardHeight)
    setLayout({
      spot: rect,
      card: { top, left },
      arrow: { side: below ? "top" : "bottom", offset: rect.left + rect.width / 2 - left },
    })
  }, [step])

  // Kwenye simu menyu ya pembeni imefichwa: ifungue kwa hatua zinazoielekeza.
  useEffect(() => {
    if (!step) return
    const inSidebar = !!step.target?.startsWith("nav:")
    if (window.innerWidth < MOBILE_BREAKPOINT) onSidebarChange(inSidebar)
    findTarget(step.target)?.scrollIntoView({ block: "nearest" })
    const timer = setTimeout(measure, inSidebar && window.innerWidth < MOBILE_BREAKPOINT ? 260 : 30)
    return () => clearTimeout(timer)
  }, [step, measure, onSidebarChange])

  useLayoutEffect(() => {
    if (step) measure()
  }, [step, measure, t])

  useEffect(() => {
    if (!step) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish()
      if (event.key === "ArrowRight") setIndex((i) => Math.min(i + 1, (steps?.length ?? 1) - 1))
      if (event.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0))
    }
    window.addEventListener("resize", measure)
    window.addEventListener("scroll", measure, true)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", measure, true)
      window.removeEventListener("keydown", onKey)
    }
  }, [step, steps, measure, finish])

  if (!steps || !step) return null

  const message = t.tour.steps[step.key]
  const isFirst = index === 0
  const isLast = index === steps.length - 1
  const spot = layout?.spot
  const pad = 6

  return createPortal(
    <div className="fixed inset-0 z-[80] print:hidden" role="dialog" aria-modal="true" aria-label={message.title}>
      {/* Giza la nyuma, lenye "dirisha" juu ya kipengele kinachoelekezwa */}
      {spot ? (
        <div
          className="pointer-events-none fixed rounded-lg ring-2 ring-gold-400 transition-all duration-200"
          style={{
            top: spot.top - pad,
            left: spot.left - pad,
            width: spot.width + pad * 2,
            height: spot.height + pad * 2,
            boxShadow: "0 0 0 9999px rgba(2, 6, 23, 0.62)",
          }}
        >
          <span className="absolute inset-0 animate-ping rounded-lg ring-2 ring-gold-300 [animation-duration:1.8s]" />
        </div>
      ) : (
        <div className="fixed inset-0 bg-navy-900/60" />
      )}
      {/* Inazuia kubonyeza ukurasa wakati wa mwongozo */}
      <div className="fixed inset-0" onClick={(event) => event.stopPropagation()} />

      <div
        ref={cardRef}
        className={cn("fixed rounded-xl bg-white p-4 shadow-2xl transition-[top,left] duration-200", !layout && "opacity-0")}
        style={{ top: layout?.card.top ?? 0, left: layout?.card.left ?? 0, width: Math.min(CARD_WIDTH, typeof window === "undefined" ? CARD_WIDTH : window.innerWidth - 24) }}
      >
        {layout?.arrow && <Arrow side={layout.arrow.side} offset={layout.arrow.offset} />}

        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-50 text-gold-700 ring-1 ring-gold-200">
              <Compass className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold text-navy">{message.title}</h2>
          </div>
          {!isLast && (
            <button onClick={finish} className="-mr-1 -mt-1 rounded-md p-1 text-muted-foreground hover:bg-muted" aria-label={t.tour.skip} title={t.tour.skip}>
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="text-[0.8125rem] leading-relaxed text-slate-600">{message.body}</p>

        <div className="mt-3 flex items-center gap-1">
          {steps.map((s, i) => (
            <span key={s.key} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-4 bg-navy" : "w-1.5 bg-slate-200")} />
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="tabular text-xs text-muted-foreground">{t.tour.stepOf(index + 1, steps.length)}</span>
          <div className="flex gap-1.5">
            {isFirst ? (
              <Button size="sm" variant="ghost" onClick={finish}>
                {t.tour.skip}
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setIndex(index - 1)}>
                {t.tour.back}
              </Button>
            )}
            <Button size="sm" variant="navy" onClick={() => (isLast ? finish() : setIndex(index + 1))}>
              {isLast ? t.tour.finish : isFirst ? t.tour.start : t.tour.next}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Mshale mdogo kwenye ukingo wa kadi unaoelekeza kipengele. */
function Arrow({ side, offset }: { side: "left" | "top" | "bottom"; offset: number }) {
  const position =
    side === "left"
      ? { left: -7, top: Math.max(14, offset) - 7 }
      : side === "top"
        ? { top: -7, left: Math.min(Math.max(14, offset), CARD_WIDTH - 14) - 7 }
        : { bottom: -7, left: Math.min(Math.max(14, offset), CARD_WIDTH - 14) - 7 }
  return <span className="absolute h-3.5 w-3.5 rotate-45 bg-white" style={position} />
}
