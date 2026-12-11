# YESAYA_MINISTRY — Documentation

## 1. Jina la Application na Icone

- **Jina la Application:** `YESAYA_MINISTRY`
- **Icone ya App:** `YM` (herufi mbili zimebebana kwenye mduara wa dhahabu)
- **Package Name:** `org.yesayaministry.app`

## 2. Lugha na Framework zilizotumika

| Sehemu | Lugha | Framework / Zana | Kazi yake |
|--------|-------|------------------|-----------|
| Mobile App | **TypeScript** | **React Native + Expo** | Kuunda app ya Android yenye UI ya kisasa |
| Navigation | TypeScript | **React Navigation** | Kusogea kati ya skrini (Stack + Bottom Tabs) |
| State Management | TypeScript | **Zustand** + AsyncStorage | Kuhifadhi hali ya user na authentication |
| HTTP Client | TypeScript | **Axios** | Kuwasiliana na backend API |
| Secure Storage | TypeScript | **Expo Secure Store** | Kuhifadhi JWT token kwa usalama |
| Location | TypeScript | **Expo Location** | Kukusanya GPS location kwa login na records |
| Web System | **TypeScript** | **Next.js 15 (App Router) + React 19 + Tailwind CSS** | Mfumo wa web na ukurasa wa kupakua app |
| Backend API | **Python** | **FastAPI + SQLAlchemy 2 + Alembic** | Kutoa API endpoints na kudhibiti data |
| Database | **SQL** | **MySQL 8** (production) / SQLite (dev & tests) | Kuhifadhi data zote za mfumo |
| Authentication | **JSON / JWT** | **PyJWT + bcrypt** | Access/refresh tokens (refresh inazungushwa na kufutwa ikitumika) |

## 3. Authentication Flow (Mfuatano wa Kuingia)

```
[Fungua App] → [Skrini ya Login (MY icon)] → [Jaza username + password]
    ↓
[Omba ruhusa ya Location (hiari)] → [Chukua GPS]
    ↓
[POST /api/auth/login/] → [Backend inakagua username/password]
    ↓
[Backend inarudisha access token + refresh token + user data]
    ↓
[Hifadhi access token + refresh token kwa Expo Secure Store]
    ↓
[Zustand inasasisha auth state] → [Elekea Main Tabs]
    ↓
[Kila baadae: GET /api/users/me/ kuhakikisha token bado sahihi]
    ↓
[Access token ikiisha (401) → app inaomba mpya kwa POST /api/auth/refresh/ kiotomatiki;
 refresh token nayo ikiisha → mtumiaji anarudishwa Login]
```

- Location ya login (kama imeruhusiwa) inatumwa kwa headers `X-Location-Lat` / `X-Location-Lng`.
- Bila intaneti app haimtoi mtumiaji; inamtoa tu kama server imekataa token.
- Kwenye skrini ya Login, kitufe cha **Server** kinaruhusu kubadilisha anwani ya server
  (mf. server ya demo `192.168.1.10:8010`) na kuijaribu kabla ya kuingia.

### Endpoints za Authentication

| Method | Endpoint | Kazi |
|--------|----------|------|
| POST | `/api/auth/login/` | Kuingia na kupata JWT token |
| POST | `/api/auth/refresh/` | Kubadilisha refresh token kuwa access token mpya |
| GET | `/api/users/me/` | Kupata taarifa za user aliyeingia |
| POST | `/api/change-password/` | Kubadilisha nenosiri |

## 4. Flow ya Kazi kwa Kila Kipengele

### 4.1 Dashboard

**Flow:**
```
Login → Main Tabs → Dashboard
```

**Inachofanya:**
- Inaonyesha muhtasari wa mfumo.
- Inapakia data kutoka `GET /api/dashboard-stats/`.
- Inaonyesha:
  - Jumla ya Mitaa
  - Jumla ya Makanisa
  - Jumla ya Wanachama
  - Waliobatizwa
  - Waliokombolewa
  - Jumla ya Matoleo

