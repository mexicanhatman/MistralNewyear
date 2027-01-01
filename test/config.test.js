import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, normalizeSettings, settingsFromSearch, settingsToSearch } from '../src/config.js';

test('normalizeSettings cleans text and clamps intensity', () => {
  const result = normalizeSettings({
    name: '  Ada\nLovelace  ',
    message: '  Hello   lovely\nworld  ',
    theme: 'aurora',
    intensity: 500
  });

  assert.deepEqual(result, {
    name: 'Ada Lovelace',
    message: 'Hello lovely world',
    theme: 'aurora',
    intensity: 100
  });
});

test('normalizeSettings falls back for unknown values', () => {
  const result = normalizeSettings({ name: '', message: '', theme: 'unknown', intensity: 'loud' });
  assert.deepEqual(result, DEFAULT_SETTINGS);
});

test('normalizeSettings enforces text limits and minimum intensity', () => {
  const result = normalizeSettings({ name: 'x'.repeat(40), message: 'y'.repeat(200), intensity: 0 });
  assert.equal(result.name.length, 24);
  assert.equal(result.message.length, 160);
  assert.equal(result.intensity, 10);
});

test('share settings round trip through a query string', () => {
  const custom = {
    name: 'Grace Hopper',
    message: 'To bold ideas and brilliant ships.',
    theme: 'sakura',
    intensity: 88
  };
  const query = settingsToSearch(custom);
  assert.deepEqual(settingsFromSearch(`?${query}`), custom);
  assert.equal(settingsToSearch(DEFAULT_SETTINGS), '');
});

test('settingsFromSearch ignores malformed values', () => {
  const result = settingsFromSearch('?to=%00&theme=neon&energy=nope');
  assert.deepEqual(result, DEFAULT_SETTINGS);
});
