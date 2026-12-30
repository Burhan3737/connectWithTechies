/**
 * One refresh run at a time: script part, agentic pass, checks, publish. The run's state is
 * saved at every step, so a restart knows where the last one stopped. A run ends with the push:
 * the deploy is looked at once a minute on its own, so a slow GitHub never holds up a run.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { coveredBy, dueSchedules, latestTime, localDate, upToDate } from './schedule.mjs';
import { handChanges, leftovers, lookReasons, undoOps } from './checks.mjs';
import { blockReasons, commitData, commitMessage, ghIn, lastPublished, publishedJson, push, strayFiles, strayState, latestDeploy } from './publish.mjs';
import { killLeftover, startCommand } from './proc.mjs';
import { addMissed } from './missed.mjs';
import { createRunList } from './runs.mjs';
import { viewOf } from './view.mjs';
import { shownOnSite } from '../../scripts/lib/events-file.mjs';
import { health } from '../../scripts/feeds/lib/health.mjs';

const readJson = (f, d) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return d; } };
const shorten = (s, n = 200) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/** Ends a run early with what the page should say. */
class Halt extends Error { constructor(status, message = '') { super(message); this.status = status; } }

export function createRunner({ root, config, store, now = () => new Date(), notify = () => {}, gh = ghIn(root) }) {
  const state = store.data, review = join(root, 'data', 'review');
  state.schedules = state.schedules.map(upToDate);
  // Saved when a run still waited for its deploy, and gave up after 40 minutes.
  if (state.run?.phase === 'deploy' && ['running', 'deployfailed'].includes(state.run.status)) {
    state.deploy = { commit: state.run.commit, since: now().toISOString(), state: 'waiting' };
    Object.assign(state.run, { status: 'done', message: '' });
  }
  let child = null, stopping = false, closing = false, work = Promise.resolve(), looking = null;
  const running = () => state.run?.status === 'running';
  const save = () => { if (!closing) store.save(); };
  const view = () => viewOf(state, now());
  const list = createRunList({ root, dir: store.dir, state });
  const seen = (f, d) => readJson(join(root, 'data', f), d);

  function setPhase(run, phase) {
    Object.assign(run, { status: 'running', phase, phaseStartedAt: now().toISOString(), message: '' });
    save();
  }

  async function command(run, name, { limitMs, ...opts }) {
    if (stopping || closing) throw new Halt('stopped');          // pressed between two commands
    child = startCommand(config.commands[name], { cwd: root, limitMs, logFile: join(store.dir, `run-${run.id}.log`), ...opts });
    run.child = { pid: child.pid, startedAt: child.startedAt };
    save();
    const r = await child.done;
    child = null; run.child = null;
    if (r.stopped || stopping || closing) throw new Halt('stopped');
    return r;
  }

  /**
   * A step that rewrites the event data refuses to save when something else changed it
   * meanwhile, such as curators run by hand. Running it again is the cure; once is enough.
   */
  async function savingCommand(run, name, opts) {
    for (let last = false; ; last = true) {
      let refused = false;
      const r = await command(run, name, { ...opts, onLine: (l) => { refused ||= l.includes('changed since it was read'); } });
      if (r.code === 0 || !refused) return r;
      if (last) throw new Halt(name === 'apply' ? 'ready' : 'failed', 'Something else was changing the event data. Nothing was saved.');
    }
  }

  /** A renamed command or skill is caught here, before hours of work. */
  function missingPiece() {
    const scripts = readJson(join(root, 'package.json'), {}).scripts || {};
    for (const c of Object.values(config.commands)) {
      const name = /^npm (?:run )?(\S+)/.exec(c)?.[1];
      if (name && !scripts[name]) return `"${name}" is not a command in package.json any more. Update scheduler/config.mjs.`;
    }
    return existsSync(join(root, '.claude', 'skills', config.skill, 'SKILL.md')) ? ''
      : `The ${config.skill} skill is missing. Update scheduler/config.mjs.`;
  }

  async function scriptPart(run) {
    const missing = missingPiece();
    if (missing) throw new Halt('failed', missing);
    // Kept until something is published, so running again cannot hide why a run was held.
    state.unpublished ??= { since: run.startedAt, stray: await strayState({ root, paths: config.publishPaths }) };
    save();
    const r = await savingCommand(run, 'refresh', { limitMs: config.limits.script });
    if (r.timedOut) throw new Halt('failed', 'Collecting events took too long and was stopped.');
    if (r.code !== 0) throw new Halt('failed', 'Collecting events stopped with an error. Is the internet connected?');
  }

  function prompt(run, again) {
    return [
      `Use the ${config.skill} skill to finish today's refresh cycle. This is an unattended scheduled run: nobody can answer questions, so decide what the skill leaves open yourself, and do not brainstorm or plan.`,
      'Step 1 (npm run refresh) has already run. Do not run it again, except a --city re-read if the health section calls for one. Start at "Read the run\'s health", then do the AI tech pass and the report.',
      'Do not start curators: /curate-events and /discover-events are run by hand.',
      again ? `An earlier pass over this cycle was cut off. Look at what it left in data/review since ${run.startedAt} and do only what is missing.` : '',
      'Never commit or push: the scheduler does that. Change nothing outside data/.',
      'Wait for every agent you start. End your final message with a line that says exactly CYCLE DONE, or CYCLE INCOMPLETE: and the reason in under 20 plain words.',
    ].filter(Boolean).join('\n\n');
  }

  async function agentPart(run, again) {
    let auth = '';
    await command(run, 'auth', { limitMs: 60_000, onLine: (l) => { auth += l; } });
    if (/"loggedIn"\s*:\s*false/.test(auth)) throw new Halt('signedout');

    let result = null;
    const r = await command(run, 'agents', {
      limitMs: config.limits.agents, input: prompt(run, again),
      // Without this, agents still working 10 minutes after the last reply are stopped.
      env: { CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: String(config.limits.agents) },
      onLine: (l) => { if (l.includes('"type":"result"')) { try { result = JSON.parse(l); } catch { /* not the result line */ } } },
    });
    const text = String(result?.result || '');
    if (result) run.cost = (run.cost || 0) + (result.total_cost_usd || 0);
    if (r.timedOut) throw new Halt('failed', 'The agents took too long and were stopped.');
    if (r.code !== 0 || !result || result.is_error) {
      if (/\blimit\b/i.test(text)) throw new Halt('limit', shorten(text));
      if (/log ?in|sign ?in|authenticat|credential/i.test(text)) throw new Halt('signedout');
      throw new Halt('failed', 'The agents stopped with an error.');
    }
    const incomplete = /CYCLE INCOMPLETE:?\s*(.*)/.exec(text);
    if (incomplete) throw new Halt('failed', `The agents did not finish: ${shorten(incomplete[1]) || 'no reason given'}`);
    if (!/^\W*CYCLE DONE\W*$/m.test(text)) throw new Halt('failed', 'The agents stopped before finishing.');
  }

  async function checkPart(run) {
    const opts = { limitMs: config.limits.checks };
    const problems = [];
    if ((await command(run, 'report', opts)).code !== 0) problems.push('The report or its safety check failed.');
    if ((await command(run, 'test', opts)).code !== 0) problems.push('The tests failed.');

    const before = (await publishedJson(root, 'data/events.json')).events, after = seen('events.json', { events: [] }).events;
    const newest = seen('feeds/run-history.json', []).at(-1);
    run.changes = handChanges(before, after, localDate(now()));
    run.undone = run.undone.filter((k) => run.changes.some((c) => c.key === k));
    const files = readdirSync(review).map((name) => ({ name, mtimeMs: statSync(join(review, name)).mtimeMs }));
    const log = existsSync(join(review, 'APPLIED.md')) ? readFileSync(join(review, 'APPLIED.md'), 'utf8') : '';
    const look = lookReasons({
      // Against the last published run: a later run, or a re-read of one city, must not make a short read look normal.
      health: newest ? health(await publishedJson(root, 'data/feeds/run-history.json'), newest) : [],
      removedHand: run.changes.filter((c) => c.kind === 'removed').length,
      shownBefore: before.filter(shownOnSite).length, shownAfter: after.filter(shownOnSite).length,
      ...leftovers(files, log, Date.parse(state.unpublished?.since || run.startedAt)),
      strayFiles: strayFiles(state.unpublished?.stray || {}, await strayState({ root, paths: config.publishPaths })),
    }, config.rules);

    problems.push(...await blockReasons({ root, own: state.ownCommits }));
    run.checkedAt = now().toISOString();
    state.lastChecked = { startedAt: run.startedAt, checkedAt: run.checkedAt, onTime: run.onTime === true };
    if (problems.length) throw new Halt('blocked', problems.join(' '));
    if (look.length) throw new Halt('look', look.join(' '));
  }

  /** Puts undone changes back through the patch step, like any other logged fix. */
  async function applyUndo(run) {
    const stamp = now(), mon = stamp.toLocaleString('en-US', { month: 'short' }).toLowerCase();
    const name = `${mon}${String(stamp.getDate()).padStart(2, '0')}-undo${Date.now()}-fixes.json`;
    writeFileSync(join(review, name), JSON.stringify(undoOps(run.changes, run.undone), null, 1) + '\n');
    const id = (c) => `${c.key} ${c.kind} ${c.to.join()}`, shown = run.changes.map(id);
    const applied = await savingCommand(run, 'apply', { limitMs: config.limits.checks });
    const left = handChanges((await publishedJson(root, 'data/events.json')).events, seen('events.json', { events: [] }).events, localDate(now()));
    const failed = left.filter((c) => run.undone.includes(c.key)).map((c) => c.name);
    run.changes = left; run.undone = [];
    if (applied.code !== 0 || failed.length) throw new Halt('ready', `${failed.join(', ') || 'A change'} could not be undone. Nothing was published.`);
    // Applying takes every waiting fix with it, so it can bring a change nobody has looked at.
    if (left.some((c) => !shown.includes(id(c)))) throw new Halt('ready', 'Something else changed. Check the list again. Nothing was published.');
    if ((await command(run, 'report', { limitMs: config.limits.checks })).code !== 0) throw new Halt('blocked', 'The report or its safety check failed.');
  }

  async function publishPart(run) {
    if (run.undone.length && !run.commit) await applyUndo(run);
    const problems = await blockReasons({ root, own: state.ownCommits });
    if (problems.length) throw new Halt(run.commit ? 'deployfailed' : 'blocked', problems.join(' '));
    if (!run.commit) {
      try {
        run.commit = await commitData({ root, paths: config.publishPaths, message: commitMessage(now()) });
      } catch { throw new Halt('blocked', 'Git refused the commit.'); }
      if (run.commit) state.ownCommits.push(run.commit);
      else run.commit = state.ownCommits.at(-1) || null;         // nothing new, but an earlier push may still be owed
      if (!run.commit) { state.unpublished = null; return; }
      save();
    }
    try { await push({ root }); } catch { throw new Halt('deployfailed', 'The push to GitHub failed.'); }
    state.ownCommits = [];
    state.unpublished = null;
    state.deploy = { commit: run.commit, since: now().toISOString(), state: 'waiting' };
    save();
  }

  /** Looks once at the deploy of the last push. After a failure too: it may be fixed on GitHub. */
  async function lookAtDeploy() {
    const d = state.deploy;
    let r = null;
    try { r = await latestDeploy({ commit: d.commit, gh }); } catch { /* offline: ask again in a minute */ }
    if (closing || state.deploy !== d) return;                   // a newer push took its place
    if (r) d.seen = { id: r.databaseId, attempt: r.attempt, status: r.status, conclusion: r.conclusion };
    const fail = (message) => {
      if (d.state === 'failed') return;
      Object.assign(d, { state: 'failed', message });
      notify('Site did not update', message);
    };
    const old = r && d.retried?.id === r.databaseId && r.attempt <= d.retried.attempt;    // GitHub has not caught up with Try again
    if (r?.status === 'completed' && r.conclusion === 'success') {
      state.deploy = null;
      await refreshPublished();
      notify('Published', 'The live site has the new events.');
    } else if (r?.status === 'completed' && !old) fail(r.conclusion === 'cancelled' ? 'The deploy was cancelled on GitHub.' : 'The deploy failed on GitHub.');
    else if (now() - new Date(d.since) > config.limits.deploy) fail(r ? 'GitHub has not finished the deploy.' : 'GitHub never started a deploy.');
    save();
  }
  function followDeploy() {
    if (state.deploy && !looking) looking = lookAtDeploy().catch((err) => console.error(err)).finally(() => { looking = null; });
  }

  async function retryDeploy() {
    const d = state.deploy, { seen } = d;
    try {
      if (!seen) await gh(['workflow', 'run', 'deploy.yml', '--ref', 'main']);
      else if (seen.status === 'completed') await gh(['run', 'rerun', String(seen.id), ...(seen.conclusion === 'failure' ? ['--failed'] : [])]);
    } catch {
      d.message = 'GitHub did not accept the retry.';
      return no(d.message);
    }
    Object.assign(d, { state: 'waiting', message: '', since: now().toISOString(), retried: seen?.status === 'completed' ? { id: seen.id, attempt: seen.attempt } : null });
    return yes();
  }

  const PARTS = { script: scriptPart, agents: agentPart, checks: checkPart, publish: publishPart };

  /** Works through the phases from `from` on. Publishing follows only when asked for, or switched on. */
  async function drive(run, from, { publish = false, again = false } = {}) {
    try {
      for (const phase of Object.keys(PARTS).slice(Object.keys(PARTS).indexOf(from))) {
        if (phase === 'publish' && !publish && !state.autoPublish) throw new Halt('ready');
        setPhase(run, phase);
        const t = Date.now();
        await PARTS[phase](run, again && phase === from);
        run.took[phase] = Date.now() - t;
        if (stopping || closing) throw new Halt('stopped');
      }
      run.status = 'done';
    } catch (err) {
      if (closing) return;                                       // left as running: the next start picks it up
      if (err instanceof Halt) Object.assign(run, { status: err.status, message: err.message });
      else {
        console.error(err);
        Object.assign(run, { status: run.phase === 'publish' && run.commit ? 'deployfailed' : 'failed', message: `Something unexpected went wrong: ${shorten(err.message)}` });
      }
    } finally { stopping = false; }
    markHandled(now());                                          // a time that passed during the run was this run's
    save();
    if (run.status === 'done') { await refreshPublished(); if (!run.commit) notify('Run finished', 'There was nothing new to publish.'); }
    else if (run.status !== 'stopped') { const v = view(); notify(v.title, v.text); }
  }

  function markHandled(at) {
    for (const s of state.schedules) if (latestTime(s, at) > new Date(s.handledAt)) s.handledAt = at.toISOString();
  }

  const begin = (...a) => { work = drive(...a); };

  /** Keeps how the last run ended, for the list of past runs and the time estimate. */
  function keepLast() {
    if (!state.run) return;
    const { id, startedAt, took, cost = 0, status, phase, message = '', commit = null } = state.run;
    state.history = [...state.history.filter((h) => h.id !== id), { id, startedAt, took, cost, status, phase, message, commit }].slice(-500);
  }

  function start(extra = {}) {
    keepLast();
    const run = { id: `${localDate(now())}-${Date.now()}`, startedAt: now().toISOString(), undone: [], changes: [], took: {}, ...extra };
    markHandled(now());
    state.run = run;
    begin(run, 'script');
  }

  async function refreshPublished() { state.lastPublished = await lastPublished(root); save(); }

  function tick() {
    if (closing) return;
    followDeploy();
    if (running()) { state.run.aliveAt = now().toISOString(); save(); return; }
    let due = false, onTime = false;
    for (const s of dueSchedules(state.schedules, now())) {
      const time = latestTime(s, now());
      if (coveredBy(state.lastChecked, time, config.coverHours)) s.handledAt = now().toISOString();
      else { due = true; onTime ||= now() - time <= config.lateAfter; }
    }
    if (due) start({ onTime }); else save();
  }

  /** After a restart: a run that was going when the last one ended. */
  function recover() {
    mkdirSync(review, { recursive: true });
    work = refreshPublished();
    const run = state.run;
    if (!running()) return;
    if (run.child) killLeftover(run.child);
    run.child = null;
    markHandled(new Date(run.aliveAt || run.startedAt));         // times it was still there for; later ones were missed
    if (run.phase === 'script' && !run.retried) { run.status = 'cutoff'; start({ retried: true }); }
    else if (run.phase === 'publish') Object.assign(run, run.commit ? { status: 'deployfailed', message: 'Publishing was cut off.' } : { status: 'ready' });
    else run.status = 'cutoff';
    save();
  }

  const no = (message = '') => ({ ok: false, message });
  const yes = (message = '') => { save(); return { ok: true, message }; };
  const PICK = 'Pick at least one day and a time.';
  /** The days and times asked for, in order and without repeats; null when they make no schedule. */
  function picked({ days, times }) {
    const list = (v, ok) => (Array.isArray(v) && v.length && v.every(ok) ? [...new Set(v)].sort() : null);
    const d = list(days, (n) => Number.isInteger(n) && n >= 0 && n <= 6), t = list(times, (x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x));
    return d && t ? { days: d, times: t } : null;
  }
  const find = (b) => state.schedules.find((s) => s.id === b.id);
  const is = (...statuses) => statuses.includes(state.run?.status);

  const actions = {
    run: () => (running() ? no('A run is already going.') : (start(), yes())),
    stop: () => {
      if (!running() || !['script', 'agents', 'checks'].includes(state.run.phase)) return no();
      stopping = true;
      child?.stop();
      return yes();
    },
    review: () => { if (!is('look')) return no(); Object.assign(state.run, { status: 'ready', message: '' }); return yes(); },
    resume: () => {
      if (!is('failed', 'cutoff', 'signedout', 'limit', 'blocked')) return no();
      // Blocked is always about the checks, wherever it was noticed.
      const from = is('blocked') || state.run.phase === 'publish' ? 'checks' : state.run.phase;
      begin(state.run, from, { again: true });
      return yes();
    },
    publish: () => {
      if (!is('ready', 'deployfailed')) return no();
      begin(state.run, 'publish', { publish: true });
      return yes();
    },
    retryDeploy: () => (state.deploy?.state === 'failed' ? retryDeploy() : no()),
    undo: ({ key }) => {
      const run = state.run;
      if (!is('ready') || !run.changes.some((c) => c.key === key)) return no();
      run.undone = run.undone.includes(key) ? run.undone.filter((k) => k !== key) : [...run.undone, key];
      return yes();
    },
    autoPublish: ({ on }) => { state.autoPublish = on === true; return yes(); },
    addSchedule: (b) => {
      const when = picked(b);
      if (!when) return no(PICK);
      state.schedules.push({ id: randomUUID(), ...when, on: true, handledAt: now().toISOString() });
      return yes();
    },
    changeSchedule: (b) => {
      const s = find(b), when = picked(b);
      if (!s || !when) return no(PICK);
      Object.assign(s, { ...when, on: b.on !== false, handledAt: now().toISOString() });
      return yes();
    },
    deleteSchedule: (b) => { if (!find(b)) return no(); state.schedules = state.schedules.filter((s) => s.id !== b.id); return yes(); },
    missed: ({ url }) => {
      const r = addMissed(join(review, 'REPORTED.tsv'), url, localDate(now()));
      if (r === 'invalid') return no('Paste a full link, starting with https://');
      return yes(r === 'exists' ? 'Already on the list.' : 'Added. It gets checked when you run /discover-events.');
    },
  };

  return {
    store, state: () => state, view, tick, recover, runs: list.rows, added: list.added,
    act: async (action, body = {}) => (Object.hasOwn(actions, action) ? actions[action](body || {}) : no('Unknown action.')),
    settled: () => Promise.all([work, looking]),
    shutdown() { closing = true; child?.stop(); },
  };
}

/** A first start: Wednesday and Saturday at 10 pm, publishing only when asked. */
createRunner.initial = (now = () => new Date()) => () => ({
  schedules: [{ id: randomUUID(), days: [3, 6], times: ['22:00'], on: true, handledAt: now().toISOString() }],
  autoPublish: false, run: null, history: [], lastChecked: null, unpublished: null, ownCommits: [], deploy: null, lastPublished: '',
});
