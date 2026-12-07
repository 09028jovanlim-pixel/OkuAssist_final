import { PLACES } from '../data/places';
import { Place } from '../types';

/**
 * Remembers the places loaded in this session so the Detail and Route screens can look a place up by id.
 * Falls back to the built-in demo places.
 */
const store = new Map<string, Place>();
let current: Place[] = [];

export function putPlaces(list: Place[]): void {
  for (const p of list) store.set(p.id, p);
  current = list;
}

/** The places most recently loaded on the map. The Assistant tab uses these, so chat and map agree. */
export function listPlaces(): Place[] {
  return current;
}

export function getPlace(id: string): Place | undefined {
  return store.get(id) ?? PLACES.find((p) => p.id === id);
}
