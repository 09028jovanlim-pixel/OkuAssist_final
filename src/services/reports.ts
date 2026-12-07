import { Feature } from '../types';
import { PlaceReports, ReportRow, emptyReports, summarizeReports } from './reportLogic';
import { supabase } from './supabase';

export class ReportError extends Error {}

export interface ReportInput {
  placeId: string;
  placeName: string;
  /** null for "information is wrong" or "other" */
  feature: Feature | null;
  kind: 'problem' | 'ok';
  category: string;
}

const TTL_MS = 5 * 60_000;
const cache = new Map<string, { at: number; value: PlaceReports }>();

/** Saves one report online. Throws ReportError with a message the user can read. */
export async function submitReport(r: ReportInput): Promise<void> {
  if (!supabase) throw new ReportError('Reports need an online account. Add your Supabase keys to the app .env file.');
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new ReportError('Please log in to send a report.');

  const { error } = await supabase.from('place_reports').insert({
    place_id: r.placeId,
    place_name: r.placeName.slice(0, 120),
    feature: r.feature,
    kind: r.kind,
    category: r.category.slice(0, 60),
  });
  if (error) {
    const msg = error.message ?? '';
    if (error.code === '23505') throw new ReportError('You already sent this report today. Thank you.');
    if (error.code === '42P01' || error.code === 'PGRST205' || /permission denied|does not exist|schema cache/i.test(msg)) {
      throw new ReportError('Reports are not set up yet. Run migration 004_place_reports.sql in Supabase.');
    }
    if (/fetch|network/i.test(msg)) throw new ReportError('Could not send. Check your connection and try again.');
    throw new ReportError('Could not save the report. Please try again.');
  }
  cache.delete(r.placeId);
}

/**
 * Recent reports (last 90 days) for these places, as counts of different people.
 * Never throws: if reports cannot be loaded, places simply have none.
 */
export async function fetchReports(placeIds: string[], force = false): Promise<Record<string, PlaceReports>> {
  const out: Record<string, PlaceReports> = {};
  if (!supabase || placeIds.length === 0) return out;

  const now = Date.now();
  const missing: string[] = [];
  for (const id of placeIds) {
    const hit = cache.get(id);
    if (hit && !force && now - hit.at < TTL_MS) out[id] = hit.value;
    else missing.push(id);
  }

  for (let i = 0; i < missing.length; i += 80) {
    const chunk = missing.slice(i, i + 80);
    try {
      const { data, error } = await supabase
        .from('place_reports_public')
        .select('place_id, feature, kind, created_at, reporter')
        .in('place_id', chunk)
        .limit(3000);
      if (error) {
        console.warn('Could not load reports:', error.message);
        continue;
      }
      const summary = summarizeReports((data ?? []) as ReportRow[]);
      for (const id of chunk) {
        const value = summary[id] ?? emptyReports();
        cache.set(id, { at: now, value });
        out[id] = value;
      }
    } catch (e) {
      console.warn('Could not load reports:', e);
    }
  }
  return out;
}
