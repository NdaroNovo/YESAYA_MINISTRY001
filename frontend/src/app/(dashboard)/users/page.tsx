"use client"

import { useCallback, useState } from "react"
import { Plus } from "lucide-react"
import { DataTable } from "@/components/shared/data-table"
import { EMPTY_LOCATION, LocationCascade, type LocationValue } from "@/components/shared/location-cascade"
import { PageHeader, RowActions, SearchBox } from "@/components/shared/page-parts"
import { UserAvatar } from "@/components/shared/user-avatar"
import { ChurchPicker } from "@/components/users/church-picker"
import { Badge, type BadgeTone } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FormError, FormSection, Input, Select, Toggle } from "@/components/ui/form-controls"
import { Modal } from "@/components/ui/modal"
import { useCrudForm } from "@/hooks/use-crud-form"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePagedList } from "@/hooks/use-paged-list"
import { usePasswordPolicy } from "@/hooks/use-password-policy"
import { userService } from "@/lib/api/services"
import { formatDateTime, formatNumber } from "@/lib/format"
import { ROLES } from "@/lib/roles"
import { useAuth } from "@/providers/auth-provider"
import { useI18n } from "@/providers/language-provider"
import type { AssignedChurch, Role, User } from "@/types/api"

const EMPTY_FORM = {
  username: "",
  password: "",
  full_name: "",
  email: "",
  phone: "",
  role: "church_leader" as Role,
  location: EMPTY_LOCATION as LocationValue,
  churches: [] as AssignedChurch[],
  is_active: true,
}

const ROLE_TONES: Record<Role, BadgeTone> = {
  super_admin: "red",
  jimbo_admin: "navy",
  mtaa_leader: "blue",
  church_leader: "gold",
  viewer: "neutral",
}

/** Kila role inahitaji eneo gani: jimbo, mtaa au makanisa. */
const ROLE_AREA: Record<Role, "none" | "jimbo" | "mtaa" | "churches"> = {
  super_admin: "none",
  jimbo_admin: "jimbo",
  mtaa_leader: "mtaa",
  church_leader: "churches",
  viewer: "jimbo",
}

