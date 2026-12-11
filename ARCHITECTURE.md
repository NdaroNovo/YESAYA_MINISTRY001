# YESAYA MINISTRY — Architecture

## 1. Picha ya Jumla

```
 Kivinjari ──► Next.js (web, port 3000) ──/api/*──► FastAPI (port 8000) ──► MySQL
 App ya simu ───────────────────────────────/api/*──┘
```

- **Next.js** inatoa kurasa za web, ukurasa wa umma wa kupakua APK (`/download`), na inafanya
  proxy ya `/api/*` kwenda FastAPI (`frontend/next.config.ts`).
- **FastAPI** ndiyo chanzo pekee cha data na sheria za biashara. App ya simu na web zinatumia API ileile.
- **MySQL** inahifadhi data; muundo wake unasimamiwa na Alembic.

## 2. Backend (FastAPI) — Tabaka

Kila ombi linapita tabaka hizi, na kila tabaka lina kazi moja:

```
routes  ──►  services  ──►  repositories  ──►  models
(HTTP)      (sheria)       (maswali ya DB)     (tabo)
   ▲            │
schemas     AccessScope / AuditLogger / RequestContext
```

| Tabaka | Folda | Kazi |
|--------|-------|------|
| Routes | `app/api/routes/*_routes.py` | Kupokea HTTP, kuita service, kurudisha schema. Hakuna logic. |
| Dependencies | `app/api/dependencies.py` | Kupata user aliyeingia (`RequestContext`), session ya DB, pagination; `provide(ServiceClass)` |
| Schemas | `app/schemas/` | Pydantic: uthibitisho wa data inayoingia na umbo la data inayotoka |
| Services | `app/services/` | Business logic: ruhusa, mgawanyo wa matoleo, audit, transactions |
| Repositories | `app/repositories/` | Maswali ya SQLAlchemy tu (`BaseRepository[Model]` + moja kwa kila model) |
| Models | `app/models/` | Tabo za database (SQLAlchemy 2, `Mapped[...]`) |
| Core | `app/core/` | Config, database engine, security (JWT, bcrypt), makosa, roles |

### Madarasa muhimu (OOP)

- `BaseRepository[ModelT]` — `get`, `find_all`, `paginate`, `add`, `delete`; repository za kila model zinarithi.
- `BaseService` — `_commit()` (commit + audit log), `_apply()` (kunakili sehemu kutoka schema), `_stamp_location()`.
- `ChurchRecordService` — msingi wa pamoja wa `EvangelismRecordService` na `OfferingService`
  (vichujio vya mtaa/kanisa/mwezi/mwaka na ukaguzi wa kanisa).
- `AccessScope` — inaamua mtumiaji anaona nini: Super/Jimbo Admin (yote), Mtaa Leader (mtaa wake),
  Church Leader (kanisa lake). Kila service inaitumia; hakuna route inayoamua ruhusa yenyewe.
- `AuditLogger` — inaandika `audit_logs` (LOGIN/CREATE/UPDATE/DELETE) pamoja na IP na location.
- `TokenService`, `PasswordHasher`, `PasswordPolicy` — usalama (`app/core/security.py`).
- `OfferingType.split()` / `Offering.apply_split()` — hesabu ya mgawanyo wa Kanisa/Jimbo ipo kwenye model.

### Kuongeza kipengele kipya (mfano: "Matukio")

1. `app/models/event.py` (+ import kwenye `app/models/__init__.py`)
2. `alembic revision --autogenerate -m "add events"` → kagua faili → `alembic upgrade head`
3. `app/schemas/event.py` (`EventIn`, `EventUpdate`, `EventOut`)
4. `app/repositories/event_repository.py` (`class EventRepository(BaseRepository[Event])`)
5. `app/services/event_service.py` (`class EventService(BaseService)`)
6. `app/api/routes/event_routes.py` na kuiandikisha kwenye `app/api/router.py`
7. Test kwenye `backend/tests/`

## 3. Mkataba wa API

- Njia zote ziko chini ya `/api/` na zinaishia na `/` (mf. `/api/churches/`); njia bila `/` pia inakubaliwa.
- Orodha zinarudi kama `{count, next, previous, results}` na zinakubali `page`, `page_size`.
- Makosa: `{"detail": "ujumbe"}` au `{"sehemu": ["ujumbe"]}` (status 400) kwa makosa ya fomu.
- Auth: `Authorization: Bearer <access>`; access inadumu dakika 30, refresh siku 7 na inazungushwa
  (refresh iliyotumika inawekwa kwenye `revoked_tokens`).
- Kiasi cha pesa (Decimal) kinarudishwa kama string ili kisipoteze usahihi.
- Swagger: `/api/docs`.

## 4. Frontend (Next.js)

| Folda | Kazi |
|-------|------|
| `src/app/` | Kurasa. `(dashboard)/` ni route group yenye `AppShell` (inahitaji kuingia + role) |
| `src/lib/api/` | `ApiClient` (fetch + refresh ya token kiotomatiki), `ResourceService<T>` (CRUD ya kila resource), `services.ts` |
| `src/lib/storage/` | `TokenStorage`, `LocationStorage` (localStorage) |
| `src/lib/reports/` | `ChurchReport` — hesabu za ripoti na CSV |
| `src/providers/` | `AuthProvider` / `useAuth()` (`user`, `login`, `logout`, `can(role)`) |
| `src/hooks/` | `useResourceList`, `useCrudForm`, `useGeolocation`, `useDefaultChurch` |
| `src/components/ui/` | Vipande vya msingi: Button, Card, Input, Select, Modal |
| `src/components/shared/` | DataTable, RecordFilters, PageHeader, LocationDisplay... |
| `src/components/layout/` | Sidebar, Header, AppShell, `navigation.ts` (menyu + role zinazohitajika) |

Kurasa za CRUD zote zina mtindo mmoja: `useResourceList(service, filters)` kwa data +
`useCrudForm(service, EMPTY_FORM, reload)` kwa fomu ya kuongeza/kuhariri/kufuta.

## 5. Roles

`viewer < church_leader < mtaa_leader < jimbo_admin < super_admin` (`app/core/roles.py`, `src/lib/roles.ts`).
UI inaficha vitufe, lakini ruhusa halisi inakaguliwa na backend (`AccessScope`).

## 6. Mgawanyo wa Matoleo

| Aina | Kanisa | Jimbo |
|------|--------|-------|
| Zaka | 42% | 58% |
| Shukrani | 42% | 58% |
| Kambi | 0% | 100% |
| Ujenzi Jimbo | 0% | 100% |
| Majengo Kanisa | 100% | 0% |

Asilimia zinabadilishwa na Jimbo Admin kwenye **Mipangilio**; matoleo yaliyokwisha hifadhiwa
yanabaki na mgawanyo wa wakati yalipoingizwa.

## 7. Usalama

- Manenosiri: bcrypt (manenosiri ya mfumo wa zamani wa Django yanakubaliwa na kubadilishwa kuwa bcrypt mtu akiingia).
- Sera ya nenosiri: herufi 8+, kubwa na ndogo, namba, alama maalum.
- `SECRET_KEY` fupi au ya default inakataliwa `APP_ENV=production`.
- Soft delete kwa mitaa, makanisa, aina za matoleo na watumiaji (historia haipotei).
- Kila mabadiliko yanaandikwa kwenye `audit_logs`.
