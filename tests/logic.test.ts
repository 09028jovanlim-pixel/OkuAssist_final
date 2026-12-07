/**
 * Tests for the app's own rules (no phone needed). Run from the OkuAssist folder:
 *     npx tsx --test tests/logic.test.ts
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assessPlace, describeAge, describeNeed } from '../src/services/accessibility';
import { emptyReports, summarizeReports, ReportRow } from '../src/services/reportLogic';
import { normalizePlace, fetchNearbyPlaces, readCachedPlaces } from '../src/services/placesApi';
import { normalizeRoutePrefs, DEFAULT_ROUTE_PREFS } from '../src/utils/routePrefs';
import { Place } from '../src/types';

const NOW = new Date('2026-12-05T00:00:00Z');
const place = (features: Place['features']): Place => ({
  id: 'p1', name: 'P', category: 'Clinic', area: '', lat: 3, lng: 101, features, route: [],
});
const fresh = { status: 'yes', source: 'official', verifiedOn: '2026-11-01' } as const;
const rows = (list: Partial<ReportRow>[]): ReportRow[] =>
  list.map((r, i) => ({
    place_id: 'p1', feature: 'workingLift', kind: 'problem', created_at: '2026-11-20T00:00:00Z', reporter: `r${i}`, ...r,
  }));

test('fresh official data is suitable', () => {
  assert.equal(assessPlace(place({ workingLift: fresh }), ['workingLift'], NOW).verdict, 'suitable');
});

test('missing beats everything', () => {
  const a = assessPlace(place({ workingLift: { status: 'no', source: 'official', verifiedOn: '2026-11-01' } }), ['workingLift'], NOW,
    { features: { workingLift: { problems: 0, oks: 5 } }, general: 0 });
  assert.equal(a.verdict, 'unsuitable');
  assert.deepEqual(a.communityOk, []);
});

test('unknown and old data need checking', () => {
  assert.equal(assessPlace(place({}), ['workingLift'], NOW).verdict, 'check');
  const old = { status: 'yes', source: 'official', verifiedOn: '2025-01-01' } as const;
  assert.deepEqual(assessPlace(place({ workingLift: old }), ['workingLift'], NOW).stale, ['workingLift']);
  const osmNoDate = { status: 'yes', source: 'osm' } as const;
  assert.equal(assessPlace(place({ ramp: osmNoDate }), ['ramp'], NOW).verdict, 'check');
});

test('one recent problem report downgrades a suitable place to check', () => {
  const a = assessPlace(place({ workingLift: fresh }), ['workingLift'], NOW, { features: { workingLift: { problems: 1, oks: 0 } }, general: 0 });
  assert.equal(a.verdict, 'check');
  assert.deepEqual(a.reported, ['workingLift']);
  assert.equal(describeNeed(a, 'workingLift').sym, '!');
});

test('one visitor saying fine is not enough, two are', () => {
  const p = place({});
  const one = assessPlace(p, ['workingLift'], NOW, { features: { workingLift: { problems: 0, oks: 1 } }, general: 0 });
  assert.equal(one.verdict, 'check');
  const two = assessPlace(p, ['workingLift'], NOW, { features: { workingLift: { problems: 0, oks: 2 } }, general: 0 });
  assert.equal(two.verdict, 'suitable');
  assert.deepEqual(two.communityOk, ['workingLift']);
  assert.equal(describeNeed(two, 'workingLift').short, 'confirmed by visitors');
});

test('a problem report beats two confirmations', () => {
  const a = assessPlace(place({}), ['workingLift'], NOW, { features: { workingLift: { problems: 1, oks: 3 } }, general: 0 });
  assert.equal(a.verdict, 'check');
  assert.deepEqual(a.reported, ['workingLift']);
});

test('no needs chosen: nothing flagged', () => {
  assert.equal(assessPlace(place({}), [], NOW).verdict, 'suitable');
});

test('summarize counts different people only and ignores old reports', () => {
  const s = summarizeReports(rows([
    { reporter: 'a' }, { reporter: 'a' }, { reporter: 'b' },
    { kind: 'ok', feature: 'ramp', reporter: 'c' }, { kind: 'ok', feature: 'ramp', reporter: 'd' },
    { created_at: '2026-01-01T00:00:00Z', reporter: 'old' },
    { feature: null, kind: 'problem', reporter: 'x' },
    { feature: null, kind: 'ok', reporter: 'y' },
  ]), NOW);
  assert.deepEqual(s.p1.features.workingLift, { problems: 2, oks: 0 });
  assert.deepEqual(s.p1.features.ramp, { problems: 0, oks: 2 });
  assert.equal(s.p1.general, 1);
  assert.deepEqual(emptyReports(), { features: {}, general: 0 });
});

test('describeAge', () => {
  assert.equal(describeAge(undefined, NOW), 'no check date');
  assert.match(describeAge('2026-12-01', NOW), /4 days ago/);
  assert.match(describeAge('2026-09-01', NOW), /months ago/);
  assert.match(describeAge('2024-01-01', NOW), /over a year ago/);
});

test('route prefs from anything are made safe', () => {
  assert.deepEqual(normalizeRoutePrefs(undefined), DEFAULT_ROUTE_PREFS);
  assert.deepEqual(normalizeRoutePrefs({ stepFree: false, maxSlope: 'steep!', maxDistanceM: -5, restEveryM: 200.4 }),
    { stepFree: false, maxSlope: 'gentle', maxDistanceM: null, restEveryM: 200 });
  assert.equal(normalizeRoutePrefs({ maxSlope: 'moderate' }).maxSlope, 'moderate');
  assert.equal(normalizeRoutePrefs('junk').stepFree, true);
});

test('normalizePlace keeps good data and drops junk', () => {
  const p = normalizePlace({
    id: 'osm:node/1', name: 'Klinik', category: 'Clinic', area: 'Cheras', lat: 3.1, lng: 101.7,
    features: {
      ramp: { status: 'yes', source: 'osm', verifiedOn: '2026-03-01', note: 'n' },
      workingLift: { status: 'maybe', source: 'osm' },
      okuParking: { status: 'no', source: 'martian' },
      bogus: { status: 'yes', source: 'osm' },
    },
    phone: '+60123', osmUrl: 'https://x', info: 'hi', route: [{ text: 'evil' }],
  })!;
  assert.deepEqual(Object.keys(p.features), ['ramp']);
  assert.deepEqual(p.features.ramp, { status: 'yes', source: 'osm', verifiedOn: '2026-03-01', note: 'n' });
  assert.equal(p.phone, '+60123');
  assert.deepEqual(p.route, []);
  assert.equal(normalizePlace({ id: 1, name: 'x' }), null);
  assert.equal(normalizePlace({ id: 'a', name: 'b', lat: '3', lng: 1 }), null);
  assert.equal(normalizePlace(null), null);
});

test('places: live fetch, then saved copy is used when the server is down', async () => {
  const g = globalThis as any;
  const centre = { latitude: 3.1501, longitude: 101.7001 };
  g.fetch = async (url: string) => {
    assert.match(url, /\/places\?lat=3\.1501&lng=101\.7001&radius=1000$/);
    return { ok: true, json: async () => ({ places: [{ id: 'osm:node/1', name: 'Klinik', lat: 3.15, lng: 101.7, features: {} }, { bad: true }], fetched_at: '2026-12-05', truncated: false }) };
  };
  const live = await fetchNearbyPlaces(centre, 1000);
  assert.equal(live.places.length, 1);
  assert.equal(live.fromCache, false);
  await new Promise((r) => setTimeout(r, 20)); // the copy is saved in the background

  g.fetch = async () => { throw new Error('offline'); };
  await assert.rejects(fetchNearbyPlaces(centre, 1000), /Could not reach the server/);
  const saved = await readCachedPlaces(centre, 1000);
  assert.equal(saved?.places[0].name, 'Klinik');
  assert.equal(saved?.fromCache, true);
  assert.equal(await readCachedPlaces({ latitude: 5, longitude: 100 }, 1000), null);

  g.fetch = async () => ({ ok: false, status: 503, json: async () => ({ detail: 'The map data service is busy' }) });
  await assert.rejects(fetchNearbyPlaces(centre, 1000), /map data service is busy/);
});
