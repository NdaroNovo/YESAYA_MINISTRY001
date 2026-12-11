import { forwardRef } from "react"
import { cn } from "@/lib/cn"

const CONTROL_CLASSES =
  "flex w-full rounded-md border border-input bg-white px-2.5 text-base text-navy shadow-sm md:text-sm placeholder:text-muted-foreground/80 " +
  "transition-colors focus-visible:border-navy-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 " +
  "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70"

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(CONTROL_CLASSES, "h-9", className)} {...props} />,
)
Input.displayName = "Input"

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => <select ref={ref} className={cn(CONTROL_CLASSES, "h-9 pr-7", className)} {...props} />,
)
Select.displayName = "Select"

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(CONTROL_CLASSES, "min-h-[72px] py-2", className)} {...props} />
  ),
)
Textarea.displayName = "Textarea"

/** Lebo + kidhibiti cha fomu + maelezo ya ziada. */
export function Field({
  label,
  required,
  hint,
  className,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <label className={cn("block min-w-0 space-y-1", className)}>
      <span className="block text-[0.8125rem] font-medium text-navy-600">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}

/**
 * Sehemu ya fomu yenye kichwa (mf. "Mahali", "Mawasiliano"), ndani ya kadi laini.
 * Fomu ndefu zinagawanywa kwa sehemu zenye namba (`step`) ili mtumiaji afuate mpangilio: mahali kwanza, kisha taarifa.
 */
export function FormSection({
  title,
  description,
  step,
  columns = 2,
  children,
}: {
  title: string
  description?: string
  step?: number
  columns?: 1 | 2 | 3 | 4
  children: React.ReactNode
}) {
  const grid = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[columns]
  return (
    <fieldset className="relative min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
      <legend className="sr-only">{title}</legend>
      <div className="mb-3 flex items-start gap-2.5" aria-hidden>
        {step !== undefined && (
          <span className="tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-[0.6875rem] font-semibold text-white">
            {step}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-[0.8125rem] font-semibold leading-5 text-navy">{title}</p>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
      </div>
      <div className={cn("grid grid-cols-1 gap-3", grid)}>{children}</div>
    </fieldset>
  )
}

/** Kisanduku cha namba chenye vitufe vya − na + (idadi kama waliobatizwa). */
export function CountStepper({
  label,
  icon,
  value,
  onChange,
}: {
  label: string
  icon?: React.ReactNode
  value: string
  onChange: (value: string) => void
}) {
  const current = Math.max(0, Math.floor(Number(value) || 0))
  const step = (amount: number) => onChange(String(Math.max(0, current + amount)))
  const buttonClasses =
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-white text-lg leading-none text-navy-600 transition-colors hover:border-navy-300 hover:bg-navy-50 disabled:opacity-40"
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-navy-600 [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:text-gold-600">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" className={buttonClasses} onClick={() => step(-1)} disabled={current === 0} aria-label={`${label} −1`}>
          −
        </button>
        <input
          type="number"
          min={0}
          inputMode="numeric"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          className="tabular h-8 w-full min-w-0 rounded-md border-0 bg-transparent text-center text-lg font-semibold text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <button type="button" className={buttonClasses} onClick={() => step(1)} aria-label={`${label} +1`}>
          +
        </button>
      </div>
    </div>
  )
}

/** "1234567.5" -> "1,234,567.5" (kwa kuonyesha wakati wa kuandika; desimali zinabaki kama zilivyoandikwa). */
export function groupThousands(raw: string): string {
  const [whole, decimals] = raw.split(".")
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return decimals === undefined ? grouped : `${grouped}.${decimals}`
}

/** Maandishi yoyote -> namba safi ya kutuma API ("1,000,000.50" -> "1000000.50"); desimali 2 tu. */
export function cleanAmount(text: string): string {
  const [whole = "", ...rest] = text.replace(/[^\d.]/g, "").split(".")
  const digits = whole.replace(/^0+(?=\d)/, "")
  return rest.length ? `${digits || "0"}.${rest.join("").slice(0, 2)}` : digits
}

/**
 * Kisanduku cha kiasi cha pesa chenye kifupi cha sarafu mbele (mf. TSh).
 * Kinaweka koma za maelfu wakati wa kuandika (1,000,000) lakini `value`/`onValueChange` ni namba safi ("1000000").
 */
export function MoneyInput({
  currency,
  value,
  onValueChange,
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  currency: string
  value: string
  onValueChange: (value: string) => void
}) {
  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    // Hesabu tarakimu zilizo kabla ya kishale, ili kishale kibaki mahali pake baada ya koma kuongezwa/kuondolewa.
    const caret = input.selectionStart ?? input.value.length
    const digitsBefore = input.value.slice(0, caret).replace(/[^\d.]/g, "").length
    const raw = cleanAmount(input.value)
    onValueChange(raw)
    const display = groupThousands(raw)
    requestAnimationFrame(() => {
      let position = 0
      for (let seen = 0; position < display.length && seen < digitsBefore; position++) {
        if (/[\d.]/.test(display[position])) seen++
      }
      input.setSelectionRange(position, position)
    })
  }
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r px-2.5 text-xs font-semibold text-muted-foreground">
        {currency}
      </span>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={groupThousands(value)}
        onChange={onChange}
        className={cn(CONTROL_CLASSES, "tabular h-10 pl-14 text-base font-semibold md:text-base", className)}
        {...props}
      />
    </div>
  )
}

export function FormError({ message }: { message: string | null | undefined }) {
  if (!message) return null
  return (
    <div role="alert" className="whitespace-pre-line rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {message}
    </div>
  )
}

/** Swichi ya ndiyo/hapana (checkbox) yenye maelezo. */
export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  description?: string
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-md border bg-white px-3 py-2.5 hover:bg-muted/40">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 accent-navy" />
      <span>
        <span className="block text-sm font-medium text-navy">{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
    </label>
  )
}
