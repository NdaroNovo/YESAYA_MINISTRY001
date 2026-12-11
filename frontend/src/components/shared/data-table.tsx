"use client"

import { useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, ChevronRight as RowArrow, Inbox, Loader2 } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Select } from "@/components/ui/form-controls"
import { PAGE_SIZES, type Pagination } from "@/hooks/use-paged-list"
import { cn } from "@/lib/cn"
import { formatNumber } from "@/lib/format"
import { useI18n } from "@/providers/language-provider"

export interface Column<T> {
  header: string
  cell: (row: T) => React.ReactNode
  align?: "left" | "right" | "center"
  /** Ficha safu hii kwenye kadi za simu */
  hideOnMobile?: boolean
  /** Class za ziada za safu (mf. upana: "w-24") */
  className?: string
}

interface DataTableProps<T> {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string | number
  /** Kichwa cha kadi kwenye simu */
  mobileTitle: (row: T) => React.ReactNode
  actions?: (row: T) => React.ReactNode
  footer?: React.ReactNode
  /** Kubonyeza mstari (mf. kufungua Jimbo -> Mitaa yake) */
  onRowClick?: (row: T) => void
  loading?: boolean
  emptyMessage?: string
  /** Vichujio/vitufe juu ya jedwali, ndani ya kadi ileile */
  toolbar?: React.ReactNode
  /** Kurasa kutoka server (usePagedList). Bila hii, jedwali linagawa kurasa lenyewe. */
  pagination?: Pagination
  /** Idadi ya mistari kwa ukurasa wakati kurasa zinagawiwa na jedwali lenyewe */
  clientPageSize?: number
  /** Bila kadi yake (jedwali likiwa tayari ndani ya Card nyingine) */
  bare?: boolean
}

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" }

/** Jedwali la data nyingi: vichwa vinabaki juu, mistari midogo, kurasa; kwenye simu linakuwa kadi. */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  mobileTitle,
  actions,
  footer,
  onRowClick,
  loading,
  emptyMessage,
  toolbar,
  pagination,
  clientPageSize = 50,
  bare = false,
}: DataTableProps<T>) {
  const { t } = useI18n()
  const [clientPage, setClientPage] = useState(1)
  const [clientSize, setClientSize] = useState(clientPageSize)
  useEffect(() => setClientPage(1), [rows.length, clientSize])

  const local: Pagination | null = pagination
    ? null
    : { page: clientPage, pageSize: clientSize, count: rows.length, onPageChange: setClientPage, onPageSizeChange: setClientSize }
  const visibleRows = local ? rows.slice((local.page - 1) * local.pageSize, local.page * local.pageSize) : rows
  const pager = pagination ?? local!
  const showPager = pager.count > Math.min(...PAGE_SIZES)
  const empty = !loading && visibleRows.length === 0

  const stop = (event: React.MouseEvent) => event.stopPropagation()

  return (
    <Card className={cn("overflow-hidden", bare && "rounded-none border-0 shadow-none")}>
      {toolbar && <div className="flex flex-col gap-2 border-b bg-white p-2.5 sm:flex-row sm:flex-wrap sm:items-center">{toolbar}</div>}

      <div className="relative">
        {loading && (
          <div className="absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden bg-gold-100">
            <div className="h-full w-1/3 animate-slide bg-gold" />
          </div>
        )}

        {/* Skrini kubwa: jedwali */}
        <div className="scrollbar-thin hidden max-h-[calc(100vh-15rem)] min-h-[8rem] overflow-auto md:block">
          <table className="tabular w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.header}
                    className={cn(
                      "sticky top-0 z-10 whitespace-nowrap border-b bg-slate-50 px-3 py-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500",
                      ALIGN[column.align ?? "left"],
                      column.className,
                    )}
                  >
                    {column.header}
                  </th>
                ))}
                {(actions || onRowClick) && <th className="sticky top-0 z-10 w-px border-b bg-slate-50 px-3 py-2" />}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn("group transition-colors hover:bg-slate-50/80", onRowClick && "cursor-pointer")}
                >
                  {columns.map((column) => (
                    <td
                      key={column.header}
                      className={cn("border-b border-slate-100 px-3 py-2 text-navy-700", ALIGN[column.align ?? "left"], column.className)}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                  {(actions || onRowClick) && (
                    <td className="border-b border-slate-100 px-2 py-1 text-right" onClick={actions ? stop : undefined}>
                      <div className="flex items-center justify-end gap-0.5">
                        {actions?.(row)}
                        {onRowClick && <RowArrow className="h-4 w-4 text-slate-300 group-hover:text-gold-600" />}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            {footer && !empty && <tfoot className="sticky bottom-0 bg-slate-50 font-semibold text-navy">{footer}</tfoot>}
          </table>
          {empty && <EmptyRows message={emptyMessage ?? t.common.noResults} />}
        </div>

        {/* Simu: kadi */}
        <div className="divide-y md:hidden">
          {visibleRows.map((row) => (
            <div
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn("px-3 py-2.5", onRowClick && "cursor-pointer active:bg-muted")}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 font-semibold text-navy">{mobileTitle(row)}</div>
                <div className="flex shrink-0 items-center gap-0.5" onClick={actions ? stop : undefined}>
                  {actions?.(row)}
                  {onRowClick && <RowArrow className="h-4 w-4 text-slate-300" />}
                </div>
              </div>
              <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                {columns
                  .filter((column) => !column.hideOnMobile)
                  .map((column) => (
                    <div key={column.header} className="min-w-0">
                      <dt className="text-[0.6875rem] uppercase tracking-wide text-muted-foreground">{column.header}</dt>
                      <dd className="truncate">{column.cell(row)}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          ))}
          {empty && <EmptyRows message={emptyMessage ?? t.common.noResults} />}
          {loading && visibleRows.length === 0 && (
            <div className="flex justify-center py-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          )}
        </div>
      </div>

      {showPager && <TablePager pagination={pager} />}
    </Card>
  )
}

function EmptyRows({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
      <Inbox className="h-8 w-8 text-slate-300" />
      {message}
    </div>
  )
}

/** "1–25 kati ya 340" + ukubwa wa ukurasa + nyuma/mbele. */
export function TablePager({ pagination }: { pagination: Pagination }) {
  const { t } = useI18n()
  const { page, pageSize, count, onPageChange, onPageSizeChange } = pagination
  const pages = Math.max(1, Math.ceil(count / pageSize))
  const from = count === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(count, page * pageSize)

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-slate-50/60 px-3 py-2 text-xs text-muted-foreground">
      <span className="tabular">{t.common.range(formatNumber(from), formatNumber(to), formatNumber(count))}</span>
      <div className="flex items-center gap-2">
        <label className="hidden items-center gap-1.5 sm:flex">
          {t.common.perPage}
          <Select value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))} className="h-7 w-[4.5rem] text-xs">
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </Select>
        </label>
        <span className="tabular">{t.common.pageOf(page, pages)}</span>
        <div className="flex">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="rounded-l-md border bg-white p-1 hover:bg-muted disabled:opacity-40"
            aria-label={t.common.previous}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pages}
            className="-ml-px rounded-r-md border bg-white p-1 hover:bg-muted disabled:opacity-40"
            aria-label={t.common.next}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
