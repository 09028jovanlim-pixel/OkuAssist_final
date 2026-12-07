/** Run from the OkuAssist folder:   npx tsx --test tests/chatplaces.test.ts */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_CHAT_PLACES, pickChatPlaces, toChatPlaces } from '../src/services/chatPlaces';
import { Place } from '../src/types';

const place = (id: string, features: Place['features'] = {}, extra: Partial<Place> = {}): Place => ({
  id, name: id, category: 'Clinic', area: 'X', lat: 2, lng: 102, features, route: [], ...extra,
});

test('sends only status, source and check date; drops notes and routes', () => {
  const p = place('osm:node/1', { ramp: { status: 'yes', source: 'osm', note: 'secret note' } }, { osmUrl: 'https://x' });
  const [out] = toChatPlaces([p]);
  assert.deepEqual(out.features.ramp, { status: 'yes', source: 'osm' });
  assert.equal((out as any).route, undefined);
  assert.equal((out as any).osmUrl, undefined);
});

test('check date is kept when there is one', () => {
  const [out] = toChatPlaces([place('a', { ramp: { status: 'yes', source: 'official', verifiedOn: '2026-11-20' } })]);
  assert.equal(out.features.ramp.verifiedOn, '2026-11-20');
});

test('reports are sent only when there is something to say', () => {
  const reports = { a: { features: { ramp: { problems: 1, oks: 0 }, workingLift: { problems: 0, oks: 0 } }, general: 0 } };
  const [a, b] = toChatPlaces([place('a'), place('b')], reports);
  assert.deepEqual(a.reports, { features: { ramp: { problems: 1, oks: 0 } } });
  assert.equal(b.reports, undefined);
});

test('never more places than the server accepts; places with more known facts come first', () => {
  const many = Array.from({ length: 120 }, (_, i) => place('p' + i));
  many[100] = place('rich', { ramp: { status: 'yes', source: 'official' }, workingLift: { status: 'no', source: 'official' } });
  const picked = pickChatPlaces(many);
  assert.equal(picked.length, MAX_CHAT_PLACES);
  assert.ok(MAX_CHAT_PLACES <= 60);
  assert.equal(picked[0].id, 'rich');
});

test('unknown-only features do not count as known', () => {
  const picked = pickChatPlaces([place('a', { ramp: { status: 'unknown', source: 'osm' } }), place('b', { ramp: { status: 'yes', source: 'osm' } })]);
  assert.equal(picked[0].id, 'b');
});

test('long notes are cut', () => {
  const [out] = toChatPlaces([place('a', {}, { info: 'x'.repeat(900) })]);
  assert.equal(out.info?.length, 400);
});
