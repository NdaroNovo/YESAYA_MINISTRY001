# MWONGOZO WA KUHOST YESAYA MINISTRY

Lengo: web system ipatikane mtandaoni (mf. `https://yesaya.example.org`), watu waingie kwenye mfumo,
na wapakue app ya Android kupitia ukurasa wa `/download`.

Kuna njia mbili:

| Njia | Inafaa kwa | Database |
|------|-----------|----------|
| **A. VPS + Docker Compose** | Server yako (DigitalOcean, Contabo, Hetzner...) | MySQL ndani ya Docker |
| **B. Render** | Kuanza bila kusimamia server | MySQL ya nje (Aiven, Railway, cPanel...) |

---

## Njia A: VPS + Docker Compose

1. Sakinisha Docker kwenye server, kisha pakua code:
   ```bash
   git clone <repo-yako> yesaya && cd yesaya
   ```
2. Tengeneza faili `.env` kwenye folda kuu (karibu na `docker-compose.yml`):
   ```env
   APP_ENV=production
   SECRET_KEY=<python -c "import secrets; print(secrets.token_urlsafe(48))">
   MYSQL_PASSWORD=<nenosiri-imara>
   MYSQL_ROOT_PASSWORD=<nenosiri-imara-jingine>
   CORS_ORIGINS=https://yesaya.example.org
   APK_DOWNLOAD_URL=https://yesaya.example.org/download
   LATEST_APP_VERSION=1.2.0
   INITIAL_ADMIN_USERNAME=Yesaya
   INITIAL_ADMIN_PASSWORD=Yesaya@2026
   ```
3. Weka APK: `frontend/public/downloads/yesaya-ministry.apk`
4. Washa:
   ```bash
   docker compose up -d --build
   ```
   Ingia kwa akaunti ya `INITIAL_ADMIN_*`, kisha badilisha nenosiri mara moja (**Wasifu**).
5. Weka domain + HTTPS mbele ya port 3000 (mf. Caddy: `yesaya.example.org { reverse_proxy localhost:3000 }`).
6. Backup ya kila siku:
   ```bash
   docker compose exec mysql sh -c 'mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" yesaya' > backup-$(date +%F).sql
   ```

Kusasisha: `git pull && docker compose up -d --build` (migrations zinaendeshwa kiotomatiki backend ikiwaka).

---

## Njia B: Render

1. Tengeneza MySQL 8 (utf8mb4) kwa mtoa huduma yeyote, upate:
   `mysql+pymysql://USER:PASSWORD@HOST:3306/DBNAME?charset=utf8mb4`
   - **Aiven (bure):** aiven.io → Create service → MySQL → Free plan. Nakili **Service URI**
     (`mysql://avnadmin:...@...aivencloud.com:PORT/defaultdb?ssl-mode=REQUIRED`) na uibandike kama ilivyo:
     backend inaigeuza yenyewe na kuwasha SSL.
2. Weka code kwenye GitHub/GitLab.
3. Render Dashboard → **Blueprints** → **New Blueprint Instance** → chagua repo.
   Render itasoma `render.yaml` na kuunda huduma mbili:
   - `yesaya-api` (FastAPI) — inaendesha `alembic upgrade head` na `seed-defaults` kila deploy
   - `yesaya-web` (Next.js) — inapeleka `/api/*` kwa `yesaya-api`
4. Jaza env vars ambazo Render itaziomba:
   | Huduma | Key | Mfano |
   |--------|-----|-------|
   | yesaya-api | `DATABASE_URL` | URL ya MySQL ya hatua 1 |
   | yesaya-api | `CORS_ORIGINS` | `https://yesaya-web.onrender.com` |
   | yesaya-api | `APK_DOWNLOAD_URL` | `https://yesaya-web.onrender.com/download` |
   | yesaya-api | `INITIAL_ADMIN_USERNAME` | `Yesaya` |
   | yesaya-api | `INITIAL_ADMIN_PASSWORD` | `Yesaya@2026` |
   | yesaya-web | `API_PROXY_TARGET` | `https://yesaya-api.onrender.com` (anwani ya API, bila `/api`) |
   | yesaya-web | `NEXT_PUBLIC_APK_URL` | link ya APK (mf. GitHub Releases) |
5. Super Admin wa kwanza anaundwa wakati wa deploy. Ingia, kisha badilisha nenosiri (**Wasifu**).
6. Kagua: `https://yesaya-web.onrender.com/api/health/` irudishe `{"status": "ok", ...}`.

> Kwenye Render, faili zilizowekwa ndani ya server zinapotea kila deploy; hivyo APK iwekwe
> kwenye link ya nje (GitHub Releases ni bure) kupitia `NEXT_PUBLIC_APK_URL`.

---

## Kuunganisha App ya Simu

1. Kwenye `mobile/src/utils/env.ts` weka `API_URL = "https://<web-yako>/api"`.
2. Jenga APK: `cd mobile && eas build -p android --profile preview`.
3. Weka APK mahali ukurasa wa `/download` unapoielekeza (hatua A.3 au `NEXT_PUBLIC_APK_URL`).
4. Ukitoa toleo jipya: ongeza `version` kwenye `mobile/app.json`, jenga APK, kisha badilisha
   `LATEST_APP_VERSION` (backend) na `NEXT_PUBLIC_APP_VERSION` (web). Watumiaji wa app ya zamani
   wataonyeshwa ujumbe wa kupakua toleo jipya.

Bila kujenga APK upya, anwani ya server inaweza kubadilishwa ndani ya app: **Login → Server**.

---

## Kusakinisha App kwenye iPhone, Android na PC

Baada ya mfumo kuwa mtandaoni kwa **https://**, watumiaji wanafungua `https://<web-yako>/download`:
ukurasa unatambua kifaa chao na kuonyesha hatua zake (Android: APK au "Install"; iPhone/iPad:
Safari → Share → "Add to Home Screen"; PC: Chrome/Edge → "Install"). Bila https (mf. anwani ya IP
kwenye WiFi) mfumo unafanya kazi kwenye kivinjari, lakini kusakinisha kama app hakuwezekani.

---

## Changamoto Zinazoweza Kutokea

| Tatizo | Suluhisho |
|--------|-----------|
| Backend haiwaki: "SECRET_KEY ... production" | Weka `SECRET_KEY` ndefu (herufi 32+) |
| `Can't connect to MySQL server` | Kagua host/port/nenosiri kwenye `DATABASE_URL`; ruhusu IP ya server kwenye firewall ya MySQL |
| Nenosiri la MySQL lina `@` au `#` | Liandike kwa URL encoding (`@` → `%40`, `#` → `%23`) |
| Web inafunguka lakini login inasema server haipatikani | `API_PROXY_TARGET` ya web haielekezi kwa backend |
| App ya simu haiunganishi | `API_URL` iishie na `/api` na iwe `https://` |
| Kitufe cha "Pakua" kwenye `/download` kinaleta 404 | Weka faili `frontend/public/downloads/yesaya-ministry.apk` au `NEXT_PUBLIC_APK_URL` |