### 4.2 Makanisa (Churches)

**Flow:**
```
Dashboard → Tab "Mitaa" → Chagua Mtaa → Orodha ya makanisa ya mtaa huo
    ↓
[Bonyeza "Ongeza Kanisa"] → [Jaza fomu] → [Hifadhi]
    ↓
[Backend inahifadhi katika MySQL] → [Orodha inasasishwa]
```

**Inachofanya:**
- Kuonyesha makanisa yote.
- Kuongeza kanisa jipya.
- Kuhariri kanisa lililopo.
- Kufuta kanisa.

**API Endpoints:**
| Method | Endpoint | Kazi |
|--------|----------|------|
| GET | `/api/churches/` | Orodha ya makanisa |
| POST | `/api/churches/` | Ongeza kanisa |
| PATCH | `/api/churches/{id}/` | Hariri kanisa |
| DELETE | `/api/churches/{id}/` | Futa kanisa |

### 4.3 Taarifa (Records — Uinjilisti & Matoleo)

**Flow:**
```
Dashboard → Tab "Taarifa" → Chagua Tab (Uinjilisti / Matoleo)
    ↓
[Bonyeza "Ongeza Taarifa"] → [Jaza fomu] → [Chukua Location] → [Hifadhi]
    ↓
[Backend inahesabu mgawanyo wa kanisa/jimbo kwa matoleo] → [Orodha inasasishwa]
```

Taarifa zinaweza pia kuingizwa ndani ya kanisa husika: Mitaa → Mtaa → Kanisa → Uinjilisti / Matoleo
(hapo unaweza kuhariri na kufuta pia).

**Inachofanya:**
- **Uinjilisti:** Kuhifadhi kila mwezi idadi ya waliobatizwa, waliokombolewa, waliotembelewa, waliosaidika.
- **Matoleo:** Kuhifadhi kiasi cha matoleo, aina, mwezi, mwaka. Mfumo unahesabu kiotomatiki mchango wa Kanisa na Jimbo kulingana na aina ya toleo.

**API Endpoints:**
| Method | Endpoint | Kazi |
|--------|----------|------|
| GET | `/api/evangelism/` | Orodha ya uinjilisti |
| POST | `/api/evangelism/` | Ongeza taarifa ya uinjilisti |
| GET | `/api/offerings/` | Orodha ya matoleo |
| POST | `/api/offerings/` | Ongeza toleo |
| GET | `/api/offering-types/` | Aina za matoleo na mgawanyo wao |

### 4.4 Ripoti (Reports)

**Flow:**
```
Dashboard → Tab "Ripoti" → Muhtasari wa taarifa zote
```

**Inachofanya:**
- Inaonyesha taarifa zote za mfumo kwa mtindo wa ripoti.
- Inatumia data kutoka `GET /api/dashboard-stats/`.

### 4.5 Wasifu (Profile)

**Flow:**
```
Dashboard → Tab "Wasifu" → Angalia taarifa zako
    ↓
[Bonyeza "Badilisha Nenosiri"] → [Jaza nenosiri la sasa na jipya] → [Hifadhi]
    ↓
[POST /api/change-password/]
```

**Inachofanya:**
- Kuonyesha jina, role, email, na simu.
- Kubadilisha nenosiri.
- Kutoka (logout) na kufuta token.

## 5. Rangi zilizotumika (chache na zenye kupendeza)

| Rangi | Code | Matumizi |
|-------|------|----------|
| Navy | `#0F172A` | Vichwa, vifungo vikuu, navigation bar |
| Gold | `#D4AF37` | Accents, active tabs, icons, logo background |
| White | `#FFFFFF` | Cards, maandishi juu ya rangi za kijivu |
| Light Gray | `#F8FAFC` | Background ya skrini |
| Text Gray | `#6B7280` | Maandishi ya pili, subtitles |
| Success | `#10B981` | Ujumbe mzuri, ongezeko |
| Error | `#EF4444` | Makosa, futa |
| Warning | `#F59E0B` | Onyo |
| Info | `#3B82F6` | Taarifa za ziada |

