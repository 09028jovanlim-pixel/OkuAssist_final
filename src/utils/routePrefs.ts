import { MaxSlope, RoutePrefs } from '../types';

export const DEFAULT_ROUTE_PREFS: RoutePrefs = {
  stepFree: true,
  maxSlope: 'gentle',
  maxDistanceM: null,
  restEveryM: null,
};

export const SLOPE_OPTIONS: { value: MaxSlope; label: string; hint: string }[] = [
  { value: 'gentle', label: 'Gentle', hint: 'about 6% or less (a gentle ramp)' },
  { value: 'moderate', label: 'Moderate', hint: 'about 10% or less' },
  { value: 'any', label: 'Any slope', hint: 'steep parts are still shown' },
];

export const DISTANCE_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'No limit' },
  { value: 300, label: '300 m' },
  { value: 500, label: '500 m' },
  { value: 1000, label: '1 km' },
  { value: 2000, label: '2 km' },
];

export const REST_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'Off' },
  { value: 100, label: 'Every 100 m' },
  { value: 200, label: 'Every 200 m' },
  { value: 400, label: 'Every 400 m' },
];

const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : null;

/** Accepts anything (old saved data, a database value) and returns safe route settings. */
export function normalizeRoutePrefs(raw: unknown): RoutePrefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const slope: MaxSlope = r.maxSlope === 'moderate' || r.maxSlope === 'any' ? r.maxSlope : 'gentle';
  return {
    stepFree: typeof r.stepFree === 'boolean' ? r.stepFree : true,
    maxSlope: slope,
    maxDistanceM: num(r.maxDistanceM),
    restEveryM: num(r.restEveryM),
  };
}

export function describePrefs(p: RoutePrefs): string {
  const slope = SLOPE_OPTIONS.find((o) => o.value === p.maxSlope)!;
  return [
    p.stepFree ? 'Step-free' : 'Steps allowed',
    `${slope.label.toLowerCase()} slopes`,
    p.maxDistanceM ? `max ${p.maxDistanceM >= 1000 ? p.maxDistanceM / 1000 + ' km' : p.maxDistanceM + ' m'}` : 'no distance limit',
    p.restEveryM ? `rest point every ${p.restEveryM} m` : 'no rest points',
  ].join(' · ');
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

export function formatDuration(s: number): string {
  const min = Math.max(1, Math.round(s / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
}
