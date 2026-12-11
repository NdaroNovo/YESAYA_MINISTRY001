"use client"

import { DataTable } from "@/components/shared/data-table"
import { RowActions } from "@/components/shared/page-parts"
import type { Pagination } from "@/hooks/use-paged-list"
import { formatNumber } from "@/lib/format"
import { useI18n } from "@/providers/language-provider"
import type { Church, Jimbo, Mtaa } from "@/types/api"

interface TableProps<T> {
  rows: T[]
  loading?: boolean
  pagination?: Pagination
  toolbar?: React.ReactNode
  onOpen?: (row: T) => void
  onEdit?: (row: T) => void
  onDelete?: (row: T) => void
}

function actionsFor<T>(onEdit?: (row: T) => void, onDelete?: (row: T) => void) {
  if (!onEdit && !onDelete) return undefined
  // eslint-disable-next-line react/display-name
  return (row: T) => <RowActions onEdit={onEdit && (() => onEdit(row))} onDelete={onDelete && (() => onDelete(row))} />
}

const Count = ({ value }: { value: number }) => <span className={value ? "" : "text-slate-300"}>{formatNumber(value)}</span>

export function JimboTable({ rows, loading, pagination, toolbar, onOpen, onEdit, onDelete }: TableProps<Jimbo>) {
  const { t } = useI18n()
  return (
    <DataTable
      rows={rows}
      loading={loading}
      pagination={pagination}
      toolbar={toolbar}
      rowKey={(j) => j.id}
      onRowClick={onOpen}
      emptyMessage={t.jimbo.empty}
      mobileTitle={(j) => j.name}
      actions={actionsFor(onEdit, onDelete)}
      columns={[
        { header: t.fields.region, cell: (j) => j.region || "—" },
        { header: t.fields.district, cell: (j) => j.district || "—" },
        { header: t.jimbo.name, cell: (j) => <span className="font-medium text-navy">{j.name}</span>, hideOnMobile: true },
        { header: t.nav.mitaa, align: "right", cell: (j) => <Count value={j.mitaa_count} /> },
        { header: t.nav.churches, align: "right", cell: (j) => <Count value={j.church_count} /> },
        { header: t.fields.members, align: "right", cell: (j) => <Count value={j.member_count} /> },
        { header: t.fields.phone, cell: (j) => j.phone || "—", hideOnMobile: true },
      ]}
    />
  )
}

export function MitaaTable({ rows, loading, pagination, toolbar, onOpen, onEdit, onDelete, showJimbo = true }: TableProps<Mtaa> & { showJimbo?: boolean }) {
  const { t } = useI18n()
  return (
    <DataTable
      rows={rows}
      loading={loading}
      pagination={pagination}
      toolbar={toolbar}
      rowKey={(m) => m.id}
      onRowClick={onOpen}
      emptyMessage={t.mitaa.empty}
      mobileTitle={(m) => m.name}
      actions={actionsFor(onEdit, onDelete)}
      columns={[
        ...(showJimbo ? [{ header: t.fields.jimbo, cell: (m: Mtaa) => m.jimbo_name }] : []),
        { header: t.mitaa.name, cell: (m) => <span className="font-medium text-navy">{m.name}</span>, hideOnMobile: true },
        { header: t.mitaa.leader, cell: (m) => m.leader_name || "—" },
        { header: t.fields.phone, cell: (m) => m.phone || "—", hideOnMobile: true },
        { header: t.mitaa.area, cell: (m) => m.location || "—", hideOnMobile: true },
        { header: t.nav.churches, align: "right", cell: (m) => <Count value={m.church_count} /> },
        { header: t.fields.members, align: "right", cell: (m) => <Count value={m.member_count} /> },
      ]}
    />
  )
}

export function ChurchesTable({
  rows,
  loading,
  pagination,
  toolbar,
  onOpen,
  onEdit,
  onDelete,
  showJimbo = true,
  showMtaa = true,
}: TableProps<Church> & { showJimbo?: boolean; showMtaa?: boolean }) {
  const { t } = useI18n()
  return (
    <DataTable
      rows={rows}
      loading={loading}
      pagination={pagination}
      toolbar={toolbar}
      rowKey={(c) => c.id}
      onRowClick={onOpen}
      emptyMessage={t.churches.empty}
      mobileTitle={(c) => c.name}
      actions={actionsFor(onEdit, onDelete)}
      columns={[
        ...(showJimbo ? [{ header: t.fields.jimbo, cell: (c: Church) => c.jimbo_name }] : []),
        ...(showMtaa ? [{ header: t.fields.mtaa, cell: (c: Church) => c.mtaa_name }] : []),
        { header: t.churches.name, cell: (c) => <span className="font-medium text-navy">{c.name}</span>, hideOnMobile: true },
        { header: t.churches.pastor, cell: (c) => c.pastor_name || "—" },
        {
          header: t.fields.phone,
          hideOnMobile: true,
          cell: (c) =>
            c.phone ? (
              <a href={`tel:${c.phone}`} onClick={(e) => e.stopPropagation()} className="text-sky-700 hover:underline">
                {c.phone}
              </a>
            ) : (
              "—"
            ),
        },
        { header: t.fields.members, align: "right", cell: (c) => <Count value={c.member_count} /> },
      ]}
    />
  )
}