## 6. Maandishi (Typography)

- **Font sizes:** 12px, 14px, 16px, 18px, 20px, 24px, 30px, 36px
- **Font weights:** 400 (normal), 500 (medium), 600 (semibold), 700 (bold)
- **Line heights:** 20 (tight), 24 (normal), 28 (relaxed)
- Maandishi yote yanatumia rangi kali ya `#1F2937` na maandishi ya pili `#6B7280` ili kusomeka vizuri.

## 7. Mfumo wa Roles (User Roles)

| Role | Mamlaka |
|------|---------|
| **Super Admin** | Msimamizi mkuu — anaweza kufanya kila kitu |
| **Jimbo Admin** | Msimamizi wa Jimbo — anaweza kuona/kudhibiti Jimbo nzima |
| **Mtaa Leader** | Kiongozi wa Mtaa — anaweza kuona/kudhibiti mtaa wake tu |
| **Church Leader** | Kiongozi wa Kanisa — anaweza kuona/kudhibiti kanisa lake tu |
| **Viewer** | Mwangaliazi — anaweza tu kuangalia taarifa |

App inaficha vitufe vya kuongeza/kuhariri/kufuta kwa mtumiaji asiye na ruhusa:

| Kitendo | Role ya chini inayohitajika |
|---------|------------------------------|
| Jimbo / Mitaa | Jimbo Admin |
| Makanisa (na idadi ya wanachama) | Mtaa Leader (mtaa wake tu) |
| Uinjilisti / Matoleo | Church Leader (kanisa lake tu) |

## 8. Database (MySQL)

Muundo wa database unasimamiwa na **Alembic** (`backend/migrations/`). Tabo:

| Table | Kuhifadhi |
|-------|-----------|
| `users` | Watumiaji, roles zao na mtaa/kanisa walilopangiwa |
| `jimbos` | Taarifa za Jimbo |
| `mitaa` | Mitaa iliyo chini ya Jimbo |
| `churches` | Makanisa yaliyo chini ya Mtaa |
| `evangelism_records` | Taarifa za uinjilisti kila mwezi (moja kwa kanisa kwa mwezi) |
| `offering_types` | Aina za matoleo na asilimia za mgawanyo |
| `offerings` | Matoleo na mgawanyo wao (Kanisa / Jimbo) |
| `audit_logs` | Historia ya vitendo vya watumiaji |
| `revoked_tokens` | Refresh tokens zilizokwisha tumika / kufutwa |

## 9. Hosting

Mwongozo kamili upo kwenye [`docs/HOSTING.md`](HOSTING.md) (Docker Compose au Render + MySQL ya nje).
Kwa ufupi:

1. Tengeneza database ya MySQL (utf8mb4) na weka `DATABASE_URL`.
2. Backend: `alembic upgrade head` → `python -m app.cli seed-defaults` (aina za matoleo + Super Admin wa kwanza kutoka `INITIAL_ADMIN_*`) → `uvicorn app.main:app`.
3. Web: weka `API_PROXY_TARGET` (anwani ya backend) → `npm run build` → `npm start`.
4. App ya simu: weka `API_URL` kuwa `https://<web-yako>/api` (au badilisha ndani ya app: **Login → Server**).
5. Weka APK kwenye `frontend/public/downloads/yesaya-ministry.apk` (au weka `NEXT_PUBLIC_APK_URL`)
   ili watu waipakue kupitia ukurasa wa `/download`.

### Kujenga APK

```bash
cd mobile
eas build -p android --profile preview          # kwa EAS (cloud)
# au ndani ya kompyuta (Node 20, JDK 17, Android SDK 34):
npx expo prebuild -p android --clean
cd android && ./gradlew assembleRelease
# APK: mobile/android/app/build/outputs/apk/release/app-release.apk
```

