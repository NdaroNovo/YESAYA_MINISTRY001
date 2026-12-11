# YESAYA MINISTRY MANAGEMENT SYSTEM v4.0

Mfumo wa kusimamia Jimbo, Mitaa, Makanisa, taarifa za Uinjilisti na Matoleo (pamoja na mgawanyo
wa Kanisa/Jimbo), ripoti, watumiaji kwa roles, na kumbukumbu za mfumo.
Una sehemu tatu: **web system**, **API** na **app ya Android** inayopakuliwa kutoka kwenye web.

## Tech Stack

| Sehemu | Teknolojia |
|--------|------------|
| Web (`frontend/`) | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Recharts |
| API (`backend/`) | Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic, JWT |
| Database | MySQL 8 (production) · SQLite (maendeleo na tests) |
| App ya simu (`mobile/`) | React Native + Expo (Android APK) |

## Mpangilio wa Project

```
YESAYA_MINISTRY001/
├── backend/                 # FastAPI (tazama ARCHITECTURE.md kwa tabaka zake)
│   ├── app/
│   │   ├── core/            # config, database, security, errors, roles
│   │   ├── models/          # SQLAlchemy models (tabo za MySQL)
│   │   ├── schemas/         # Pydantic: data inayoingia/kutoka kwenye API
│   │   ├── repositories/    # Maswali ya database (BaseRepository + moja kwa kila model)
│   │   ├── services/        # Business logic (ruhusa, mgawanyo, audit)
│   │   ├── api/routes/      # Endpoints (HTTP tu, bila logic)
│   │   ├── seeders/         # Data ya mwanzo na ya demo
│   │   ├── cli.py           # Amri: seed-defaults, seed-demo, create-admin
│   ├── data/                # Data ya mwanzo (mf. aina za matoleo na asilimia zake)
│   │   └── main.py          # create_app()
│   ├── migrations/          # Alembic
│   └── tests/               # pytest
├── frontend/                # Next.js
│   └── src/
│       ├── app/             # Kurasa: /, /download, /login, (dashboard)/...
│       ├── components/      # ui/, shared/, layout/, reports/, feedback/
│       ├── hooks/           # use-resource-list, use-crud-form, use-geolocation...
│       ├── lib/             # api/ (ApiClient, ResourceService), storage/, reports/, format...
│       ├── providers/       # AuthProvider
│       └── types/           # Aina za data za API
├── mobile/                  # App ya Android (Expo)
├── docs/                    # DOCUMENTATION.md, HOSTING.md
├── docker-compose.yml       # MySQL + API + Web kwa amri moja
└── render.yaml              # Blueprint ya Render
```

## Kujaribu Kwenye Kompyuta Hii (Windows)

```powershell
powershell -ExecutionPolicy Bypass -File .\start-local.ps1            # web: http://localhost:3100
powershell -ExecutionPolicy Bypass -File .\start-local.ps1 -Rebuild   # baada ya kubadilisha code ya web
powershell -ExecutionPolicy Bypass -File .\start-local.ps1 -Stop      # kuzima
powershell -ExecutionPolicy Bypass -File .\start-local.ps1 -Demo      # jaza pia data ya demo
```

Inatumia SQLite (`backend/yesaya_dev.db`). Akaunti ya kwanza inatoka `backend/.env`
(`INITIAL_ADMIN_USERNAME=Yesaya`, `INITIAL_ADMIN_PASSWORD=Yesaya@2026`). Baada ya kuingia,
badilisha nenosiri kwenye **Wasifu**.

## Mipangilio (hakuna kilichoandikwa ndani ya code)

Kila kitu cha uendeshaji kinabadilishwa bila kugusa code:

| Nini | Wapi |
|------|------|
| Super Admin wa kwanza | `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_PASSWORD`, `INITIAL_ADMIN_FULL_NAME`, `INITIAL_ADMIN_MUST_CHANGE_PASSWORD` (backend `.env`) |
| Ukubwa wa picha ya mtumiaji | `PHOTO_MAX_KB` (backend `.env`) |
| Sera ya nenosiri | `PASSWORD_MIN_LENGTH`, `PASSWORD_REQUIRE_COMPLEXITY` (backend `.env`; web inaisoma kupitia `/api/config/`) |
| Muda wa kuingia (tokens) | `ACCESS_TOKEN_MINUTES`, `REFRESH_TOKEN_DAYS` |
| Aina za matoleo za mwanzo na asilimia | `backend/data/default_offering_types.json` (baadaye: **Mipangilio** ndani ya mfumo) |
| Toleo la app na link ya APK | `LATEST_APP_VERSION`, `APK_DOWNLOAD_URL` (backend), `NEXT_PUBLIC_APK_URL`, `NEXT_PUBLIC_APP_VERSION` (web) |
| Jina la shirika na sarafu | `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_CURRENCY` (web), `EXPO_PUBLIC_APP_NAME` (simu) |
| Anwani ya server kwa app ya simu | `EXPO_PUBLIC_API_URL` (`mobile/.env`) au **Login → Server** ndani ya app |
| Database, siri, CORS | `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS` |

## Ulinzi wa taarifa (nani anaona nini)

| Jukumu | Anaona na kuandika |
|--------|--------------------|
| Super Admin | Kila kitu; ndiye anasajili majimbo na kuunda watumiaji |
| Jimbo Admin | Jimbo alilopewa tu (mitaa, makanisa, taarifa, watumiaji na kumbukumbu zake) |
| Kiongozi wa Mtaa | Mtaa alioupewa tu |
| Kiongozi wa Kanisa | Kanisa moja au zaidi alilopewa |
| Viewer | Jimbo alilopewa (au yote bila jimbo); kusoma tu |

