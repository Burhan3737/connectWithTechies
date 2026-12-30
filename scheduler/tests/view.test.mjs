process.env.TZ = 'America/Toronto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { viewOf } from '../lib/view.mjs';

const now = new Date('2026-12-26T16:00:00');
const sch = [{ id: 'w', days: [3], times: ['22:00'], on: true }, { id: 's', days: [6], times: ['22:00'], on: true }];
const v = (run, o = {}) => viewOf({ schedules: sch, autoPublish: false, run, history: [], ...o }, now);
const labels = (x) => x.buttons.map((b) => b.label);

test('idle says when the next run is', () => {
  assert.deepEqual([v(null).title, v(null).text, labels(v(null))], ['All good', 'Next run: tonight, 10 pm', ['Run now']]);
  assert.equal(v(null, { schedules: [sch[0]] }).text, 'Next run: Wednesday, 10 pm');
  assert.equal(v(null, { schedules: [{ id: 'm', days: [0], times: ['09:30'], on: true }] }).text, 'Next run: tomorrow, 9:30 am');
  assert.equal(v(null, { schedules: [{ id: 'm', days: [6], times: ['15:00'], on: true }] }).text, 'Next run: next Saturday, 3 pm');
  assert.equal(v(null, { schedules: [{ ...sch[0], on: false }] }).text, 'No schedule is on');
  assert.equal(v({ status: 'done' }).title, 'All good');
  assert.equal(v({ status: 'stopped' }).title, 'All good');
});

test('running shows the step, time left when known, and Stop', () => {
  const run = { status: 'running', phase: 'agents', phaseStartedAt: new Date(+now - 5 * 60e3).toISOString() };
  assert.deepEqual([v(run).title, v(run).text, labels(v(run))], ['Running', 'Step 2 of 3: agents checking events.', ['Stop']]);
  const history = [{ took: { script: 90 * 60e3, agents: 20 * 60e3, checks: 2 * 60e3 } }];
  assert.equal(v(run, { history }).text, 'Step 2 of 3: agents checking events. About 17 min left.');
  const p = v({ status: 'running', phase: 'publish' });
  assert.deepEqual([p.title, labels(p)], ['Publishing', []]);
});

test('a deploy is shown when nothing about the run itself needs saying', () => {
  const waiting = { state: 'waiting' }, failed = { state: 'failed', message: 'The deploy failed on GitHub.' };
  const w = v({ status: 'done' }, { deploy: waiting });
  assert.deepEqual([w.title, w.warn, labels(w)], ['Waiting for GitHub', false, ['Run now']]);
  assert.equal(w.text, 'The new events are pushed. The site updates when GitHub is done. Next run: tonight, 10 pm');
  const f = v({ status: 'stopped' }, { deploy: failed });
  assert.deepEqual([f.title, f.warn, labels(f), f.text], ['Site did not update', true, ['Try again', 'Run now'], 'The deploy failed on GitHub. GitHub Pages still shows the old events.']);
  assert.equal(v({ status: 'running', phase: 'script', phaseStartedAt: now.toISOString() }, { deploy: failed }).title, 'Running');
  assert.equal(v({ status: 'failed', message: 'x' }, { deploy: failed }).title, 'Run failed');
});

test('every case that needs the maintainer has its headline and buttons', () => {
  const change = { key: 'k', name: 'HackKU', city: 'Lawrence', kind: 'moved', from: ['2027-04-09', '2027-04-11'], to: ['2027-04-02', '2027-04-04'], url: 'https://x.org', old: {} };
  const cases = [
    [{ status: 'ready', changes: [change], undone: [] }, 'Ready to publish', ['Publish'], 'Check this change first.'],
    [{ status: 'ready', changes: [change, change], undone: [] }, 'Ready to publish', ['Publish'], 'Check these 2 changes first.'],
    [{ status: 'ready', changes: [], undone: [] }, 'Ready to publish', ['Publish'], 'No coming dates changed.'],
    [{ status: 'look', message: 'Bevy fell from 234 events to 153.' }, 'Looks incomplete', ['Run again', 'Review anyway'], 'Bevy fell from 234 events to 153. Nothing was published.'],
    [{ status: 'blocked', message: 'The tests failed.' }, "Can't publish yet", ['Check again'], 'The tests failed.'],
    [{ status: 'failed', message: 'It stopped.' }, 'Run failed', ['Try again'], 'It stopped.'],
    [{ status: 'cutoff' }, 'Run was cut off', ['Continue'], 'The scheduler or the PC stopped partway through.'],
    [{ status: 'signedout' }, 'Claude is signed out', ['Continue'], 'Sign in to Claude Code, then continue.'],
    [{ status: 'limit', message: 'Resets 3am.' }, 'Claude limit reached', ['Continue'], 'Resets 3am.'],
    [{ status: 'deployfailed', message: 'The push to GitHub failed.' }, 'Site did not update', ['Try again'], 'The push to GitHub failed. The old version is still live.'],
  ];
  for (const [run, title, buttons, text] of cases) {
    const x = v(run);
    assert.deepEqual([x.title, labels(x), x.text, x.warn], [title, buttons, text, true]);
    assert.ok(x.buttons.every((b) => b.action));
  }
});

test('changes read in plain dates and never carry the stored record', () => {
  const run = { status: 'ready', undone: ['b'], changes: [
    { key: 'a', name: 'HackKU', city: 'Lawrence', kind: 'moved', from: ['2027-04-09', '2027-04-11'], to: ['2027-04-02', ''], url: 'https://x.org', old: { a: 1 } },
    { key: 'b', name: 'Gone', city: 'X', kind: 'removed', from: ['2027-01-29', ''], to: ['', ''], url: 'javascript:alert(1)', old: {} },
    { key: 'c', name: 'TBD', city: 'X', kind: 'moved', from: ['2026-12-29', '2027-01-02'], to: ['', ''], url: 'https://x.org', old: {} }] };
  assert.deepEqual(v(run).changes, [
    { key: 'a', name: 'HackKU', city: 'Lawrence', text: 'Apr 9 to 11, now Apr 2, 2027', url: 'https://x.org', undone: false },
    { key: 'b', name: 'Gone', city: 'X', text: 'Jan 29, 2027, removed', url: '', undone: true },
    { key: 'c', name: 'TBD', city: 'X', text: 'Dec 29, 2026 to Jan 2, 2027, now no date', url: 'https://x.org', undone: false }]);
});