## 10. Demo (data ya kujaribu)

```bash
cd backend
python -m app.cli seed-demo            # --reset kuanza upya, --months 12 kubadilisha idadi ya miezi
```

Inajaza Jimbo 1 (`Jimbo la Mashariki (Demo)`), Mitaa 3, Makanisa 8, taarifa za miezi iliyopita,
na mtumiaji mmoja kwa kila role (nenosiri `Demo@2026`):

| Username | Role | Anaona |
|----------|------|--------|
| `demo_admin` | Super Admin | Kila kitu |
| `demo_jimbo` | Jimbo Admin | Jimbo zima |
| `demo_mtaa` | Mtaa Leader | Mtaa mmoja (makanisa yake) |
| `demo_kanisa` | Church Leader | Kanisa lake tu |
| `demo_viewer` | Viewer | Kila kitu (kusoma tu) |

> Usijaze data ya demo kwenye database ya production.

## 11. Maelezo ya Ufundi

### Project Structure ya Mobile App

```
mobile/
├── App.tsx                      # Kiingilio cha app
├── app.json                     # Expo configuration
├── package.json                 # Dependencies
├── tsconfig.json                # TypeScript config
├── src/
│   ├── api/
│   │   ├── client.ts            # Axios setup na interceptors
│   │   └── services.ts          # API calls zote
│   ├── components/
│   │   └── common.tsx           # Reusable UI components (Card, Input, Button, etc.)
│   ├── hooks/
│   │   └── useLocation.ts       # Location capture hook
│   ├── navigation/
│   │   ├── AppNavigator.tsx     # Stack navigator (Login / Main)
│   │   └── MainTabs.tsx         # Bottom tab navigator
│   ├── screens/
│   │   ├── auth/
│   │   │   └── LoginScreen.tsx  # Skrini ya kuingia
│   │   └── main/
│   │       ├── DashboardScreen.tsx
│   │       ├── MitaaScreen.tsx         # Mitaa → MtaaChurchesScreen → ChurchDetailScreen
│   │       ├── RecordsScreen.tsx       # Tab ya Taarifa
│   │       ├── ReportsScreen.tsx
│   │       └── ProfileScreen.tsx
│   ├── store/
│   │   └── authStore.ts         # Zustand auth store
│   ├── theme/
│   │   ├── colors.ts            # Design tokens
│   │   └── typography.ts        # Font sizes / weights
│   ├── types.ts                 # TypeScript interfaces
│   └── utils/
│       ├── env.ts               # Environment variables
│       └── helpers.ts           # Helpers (months, formatMoney, roleLabel)
```

## 12. Endpoints za API kwa Ujumla

| Endpoint | Method | Kazi |
|----------|--------|------|
| `/api/auth/login/` | POST | Login |
| `/api/auth/refresh/` | POST | Refresh token |
| `/api/health/` | GET | Health check |
| `/api/dashboard-stats/` | GET | Dashboard stats |
| `/api/users/` | GET/POST | Watumiaji |
| `/api/users/me/` | GET | User aliyeingia |
| `/api/change-password/` | POST | Badilisha nenosiri |
| `/api/jimbo/` | GET/POST/PATCH/DELETE | Jimbo |
| `/api/mitaa/` | GET/POST/PATCH/DELETE | Mitaa |
| `/api/churches/` | GET/POST/PATCH/DELETE | Makanisa |
| `/api/evangelism/` | GET/POST/PATCH/DELETE | Uinjilisti |
| `/api/offerings/` | GET/POST/PATCH/DELETE | Matoleo |
| `/api/offering-types/` | GET/POST/PATCH/DELETE | Aina za matoleo |
| `/api/audit-logs/` | GET | Kumbukumbu za mfumo (Jimbo Admin+) |

Nyaraka kamili za API (Swagger): `/api/docs`.
