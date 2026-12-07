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
OkuAssist/
  App.tsx                 entry: auth -> onboarding -> 5 tabs
  app.json                Expo config (package my.okuassist.app, EAS projectId)
  eas.json                cloud build profiles (preview = APK)
  package.json            scripts: start, android, ios, typecheck
  .env / .env.example     Supabase + API server URLs (never committed)
  README.md, .gitignore, babel.config.js, tsconfig.json

  src/
    types.ts              domain model (Disability, Feature, Place, RoutePrefs, ...)
    theme.ts              colors + text scale
    context/              AuthContext, ProfileContext (state + sync hub)
    components/           ui.tsx, TaskList, RoutePrefsCard, FeatureBadges
    screens/
      AuthScreen.tsx      login / sign up
      OnboardingScreen.tsx
      HomeScreen.tsx      -> home/  (HomeMenu, Today, Alarms, Calendar, Community, Profile)
      NavigateScreen.tsx  -> navigate/  (PlacesScreen, Detail, Route, RouteSettings,
                                         ReportSheet, PlaceMarker, PlaceCard, FiltersPanel,
                                         Legend, hooks, helpers)
      ChatScreen.tsx      AI assistant (+ text-to-speech)
      VisualScreen.tsx    photo description
      SettingsScreen.tsx
    services/             supabase, apiAuth, placesApi, curatedPlaces, curatedLogic,
                          placeStore, routing, assistant, chatPlaces, reports,
                          reportLogic, accessibility (verdict engine), community,
                          cloud, sync, alarms
    data/places.ts        demo places
    utils/                date, id, routePrefs

  supabase/
    schema.sql
    migrations/           004_place_reports, 006_osm_places_mirror,
                          007_curated_places_table + import, 008_more_curated_places,
                          009_oku_friendly_places, 010_more_green_places

  tests/                  28 unit tests 
