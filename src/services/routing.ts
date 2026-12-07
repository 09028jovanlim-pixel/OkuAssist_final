import { RoutePrefs } from '../types';
import { API_URL, authHeader } from './apiAuth';

export interface RoutePiece {
  level: 'ok' | 'steep' | 'unknown';
  coordinates: { latitude: number; longitude: number }[];
}

export interface RouteResult {
  profile: string;
  distance_m: number;
  duration_s: number;
  ascent_m: number | null;
  descent_m: number | null;
  max_slope_label: string | null;
  slope_limit_applied: boolean;
  pieces: RoutePiece[];
  rest_points: { latitude: number; longitude: number; at_m: number }[];
  steps: { text: string; distance_m: number }[];
  warnings: string[];
  /** set when no step-free route was found and a normal walking route is shown instead */
  fallback_note: string | null;
  start_gap_m: number;
  end_gap_m: number;
  data_note: string;
}

export class RouteFetchError extends Error {}

/** Asks your FastAPI server for a route. Throws RouteFetchError with a message the user can read. */
export async function fetchRoute(
  origin: { latitude: number; longitude: number },
  destination: { latitude: number; longitude: number },
  prefs: RoutePrefs
): Promise<RouteResult> {
  if (!API_URL) {
    throw new RouteFetchError('The route server is not set up. Add EXPO_PUBLIC_API_URL to the app .env file.');
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 70_000);
  try {
    const res = await fetch(`${API_URL.replace(/\/$/, '')}/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
      body: JSON.stringify({
        origin: { lat: origin.latitude, lng: origin.longitude },
        destination: { lat: destination.latitude, lng: destination.longitude },
        prefs: {
          step_free: prefs.stepFree,
          max_slope: prefs.maxSlope,
          max_distance_m: prefs.maxDistanceM,
          rest_every_m: prefs.restEveryM,
        },
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      let detail = '';
      try {
        const body = await res.json();
        if (typeof body.detail === 'string') detail = body.detail;
      } catch {
        // not JSON
      }
      throw new RouteFetchError(detail || `The route server returned an error (${res.status}).`);
    }
    return (await res.json()) as RouteResult;
  } catch (e) {
    if (e instanceof RouteFetchError) throw e;
    throw new RouteFetchError(
      'Could not reach the route server. Check that it is running and your phone is on the same Wi-Fi.'
    );
  } finally {
    clearTimeout(timer);
  }
}
