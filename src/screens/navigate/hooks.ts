import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PLACES } from '../../data/places';
import { fetchCuratedPlaces, searchCuratedPlaces } from '../../services/curatedPlaces';
import { mergePlaces } from '../../services/curatedLogic';
import { PlacesFetchError, fetchNearbyPlaces, readCachedPlaces } from '../../services/placesApi';
import { putPlaces } from '../../services/placeStore';
import { PlaceReports } from '../../services/reportLogic';
import { fetchReports } from '../../services/reports';
import { Place } from '../../types';
import { Coords } from './navTypes';

/** live = OpenStreetMap loaded now; cache = saved OpenStreetMap list; curated = only your own places; demo = made-up examples */
export type PlacesInfo = {
  source: 'live' | 'cache' | 'curated' | 'demo';
  fetchedAt?: string;
  truncated?: boolean;
  /** how many places came from your own Supabase table */
  curatedCount?: number;
};

/**
 * Loads real places around a point. Falls back to the last saved list for that area if the server is down.
 * The search text is answered worldwide from the curated places in Supabase, so the search bar also
 * finds places that are not on the visible part of the map.
 */
export function usePlaces(search: string = '') {
  const [places, setPlaces] = useState<Place[]>([]);
  const [searched, setSearched] = useState<Place[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [info, setInfo] = useState<PlacesInfo | null>(null);
  const [error, setError] = useState('');
  const req = useRef(0);

  const query = search.trim().toLowerCase();

  // Global search: runs 300 ms after the typing stops, so Supabase is not asked on every letter
  useEffect(() => {
    if (query.length < 2) {
      setSearched((prev) => (prev.length ? [] : prev));
      return;
    }
    let alive = true;
    const timer = setTimeout(async () => {
      const found = await searchCuratedPlaces(query);
      if (alive) setSearched(found);
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [query]);

  // While searching, the searched places join the loaded ones (duplicates removed)
  const visible = useMemo(() => {
    if (query.length < 2) return places;
    const seen = new Set(places.map((p) => p.id));
    return [...places, ...searched.filter((p) => !seen.has(p.id))];
  }, [places, searched, query]);

  // The session store must also know the searched places, so Detail and Route work for them
  useEffect(() => {
    if (query.length >= 2) putPlaces(visible);
  }, [visible, query]);

  const load = useCallback(async (center: Coords, radius: number) => {
    const id = ++req.current;
    setStatus('loading');
    setError('');
    // OpenStreetMap places (through your server) and your own places (from Supabase) are asked for together
    const [osm, curatedResult] = await Promise.allSettled([
      fetchNearbyPlaces(center, radius),
      fetchCuratedPlaces(center, radius),
    ]);
    if (id !== req.current) return;
    const curated = curatedResult.status === 'fulfilled' ? curatedResult.value : [];

    if (osm.status === 'fulfilled') {
      const list = mergePlaces(osm.value.places, curated);
      putPlaces(list);
      setPlaces(list);
      setInfo({ source: 'live', fetchedAt: osm.value.fetchedAt, truncated: osm.value.truncated, curatedCount: curated.length });
      setStatus('ready');
      return;
    }

    const message = osm.reason instanceof PlacesFetchError ? osm.reason.message : 'Could not load places.';
    const cached = await readCachedPlaces(center, radius);
    if (id !== req.current) return;
    setError(message);
    if (cached) {
      const list = mergePlaces(cached.places, curated);
      putPlaces(list);
      setPlaces(list);
      setInfo({ source: 'cache', fetchedAt: cached.fetchedAt, truncated: cached.truncated, curatedCount: curated.length });
      setStatus('ready');
    } else if (curated.length > 0) {
      // The map data is not available, but your own places are
      putPlaces(curated);
      setPlaces(curated);
      setInfo({ source: 'curated', curatedCount: curated.length });
      setStatus('ready');
    } else {
      setPlaces([]);
      setInfo(null);
      setStatus('error');
    }
  }, []);

  /** The built-in made-up places. Only when the user asks for them. */
  const showDemo = useCallback(() => {
    req.current++;
    putPlaces(PLACES);
    setPlaces(PLACES);
    setInfo({ source: 'demo' });
    setError('');
    setStatus('ready');
  }, []);

  return { places: visible, status, info, error, load, showDemo };
}

/** Recent visitor reports for some places. `reload(true)` asks again, e.g. after sending a report. */
export function usePlaceReports(ids: string[]) {
  const [reports, setReports] = useState<Record<string, PlaceReports>>({});
  const key = ids.join('|');

  const reload = useCallback(
    async (force = false) => {
      const r = await fetchReports(ids, force);
      setReports((prev) => ({ ...prev, ...r }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  );

  useEffect(() => {
    let alive = true;
    fetchReports(ids).then((r) => alive && setReports((prev) => ({ ...prev, ...r })));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { reports, reload };
}
