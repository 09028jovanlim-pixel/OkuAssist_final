/** Run from the OkuAssist folder:   npx tsx --test tests/curated.test.ts */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boundingBox, haversineM, mergePlaces, rowToPlace } from '../src/services/curatedLogic';
import { assessPlace } from '../src/services/accessibility';
import { Place } from '../src/types';

const NOW = new Date('2026-12-06T00:00:00Z');
const row = (extra: Record<string, unknown> = {}) => ({
  id: 'u1', name: 'Klinik Sihat', category: 'Clinic', area: 'Tangkak', lat: 2.0563, lng: 102.5844,
  source: 'official', checked_on: '2026-11-20', notes: 'Ramp at side door', phone: '+6069999999',
  ramp: 'yes', working_lift: 'no', accessible_toilet: null, ...extra,
});
const osm = (id: string, name: string, lat: number, lng: number, features: Place['features'] = {}): Place => ({
  id, name, category: 'Clinic', area: '', lat, lng, features, route: [],
});

test('row becomes a place: only yes/no columns count, empty means unknown', () => {
  const p = rowToPlace(row(), NOW)!;
  assert.equal(p.id, 'cur:u1');
  assert.deepEqual(Object.keys(p.features).sort(), ['ramp', 'workingLift']);
  assert.deepEqual(p.features.ramp, { status: 'yes', source: 'official', verifiedOn: '2026-11-20' });
  assert.equal(p.features.workingLift?.status, 'no');
  assert.equal(p.info, 'Ramp at side door');
  assert.equal(p.phone, '+6069999999');
});

test('bad rows and bad values are dropped', () => {
  assert.equal(rowToPlace(null, NOW), null);
  assert.equal(rowToPlace(row({ name: '  ' }), NOW), null);
  assert.equal(rowToPlace(row({ lat: '2' }), NOW), null);
  assert.deepEqual(Object.keys(rowToPlace(row({ ramp: 'maybe', working_lift: null }), NOW)!.features), []);
  assert.equal(rowToPlace(row({ osm_ref: 'node/abc' }), NOW)!.osmRef, undefined);
  assert.equal(rowToPlace(row({ osm_ref: 'way/987654' }), NOW)!.osmRef, 'way/987654');
  assert.equal(rowToPlace(row({ source: 'rumour' }), NOW)!.features.ramp?.source, 'community');
});

test('a check date in the future is ignored, so it cannot look fresh forever', () => {
  const p = rowToPlace(row({ checked_on: '2999-01-01' }), NOW)!;
  assert.equal(p.features.ramp?.verifiedOn, undefined);
  assert.equal(assessPlace(p, ['ramp'], NOW).verdict, 'check');
});

test('a recent official check makes a green tick, which OpenStreetMap alone rarely can', () => {
  const p = rowToPlace(row({ ramp: 'yes', working_lift: 'yes' }), NOW)!;
  assert.equal(assessPlace(p, ['ramp', 'workingLift'], NOW).verdict, 'suitable');
  const old = rowToPlace(row({ checked_on: '2025-01-01', working_lift: 'yes' }), NOW)!;
  assert.equal(assessPlace(old, ['ramp', 'workingLift'], NOW).verdict, 'check');
});

test('merge by osm_ref: curated facts win, other map facts stay, id stays the map id', () => {
  const o = osm('osm:node/5', 'Some Clinic', 2.0563, 102.5844, {
    ramp: { status: 'no', source: 'osm' },
    autoDoor: { status: 'yes', source: 'osm' },
  });
  const c = rowToPlace(row({ osm_ref: 'node/5', name: 'Totally Different Name' }), NOW)!;
  const out = mergePlaces([o], [c]);
  assert.equal(out.length, 1);
  assert.equal(out[0].id, 'osm:node/5');
  assert.equal(out[0].name, 'Some Clinic');
  assert.equal(out[0].features.ramp?.status, 'yes');
  assert.equal(out[0].features.ramp?.source, 'official');
  assert.equal(out[0].features.autoDoor?.source, 'osm');
  assert.equal(out[0].phone, '+6069999999');
});

test('merge by same name within 80 m; a different name or too far stays separate', () => {
  const near = osm('osm:node/1', 'Klinik  Sihat!', 2.05635, 102.58445);
  const far = osm('osm:node/2', 'Klinik Sihat', 2.0663, 102.5844); // about 1 km away
  const other = osm('osm:node/3', 'Another Place', 2.0563, 102.5844);
  const out = mergePlaces([near, far, other], [rowToPlace(row(), NOW)!]);
  assert.equal(out.length, 3);
  assert.equal(out.find((p) => p.id === 'osm:node/1')!.features.ramp?.source, 'official');
  assert.equal(out.find((p) => p.id === 'osm:node/2')!.features.ramp, undefined);
  assert.ok(!out.some((p) => p.id.startsWith('cur:')));
});

test('a curated place not on the map is added, first in the list, without leaking osmRef', () => {
  const out = mergePlaces([osm('osm:node/9', 'Elsewhere', 3, 101)], [rowToPlace(row({ osm_ref: 'node/404' }), NOW)!]);
  assert.equal(out.length, 2);
  assert.equal(out[0].id, 'cur:u1');
  assert.ok(!('osmRef' in out[0]));
});

test('merge does not change the lists it was given', () => {
  const o = osm('osm:node/1', 'Klinik Sihat', 2.0563, 102.5844, { ramp: { status: 'no', source: 'osm' } });
  mergePlaces([o], [rowToPlace(row(), NOW)!]);
  assert.equal(o.features.ramp?.status, 'no');
});

test('distance and bounding box', () => {
  assert.ok(Math.abs(haversineM(2, 102, 2.0009, 102) - 100) < 1);
  const b = boundingBox(2.0563, 102.5844, 1000);
  assert.ok(b.minLat < 2.0563 && b.maxLat > 2.0563 && b.minLng < 102.5844 && b.maxLng > 102.5844);
  assert.ok(Math.abs((b.maxLat - b.minLat) * 111_320 - 2000) < 5);
});
