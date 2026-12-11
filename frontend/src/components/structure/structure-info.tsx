import Link from "next/link"
import { SearchX } from "lucide-react"
import { InfoItem } from "@/components/shared/page-parts"
import { buttonClasses } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/cn"

/** Kadi ndogo ya taarifa (mf. simu na barua pepe ya jimbo) kando ya takwimu. */
export function StructureInfo({ items, className }: { items: { label: string; value?: string }[]; className?: string }) {
  return (
    <Card className={cn("grid grid-cols-2 gap-x-4 gap-y-1 px-3.5 py-2.5 sm:grid-cols-3", className)}>
      {items.map((item) => (
        <InfoItem key={item.label} label={item.label} value={item.value} />
      ))}
    </Card>
  )
}

/** Kitu hakipo au mtumiaji hana ruhusa ya kukiona (server inarudisha 404 kwa vyote viwili). */
export function NotFoundCard({ message, backHref, backLabel }: { message: string; backHref: string; backLabel: string }) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <SearchX className="h-9 w-9 text-slate-300" />
      <p className="text-sm text-muted-foreground">{message}</p>
      <Link href={backHref} className={buttonClasses("outline", "sm")}>
        {backLabel}
      </Link>
    </Card>
  )
}
