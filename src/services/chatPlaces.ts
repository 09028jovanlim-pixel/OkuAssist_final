import { Place } from '../types';
import { PlaceReports } from './reportLogic';

/** The server accepts at most 60 places per question. */
export const MAX_CHAT_PLACES = 50;

export interface ChatPlaceOut {
  id: string;
  name: string;
  category: string;
  area: string;
  lat: number;
  lng: number;
  features: Record<string, { status: string; source: string; verifiedOn?: string }>;
  reports?: { features: Record<string, { problems: number; oks: number }> };
  phone?: string;
  info?: string;
}

const known = (p: Place) => Object.values(p.features).filter((f) => f && f.status !== 'unknown').length;

/** Which places the chat gets to see: the ones with the most known facts first, so it is not given empty ones. */
export function pickChatPlaces(places: Place[], max = MAX_CHAT_PLACES): Place[] {
  return [...places].sort((a, b) => known(b) - known(a)).slice(0, max);
}

/** The places in the shape the server's /chat expects. Only facts the map already shows are sent. */
export function toChatPlaces(places: Place[], reports: Record<string, PlaceReports> = {}): ChatPlaceOut[] {
  return places.map((p) => {
    const features: ChatPlaceOut['features'] = {};
    for (const [key, f] of Object.entries(p.features)) {
      if (!f) continue;
      features[key] = { status: f.status, source: f.source, ...(f.verifiedOn ? { verifiedOn: f.verifiedOn } : {}) };
    }
    const r = reports[p.id];
    const rf: Record<string, { problems: number; oks: number }> = {};
    if (r) {
      for (const [key, v] of Object.entries(r.features)) {
        if (v && (v.problems > 0 || v.oks > 0)) rf[key] = { problems: v.problems, oks: v.oks };
      }
    }
    const out: ChatPlaceOut = {
      id: p.id,
      name: p.name,
      category: p.category,
      area: p.area,
      lat: p.lat,
      lng: p.lng,
      features,
    };
    if (Object.keys(rf).length) out.reports = { features: rf };
    if (p.phone) out.phone = p.phone;
    if (p.info) out.info = p.info.slice(0, 400);
    return out;
  });
}
