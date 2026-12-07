import { Disability, Feature, Place } from '../types';
import { MIN_CONFIRMATIONS, PlaceReports } from './reportLogic';

export const FEATURE_LABELS: Record<Feature, string> = {
  ramp: 'Step-free entrance or ramp',
  workingLift: 'Lift is working',
  accessibleToilet: 'Wheelchair-accessible toilet',
  smoothPath: 'Safe, smooth pedestrian path',
  wideDoors: 'Wide doorways',
  autoDoor: 'Automatic door',
  tactilePaving: 'Tactile paving',
  audioSignals: 'Audio crossing signals',
  visualAlerts: 'Visual alerts / display boards',
  quietSpace: 'Quiet / low-stimulation space',
  okuParking: 'OKU parking bay',
};

export const DISABILITY_LABELS: Record<Disability, string> = {
  wheelchair: 'Wheelchair / mobility',
  visual: 'Blind / low vision',
  hearing: 'Deaf / hard of hearing',
  cognitive: 'Learning / cognitive / autism',
  dexterity: 'Limited hand or arm use',
};

/** Suggested starting needs per disability. The user can edit these. */
export const DISABILITY_DEFAULT_NEEDS: Record<Disability, Feature[]> = {
  wheelchair: ['ramp', 'workingLift', 'accessibleToilet', 'smoothPath', 'wideDoors', 'okuParking'],
  visual: ['tactilePaving', 'audioSignals', 'smoothPath'],
  hearing: ['visualAlerts'],
  cognitive: ['quietSpace'],
  dexterity: ['autoDoor', 'accessibleToilet'],
};

export type Verdict = 'suitable' | 'check' | 'unsuitable';

export interface Assessment {
  verdict: Verdict;
  /** Needs the data says are NOT met */
  missing: Feature[];
  /** Needs with no data at all */
  unknown: Feature[];
  /** Needs reported as met, but data is old or unverified */
  stale: Feature[];
  /** Needs where a visitor reported a problem in the last 90 days */
  reported: Feature[];
  /** Needs the data could not confirm, but 2+ different visitors said they were fine (last 90 days) */
  communityOk: Feature[];
}

const STALE_AFTER_DAYS = 180;

function daysSince(iso?: string, now = new Date()): number {
  if (!iso) return Infinity;
  return (now.getTime() - new Date(iso).getTime()) / 86_400_000;
}

/**
 * The key reliability rule: the app never says "suitable" on guesses.
 * Missing or old data downgrades the result to "check" instead of "suitable".
 */
export function assessPlace(
  place: Place,
  needs: Feature[],
  now = new Date(),
  reports?: PlaceReports
): Assessment {
  const missing: Feature[] = [];
  const unknown: Feature[] = [];
  const stale: Feature[] = [];
  const reported: Feature[] = [];
  const communityOk: Feature[] = [];

  for (const need of needs) {
    const info = place.features[need];
    const r = reports?.features[need];
    const state: 'missing' | 'unknown' | 'stale' | 'ok' =
      !info || info.status === 'unknown'
        ? 'unknown'
        : info.status === 'no'
        ? 'missing'
        : info.source === 'ai-photo' || daysSince(info.verifiedOn, now) > STALE_AFTER_DAYS
        ? 'stale'
        : 'ok';

    // The data already says "not available": a visitor's "it was fine" does not override it
    if (state === 'missing') missing.push(need);
    // One recent problem report is enough to ask the user to check (safe side)
    else if (r && r.problems >= 1) reported.push(need);
    // It takes two different visitors to turn "not sure" into "confirmed"
    else if ((state === 'unknown' || state === 'stale') && r && r.oks >= MIN_CONFIRMATIONS) communityOk.push(need);
    else if (state === 'unknown') unknown.push(need);
    else if (state === 'stale') stale.push(need);
  }

  const verdict: Verdict = missing.length
    ? 'unsuitable'
    : unknown.length || stale.length || reported.length
    ? 'check'
    : 'suitable';

  return { verdict, missing, unknown, stale, reported, communityOk };
}

export const VERDICT_TEXT: Record<Verdict, { icon: string; label: string }> = {
  suitable: { icon: '✓', label: 'Matches your needs' },
  check: { icon: '!', label: 'Needs checking before you go' },
  unsuitable: { icon: '✕', label: 'Not suitable for your needs' },
};

export function describeSource(source: 'official' | 'community' | 'ai-photo' | 'osm'): string {
  return source === 'official'
    ? 'official / verified'
    : source === 'community'
    ? 'community report'
    : source === 'osm'
    ? 'OpenStreetMap (volunteer-made map)'
    : 'estimated from photo (unverified)';
}

export const FEATURE_ICONS: Record<Feature, string> = {
  ramp: '♿',
  workingLift: '🛗',
  accessibleToilet: '🚻',
  smoothPath: '🛤',
  wideDoors: '🚪',
  autoDoor: '🔄',
  tactilePaving: '👣',
  audioSignals: '🔊',
  visualAlerts: '📺',
  quietSpace: '🤫',
  okuParking: '🅿',
};

/** "checked 2026-10-20 (about 1 month ago)". Says so plainly when there is no date. */
export function describeAge(verifiedOn?: string, now = new Date()): string {
  if (!verifiedOn) return 'no check date';
  const days = Math.floor(daysSince(verifiedOn, now));
  if (!Number.isFinite(days) || days < 0) return `checked ${verifiedOn}`;
  const ago =
    days < 1 ? 'today' : days < 31 ? `${days} day${days === 1 ? '' : 's'} ago` : days < 365 ? `about ${Math.round(days / 30)} months ago` : 'over a year ago';
  return `checked ${verifiedOn} (${ago})`;
}

export type NeedTone = 'ok' | 'warn' | 'bad';

/** One description of how a need stands at a place. Used by the badges and the detail page. */
export function describeNeed(a: Assessment, f: Feature): { sym: string; tone: NeedTone; short: string; long: string } {
  if (a.missing.includes(f)) return { sym: '✕', tone: 'bad', short: 'not available', long: 'Not available' };
  if (a.reported.includes(f))
    return { sym: '!', tone: 'warn', short: 'problem reported', long: 'Problem reported by a visitor recently' };
  if (a.unknown.includes(f)) return { sym: '?', tone: 'warn', short: 'unknown', long: 'Unknown' };
  if (a.stale.includes(f)) return { sym: '!', tone: 'warn', short: 'needs re-check', long: 'Available (needs re-check)' };
  if (a.communityOk.includes(f))
    return { sym: '✓', tone: 'ok', short: 'confirmed by visitors', long: 'Confirmed by recent visitors' };
  return { sym: '✓', tone: 'ok', short: 'available', long: 'Available' };
}
