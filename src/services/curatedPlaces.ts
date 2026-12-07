import { CuratedPlace, boundingBox, rowToPlace } from './curatedLogic';
import { supabase } from './supabase';

/**
 * Places you added in Supabase (table curated_places) around a point.
 * Never throws: if they cannot be loaded, the map simply shows the OpenStreetMap places.
 */
export async function fetchCuratedPlaces(
  center: { latitude: number; longitude: number },
  radiusM: number
): Promise<CuratedPlace[]> {
  if (!supabase) return [];
  const b = boundingBox(center.latitude, center.longitude, radiusM);
  try {
    const { data, error } = await supabase
      .from('curated_places')
      .select('*')
      .gte('lat', b.minLat)
      .lte('lat', b.maxLat)
      .gte('lng', b.minLng)
      .lte('lng', b.maxLng)
      .limit(300);
    if (error) {
      console.warn('Could not load curated places (did you run migration 005?):', error.message);
      return [];
    }
    return (data ?? []).map((r: unknown) => rowToPlace(r)).filter((p: CuratedPlace | null): p is CuratedPlace => p !== null);
  } catch (e) {
    console.warn('Could not load curated places:', e);
    return [];
  }
}
