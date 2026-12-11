"use client"

import { useRef, useState } from "react"
import { ImageUp, RotateCcw, Trash2 } from "lucide-react"
import { BrandLogo } from "@/components/shared/brand-logo"
import { appConfig } from "@/lib/config"
import { Button } from "@/components/ui/button"
import { Field, Input, Select } from "@/components/ui/form-controls"
import { cn } from "@/lib/cn"
import { resizeLogoToDataUrl } from "@/lib/image-resize"
import { extractSignature } from "@/lib/signature-extract"
import { REPORT_COLORS, REPORT_FONTS, type ReportFont, type ReportPreferences, type SignaturePosition } from "@/lib/storage/report-preferences"
import { useI18n } from "@/providers/language-provider"

const POSITIONS: SignaturePosition[] = ["left", "center", "right"]

/** Paneli ya kubadilisha mwonekano wa ripoti: kichwa, font, rangi na sahihi. Haichapishwi. */
export function ReportCustomizer({
  heading,
  defaultHeading,
  onHeadingChange,
  preferences,
  onChange,
  notice,
}: {
  heading: string
  defaultHeading: string
  onHeadingChange: (value: string) => void
  preferences: ReportPreferences
  onChange: (next: Partial<ReportPreferences>) => void
  notice?: string | null
}) {
  const { t } = useI18n()
  const r = t.reports
  const fileRef = useRef<HTMLInputElement>(null)
  const logoRef = useRef<HTMLInputElement>(null)
  const [logoError, setLogoError] = useState<string | null>(null)

  const onLogo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    setLogoError(null)
    try {
      onChange({ logo: await resizeLogoToDataUrl(file) })
    } catch {
      setLogoError(r.logoFailed)
    }
  }
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    setProcessing(true)
    setError(null)
    try {
      onChange({ signature: await extractSignature(file) })
    } catch {
      setError(r.signatureFailed)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <section className="rounded-lg border bg-white p-4 shadow-sm print:hidden">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-navy">{r.customize}</h2>
        <p className="text-xs text-muted-foreground">{r.customizeHint}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-3">
          <Field label={r.orgName}>
            <Input value={preferences.orgName} placeholder={appConfig.name} onChange={(e) => onChange({ orgName: e.target.value })} />
          </Field>

          <Field label={r.heading}>
            <div className="flex gap-2">
              <Input value={heading} onChange={(e) => onHeadingChange(e.target.value)} />
              <Button
                variant="outline"
                size="icon"
                onClick={() => onHeadingChange(defaultHeading)}
                disabled={heading === defaultHeading}
                title={r.resetHeading}
                aria-label={r.resetHeading}
              >
                <RotateCcw />
              </Button>
            </div>
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={r.font}>
              <Select value={preferences.font} onChange={(e) => onChange({ font: e.target.value as ReportFont })}>
                {(Object.keys(REPORT_FONTS) as ReportFont[]).map((font) => (
                  <option key={font} value={font} style={{ fontFamily: REPORT_FONTS[font] }}>
                    {r.fonts[font]}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="space-y-1">
              <span className="block text-[0.8125rem] font-medium text-navy-600">{r.color}</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {REPORT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => onChange({ color })}
                    aria-label={color}
                    className={cn(
                      "h-7 w-7 rounded-full border-2 border-white shadow ring-1 ring-slate-200 transition-transform hover:scale-110",
                      preferences.color === color && "ring-2 ring-offset-1 ring-navy-400",
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <label
                  className="relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-slate-300 text-xs text-muted-foreground"
                  title={r.customColor}
                  style={(REPORT_COLORS as readonly string[]).includes(preferences.color) ? undefined : { backgroundColor: preferences.color, borderStyle: "solid" }}
                >
                  +
                  <input
                    type="color"
                    value={preferences.color}
                    onChange={(e) => onChange({ color: e.target.value })}
                    className="absolute inset-0 cursor-pointer opacity-0"
                    aria-label={r.customColor}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={r.signerName}>
              <Input value={preferences.signerName} onChange={(e) => onChange({ signerName: e.target.value })} />
            </Field>
            <Field label={r.signerTitle}>
              <Input value={preferences.signerTitle} onChange={(e) => onChange({ signerTitle: e.target.value })} />
            </Field>
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <span className="block text-[0.8125rem] font-medium text-navy-600">{r.logo}</span>
            <div className="flex items-center gap-3 rounded-md border border-dashed p-2">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-slate-50">
                {preferences.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preferences.logo} alt={r.logo} className="max-h-14 max-w-14 object-contain" />
                ) : (
                  <BrandLogo className="h-12 w-12" />
                )}
              </div>
              <div className="flex flex-1 flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => logoRef.current?.click()}>
                  <ImageUp /> {preferences.logo ? r.changeLogo : r.uploadLogo}
                </Button>
                {preferences.logo && (
                  <Button size="sm" variant="ghost" onClick={() => onChange({ logo: null })}>
                    <RotateCcw /> {r.defaultLogo}
                  </Button>
                )}
              </div>
              <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={onLogo} />
            </div>
            <p className="text-xs text-muted-foreground">{r.logoHint}</p>
            {logoError && <p className="text-xs text-red-600">{logoError}</p>}
          </div>

          <div className="space-y-1">
            <span className="block text-[0.8125rem] font-medium text-navy-600">{r.signature}</span>
            <div className="flex items-center gap-3 rounded-md border border-dashed bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:16px_16px] p-2">
              <div className="flex h-16 flex-1 items-center justify-center">
                {preferences.signature ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preferences.signature} alt={r.signature} className="max-h-16 max-w-full object-contain" />
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                <Button size="sm" variant="navy" onClick={() => fileRef.current?.click()} disabled={processing}>
                  <ImageUp /> {processing ? r.processingSignature : preferences.signature ? r.changeSignature : r.uploadSignature}
                </Button>
                {preferences.signature && (
                  <Button size="sm" variant="danger-ghost" onClick={() => onChange({ signature: null })}>
                    <Trash2 /> {r.removeSignature}
                  </Button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
            </div>
            <p className="text-xs text-muted-foreground">{r.signatureHint}</p>
            {error && <p className="text-xs text-red-600">{error}</p>}
            {notice && <p className="text-xs text-amber-700">{notice}</p>}
          </div>

          <div className="space-y-1">
            <span className="block text-[0.8125rem] font-medium text-navy-600">{r.position}</span>
            <div className="inline-flex rounded-md border bg-slate-50 p-0.5">
              {POSITIONS.map((position) => (
                <button
                  key={position}
                  type="button"
                  onClick={() => onChange({ signaturePosition: position })}
                  className={cn(
                    "rounded px-3 py-1 text-sm transition-colors",
                    preferences.signaturePosition === position ? "bg-white font-medium text-navy shadow-sm" : "text-muted-foreground hover:text-navy",
                  )}
                >
                  {r.positions[position]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
