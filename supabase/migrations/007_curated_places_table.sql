-- ===== Curated places: table creation (run this in the Supabase SQL editor) =====
-- This is the small table part of 007. The 953 place rows themselves are too large for the SQL
-- editor, so they are imported by the server script instead:
--     python -m app.import_curated        (in the OkuAssistServer folder, .env with SUPABASE_SERVICE_KEY)
-- Safe to run twice.

create table if not exists public.curated_places (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 120),
  category         text not null default 'Place',
  area             text not null default '',
  lat              double precision not null check (lat between -90 and 90),
  lng              double precision not null check (lng between -180 and 180),
  phone            text,
  osm_ref          text check (osm_ref is null or osm_ref ~ '^(node|way|relation)/[0-9]+$'),
  checked_on       text check (checked_on is null or checked_on ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  notes            text,
  source           text not null default 'community' check (source in ('official', 'community')),
  ramp             text check (ramp in ('yes', 'no')),
  working_lift     text check (working_lift in ('yes', 'no')),
  accessible_toilet text check (accessible_toilet in ('yes', 'no')),
  smooth_path      text check (smooth_path in ('yes', 'no')),
  wide_doors       text check (wide_doors in ('yes', 'no')),
  auto_door        text check (auto_door in ('yes', 'no')),
  tactile_paving   text check (tactile_paving in ('yes', 'no')),
  audio_signals    text check (audio_signals in ('yes', 'no')),
  visual_alerts    text check (visual_alerts in ('yes', 'no')),
  quiet_space      text check (quiet_space in ('yes', 'no')),
  oku_parking      text check (oku_parking in ('yes', 'no'))
);

create unique index if not exists curated_places_spot_idx on public.curated_places (name, lat, lng);

alter table public.curated_places enable row level security;

drop policy if exists "read curated places" on public.curated_places;
create policy "read curated places" on public.curated_places
  for select to authenticated using (true);
grant select on public.curated_places to authenticated;
-- the server writes with the service role; some projects need this grant spelled out
grant select, insert, update, delete on public.curated_places to service_role;
