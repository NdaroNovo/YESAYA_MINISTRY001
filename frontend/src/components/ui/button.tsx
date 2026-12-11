import { forwardRef } from "react"
import { cn } from "@/lib/cn"

const VARIANTS = {
  gold: "bg-gold text-white shadow-sm hover:bg-gold-600",
  navy: "bg-navy text-white shadow-sm hover:bg-navy-700",
  outline: "border border-input bg-white text-navy-700 shadow-sm hover:bg-muted",
  ghost: "text-navy-600 hover:bg-muted",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-700",
  "danger-ghost": "text-red-600 hover:bg-red-50",
} as const

const SIZES = {
  default: "h-9 gap-2 px-3.5",
  sm: "h-8 gap-1.5 px-2.5 text-[0.8125rem]",
  lg: "h-10 gap-2 px-6",
  icon: "h-9 w-9",
  "icon-sm": "h-8 w-8",
} as const

export type ButtonVariant = keyof typeof VARIANTS
export type ButtonSize = keyof typeof SIZES

/** Class za kitufe; zinatumika pia kwa `<Link>` inayoonekana kama kitufe. */
export function buttonClasses(variant: ButtonVariant = "navy", size: ButtonSize = "default", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-1",
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0",
    VARIANTS[variant],
    SIZES[size],
    className,
  )
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant, size, className, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={buttonClasses(variant, size, className)} {...props} />
  ),
)
Button.displayName = "Button"
