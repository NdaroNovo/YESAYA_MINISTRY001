"use client"

import { cn } from "@/lib/cn"

export interface TabItem<K extends string> {
  key: K
  label: string
  count?: number
  icon?: React.ComponentType<{ className?: string }>
}

/** Tabs za mstari (underline); hali ya tab iliyochaguliwa inashikwa na ukurasa (mf. kwenye URL). */
export function Tabs<K extends string>({ items, value, onChange }: { items: TabItem<K>[]; value: K; onChange: (key: K) => void }) {
  return (
    <div role="tablist" className="scrollbar-thin flex gap-1 overflow-x-auto border-b">
      {items.map((item) => {
        const active = item.key === value
        return (
          <button
            key={item.key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={cn(
              "-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              active ? "border-gold text-navy" : "border-transparent text-muted-foreground hover:text-navy",
            )}
          >
            {item.icon && <item.icon className="h-4 w-4" />}
            {item.label}
            {item.count !== undefined && (
              <span className={cn("tabular rounded-full px-1.5 text-xs", active ? "bg-gold-100 text-gold-800" : "bg-muted")}>{item.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