export default function UsersPage() {
  const { user: me, can } = useAuth()
  const { t } = useI18n()
  const policy = usePasswordPolicy()
  const canEdit = can("super_admin")
  const [search, setSearch] = useState("")
  const [role, setRole] = useState("")
  const query = useDebouncedValue(search)
  const list = usePagedList(userService, { search: query, role })
  const crud = useCrudForm(userService, EMPTY_FORM, list.reload)
  const setLocation = useCallback((location: LocationValue) => crud.setField("location", location), [crud.setField])
  const area = ROLE_AREA[crud.form.role]

  const areaLabel = (user: User) => {
    switch (ROLE_AREA[user.role]) {
      case "jimbo":
        return user.assigned_jimbo_name || (user.role === "viewer" ? t.users.everywhere : "—")
      case "mtaa":
        return user.assigned_mtaa_name || "—"
      case "churches":
        return user.assigned_churches.map((c) => c.name).join(", ") || "—"
      default:
        return t.users.everywhere
    }
  }

  const editUser = (user: User) =>
    crud.openEdit(user.id, {
      username: user.username,
      password: "",
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      location: {
        ...EMPTY_LOCATION,
        jimbo: user.assigned_jimbo ? String(user.assigned_jimbo) : "",
        mtaa: user.assigned_mtaa ? String(user.assigned_mtaa) : "",
      },
      churches: user.assigned_churches,
      is_active: user.is_active,
    })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const form = crud.form
    const payload: Record<string, unknown> = {
      username: form.username.trim(),
      full_name: form.full_name,
      email: form.email,
      phone: form.phone,
      role: form.role,
      is_active: form.is_active,
      assigned_jimbo: area === "jimbo" && form.location.jimbo ? Number(form.location.jimbo) : null,
      assigned_mtaa: area === "mtaa" && form.location.mtaa ? Number(form.location.mtaa) : null,
      assigned_churches: area === "churches" ? form.churches.map((c) => c.id) : [],
    }
    if (form.password) payload.password = form.password
    crud.save(payload, crud.editingId ? t.users.updated : t.users.created)
  }

  return (
    <>
      <PageHeader
        title={t.users.title}
        subtitle={t.users.subtitle(formatNumber(list.count))}
        action={
          canEdit && (
            <Button variant="gold" onClick={() => crud.openNew()}>
              <Plus /> {t.users.add}
            </Button>
          )
        }
      />
      <FormError message={list.error} />
      <DataTable
        rows={list.rows}
        loading={list.loading}
        pagination={list.pagination}
        rowKey={(u) => u.id}
        emptyMessage={t.users.empty}
        toolbar={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder={t.users.search} />
            <Select value={role} onChange={(e) => setRole(e.target.value)} className="sm:w-52" aria-label={t.users.role}>
              <option value="">{t.users.allRoles}</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t.roles[r]}
                </option>
              ))}
            </Select>
          </>
        }
        mobileTitle={(u) => (
          <span className="flex items-center gap-2">
            <UserAvatar userId={u.id} version={u.photo_version} name={u.full_name || u.username} size="xs" />
            {u.full_name || u.username}
          </span>
        )}
        columns={[
          {
            header: t.users.name,
            hideOnMobile: true,
            cell: (u) => (
              <span className="flex items-center gap-2.5">
                <UserAvatar userId={u.id} version={u.photo_version} name={u.full_name || u.username} size="sm" />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate font-medium text-navy">{u.full_name || u.username}</span>
                  <span className="block truncate text-xs text-muted-foreground">@{u.username}</span>
                </span>
              </span>
            ),
          },
          { header: t.users.role, cell: (u) => <Badge tone={ROLE_TONES[u.role]}>{t.roles[u.role]}</Badge> },
          { header: t.users.area, cell: (u) => <span className="line-clamp-1 max-w-[16rem]">{areaLabel(u)}</span> },
          { header: t.fields.phone, cell: (u) => u.phone || "—", hideOnMobile: true },
          {
            header: t.users.status,
            cell: (u) => (
              <span className="flex flex-wrap gap-1">
                <Badge tone={u.is_active ? "green" : "neutral"}>{u.is_active ? t.users.active : t.users.disabled}</Badge>
                {u.must_change_password && <Badge tone="gold">{t.users.pendingPassword}</Badge>}
              </span>
            ),
          },
          { header: t.users.lastLogin, cell: (u) => (u.last_login ? formatDateTime(u.last_login) : "—"), hideOnMobile: true, className: "whitespace-nowrap" },
        ]}
        actions={
          canEdit
            ? (u) => (
                <RowActions
                  onEdit={() => editUser(u)}
                  onDelete={u.id !== me?.id && u.is_active ? () => crud.remove(u.id, t.users.confirmDisable(u.username)) : undefined}
                />
              )
            : undefined
        }
      />

      <Modal
        open={crud.open}
        title={crud.editingId ? t.users.edit : t.users.add}
        onClose={crud.close}
        draft={crud.draft}
        formId="user-form"
        saving={crud.saving}
        size="lg"
      >
        <form id="user-form" onSubmit={submit} className="space-y-4">
          <FormSection title={t.users.sectionAccount}>
            <Field label={t.fields.username} required>
              <Input required autoComplete="off" value={crud.form.username} onChange={(e) => crud.setField("username", e.target.value)} />
            </Field>
            <Field
              label={crud.editingId ? t.users.newPassword : t.fields.password}
              required={!crud.editingId}
              hint={[policy && t.users.passwordHint(policy.min_length, policy.require_complexity), t.users.tempPasswordNote].filter(Boolean).join(" ")}
            >
              <Input
                type="password"
                autoComplete="new-password"
                required={!crud.editingId}
                value={crud.form.password}
                onChange={(e) => crud.setField("password", e.target.value)}
              />
            </Field>
          </FormSection>

          <FormSection title={t.users.sectionPersonal}>
            <Field label={t.users.fullName} className="sm:col-span-2">
              <Input value={crud.form.full_name} onChange={(e) => crud.setField("full_name", e.target.value)} />
            </Field>
            <Field label={t.fields.email}>
              <Input type="email" value={crud.form.email} onChange={(e) => crud.setField("email", e.target.value)} />
            </Field>
            <Field label={t.fields.phone}>
              <Input type="tel" value={crud.form.phone} onChange={(e) => crud.setField("phone", e.target.value)} />
            </Field>
          </FormSection>

          <FormSection title={t.users.sectionAccess} description={t.users.accessHint}>
            <Field label={t.users.roleInput} required className="sm:col-span-2">
              <Select required value={crud.form.role} onChange={(e) => crud.setField("role", e.target.value as Role)}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t.roles[r]} — {t.users.roleScope[r]}
                  </option>
                ))}
              </Select>
            </Field>
            {area === "jimbo" && (
              <LocationCascade
                levels={["region", "district", "jimbo"]}
                value={crud.form.location}
                onChange={setLocation}
                required={crud.form.role === "jimbo_admin" ? ["jimbo"] : []}
              />
            )}
            {area === "mtaa" && (
              <LocationCascade levels={["region", "district", "jimbo", "mtaa"]} value={crud.form.location} onChange={setLocation} required={["jimbo", "mtaa"]} />
            )}
            {area === "churches" && <ChurchPicker value={crud.form.churches} onChange={(churches) => crud.setField("churches", churches)} />}
          </FormSection>

          <Toggle checked={crud.form.is_active} onChange={(checked) => crud.setField("is_active", checked)} label={t.users.isActive} />
          <FormError message={crud.error} />
        </form>
      </Modal>
    </>
  )
}
