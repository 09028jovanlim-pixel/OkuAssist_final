# OKU Assist

An ANDROID mobile app that helps people with disabilities (OKU — *Orang Kurang Upaya*, the Malaysian term) find and reach accessible places.
THE APP ONLY RUNS IN ANDROID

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

```OkuAssist/
│
├── Expo app/                         # React Native mobile application
│   │
│   ├── App.tsx                       # Entry point: authentication → onboarding → 5 tabs
│   ├── app.json                      # Expo configuration (app name, package ID, EAS project ID)
│   ├── eas.json                      # EAS build profiles (preview = APK, production = AAB)
│   ├── babel.config.js
│   ├── tsconfig.json
│   ├── package.json                  # Project scripts and dependencies
│   ├── .env                          # Environment variables (not committed)
│   ├── .env.example                  # Example environment configuration
│   ├── .gitignore
│   ├── README.md
│   │
│   ├── src/
│   │   ├── types.ts                  # Domain models: Disability, Feature, Place, RoutePrefs,
│   │   │                             # Task, Alarm, Post, etc.
│   │   ├── theme.ts                  # Light/dark and high-contrast themes, text scaling
│   │   │
│   │   ├── context/
│   │   │   ├── AuthContext.tsx       # Supabase authentication and demo mode
│   │   │   └── ProfileContext.tsx    # Profile, tasks, alarms and offline-first sync
│   │   │
│   │   ├── components/
│   │   │   ├── ui.tsx                # Reusable UI components
│   │   │   ├── TaskList.tsx          # Today's task list
│   │   │   ├── RoutePrefsCard.tsx    # Accessible route preferences editor
│   │   │   └── FeatureBadges.tsx     # Accessibility status indicators
│   │   │
│   │   ├── screens/
│   │   │   ├── AuthScreen.tsx        # Login and registration
│   │   │   ├── OnboardingScreen.tsx  # Disability, accessibility needs and display setup
│   │   │   ├── HomeScreen.tsx        # Home navigation stack
│   │   │   │   └── home/
│   │   │   │       ├── HomeMenu.tsx
│   │   │   │       ├── TodayScreen.tsx
│   │   │   │       ├── AlarmsScreen.tsx
│   │   │   │       ├── CalendarScreen.tsx
│   │   │   │       ├── CommunityScreen.tsx
│   │   │   │       ├── ProfileScreen.tsx
│   │   │   │       └── types.ts
│   │   │   │
│   │   │   ├── NavigateScreen.tsx   # Accessible navigation
│   │   │   │   └── navigate/
│   │   │   │       ├── PlacesScreen.tsx
│   │   │   │       ├── DetailScreen.tsx
│   │   │   │       ├── RouteScreen.tsx
│   │   │   │       ├── RouteSettingsScreen.tsx
│   │   │   │       ├── ReportSheet.tsx
│   │   │   │       ├── PlaceMarker.tsx
│   │   │   │       ├── PlaceCard.tsx
│   │   │   │       ├── FiltersPanel.tsx
│   │   │   │       ├── Legend.tsx
│   │   │   │       ├── usePlaces.ts
│   │   │   │       ├── usePlaceReports.ts
│   │   │   │       └── helpers/
│   │   │   │
│   │   │   ├── ChatScreen.tsx        # AI assistant chat with text-to-speech
│   │   │   ├── VisualScreen.tsx      # Camera/gallery image descriptions using AI
│   │   │   └── SettingsScreen.tsx    # Profile, display and data settings
│   │   │
│   │   ├── services/
│   │   │   ├── supabase.ts           # Supabase client and session persistence
│   │   │   ├── apiAuth.ts            # API URL and Bearer token handling
│   │   │   ├── placesApi.ts          # Places API, validation and offline cache
│   │   │   ├── curatedPlaces.ts      # Curated places from Supabase
│   │   │   ├── curatedLogic.ts       # Curated places and OpenStreetMap merging
│   │   │   ├── placeStore.ts         # Shared place state
│   │   │   ├── routing.ts            # Accessible route requests
│   │   │   ├── assistant.ts          # AI chat and image description API
│   │   │   ├── chatPlaces.ts         # Places accessible to the AI assistant
│   │   │   ├── reports.ts            # Visitor accessibility reports
│   │   │   ├── reportLogic.ts        # Report counting and validation rules
│   │   │   ├── accessibility.ts      # Accessibility verdict engine
│   │   │   ├── community.ts          # Community feed
│   │   │   ├── cloud.ts              # Supabase cloud operations
│   │   │   ├── sync.ts               # Offline and online data synchronization
│   │   │   └── alarms.ts             # Local notification scheduling
│   │   │
│   │   ├── data/
│   │   │   └── places.ts             # Clearly labelled fictional demo places
│   │   │
│   │   └── utils/
│   │       ├── date.ts
│   │       ├── id.ts
│   │       └── routePrefs.ts
│   │
│   ├── supabase/
│   │   ├── schema.sql                # Main database schema
│   │   └── migrations/
│   │       ├── 004_place_reports.sql
│   │       ├── 006_osm_places_mirror.sql
│   │       ├── 007_curated_places_table.sql
│   │       ├── 007_curated_places_import.sql
│   │       ├── 008_more_curated_places.sql
│   │       ├── 009_oku_friendly_places.sql
│   │       └── 010_more_green_places.sql
│   │
│   └── tests/                        # 28 unit tests
│       ├── accessibility logic
│       ├── curated places
│       ├── chat places
│       └── photo description
│
└── OkuAssistServer/                  # FastAPI backend
    ├── AI chat and image description
    ├── Accessible route generation
    ├── Places API
    ├── OpenStreetMap data mirror
    └── Place import and management scripts```

    schema.sql
    migrations/           004_place_reports, 006_osm_places_mirror,
                          007_curated_places_table + import, 008_more_curated_places,
                          009_oku_friendly_places, 010_more_green_places

  tests/                  28 unit tests 
