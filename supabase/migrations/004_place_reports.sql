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
