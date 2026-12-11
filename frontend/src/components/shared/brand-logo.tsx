import { cn } from "@/lib/cn"

/** Nembo ya "YM" (duara la dhahabu). */
export function BrandLogo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-full font-bold",
        inverted ? "bg-navy text-gold" : "bg-gold text-navy",
        className,
      )}
    >
      YM
    </div>
  )
}
