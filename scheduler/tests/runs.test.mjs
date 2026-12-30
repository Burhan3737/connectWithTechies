process.env.TZ = 'America/Toronto';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { createRunList, whatChanged } from '../lib/runs.mjs';
import { createRunner } from '../lib/runner.mjs';
import { openStore } from '../lib/store.mjs';
import { fakeProject, event } from './fake-project.mjs';

test('what a run added: new coming events the site shows, and how many finished ones left', () => {
  const past = { next_date: '2026-12-01', next_date_end: '' };
  const r = whatChanged(
    [event('Stays'), event('Over', past), event('Pulled')],
    [event('Stays'), event('New', { city: 'Ottawa', url: 'https://new.example/' }), event('Odd link', { url: 'javascript:alert(1)' }),
      event('Not tech', { tech_decision: false }), event('New but over', past)],
    '2026-12-26');
  assert.deepEqual(r, { finished: 1, added: [
    { name: 'New', place: 'Ottawa, Apr 9 to 11, 2027', url: 'https://new.example/' },
    { name: 'Odd link', place: `${event('x').city}, Apr 9 to 11, 2027`, url: '' },
  ] });
});

test('data from before the site had this format gives no count, not a wrong one', () => {
  assert.equal(whatChanged([{ name: 'Old', id: 'old' }], [event('New')], '2026-12-26'), null);
});

const it = (name, body) => test(name, async () => {
  const p = fakeProject(), dir = join(p.root, 'state');
  mkdirSync(dir, { recursive: true });
  const x = { p, dir, state: { run: null, history: [] } };
  x.open = () => createRunList({ root: p.root, dir, state: x.state });
  x.list = async (l = x.open()) => { for (;;) { const r = await l.rows(); if (!r.pending) return r.rows; await new Promise((s) => setTimeout(s, 20)); } };
  x.publish = (events, subject, date) => {
    p.put('data/events.json', { events }); p.git('commit', '-qam', subject, `--date=${date}`); p.git('push', '-q');
    return p.git('rev-parse', 'HEAD');
  };
  try { await body(x); } finally { p.remove(); }
});
const BASE = [event('HackKU'), event('Steady')];
const run = (o) => ({ id: 'r', startedAt: '2026-12-26T21:00:00Z', took: {}, cost: 0, status: 'done', phase: 'deploy', message: '', commit: null, ...o });

