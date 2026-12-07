import { CuratedPlace, boundingBox, rowToPlace } from './curatedLogic';
import { supabase } from './supabase';

/**
 * Global search: curated places whose name, type or area contains the text, anywhere in Malaysia.
 * Used by the search bar, so it finds places outside the area currently shown on the map.
 * Never throws: if the search cannot run, the results are simply empty.
 */
export async function searchCuratedPlaces(text: string, limit = 40): Promise<CuratedPlace[]> {
  if (!supabase) return [];
  // characters that would change the meaning of the .or() filter string
  const q = text.trim().replace(/[%_,()'"]|null/g, '');
  if (q.length < 2) return [];
  try {
    const { data, error } = await supabase
      .from('curated_places')
      .select('*')
      .or(`name.ilike.%${q}%,category.ilike.%${q}%,area.ilike.%${q}%`)
      .limit(limit);
    if (error) {
      console.warn('Could not search curated places:', error.message);
      return [];
    }
    return (data ?? []).map((r: unknown) => rowToPlace(r)).filter((p: CuratedPlace | null): p is CuratedPlace => p !== null);
  } catch (e) {
    console.warn('Could not search curated places:', e);
    return [];
  }
}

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
