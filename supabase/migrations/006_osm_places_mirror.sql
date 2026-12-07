-- ===== OpenStreetMap places mirror (run once in Supabase: SQL Editor > New query > paste > Run) =====
-- Safe to run twice.
--
-- A copy of the OpenStreetMap places the server has already fetched, kept in your own Supabase
-- project. The server reads this table FIRST when the app asks for places, so the shared public
-- map servers (Overpass) only need to work when an area is fetched for the very first time, or
-- when you refresh the copy with:
--     python -m app.refresh_mirror        (in the OkuAssistServer folder)
--
-- This table is for the SERVER only: it is written and read with the service role key
-- (SUPABASE_SERVICE_KEY in the server .env). The phone app never reads it directly and anon /
-- authenticated users get nothing, so no RLS policies are opened. The app's curated_places
-- rows still override this data on the phone, exactly as before.

create table if not exists public.osm_places (
  id         text primary key,                     -- "osm:node/123", same id the app already uses
  name       text not null check (char_length(name) between 1 and 120),
  category   text not null default 'Place',
  area       text not null default '',
  lat        double precision not null,
  lng        double precision not null,
  features   jsonb not null default '{}'::jsonb,  -- same shape the /places API returns
  phone      text,
  osm_url    text,
  info       text,
  fetched_at date not null default current_date,  -- when this row was last refreshed from OpenStreetMap
  updated_at timestamptz not null default now()
);

create index if not exists osm_places_lat_idx on public.osm_places (lat);
create index if not exists osm_places_lng_idx on public.osm_places (lng);

alter table public.osm_places enable row level security;

-- No RLS policies on purpose: with RLS on and no policy, anon and authenticated cannot touch the
-- table. Only the service role (which bypasses RLS) can read and write it.
revoke all on public.osm_places from anon, authenticated;
-- some Supabase projects need this grant spelled out for the service role
grant select, insert, update, delete on public.osm_places to service_role;
