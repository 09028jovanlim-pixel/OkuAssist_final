import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feature, FeatureInfo, Place } from '../types';
import { API_URL, authHeader } from './apiAuth';

export class PlacesFetchError extends Error {}

export interface PlacesResult {
  places: Place[];
  /** date the server got the map data (YYYY-MM-DD) */
  fetchedAt: string;
  /** more places exist here than were returned */
  truncated: boolean;
  fromCache: boolean;
}

type Center = { latitude: number; longitude: number };

const FEATURES: Feature[] = [
  'ramp', 'workingLift', 'accessibleToilet', 'smoothPath', 'wideDoors', 'autoDoor',
  'tactilePaving', 'audioSignals', 'visualAlerts', 'quietSpace', 'okuParking',
];
const STATUSES = ['yes', 'no', 'unknown'];
const SOURCES = ['official', 'community', 'ai-photo', 'osm'];

const CACHE_PREFIX = 'oku.places.v1.';
const INDEX_KEY = 'oku.places.index.v1';
const MAX_CACHED_AREAS = 8;

const cacheKey = (c: Center, radius: number) => `${CACHE_PREFIX}${c.latitude.toFixed(2)},${c.longitude.toFixed(2)},${radius}`;

/** Checks one place from the server and returns a clean copy, or null if it is unusable. */
export function normalizePlace(raw: any): Place | null {
  if (!raw || typeof raw.id !== 'string' || typeof raw.name !== 'string') return null;
  if (typeof raw.lat !== 'number' || typeof raw.lng !== 'number') return null;
  const features: Place['features'] = {};
  for (const f of FEATURES) {
    const v = raw.features?.[f];
    if (v && STATUSES.includes(v.status) && SOURCES.includes(v.source)) {
      const info: FeatureInfo = { status: v.status, source: v.source };
      if (typeof v.verifiedOn === 'string') info.verifiedOn = v.verifiedOn;
      if (typeof v.note === 'string') info.note = v.note;
      features[f] = info;
    }
  }
  const place: Place = {
    id: raw.id,
    name: raw.name,
    category: typeof raw.category === 'string' ? raw.category : 'Place',
    area: typeof raw.area === 'string' ? raw.area : '',
    lat: raw.lat,
    lng: raw.lng,
    features,
    route: [],
  };
  if (typeof raw.phone === 'string') place.phone = raw.phone;
  if (typeof raw.osmUrl === 'string') place.osmUrl = raw.osmUrl;
  if (typeof raw.info === 'string') place.info = raw.info;
  return place;
}

async function saveCache(c: Center, radius: number, result: PlacesResult): Promise<void> {
  try {
    const key = cacheKey(c, radius);
    await AsyncStorage.setItem(key, JSON.stringify({ ...result, fromCache: undefined }));
    const raw = await AsyncStorage.getItem(INDEX_KEY);
    const index: string[] = raw ? JSON.parse(raw) : [];
    const next = [key, ...index.filter((k) => k !== key)];
    for (const old of next.slice(MAX_CACHED_AREAS)) await AsyncStorage.removeItem(old);
    await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(next.slice(0, MAX_CACHED_AREAS)));
  } catch {
    // The cache is only a convenience
  }
}

/** The last list saved for this area, for when the server cannot be reached. */
export async function readCachedPlaces(c: Center, radius: number): Promise<PlacesResult | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(c, radius));
    if (!raw) return null;
    const data = JSON.parse(raw);
    const places = ((data.places ?? []) as unknown[]).map(normalizePlace).filter((p): p is Place => p !== null);
    if (!places.length) return null;
    return { places, fetchedAt: String(data.fetchedAt ?? ''), truncated: !!data.truncated, fromCache: true };
  } catch {
    return null;
  }
}

/** Real places around a point, from your server (which reads OpenStreetMap). */
export async function fetchNearbyPlaces(c: Center, radius: number): Promise<PlacesResult> {
  if (!API_URL) {
    throw new PlacesFetchError('The server is not set up. Add EXPO_PUBLIC_API_URL to the app .env file.');
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 70_000);
  try {
    const url = `${API_URL}/places?lat=${c.latitude}&lng=${c.longitude}&radius=${radius}`;
    const res = await fetch(url, { headers: await authHeader(), signal: ctrl.signal });
    if (!res.ok) {
      let detail = '';
      try {
        const body = await res.json();
        if (typeof body.detail === 'string') detail = body.detail;
      } catch {
        // not JSON
      }
      throw new PlacesFetchError(detail || `The server returned an error (${res.status}).`);
    }
    const data = await res.json();
    const places = ((data.places ?? []) as unknown[]).map(normalizePlace).filter((p): p is Place => p !== null);
    const result: PlacesResult = {
      places,
      fetchedAt: String(data.fetched_at ?? ''),
      truncated: !!data.truncated,
      fromCache: false,
    };
    void saveCache(c, radius, result);
    return result;
  } catch (e) {
    if (e instanceof PlacesFetchError) throw e;
    const why = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    console.warn('Places request failed:', API_URL, why);
    throw new PlacesFetchError(
      'Could not reach the server. Check that it is running and that your phone has a connection.' +
        `\n\nAddress the app used: ${API_URL}\nTechnical detail: ${why}`
    );
  } finally {
    clearTimeout(timer);
  }
}
