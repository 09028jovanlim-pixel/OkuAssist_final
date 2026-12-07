import { Feature } from '../types';

/** How long a report counts. The database view uses the same 90 days. */
export const REPORT_DAYS = 90;
/** How many different visitors must say "it was fine" before the app treats a feature as confirmed. */
export const MIN_CONFIRMATIONS = 2;

export interface ReportRow {
  place_id: string;
  feature: Feature | null;
  kind: 'problem' | 'ok';
  created_at: string;
  /** scrambled code, different for every place: only used to count different people */
  reporter: string;
}

export interface FeatureReports {
  /** different people who reported a problem */
  problems: number;
  /** different people who said it was fine */
  oks: number;
}

export interface PlaceReports {
  features: Partial<Record<Feature, FeatureReports>>;
  /** problem reports not about one feature ("information is wrong", "other") */
  general: number;
}

export const emptyReports = (): PlaceReports => ({ features: {}, general: 0 });

/** Counts different people per place and feature, ignoring reports older than REPORT_DAYS. */
export function summarizeReports(rows: ReportRow[], now = new Date()): Record<string, PlaceReports> {
  const cutoff = now.getTime() - REPORT_DAYS * 86_400_000;
  const sets: Record<string, { problem: Map<string, Set<string>>; ok: Map<string, Set<string>>; general: Set<string> }> = {};

  for (const row of rows) {
    const t = new Date(row.created_at).getTime();
    if (!Number.isFinite(t) || t < cutoff) continue;
    const s = (sets[row.place_id] ??= { problem: new Map(), ok: new Map(), general: new Set() });
    if (!row.feature) {
      if (row.kind === 'problem') s.general.add(row.reporter);
      continue;
    }
    const map = row.kind === 'ok' ? s.ok : s.problem;
    if (!map.has(row.feature)) map.set(row.feature, new Set());
    map.get(row.feature)!.add(row.reporter);
  }

  const out: Record<string, PlaceReports> = {};
  for (const [placeId, s] of Object.entries(sets)) {
    const features: PlaceReports['features'] = {};
    for (const f of new Set([...s.problem.keys(), ...s.ok.keys()])) {
      features[f as Feature] = { problems: s.problem.get(f)?.size ?? 0, oks: s.ok.get(f)?.size ?? 0 };
    }
    out[placeId] = { features, general: s.general.size };
  }
  return out;
}
