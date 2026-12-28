import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handChanges, undoOps, lookReasons, leftovers } from '../lib/checks.mjs';
import { applyOps } from '../../scripts/lib/patch.mjs';
import { config } from '../config.mjs';

const TODAY = '2026-12-26';
// A real record, so the undo is checked by the real patch step's rules.
const sample = JSON.parse(readFileSync(new URL('../../data/events.json', import.meta.url), 'utf8')).events
  .find((e) => e.hand_checked && e.next_date > '2027-02-01' && e.next_date < '2028-01-01');
const ev = (name, o = {}) => ({ ...sample, name, id: name.toLowerCase(), next_date: '2027-04-09', next_date_end: '2027-04-11', status: 'upcoming', ...o });

test('moved, end-changed, cleared and removed events are listed; a rolled-over one is not', () => {
  const before = [ev('Moved'), ev('EndOnly'), ev('Cleared'), ev('Gone'), ev('Rolled', { next_date: '2026-12-24', next_date_end: '2026-12-24' }), ev('Same')];
  const after = [ev('Moved', { next_date: '2027-04-02', next_date_end: '2027-04-04' }), ev('EndOnly', { next_date_end: '2027-04-12' }),
    ev('Cleared', { next_date: '', next_date_end: '', status: 'recurring-tbd' }), ev('Rolled', { next_date: '2027-12-24', next_date_end: '2027-12-24' }), ev('Same')];
  const c = handChanges(before, after, TODAY);
  assert.deepEqual(c.map((x) => [x.name, x.kind]), [['Moved', 'moved'], ['EndOnly', 'moved'], ['Cleared', 'moved'], ['Gone', 'removed']]);
  assert.deepEqual(c[0].from, ['2027-04-09', '2027-04-11']);
  assert.deepEqual(c[0].to, ['2027-04-02', '2027-04-04']);
  assert.equal(c[0].url, sample.url);
});

test('a renamed event is the same event', () => {
  assert.deepEqual(handChanges([ev('Old', { id: 'x' })], [ev('New', { id: 'x' })], TODAY), []);
});

test('script-collected events are ignored', () => {
  assert.deepEqual(handChanges([ev('Feed', { hand_checked: false })], [], TODAY), []);
});

test('undo restores the old date and the removed event through the patch step', () => {
  const before = [ev('Moved'), ev('Gone')];
  const after = [ev('Moved', { next_date: '2027-04-02', next_date_end: '2027-04-04' })];
  const c = handChanges(before, after, TODAY);
  const r = applyOps(after, undoOps(c, c.map((x) => x.key)), { file: 'undo', today: TODAY });
  assert.deepEqual(r.refused, []);
  const by = Object.fromEntries(r.events.map((e) => [e.name, e]));
  assert.equal(by.Moved.next_date, '2027-04-09');
  assert.equal(by.Moved.next_date_end, '2027-04-11');
  assert.equal(by.Gone.next_date, '2027-04-09');
  assert.equal(undoOps(c, []).length, 0);
});

test('look rules', () => {
  const ok = { health: ['5 source(s) failed — listed in data/feeds/last-run.json', 'discovery last ran 2026-12-01, 25 days ago'], removedHand: 5, shownBefore: 1000, shownAfter: 910, unjudged: [], unapplied: [], strayFiles: [] };
  assert.deepEqual(lookReasons(ok, config.rules), []);
  assert.deepEqual(lookReasons({ ...ok, health: ['bevy fell from 234 to 153 since 2026-12-09 — a partial read? Check failed sources before publishing'] }, config.rules), ['Bevy fell from 234 events to 153.']);
  assert.equal(lookReasons({ ...ok, removedHand: 6 }, config.rules).length, 1);
  assert.equal(lookReasons({ ...ok, shownAfter: 890 }, config.rules).length, 1);
  assert.equal(lookReasons({ ...ok, unjudged: ['a'], unapplied: ['b'], strayFiles: ['data/x.json'] }, config.rules).length, 3);
});

test('leftovers finds unjudged batches and unapplied fixes from this run only', () => {
  const f = (name, mtimeMs = 100) => ({ name, mtimeMs });
  const files = [f('tech-batch-2026-12-26-b1.json'), f('tech-2026-12-26-b1.json'), f('tech-batch-2026-12-26-b2.json'), f('tech-applied-2026-12-26.json'),
    f('tech-batch-2026-12-26-r2-b1.json'), f('tech-2026-12-26-r2-b1.json'), f('tech-batch-2026-12-20-b9.json', 10),
    f('dec26-c1-fixes.json'), f('dec26-c2-fixes.json'), f('sources-dec26-fixes.json'), f('dec20-c1-fixes.json', 10)];
  const r = leftovers(files, '- dec26-c1-fixes.json: FILE 25 applied, 0 refused\n', 50);
  assert.deepEqual(r.unjudged, ['tech-batch-2026-12-26-b2.json', 'tech-batch-2026-12-26-r2-b1.json']);
  assert.deepEqual(r.unapplied, ['dec26-c2-fixes.json']);
});