describe('the list of past runs', { concurrency: 6 }, () => {
it('a published run says what it added, when, and how long it took', async (x) => {
  const commit = x.publish([...BASE, event('New')], 'Refresh event data, Dec 26 cycle', '2026-12-26T18:00:00-05:00');
  x.state.run = run({ commit, took: { script: 2 * 3600e3, agents: 24 * 60e3, checks: 60e3 } });
  assert.deepEqual(await x.list(), [{ id: 'r', title: 'Sat, Dec 26, 4 pm', label: '1 added', text: '1 event added.', foot: 'Published. Took 2 h 25 min.', commit, count: 1 }]);
});

it('cycles published by hand are listed too, under the day in their message', async (x) => {
  x.publish([...BASE, event('A')], 'Refresh event data, Dec 20 cycle, with weekly discovery', '2026-12-21T01:21:00-05:00');
  x.publish([...BASE, event('A'), event('B'), event('C')], 'Refresh event data, Dec 31 cycle', '2027-01-01T01:00:00-05:00');
  x.publish([...BASE], 'Fix a typo', '2027-01-02T01:00:00-05:00');
  assert.deepEqual((await x.list()).map((r) => [r.title, r.label, r.foot]),
    [['Thu, Dec 31', '2 added', 'Published. Run by hand.'], ['Sun, Dec 20', '1 added', 'Published. Run by hand.']]);
});

it('runs that published nothing say where they ended', async (x) => {
  const at = (h) => `2026-12-2${h}T15:00:00Z`;
  x.state.history = [
    run({ id: '1', startedAt: at(1), status: 'stopped', phase: 'script' }),
    run({ id: '2', startedAt: at(2), status: 'failed', phase: 'agents', message: 'The agents stopped with an error.' }),
    run({ id: '3', startedAt: at(3), status: 'look', phase: 'checks', message: 'Bevy fell from 234 events to 153.' }),
    run({ id: '4', startedAt: at(4), status: 'ready', phase: 'publish', message: 'X could not be undone. Nothing was published.' }),
    run({ id: '5', startedAt: at(5), status: 'cutoff', phase: 'agents' }),
    run({ id: '6', startedAt: at(6), status: 'done' }),
  ];
  assert.deepEqual((await x.list()).map((r) => [r.label, r.text]).reverse(), [
    ['Stopped', 'Stopped while collecting events. Nothing was published.'],
    ['Failed', 'The agents stopped with an error. Nothing was published.'],
    ['Not published', 'Bevy fell from 234 events to 153. Nothing was published.'],
    ['Not published', 'X could not be undone. Nothing was published.'],
    ['Cut off', 'The scheduler or the PC stopped while the agents were checking events. Nothing was published.'],
    ['No changes', 'There was nothing new to publish.'],
  ]);
});

it('a cycle that cannot be compared is listed and says so', async (x) => {
  x.publish([event('Old', { tech_decision: undefined })], 'Something else', '2026-11-20T01:00:00-05:00');
  x.publish(BASE, 'Refresh event data, Nov 21 cycle', '2026-11-21T06:35:00-05:00');
  const [r] = await x.list();
  assert.deepEqual([r.label, r.text, r.count], ['Published', 'What it added could not be counted.', 0]);
});

it('a run still going is left out', async (x) => {
  x.state.run = run({ status: 'running', phase: 'script' });
  assert.deepEqual(await x.list(), []);
});

it('runs from before results were saved are matched to their commit, or to their log', async (x) => {
  const commit = x.publish([...BASE, event('New')], 'Refresh event data, Dec 27 cycle', '2026-12-27T22:16:00-05:00');
  x.state.history = [{ id: '2026-12-27-1', startedAt: '2026-12-28T00:51:00Z', took: { script: 60e3 }, cost: 1 }];
  writeFileSync(join(x.dir, 'run-2026-12-27-1.log'), '');
  writeFileSync(join(x.dir, `run-2026-12-27-${Date.parse('2026-12-28T03:21:00Z')}.log`), '');
  const rows = await x.list();
  assert.deepEqual(rows.map((r) => [r.title, r.label]), [['Sun, Dec 27, 10:21 pm', 'Ended early'], ['Sun, Dec 27, 7:51 pm', '1 added']]);
  assert.equal(rows[1].commit, commit);
});

it('the added events are there for a listed run only, and are worked out once', async (x) => {
  const commit = x.publish([...BASE, event('New', { url: 'https://new.example/' })], 'Refresh event data, Dec 26 cycle', '2026-12-26T18:00:00-05:00');
  const l = x.open();
  await x.list(l);
  assert.deepEqual((await l.added(commit)).map((e) => [e.name, e.url]), [['New', 'https://new.example/']]);
  assert.equal(await l.added('f'.repeat(40)), null);
  assert.equal(await l.added('../state'), null);
  assert.deepEqual(readdirSync(join(x.dir, 'added')), [`${commit}.json`]);
  const again = await x.open().rows();                          // a restart: nothing left to work out
  assert.equal(again.pending, false);
  assert.equal(again.rows[0].count, 1);
});

it('the runner keeps how each run ended when the next one starts', async (x) => {
  const boot = () => createRunner({ root: x.p.root, config: x.p.config, store: openStore(x.dir, createRunner.initial()), now: () => new Date('2026-12-26T16:00:00'), deployEveryMs: 1, gh: async () => '[]' });
  const r = boot();
  x.p.scenario({ refresh: { exit: 1 } });
  await r.act('run'); await r.settled();
  await r.act('run'); await r.settled();
  assert.deepEqual((await r.runs()).rows.map((h) => h.label), ['Failed', 'Failed']);
  // The server dies in the script part; the next start runs it again, and both are listed.
  Object.assign(r.state().run, { status: 'running', phase: 'script' }); r.store.save(); r.shutdown();
  const next = boot();
  next.recover(); await next.settled();
  assert.deepEqual((await next.runs()).rows.map((h) => h.label), ['Failed', 'Cut off', 'Failed']);
  next.shutdown();
});
});
