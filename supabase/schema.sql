-- OKU Assist database. Run this once in Supabase: SQL Editor > New query > paste > Run.
-- The app currently uses Supabase for LOGIN only. These tables are ready for when you move
-- profile, tasks, alarms and community from the phone into the database.
-- Not yet tested against a live project: review before using real user data.

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  disabilities text[] not null default '{}',
  needs text[] not null default '{}',
  text_scale numeric not null default 1,
  high_contrast boolean not null default false,
  speak_replies boolean not null default false,
  onboarded boolean not null default false,
  route_prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  time text,
  date date not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.alarms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default '',
  hour int not null check (hour between 0 and 23),
  minute int not null check (minute between 0 and 59),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null,
  category text not null check (category in ('tip', 'report', 'question')),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create table public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (post_id, user_id)
);

create table public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);

-- ---------- Row Level Security: this is what protects the data ----------
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.alarms enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_reports enable row level security;

-- Private data: each user can only see and change their own rows
create policy "own profile" on public.profiles
  for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "own tasks" on public.tasks
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own alarms" on public.alarms
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Community: any logged-in user can read; users can only write or delete as themselves
create policy "read posts" on public.posts for select to authenticated using (true);
create policy "write own posts" on public.posts
  for insert to authenticated with check (auth.uid() = author_id);
create policy "delete own posts" on public.posts
  for delete to authenticated using (auth.uid() = author_id);

create policy "read comments" on public.comments for select to authenticated using (true);
create policy "write own comments" on public.comments
  for insert to authenticated with check (auth.uid() = author_id);
create policy "delete own comments" on public.comments
  for delete to authenticated using (auth.uid() = author_id);

create policy "read likes" on public.post_likes for select to authenticated using (true);
create policy "like as myself" on public.post_likes
  for insert to authenticated with check (auth.uid() = user_id);
create policy "unlike as myself" on public.post_likes
  for delete to authenticated using (auth.uid() = user_id);

-- Reports: members can file and see only their own. Moderators read them in the Supabase dashboard.
create policy "file own report" on public.post_reports
  for insert to authenticated with check (auth.uid() = reporter_id);
create policy "see own reports" on public.post_reports
  for select to authenticated using (auth.uid() = reporter_id);

-- ---------- Create a profile row automatically when someone signs up ----------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Permissions for logged-in users ----------
-- Row Level Security (above) limits WHICH rows a user can touch.
-- These grants decide whether logged-in users may use the tables at all. Both are needed.
-- (Some Supabase projects do not grant this automatically to new tables.)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.alarms to authenticated;
grant select, insert, delete on public.posts to authenticated;
grant select, insert, delete on public.comments to authenticated;
grant select, insert, delete on public.post_likes to authenticated;
grant select, insert on public.post_reports to authenticated;

-- ===== Place reports (same as migrations/004_place_reports.sql) =====
-- Run this ONCE in Supabase: SQL Editor > New query > paste > Run. Safe to run twice.
-- Lets users report a problem ("lift broken") or confirm a feature worked ("lift was fine") at a place.
-- Reports older than 90 days stop counting.

create table if not exists public.place_reports (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  place_id   text not null check (char_length(place_id) between 1 and 100),
  place_name text check (char_length(place_name) <= 120),
  feature    text check (feature in ('ramp', 'workingLift', 'accessibleToilet', 'okuParking', 'smoothPath')),
  kind       text not null check (kind in ('problem', 'ok')),
  category   text check (char_length(category) <= 60),
  created_at timestamptz not null default now()
);

create index if not exists place_reports_place_idx on public.place_reports (place_id, created_at desc);

-- One report of the same kind, for the same place and feature, per person per day (stops accidental double taps and spam).
create unique index if not exists place_reports_once_a_day
  on public.place_reports (user_id, place_id, (coalesce(feature, '')), kind, (((created_at at time zone 'utc')::date)));

alter table public.place_reports enable row level security;

drop policy if exists "place_reports insert own" on public.place_reports;
create policy "place_reports insert own" on public.place_reports
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "place_reports read own" on public.place_reports;
create policy "place_reports read own" on public.place_reports
  for select to authenticated using (auth.uid() = user_id);

-- Everyone who is logged in may read the last 90 days of reports, WITHOUT who sent them.
-- "reporter" is a scrambled code that is different for every place, so it only lets the app count
-- how many different people reported, and cannot link a person across places.
create or replace view public.place_reports_public as
  select place_id, feature, kind, created_at, md5(user_id::text || ':' || place_id) as reporter
  from public.place_reports
  where created_at > now() - interval '90 days';

-- Grants (without these you get "permission denied")
revoke all on public.place_reports from anon;
revoke all on public.place_reports_public from anon;
grant select, insert on public.place_reports to authenticated;
grant select on public.place_reports_public to authenticated;

-- ===== OpenStreetMap places mirror (same as migrations/006_osm_places_mirror.sql) =====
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

-- ===== Curated places (same as migrations/007_curated_places_import.sql, which also imports the 453 places) =====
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
revoke all on public.osm_places from anon, authenticated;