Server ndiyo inachuja kila ombi, hivyo taarifa za jimbo moja haziwezi kuonekana kwenye jimbo jingine.
Mtumiaji mpya (au aliyewekewa nenosiri na msimamizi) **analazimika kubadilisha nenosiri** anapoingia mara ya kwanza.
Kila mtumiaji anahariri wasifu wake (jina, jina la mtumiaji, barua pepe, simu, picha) isipokuwa jukumu na eneo.

Super Admin wa kwanza anaundwa **mara moja tu** (kama hakuna Super Admin). Nenosiri likibadilishwa,
kuendesha `seed-defaults` tena au deploy mpya hakulirudishi.

## Kuanza Haraka (Docker)

```bash
docker compose up --build        # weka INITIAL_ADMIN_USERNAME / INITIAL_ADMIN_PASSWORD kwenye .env kwanza
```

- Web: http://localhost:3000 · Kupakua app: http://localhost:3000/download
- API docs (Swagger): http://localhost:3000/api/docs

## Kuendesha Bila Docker

Mahitaji: Python 3.12, Node 20, MySQL 8 (au acha SQLite kwa majaribio).

### 1. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env            # kisha weka DATABASE_URL na SECRET_KEY
alembic upgrade head              # inaunda tabo
python -m app.cli seed-defaults   # aina za matoleo + Super Admin wa kwanza (kutoka .env)
uvicorn app.main:app --reload     # http://127.0.0.1:8000/api/docs
```

Bila `DATABASE_URL`, backend inatumia SQLite (`backend/yesaya_dev.db`).
Database ya MySQL iundwe hivi:

```sql
CREATE DATABASE yesaya_ministry CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'yesaya'@'%' IDENTIFIED BY 'nenosiri-lako';
GRANT ALL PRIVILEGES ON yesaya_ministry.* TO 'yesaya'@'%';
```

Data ya majaribio: `python -m app.cli seed-demo` (watumiaji `demo_admin`, `demo_jimbo`, `demo_mtaa`,
`demo_kanisa`, `demo_viewer`; nenosiri `Demo@2026`).

### 2. Web

```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev                       # http://localhost:3000
```

Kivinjari kinaita `/api/...` kwenye Next.js, nayo inapeleka maombi kwa FastAPI (`API_PROXY_TARGET`),
hivyo hakuna tatizo la CORS na web na API zinaonekana kama anwani moja.

### 3. App ya simu (APK)

```bash
cd mobile
npm install
eas build -p android --profile preview
```

Weka APK kwenye `frontend/public/downloads/yesaya-ministry.apk` (au weka link ya nje kwenye
`NEXT_PUBLIC_APK_URL`, mf. GitHub Releases). Watu wataipakua kupitia ukurasa wa **/download**.
App inaangalia `/api/health/` na kumwonyesha mtumiaji toleo jipya likitoka
(`LATEST_APP_VERSION` na `APK_DOWNLOAD_URL` kwenye `.env` ya backend).

## Tests

```bash
cd backend && .venv\Scripts\python -m pytest      # API: auth, ruhusa, matoleo, demo
cd frontend && npm run typecheck && npm run build
```

## Roles

| Role | Anaweza |
|------|---------|
| Super Admin | Kila kitu |
| Jimbo Admin | Jimbo zima: mitaa, makanisa, watumiaji, aina za matoleo, kumbukumbu |
| Mtaa Leader | Makanisa ya mtaa wake na taarifa zake |
| Church Leader | Taarifa za uinjilisti na matoleo za kanisa lake |
| Viewer | Kusoma tu |

## Lugha Mbili (Kiswahili / English)

- **Web:** kitufe cha `SW | EN` kiko juu ya kila ukurasa na kwenye **Wasifu**. Maandishi yote yako kwenye
  `frontend/src/i18n/sw.ts` na `en.ts` (TypeScript inahakikisha zina funguo zilezile).
- **App ya simu:** kitufe kiko kwenye Login na Wasifu; maandishi yako `mobile/src/i18n/`.
- **API:** inajibu kwa lugha ya header `Accept-Language` (`sw` ni default). Ujumbe wote uko kwenye
  `backend/app/core/i18n.py`. Kuongeza ujumbe mpya: weka ufunguo wenye Kiswahili na English, kisha tumia `t("ufunguo")`.

## Kusakinisha Kwenye Kila Kifaa (PWA)

Web system inasakinishwa kama app kutoka ukurasa wa **/download**:

| Kifaa | Jinsi |
|-------|-------|
| Android | APK (`frontend/public/downloads/yesaya-ministry.apk`) au "Sakinisha App" kwenye Chrome |
| iPhone / iPad | Safari → Share → "Add to Home Screen" |
| Windows / Mac / Linux | Chrome au Edge → "Sakinisha App" (Mac Safari: File → Add to Dock) |

Kusakinisha kunahitaji **https://** (au `localhost`). Icons zinatengenezwa upya kwa
`node scripts/generate-pwa-icons.mjs` (ndani ya `frontend/`).

## Location (hiari)

Mtumiaji akiruhusu, latitude/longitude zinahifadhiwa wakati wa kuingia na kuhifadhi taarifa
(headers `X-Location-Lat` / `X-Location-Lng`). Inaweza kuzimwa kwenye **Wasifu**.

## Nyaraka Zaidi

- [ARCHITECTURE.md](ARCHITECTURE.md) — muundo wa code na tabaka zake
- [docs/HOSTING.md](docs/HOSTING.md) — kuweka mfumo mtandaoni
- [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) — flow za kazi, API, app ya simu

## License

Internal use only.
