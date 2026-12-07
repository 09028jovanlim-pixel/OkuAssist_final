import { Feature, FeatureInfo, Place } from '../types';

/** A place from your own Supabase table. `osmRef` (e.g. "node/123") says which OpenStreetMap place it corrects. */
export interface CuratedPlace extends Place {
  osmRef?: string;
}

/** Table column -> feature */
const COLUMNS: Record<string, Feature> = {
  ramp: 'ramp',
  working_lift: 'workingLift',
  accessible_toilet: 'accessibleToilet',
  smooth_path: 'smoothPath',
  wide_doors: 'wideDoors',
  auto_door: 'autoDoor',
  tactile_paving: 'tactilePaving',
  audio_signals: 'audioSignals',
  visual_alerts: 'visualAlerts',
  quiet_space: 'quietSpace',
  oku_parking: 'okuParking',
};

const MATCH_DISTANCE_M = 80;

export function haversineM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** A box around a point, for asking the database only for nearby rows. */
export function boundingBox(lat: number, lng: number, radiusM: number) {
  const dLat = radiusM / 111_320;
  const dLng = radiusM / (111_320 * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}

const today = (now: Date) => now.toISOString().slice(0, 10);

/** Turns one database row into a Place. Returns null if the row is unusable. Only 'yes' / 'no' columns count. */
export function rowToPlace(row: any, now = new Date()): CuratedPlace | null {
  if (!row || typeof row.id !== 'string' || typeof row.name !== 'string' || !row.name.trim()) return null;
  if (typeof row.lat !== 'number' || typeof row.lng !== 'number') return null;

  const source: 'official' | 'community' = row.source === 'official' ? 'official' : 'community';
  // A check date in the future would look "fresh" forever, so it is ignored
  const checked =
    typeof row.checked_on === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.checked_on) && row.checked_on <= today(now)
      ? row.checked_on
      : undefined;

  const features: Place['features'] = {};
  for (const [column, feature] of Object.entries(COLUMNS)) {
    const v = row[column];
    if (v === 'yes' || v === 'no') {
      const info: FeatureInfo = { status: v, source };
      if (checked) info.verifiedOn = checked;
      features[feature] = info;
    }
  }

  const place: CuratedPlace = {
    id: `cur:${row.id}`,
    name: row.name.trim(),
    category: typeof row.category === 'string' && row.category ? row.category : 'Place',
    area: typeof row.area === 'string' ? row.area : '',
    lat: row.lat,
    lng: row.lng,
    features,
    route: [],
  };
  if (typeof row.phone === 'string' && row.phone) place.phone = row.phone;
  if (typeof row.notes === 'string' && row.notes) place.info = row.notes;
  if (typeof row.osm_ref === 'string' && /^(node|way|relation)\/\d+$/.test(row.osm_ref)) place.osmRef = row.osm_ref;
  return place;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Puts your places and the OpenStreetMap places in one list.
 * A curated place that matches an OpenStreetMap place (by osm_ref, or the same name within 80 m) is merged into it:
 * the facts you checked replace the map's, facts you did not check stay as the map has them.
 * Everything else you added is a new place. The id of a merged place stays the OpenStreetMap id,
 * so visitor reports about it keep counting.
 */
export function mergePlaces(osm: Place[], curated: CuratedPlace[]): Place[] {
  const merged = new Map<string, Place>(osm.map((p) => [p.id, { ...p, features: { ...p.features } }]));
  const added: Place[] = [];

  for (const c of curated) {
    let target = c.osmRef ? merged.get(`osm:${c.osmRef}`) : undefined;
    if (!target) {
      const name = norm(c.name);
      for (const o of merged.values()) {
        if (norm(o.name) === name && haversineM(o.lat, o.lng, c.lat, c.lng) <= MATCH_DISTANCE_M) {
          target = o;
          break;
        }
      }
    }
    const { osmRef: _unused, ...plain } = c;
    if (target) {
      target.features = { ...target.features, ...c.features };
      if (c.phone) target.phone = c.phone;
      if (c.info) target.info = c.info;
    } else {
      added.push(plain);
    }
  }
  return [...added, ...merged.values()];
}
