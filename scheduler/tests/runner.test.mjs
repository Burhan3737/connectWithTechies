process.env.TZ = 'America/Toronto';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFileSync, renameSync } from 'node:fs';
import { createRunner } from '../lib/runner.mjs';
import { openStore } from '../lib/store.mjs';
import { fakeProject, event } from './fake-project.mjs';

const MOVED = [event('HackKU', { next_date: '2027-04-02', next_date_end: '2027-04-04' }), event('Steady')];

const DONE = { status: 'completed', conclusion: 'success' }, FAILED = { status: 'completed', conclusion: 'failure' }, QUEUED = { status: 'queued', conclusion: '' };

/** Each test gets its own project, clock and runner, so they can run side by side. */
const it = (name, body) => test(name, async () => {
  const x = { p: fakeProject(), clock: new Date('2026-12-26T16:00:00'), notes: [], deploys: [], deploy: DONE };
  x.boot = (o = {}) => createRunner({ root: x.p.root, config: { ...x.p.config, ...o }, store: openStore(join(x.p.root, 'state'), createRunner.initial(() => x.clock)),
    now: () => x.clock, notify: (t) => x.notes.push(t),
    gh: async (a) => {
      x.deploys.push(a.slice(0, 2).join(' '));
      if (x.offline) throw new Error('offline');
      if (a[1] === 'rerun') x.deploy = { ...x.deploy, status: 'queued', conclusion: '', attempt: (x.deploy.attempt || 1) + 1 };
      if (a[1] !== 'list') return '';
      return JSON.stringify(x.deploy ? [{ databaseId: 1, headSha: x.p.git('rev-parse', 'origin/main'), event: 'push', attempt: 1, ...x.deploy }] : []);
    } });
  /** One minute later: the scheduler looks at the deploy again. */
  x.minute = async () => { x.r.tick(); await x.r.settled(); return x.r.view(); };
  x.publish = async () => { x.p.scenario({ agents: { events: MOVED } }); await x.run(); await x.r.act('publish'); await x.r.settled(); return x.r.view(); };
  x.run = async () => { await x.r.act('run'); await x.r.settled(); return x.r.view(); };
  x.r = x.boot();
  try { await body(x); } finally { x.r.shutdown(); await x.r.settled(); x.p.remove(); }
});

