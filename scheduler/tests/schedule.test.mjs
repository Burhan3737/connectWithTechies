process.env.TZ = 'America/Toronto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latestTime, nextTime, dueSchedules, coveredBy, upToDate } from '../lib/schedule.mjs';

const at = (s) => new Date(s);
const wed = (o = {}) => ({ id: 'w', days: [3], times: ['22:00'], on: true, handledAt: at('2026-12-10T00:00:00').toISOString(), ...o });
const sat = (o = {}) => ({ id: 's', days: [6], times: ['22:00'], on: true, handledAt: at('2026-12-10T00:00:00').toISOString(), ...o });

test('latest and next times are the local day and hour', () => {
  const now = at('2026-12-26T16:00:00');                       // a Saturday
  assert.equal(+latestTime(sat(), now), +at('2026-12-19T22:00:00'));
  assert.equal(+nextTime(sat(), now), +at('2026-12-26T22:00:00'));
  assert.equal(+latestTime(wed(), now), +at('2026-12-23T22:00:00'));
  assert.equal(+latestTime(sat(), at('2026-12-26T22:00:00')), +at('2026-12-26T22:00:00'));
  assert.equal(+nextTime(sat(), at('2026-12-26T22:00:00')), +at('2027-01-02T22:00:00'));
});

test('a clock change keeps the local hour', () => {
  const s = sat({ days: [0] });                                    // clocks go forward on Sun Mar 14 2027
  const next = nextTime(s, at('2027-03-08T09:00:00'));
  assert.equal(next.getHours(), 22);
  assert.equal(next.getDate(), 14);
  assert.equal(latestTime(s, at('2027-03-15T09:00:00')).getHours(), 22);
});

test('one schedule can have several days and times', () => {
  const s = sat({ days: [1, 6], times: ['09:00', '22:00'] }), now = at('2026-12-26T16:00:00');
  assert.equal(+latestTime(s, now), +at('2026-12-26T09:00:00'));
  assert.equal(+nextTime(s, now), +at('2026-12-26T22:00:00'));
  assert.equal(+nextTime(s, at('2026-12-26T23:00:00')), +at('2026-12-28T09:00:00'));
  assert.equal(+latestTime(s, at('2026-12-28T08:00:00')), +at('2026-12-26T22:00:00'));
});

test('a schedule saved with one day and one time still works', () => {
  assert.deepEqual(upToDate({ id: 'a', day: 1, time: '09:00', on: true, handledAt: 'x' }), { id: 'a', days: [1], times: ['09:00'], on: true, handledAt: 'x' });
  assert.deepEqual(upToDate(wed()), wed());
});

test('several missed weeks are one due entry per schedule', () => {
  assert.deepEqual(dueSchedules([wed(), sat()], at('2026-12-26T16:00:00')).map((s) => s.id), ['w', 's']);
});

test('handled, switched off and newly made schedules are not due', () => {
  const now = at('2026-12-26T16:00:00');
  const done = at('2026-12-23T22:00:05').toISOString();
  assert.deepEqual(dueSchedules([wed({ handledAt: done }), sat({ on: false }), sat({ handledAt: now.toISOString() })], now), []);
});

test('a time during a checked run, or within 12 hours after it, is covered', () => {
  const run = { startedAt: at('2026-12-26T16:10:00').toISOString(), checkedAt: at('2026-12-26T18:25:00').toISOString() };
  assert.equal(coveredBy(run, at('2026-12-26T22:00:00'), 12), true);
  assert.equal(coveredBy(run, at('2026-12-26T17:00:00'), 12), true);
  assert.equal(coveredBy(run, at('2026-12-27T07:00:00'), 12), false);
  assert.equal(coveredBy(run, at('2026-12-26T16:00:00'), 12), false);
  assert.equal(coveredBy({ startedAt: run.startedAt }, at('2026-12-26T17:00:00'), 12), false);
  // Started on time: the next chosen time is meant to run too.
  assert.equal(coveredBy({ ...run, onTime: true }, at('2026-12-26T22:00:00'), 12), false);
  assert.equal(coveredBy({ ...run, onTime: true }, at('2026-12-26T17:00:00'), 12), true);
  assert.equal(coveredBy(null, at('2026-12-26T17:00:00'), 12), false);
});
