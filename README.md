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

    ├── supabase/
    │   ├── schema.sql                  # Full database schema
    │   └── migrations/
    │       ├── 004_place_reports.sql   # Visitor reports table
    │       ├── 006_osm_places_mirror.sql
    │       │                            # OSM mirror table (server-only, service-role access)
    │       ├── 007_curated_places_table.sql
    │       │                            # Curated places table
    │       ├── 007_curated_places_import.sql
    │       │                            # Import 453 curated places
    │       ├── 008_more_curated_places.sql
    │       │                            # Import 500 additional places
    │       ├── 009_oku_friendly_places.sql
    │       │                            # Import 300 green-tick places
    │       └── 010_more_green_places.sql
    │                                    # Import 500 additional green-tick places
    │
    └── tests/                           # 28 unit tests
        ├── Accessibility logic
        ├── Curated places
        ├── Chat places
        └── Photo description


OkuAssistServer/                         # FastAPI backend (deployed on Render)
│
├── app/
│   ├── main.py                          # API routes: /health, /chat, /describe,
│   │                                    # /places, /route
│   ├── config.py                        # Environment configuration (LLM, ORS,
│   │                                    # Supabase keys and mirror settings)
│   ├── auth.py                          # Supabase token verification
│   ├── agent.py                         # AI agent loop and tool calling
│   ├── tools.py                         # Safe tools available to the AI
│   ├── prompt.py                        # AI instructions and safety rules
│   │                                    # Cannot override accessibility.py
│   ├── accessibility.py                 # Server-side accessibility verdict rules
│   ├── places_data.py                   # Demo places
│   ├── places_osm.py                    # Live OpenStreetMap places (Overpass,
│   │                                    # retries and 6-hour cache)
│   ├── places_mirror.py                 # Supabase mirror (read first, write back,
│   │                                    # outage fallback)
│   ├── refresh_mirror.py                # CLI: populate mirror for 24 areas
│   ├── import_curated.py                # CLI: import curated places into Supabase
│   ├── routing.py                       # OpenRouteService routing (wheelchair
│   │                                    # profile, 100 km limit)
│   ├── route_analysis.py                # Slope analysis, rest points and warnings
│   ├── schemas.py                       # API request and response schemas
│   ├── check_places.py                  # CLI: test Overpass server responses
│   └── check_route.py                   # CLI: test routing locally
│
├── tests/                               # 104 unit tests
│
├── requirements.txt                     # Python dependencies
├── DEPLOY.md                            # Render deployment instructions
├── README.md                            # Backend documentation

```

    schema.sql
    migrations/           004_place_reports, 006_osm_places_mirror,
                          007_curated_places_table + import, 008_more_curated_places,
                          009_oku_friendly_places, 010_more_green_places

  tests/                  28 unit tests 