describe('a run', { concurrency: 7 }, () => {
it('a clean run is ready to publish, and publishing updates the live site', async (x) => {
  x.p.scenario({ agents: { events: MOVED } });
  const v = await x.run();
  assert.equal(v.title, 'Ready to publish');
  assert.deepEqual(v.changes.map((c) => c.text), ['Apr 9 to 11, now Apr 2 to 4, 2027']);
  assert.deepEqual(x.p.calls(), ['refresh', 'auth', 'agents', 'report', 'test']);
  assert.match(x.p.prompt(), /refresh-events/);
  assert.match(x.p.prompt(), /do not start curators/i);
  assert.equal(x.p.git('log', '--format=%s').split('\n').length, 1);          // nothing committed yet
  await x.r.act('publish'); await x.r.settled();
  assert.equal((await x.minute()).title, 'All good');
  assert.equal(x.p.git('log', '-1', '--format=%s|%an', 'origin/main'), 'Refresh event data, Dec 26 cycle|Tester');
  assert.deepEqual(x.notes, ['Ready to publish', 'Published']);
});

it('an undone change is put back before publishing', async (x) => {
  x.p.scenario({ agents: { events: MOVED } });
  const v = await x.run();
  await x.r.act('undo', { key: v.changes[0].key });
  assert.equal(x.r.view().changes[0].undone, true);
  await x.r.act('publish'); await x.r.settled();
  assert.equal((await x.minute()).title, 'All good');
  const live = JSON.parse(x.p.git('show', 'origin/main:data/events.json')).events.find((e) => e.name === 'HackKU');
  assert.equal(live.next_date, '2027-04-09');
});

it('an undo that cannot be applied stops the publish', async (x) => {
  x.p.scenario({ agents: { events: MOVED }, apply: { exit: 1 } });
  const v = await x.run();
  await x.r.act('undo', { key: v.changes[0].key });
  await x.r.act('publish'); await x.r.settled();
  assert.equal(x.r.view().title, 'Ready to publish');
  assert.match(x.r.view().text, /could not be undone/);
  assert.equal(x.p.git('log', '--format=%s').split('\n').length, 1);
});

it('with automatic publishing on, a clean run publishes and a doubtful one waits', async (x) => {
  await x.r.act('autoPublish', { on: true });
  x.p.scenario({ refresh: { bySource: { bevy: 153 } }, agents: { events: MOVED } });
  let v = await x.run();
  assert.deepEqual([v.title, v.text], ['Looks incomplete', 'Bevy fell from 234 events to 153. Nothing was published.']);
  // Running again with the same short read must not make it look normal.
  v = await x.run();
  assert.equal(v.title, 'Looks incomplete');
  await x.r.act('review');
  assert.equal(x.r.view().title, 'Ready to publish');
  x.p.scenario({ refresh: { bySource: { bevy: 230 } } });
  await x.run(); v = await x.minute();
  assert.equal(v.title, 'All good');
  assert.equal(x.p.git('rev-parse', 'HEAD'), x.p.git('rev-parse', 'origin/main'));
  assert.equal(x.p.git('log', '--format=%s').split('\n').length, 2);
});

it('failures say what happened, and Try again resumes at that step', async (x) => {
  x.p.scenario({ refresh: { exit: 1, say: 'getaddrinfo ENOTFOUND api.lu.ma' } });
  let v = await x.run();
  assert.equal(v.title, 'Run failed');
  assert.match(v.text, /collecting events/i);
  assert.deepEqual(x.p.calls(), ['refresh']);
  x.p.scenario({ agents: { say: 'CYCLE INCOMPLETE: two curators failed' } });
  await x.r.act('resume'); await x.r.settled(); v = x.r.view();
  assert.deepEqual([v.title, v.text], ['Run failed', 'The agents did not finish: two curators failed']);
  x.p.scenario({});
  await x.r.act('resume'); await x.r.settled();
  assert.equal(x.r.view().title, 'Ready to publish');
  assert.equal(x.p.calls().filter((c) => c === 'refresh').length, 2);
  assert.match(x.p.prompt(), /cut off/);
});

it('signed out and usage limit wait for Continue', async (x) => {
  x.p.scenario({ auth: { loggedIn: false } });
  assert.equal((await x.run()).title, 'Claude is signed out');
  assert.ok(!x.p.calls().includes('agents'));
  x.p.scenario({ agents: { error: "You've hit your limit · resets 3am (America/Toronto)", exit: 1 } });
  await x.r.act('resume'); await x.r.settled();
  assert.equal(x.r.view().title, 'Claude limit reached');
  assert.match(x.r.view().text, /resets 3am/);
});

it('failed tests or safety check block publishing until they pass', async (x) => {
  await x.r.act('autoPublish', { on: true });
  x.p.scenario({ test: { exit: 1 } });
  assert.deepEqual([(await x.run()).title, x.r.view().text], ["Can't publish yet", 'The tests failed.']);
  await x.r.act('publish'); await x.r.settled();
  assert.equal(x.r.view().title, "Can't publish yet");
  x.p.scenario({ report: { exit: 1 } });
  await x.r.act('resume'); await x.r.settled();
  assert.match(x.r.view().text, /safety check/);
});

it('a slow GitHub is not a failure, and clears by itself', async (x) => {
  x.deploy = QUEUED;
  const v = await x.publish();
  assert.deepEqual([v.title, v.warn], ['Waiting for GitHub', false]);
  x.clock = new Date('2026-12-26T21:00:00');                                  // five hours on, still queued
  assert.equal((await x.minute()).title, 'Waiting for GitHub');
  x.offline = true;
  assert.equal((await x.minute()).title, 'Waiting for GitHub');
  x.offline = false; x.deploy = DONE;
  assert.equal((await x.minute()).title, 'All good');
  assert.deepEqual(x.notes, ['Ready to publish', 'Published']);
});

it('waiting for GitHub never holds up or skips the next run', async (x) => {
  x.deploy = QUEUED;
  await x.publish();
  x.clock = new Date('2026-12-27T22:01:00');
  await x.r.act('addSchedule', { days: [0], times: ['22:05'] });
  x.clock = new Date('2026-12-27T22:06:00');
  const before = x.p.calls().filter((c) => c === 'refresh').length;
  await x.minute();
  assert.equal(x.p.calls().filter((c) => c === 'refresh').length, before + 1);
});

it('a failed deploy can be tried again without a second commit', async (x) => {
  x.deploy = FAILED;
  await x.publish();
  const v = await x.minute();
  assert.deepEqual([v.title, v.warn, v.buttons.map((b) => b.action)], ['Site did not update', true, ['retryDeploy', 'run']]);
  await x.minute();
  assert.deepEqual(x.notes, ['Ready to publish', 'Site did not update']);     // said once, not every minute
  const head = x.p.git('rev-parse', 'HEAD');
  assert.equal((await x.r.act('retryDeploy')).ok, true);
  assert.equal((await x.minute()).title, 'Waiting for GitHub');
  x.deploy = { ...DONE, attempt: 2 };
  assert.equal((await x.minute()).title, 'All good');
  assert.ok(x.deploys.includes('run rerun'));
  assert.equal(x.p.git('rev-parse', 'HEAD'), head);
});

it('right after Try again, the old failure is not read as a new one', async (x) => {
  x.deploy = FAILED;
  await x.publish(); await x.minute();
  await x.r.act('retryDeploy');
  x.deploy = FAILED;                                                          // GitHub has not caught up yet
  assert.equal((await x.minute()).title, 'Waiting for GitHub');
  x.deploy = { ...FAILED, attempt: 2 };
  assert.equal((await x.minute()).title, 'Site did not update');
});

it('a retry GitHub does not accept says so and keeps the warning', async (x) => {
  x.deploy = FAILED;
  await x.publish(); await x.minute();
  x.offline = true;
  assert.equal((await x.r.act('retryDeploy')).ok, false);
  assert.match(x.r.view().text, /did not accept/);
  assert.equal(x.r.view().title, 'Site did not update');
});

it('a deploy fixed on GitHub clears the warning by itself', async (x) => {
  x.deploy = FAILED;
  await x.publish(); await x.minute();
  x.deploy = { ...DONE, attempt: 2 };
  assert.equal((await x.minute()).title, 'All good');
});

it('a deploy GitHub never starts is reported after a day, and can be started again', async (x) => {
  x.r = x.boot({ limits: { ...x.p.config.limits, deploy: 60 * 60_000 } });
  x.deploy = null;
  await x.publish();
  assert.equal((await x.minute()).title, 'Waiting for GitHub');
  x.clock = new Date('2026-12-26T17:01:00');
  assert.equal((await x.minute()).title, 'Site did not update');
  await x.r.act('retryDeploy');
  assert.ok(x.deploys.includes('workflow run'));
  assert.equal(x.r.view().title, 'Waiting for GitHub');
});

it('a wait survives a restart, and the old "deploy failed" is looked at again', async (x) => {
  x.deploy = QUEUED;
  await x.publish();
  x.r = x.boot(); x.r.recover(); await x.r.settled();
  assert.equal(x.r.view().title, 'Waiting for GitHub');
  // As saved by the version that gave up after 40 minutes.
  const commit = x.p.git('rev-parse', 'HEAD');
  Object.assign(x.r.store.data, { deploy: null, run: { ...x.r.store.data.run, status: 'deployfailed', phase: 'deploy', commit, deployId: 1, message: 'The deploy failed on GitHub.' } });
  x.r.store.save(); x.r = x.boot(); x.r.recover(); await x.r.settled();
  assert.equal(x.r.view().title, 'Waiting for GitHub');
  x.deploy = DONE;
  assert.equal((await x.minute()).title, 'All good');
});

it('a failed push is tried again with the same commit', async (x) => {
  x.p.scenario({ agents: { events: MOVED } });
  await x.run();
  x.p.git('remote', 'set-url', '--push', 'origin', join(x.p.base, 'nowhere.git'));
  await x.r.act('publish'); await x.r.settled();
  assert.equal(x.r.view().title, 'Site did not update');
  const head = x.p.git('rev-parse', 'HEAD');
  x.p.git('remote', 'set-url', '--push', 'origin', join(x.p.base, 'remote.git'));
  await x.r.act('publish'); await x.r.settled();
  assert.equal((await x.minute()).title, 'All good');
  assert.equal(x.p.git('rev-parse', 'origin/main'), head);
});

it('Stop ends a run and it is not retried', async (x) => {
  x.p.scenario({ refresh: { sleep: 60000 } });
  await x.r.act('run');
  while (!x.p.calls().length) await new Promise((ok) => setTimeout(ok, 30));
  assert.equal(x.r.view().title, 'Running');
  assert.equal((await x.r.act('run')).ok, false);                              // one at a time
  await x.r.act('stop'); await x.r.settled();
  assert.equal(x.r.view().title, 'All good');
  x.r.tick(); await x.r.settled();
  assert.deepEqual(x.p.calls(), ['refresh']);
});

it('a step refused because the data changed under it runs again, once', async (x) => {
  x.p.scenario({ refresh: { guard: 'first' }, agents: { events: MOVED }, apply: { guard: 'first' } });
  assert.equal((await x.run()).title, 'Ready to publish');
  assert.deepEqual(x.p.calls().slice(0, 3), ['refresh', 'refresh', 'auth']);
  await x.r.act('undo', { key: x.r.view().changes[0].key });
  await x.r.act('publish'); await x.r.settled();
  assert.equal((await x.minute()).title, 'All good');
  assert.equal(x.p.calls().filter((c) => c === 'apply').length, 2);
  x.p.scenario({ refresh: { guard: 'always' } });
  const before = x.p.calls().length;
  assert.deepEqual([(await x.run()).title, x.r.view().text], ['Run failed', 'Something else was changing the event data. Nothing was saved.']);
  assert.deepEqual(x.p.calls().slice(before), ['refresh', 'refresh']);
});

it('agents that stop without saying they are done never publish', async (x) => {
  await x.r.act('autoPublish', { on: true });
  x.p.scenario({ agents: { events: MOVED, say: 'Should I dispatch the curators now? The last line would be CYCLE DONE.' } });
  assert.deepEqual([(await x.run()).title, x.r.view().text], ['Run failed', 'The agents stopped before finishing.']);
  assert.equal(x.p.git('log', '--format=%s').split('\n').length, 1);
});

it('Run again remembers why the last run was held', async (x) => {
  await x.r.act('autoPublish', { on: true });
  x.p.scenario({ agents: { files: { 'data/places.json': '1', 'data/review/dec26-c1-fixes.json': '[]' } } });
  assert.match((await x.run()).text, /1 file\(s\) of curator fixes.*places\.json/);
  x.p.scenario({}); x.clock = new Date('2026-12-26T18:00:00');
  assert.match((await x.run()).text, /1 file\(s\) of curator fixes.*places\.json/);
});

it('a change that appears while undoing is shown, not published', async (x) => {
  x.p.scenario({ agents: { events: MOVED, files: { 'data/review/dec26-c1-fixes.json': JSON.stringify([{ action: 'remove', match: { name: 'Steady', city: MOVED[1].city, region: MOVED[1].region }, reason: 'gone' }]) } } });
  await x.run(); await x.r.act('review');
  await x.r.act('undo', { key: x.r.view().changes[0].key });
  await x.r.act('publish'); await x.r.settled();
  assert.equal(x.r.view().title, 'Ready to publish');
  assert.match(x.r.view().text, /Something else changed/);
  assert.deepEqual(x.r.view().changes.map((c) => c.name), ['Steady']);
  assert.equal(x.p.git('log', '--format=%s').split('\n').length, 1);
});

it('a time that passes during a run belongs to that run, however it ends', async (x) => {
  x.clock = new Date('2026-12-26T21:30:00');
  x.p.scenario({ agents: { error: "You've hit your limit", exit: 1 }, refresh: { sleep: 1500 } });
  await x.r.act('run'); x.clock = new Date('2026-12-26T22:05:00'); x.r.tick(); await x.r.settled();
  x.r.tick(); await x.r.settled();
  assert.equal(x.r.view().title, 'Claude limit reached');
  // The same when the PC went off during the run, and came back later.
  Object.assign(x.r.store.data.run, { status: 'running', phase: 'agents', aliveAt: x.clock.toISOString() });
  x.r.store.data.schedules.forEach((s) => { s.handledAt = new Date('2026-12-26T21:30:00').toISOString(); });
  x.r.store.save(); x.clock = new Date('2026-12-26T23:00:00'); x.r = x.boot(); x.r.recover(); x.r.tick(); await x.r.settled();
  assert.equal(x.r.view().title, 'Run was cut off');
});

it('two failed pushes in a row can still be pushed later', async (x) => {
  x.p.git('remote', 'set-url', '--push', 'origin', join(x.p.base, 'nowhere.git'));
  for (const d of ['2027-04-02', '2027-04-03']) {
    x.p.scenario({ agents: { events: [event('HackKU', { next_date: d }), event('Steady')] } });
    assert.equal((await x.run()).title, 'Ready to publish');
    await x.r.act('publish'); await x.r.settled();
    assert.equal(x.r.view().title, 'Site did not update');
  }
  x.p.git('remote', 'set-url', '--push', 'origin', join(x.p.base, 'remote.git'));
  await x.r.act('publish'); await x.r.settled();
  assert.equal((await x.minute()).title, 'All good');
  assert.equal(x.p.git('rev-parse', 'HEAD'), x.p.git('rev-parse', 'origin/main'));
});

it('Stop works in the first moment of a run too', async (x) => {
  x.p.scenario({ refresh: { sleep: 8000 } });
  await x.r.act('run'); await x.r.act('stop');
  const t = Date.now(); await x.r.settled();
  assert.ok(Date.now() - t < 6000);
  assert.equal(x.r.view().title, 'All good');
  assert.deepEqual(x.p.calls(), []);
});

it('missed times become one catch-up run, and a time soon after it is skipped', async (x) => {
  x.clock = new Date('2027-01-07T09:00:00');                                  // missed Dec 26, 30, Jan 2 and 6
  x.r.tick(); await x.r.settled();
  assert.deepEqual(x.p.calls().filter((c) => c === 'refresh'), ['refresh']);
  x.r.tick(); await x.r.settled();
  assert.equal(x.p.calls().filter((c) => c === 'refresh').length, 1);
  await x.r.act('addSchedule', { days: [4], times: ['12:00'] });
  x.clock = new Date('2027-01-07T12:01:00'); x.r.tick(); await x.r.settled();
  assert.equal(x.p.calls().filter((c) => c === 'refresh').length, 1);
});

it('two times on one day both run when the first one started on time', async (x) => {
  await x.r.act('changeSchedule', { id: x.r.state().schedules[0].id, days: [6], times: ['17:00', '22:00'], on: true });
  x.clock = new Date('2026-12-26T17:00:30'); x.r.tick(); await x.r.settled();
  assert.equal(x.p.calls().filter((c) => c === 'refresh').length, 1);
  x.clock = new Date('2026-12-26T22:00:30'); x.r.tick(); await x.r.settled();
  assert.equal(x.p.calls().filter((c) => c === 'refresh').length, 2);
});

it('a schedule saved before it could have several days is kept', async (x) => {
  x.r.store.data.schedules = [{ id: 'old', day: 1, time: '09:00', on: true, handledAt: x.clock.toISOString() }];
  x.r.store.save(); x.r = x.boot();
  assert.equal(x.r.view().text, 'Next run: Monday, 9 am');
  assert.deepEqual(x.r.state().schedules[0].days, [1]);
});

it('after a cut-off: the script part reruns once by itself, later steps wait', async (x) => {
  const cut = (phase, o = {}) => { x.r.store.data.run = { id: 'x', status: 'running', phase, kind: 'refresh', startedAt: x.clock.toISOString(), took: {}, undone: [], changes: [], ...o }; x.r.store.save(); x.r = x.boot(); x.r.recover(); };
  cut('script'); await x.r.settled();
  assert.equal(x.r.view().title, 'Ready to publish');
  cut('script', { retried: true });
  assert.equal(x.r.view().title, 'Run was cut off');
  cut('agents');
  assert.equal(x.r.view().title, 'Run was cut off');
  await x.r.act('resume'); await x.r.settled();
  assert.equal(x.p.calls().filter((c) => c === 'refresh').length, 1);
  cut('publish');
  assert.equal(x.r.view().title, 'Ready to publish');
  cut('deploy', { commit: x.p.git('rev-parse', 'HEAD') });
  assert.equal((await x.minute()).title, 'All good');
});

it('a renamed npm command or skill stops the run before it starts', async (x) => {
  x.r = x.boot({ commands: { ...x.p.config.commands, refresh: 'npm run nope' } });
  assert.match((await x.run()).text, /nope/);
  x.r = x.boot();
  renameSync(join(x.p.root, '.claude/skills/refresh-events'), join(x.p.root, '.claude/skills/other'));
  assert.match((await x.run()).text, /refresh-events/);
  assert.deepEqual(x.p.calls(), []);
});

it('schedules and missed events are checked before they are saved', async (x) => {
  const bad = [['addSchedule', { days: [7], times: ['10:00'] }], ['addSchedule', { days: [1], times: ['25:00'] }], ['addSchedule', { days: [], times: ['10:00'] }], ['addSchedule', { days: [1], times: [] }], ['addSchedule', { days: 1, times: '10:00' }], ['addSchedule', {}], ['changeSchedule', { id: 'no', days: [1], times: ['10:00'] }], ['missed', { url: 'nope' }], ['undo', { key: 'x' }], ['publish', {}], ['constructor', {}]];
  for (const [a, b] of bad) assert.equal((await x.r.act(a, b)).ok, false, a);
  await x.r.act('addSchedule', { days: [6], times: ['22:00'] });
  const id = x.r.state().schedules[0].id;
  await x.r.act('changeSchedule', { id, days: [5, 0, 5], times: ['22:00', '09:30', '09:30'], on: true });
  assert.deepEqual([x.r.state().schedules[0].days, x.r.state().schedules[0].times], [[0, 5], ['09:30', '22:00']]);
  assert.match(x.r.view().text, /tonight/);
  await x.r.act('deleteSchedule', { id: x.r.state().schedules[1].id });
  assert.equal(x.r.view().text, 'Next run: tomorrow, 9:30 am');
  assert.equal((await x.r.act('missed', { url: 'https://lu.ma/x' })).message, 'Added. It gets checked when you run /discover-events.');
  assert.match(readFileSync(join(x.p.root, 'data/review/REPORTED.tsv'), 'utf8'), /lu\.ma\/x/);
});
});
