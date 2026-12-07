/** Run from the OkuAssist folder:   npx tsx --test tests/photo.test.ts */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { photoMediaType } from '../src/services/assistant';

test('only picture types the server accepts are sent; anything else becomes jpeg', () => {
  assert.equal(photoMediaType('image/png'), 'image/png');
  assert.equal(photoMediaType('IMAGE/WEBP'), 'image/webp');
  assert.equal(photoMediaType('image/heic'), 'image/jpeg');
  assert.equal(photoMediaType(undefined), 'image/jpeg');
  assert.equal(photoMediaType(null), 'image/jpeg');
});
