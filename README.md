# OKU Assist

A mobile app that helps people with disabilities (OKU — *Orang Kurang Upaya*, the Malaysian term) find and reach accessible places.

Built with Expo / React Native / TypeScript, with a FastAPI server and Supabase backend.

## What it does

- **Navigate**: a map and list of real places across Malaysia, each rated against the user's own needs — ✓ Matches your needs / ! Needs checking / ✕ Not suitable. Places come from OpenStreetMap, a saved copy in Supabase, and ~1,700 curated places with accessibility information (ramps, lifts, accessible toilets, OKU parking, tactile paving and more).
- **Accessibility-first**: screen-reader-aware, text scaling (1 / 1.25 / 1.5), high contrast, spoken replies, step-free routing with slope limits and rest points.
- **Reliability rule**: the app never calls a place "suitable" from guesses. Missing, old or unverified data downgrades the verdict to "needs checking", and visitors can confirm or correct facts with report buttons.
- **Assistant**: an AI chat that answers questions about the user's day and suitable places, and can add tasks.
- **Visual**: photo descriptions oriented to the user's disabilities (blind users get them spoken automatically).
- **Home**: tasks, daily alarms, calendar, and a community feed.

## Repository layout

- `App.tsx` — entry, tab navigation
- `src/screens` — the five tabs and their subscreens
- `src/services` — places, routing, reports, sync, assistant, alarms
- `src/context` — auth (Supabase) and profile state
- `supabase/` — database schema and migrations
- `tests/` — unit tests for the core logic (no phone needed)

## Running it

1. Install Node.js, then:
   ```
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Supabase project's URL and publishable (anon) key, plus the address of the API server (see the `OkuAssistServer` repository — separate FastAPI backend for routes, AI chat, photo description and place data). Without these the app runs in demo mode.
3. Start it:
   ```
   npx expo start
   ```
   Scan the QR code with Expo Go on your phone.

## Tests and checks

```
npm run typecheck
```

The server repository has its own test suite (`python -m unittest discover -s tests`).

## Backend

- **OkuAssistServer** (separate repo): FastAPI server — AI assistant, step-free routing via OpenRouteService, OpenStreetMap places, and a Supabase mirror of place data so public map-server outages do not break the app.
- **Supabase**: login, profile/task/alarm sync, visitor reports, curated places. Run the files in `supabase/migrations/` in the Supabase SQL editor.

## Notes

- Place accessibility data is a mix of OpenStreetMap facts, curated entries and visitor reports; curated entries are estimates by building type and are meant to be confirmed by visitors.
- A lift is never reported as "working" from map data alone, and a map edit date is never treated as a check date.

## APP Structure
OkuAssist/                          Expo app (the phone app)
│
├── App.tsx                         Entry: auth → onboarding → 5 tabs
├── app.json                        Expo config (name, package my.okuassist.app, EAS projectId)
├── eas.json                        Cloud build profiles (preview = APK, production = AAB)
├── babel.config.js / tsconfig.json
├── package.json                    Scripts: start, android, ios, typecheck
├── .env / .env.example             Supabase + API server URLs (never committed)
├── .gitignore
├── README.md
│
├── src/
│   ├── types.ts                    Domain model: Disability, Feature, Place, RoutePrefs, Task, Alarm, Post…
│   ├── theme.ts                    Colors (light + high-contrast), text scale
│   │
│   ├── context/
│   │   ├── AuthContext.tsx         Supabase login (or demo mode), sign up/out
│   │   └── ProfileContext.tsx      Profile/tasks/alarms state hub + offline-first Supabase sync
│   │
│   ├── components/
│   │   ├── ui.tsx                  AppText, Card, BigButton, Chip, Row (scaled/contrast-aware)
│   │   ├── TaskList.tsx            Today's task list
│   │   ├── RoutePrefsCard.tsx      Route settings editor (slope, distance, rest points)
│   │   └── FeatureBadges.tsx       ✓ ! ? ✕ per-feature badges
│   │
│   ├── screens/
│   │   ├── AuthScreen.tsx          Login / sign up
│   │   ├── OnboardingScreen.tsx    Pick disabilities → needs → display settings
│   │   ├── HomeScreen.tsx          Stack: Menu → Today/Alarms/Calendar/Community/Profile
│   │   │   └── home/               (HomeMenu, TodayScreen, AlarmsScreen, CalendarScreen,
│   │   │                            CommunityScreen, ProfileScreen, types)
│   │   ├── NavigateScreen.tsx      Stack: List → Detail / Route / RouteSettings
│   │   │   └── navigate/           PlacesScreen (map+list+search+filters), DetailScreen,
│   │   │                            RouteScreen, RouteSettingsScreen, ReportSheet,
│   │   │                            PlaceMarker (✓/!/✕ pins), PlaceCard, FiltersPanel,
│   │   │                            Legend, hooks (usePlaces, usePlaceReports), helpers
│   │   ├── ChatScreen.tsx          AI assistant chat (+ TTS)
│   │   ├── VisualScreen.tsx        Photo → AI description (camera/gallery)
│   │   └── SettingsScreen.tsx      Profile, display, data reset
│   │
│   ├── services/
│   │   ├── supabase.ts             Supabase client (anon key, AsyncStorage session)
│   │   ├── apiAuth.ts              API URL + Bearer token for the FastAPI server
│   │   ├── placesApi.ts            GET /places (server), validation, offline cache
│   │   ├── curatedPlaces.ts        Curated places from Supabase (bbox + global search)
│   │   ├── curatedLogic.ts         Curated ↔ OSM merge rules (osm_ref / name within 80 m)
│   │   ├── placeStore.ts           Session store shared by map, chat, detail, route
│   │   ├── routing.ts              POST /route (step-free, slope, rest points)
│   │   ├── assistant.ts            POST /chat + POST /describe (with offline fallback)
│   │   ├── chatPlaces.ts           Which places the AI may see
│   │   ├── reports.ts              Visitor reports (90 days, privacy-hashed reporters)
│   │   ├── reportLogic.ts          Report counting rules
│   │   ├── accessibility.ts        THE VERDICT ENGINE: suitable / check / unsuitable
│   │   ├── community.ts            Local demo community feed
│   │   ├── cloud.ts / sync.ts      Supabase profile/task/alarm sync + reconcile
│   │   └── alarms.ts               Daily local notifications
│   │
│   ├── data/places.ts              Fictional demo places (clearly labeled)
│   └── utils/                      date, id (uuid), routePrefs helpers
│
├── supabase/
│   ├── schema.sql                  Full database schema
│   └── migrations/
│       ├── 004_place_reports.sql           Visitor reports table
│       ├── 006_osm_places_mirror.sql       OSM mirror table (server-only)
│       ├── 007_curated_places_table.sql    Curated places table
│       ├── 007_curated_places_import.sql   453 curated places (script import)
│       ├── 008_more_curated_places.sql     500 places (script import)
│       ├── 009_oku_friendly_places.sql     300 green-tick places
│       └── 010_more_green_places.sql       500 more green-tick places
│
└── tests/                          28 unit tests (logic, curated, chatplaces, photo)

Sibling folder: OkuAssistServer/    FastAPI backend (chat AI, routing, places, mirror, import scripts)
