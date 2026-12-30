#!/usr/bin/env node
/**
 * Offline checks for the scripts outside the feed — no network, nothing read
 * from data/. Same shape as scripts/feeds/selftest.mjs: add a section per
 * script, each under its own console.log heading.
 *
 *   node scripts/selftest.mjs
 */
import { mkdtempSync, mkdirSync, cpSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { validateRecord } from './lib/record.mjs';
import { applyOps } from './lib/patch.mjs';
import { readEvents, writeEvents, fileStamp, isHandChecked, isDecided, shownOnSite, keyOf } from './lib/events-file.mjs';
import { readOrganisersStamped, writeOrganisers } from './feeds/lib/organisers.mjs';
import { orderPatchFiles } from './lib/patch-order.mjs';
import * as dateMatch from './lib/date-match.mjs';
const { renderings, jsonLdEvents, judgePage, textDates, nearName, stripHtml } = dateMatch;
// Task 18 helpers, read off the module so their absence fails a check rather than the import.
const missing = (n) => () => { throw new Error(`date-match.mjs has no ${n}`); };
const [placeFinder, nearCity, cityIn, tentativeAt] = ['placeFinder', 'nearCity', 'cityIn', 'tentativeAt'].map((n) => dateMatch[n] || missing(n));
import { diffEvents, changesMarkdown, historyRow, upsertHistory, delistings, safetyProblems, lastCuratorDiscovery } from './lib/changes.mjs';
import { canonPlace } from './lib/places.mjs';
import { migrateEvents, migrateOrganisers } from './migrate/2026-11-new-flow.mjs';
import { pending, batches, applyDecisions } from './tech-pass/lib.mjs';
import { mergeRun } from './feeds/lib/merge.mjs';
import { dataOnly, sinceTested } from './data-only.mjs';
import { planCities, mergeSearched, candidateCities, TYPES } from '../agent/tools/discovery-plan.mjs';

let failed = 0, passed = 0;
function ok(cond, label, detail = '') {
  if (cond) passed++; else failed++;
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${label}${detail ? `  — ${detail}` : ''}`);
}

console.log('validateRecord');
{
  const NOW = '2026-10-21';
  const good = {
    name: 'Hack Canada', type: 'hackathon', topics: ['hackathon', 'student'], city: 'Toronto', region: 'Ontario',
    country: 'Canada', venue: 'Myhal Centre', cadence: 'annual', month: 'January',
    next_date: '2027-01-08', next_date_end: '2027-01-10', last_date: '2026-03-06', status: 'upcoming',
    attendance: '', cost: 'free', audience: 'students', url: 'https://hackcanada.org/',
    description: 'A student hackathon.', source: 'https://hackcanada.org/',
  };
  const problems = (patch, drop = []) => {
    const rec = { ...good, ...patch };
    for (const k of drop) delete rec[k];
    return validateRecord(rec, NOW).join(' | ');
  };

  ok(validateRecord(good, NOW).length === 0, 'a complete record is valid', problems({}));
  ok(validateRecord({ ...good, next_date: '', next_date_end: '', last_date: '' }, NOW).length === 0, 'empty dates are valid');
  ok(/missing field: venue/.test(problems({}, ['venue'])), 'a missing field is reported');
  ok(/unexpected field: feed_source/.test(problems({ feed_source: 'luma' })), 'an extra field is reported');
  ok(/type must be/.test(problems({ type: 'meetup' })), 'the feed-only type "meetup" is refused');
  ok(/type must be/.test(problems({ type: 'party' })), 'an unknown type is refused');
  ok(/country must be/.test(problems({ country: 'Canda' })), 'a misspelt country is refused');
  ok(/cadence must be/.test(problems({ cadence: 'yearly' })), 'an unknown cadence is refused');
  ok(/status must be/.test(problems({ status: 'soon' })), 'an unknown status is refused');
  ok(/cost must be/.test(problems({ cost: 'cheap' })), 'an unknown cost is refused');
  ok(/next_date must be/.test(problems({ next_date: 'January 8' })), 'a prose date is refused');
  ok(/next_date must be/.test(problems({ next_date: '2027-02-30' })), 'an impossible date is refused');
  ok(/last_date must be/.test(problems({ last_date: '2026-3-6' })), 'an unpadded date is refused');
  ok(/next_date_end is before/.test(problems({ next_date_end: '2027-01-07' })), 'an end before the start is refused');
  ok(!/before/.test(problems({ next_date_end: '2027-01-08' })), 'a one-day event (end = start) is fine');
  ok(/in the future/.test(problems({ last_date: '2026-10-22' })), 'a last_date in the future is refused');
  ok(!/future/.test(problems({ last_date: NOW })), 'a last_date of today is fine');
  ok(/url must be/.test(problems({ url: 'hackcanada.org' })), 'a url without a scheme is refused');
  ok(/source must be/.test(problems({ source: 'ftp://example.com/x' })), 'a non-http source is refused');
  for (const f of ['name', 'city', 'region', 'description']) {
    ok(new RegExp(`${f} must be a non-empty`).test(problems({ [f]: '  ' })), `a blank ${f} is refused`);
  }
  ok(/topics must be/.test(problems({ topics: ['AI'] })), 'an upper-case topic is refused');
  ok(/topics must be/.test(problems({ topics: 'ai' })), 'topics that is not an array is refused');
  ok(validateRecord(null, NOW).length === 1 && validateRecord([], NOW).length === 1, 'a non-object is refused');
}

console.log('patch step (applyOps)');
{
  const NOW = '2026-10-21';
  const rec = {
    name: 'Hack Canada', type: 'hackathon', topics: ['hackathon'], city: 'Toronto', region: 'Ontario',
    country: 'Canada', venue: 'Myhal Centre', cadence: 'annual', month: 'January',
    next_date: '2027-01-08', next_date_end: '2027-01-10', last_date: '2026-03-06', status: 'upcoming',
    attendance: '', cost: 'free', audience: 'students', url: 'https://hackcanada.org/',
    description: 'A student hackathon.', source: 'https://hackcanada.org/',
  };
  const held = { ...rec, hand_checked: true, needs_curator: 'page changed: new sponsor list', page_seen: '2026-10-20 abc',
    tech_decision: true, decided_title: rec.name, decided_on: '2026-10-01', decision_reason: 'kept before the new workflow', details_done: true };
  const script = { ...rec, name: 'AI Night', type: 'workshop', cadence: 'one-off', last_date: '', feed_source: 'luma', feed_id: 'evt-1' };
  const run = (events, ops) => applyOps(events, ops, { file: 'oct21-x-fixes.json', today: NOW });
  const match = { name: rec.name, city: rec.city };

  {
    const r = run([], [{ action: 'add', reason: 'found on its own site', record: rec }]);
    const a = r.events[0];
    ok(r.applied.length === 1 && a && a.hand_checked === true && a.tech_decision === true && a.decided_title === rec.name
      && a.decided_on === NOW && a.decision_reason === 'added by curator' && a.details_done === true && a.needs_curator === '' && a.page_seen === '',
    'add creates a hand-checked record, decided tech and locked', JSON.stringify(a));
  }
  {
    const r = run([held], [{ action: 'add', reason: 'again', record: { ...rec, venue: '' } }]);
    ok(r.applied.length === 0 && r.refused.length === 1 && /update/.test(r.refused[0].why) && r.events.length === 1,
      'add for a name+city already held is refused', JSON.stringify(r.refused));
    const nyc = run([{ ...held, city: 'New York', region: 'New York', country: 'United States' }],
      [{ action: 'add', reason: 'x', record: { ...rec, city: 'NYC', region: 'New York', country: 'United States' } }]);
    ok(nyc.refused.length === 1 && nyc.events.length === 1, 'an add in "NYC" finds the record held in "New York" (canonical city)');
    const bad = run([], [{ action: 'add', reason: 'x', record: { ...rec, country: 'Canda' } }]);
    ok(bad.refused.length === 1 && /country/.test(bad.refused[0].why) && !bad.events.length, 'an invalid add is refused with its problems');
  }
  {
    const before = JSON.stringify(held);
    const r = run([held], [{ match, action: 'update', reason: 'new date', set: { next_date: '2027-01-12', next_date_end: '2027-01-09' } }]);
    ok(r.refused.length === 1 && /next_date_end is before/.test(r.refused[0].why) && JSON.stringify(r.events[0]) === before,
      'update producing an invalid record is refused', JSON.stringify(r.refused));
    const future = run([held], [{ match, action: 'update', reason: 'x', set: { last_date: '2026-12-01' } }]);
    ok(future.refused.length === 1 && JSON.stringify(future.events[0]) === before, 'an update giving a future last_date is refused whole');
    const sneaky = run([held], [{ match, action: 'update', reason: 'x', set: { tech_decision: false } }]);
    ok(sneaky.refused.length === 1 && sneaky.events[0].tech_decision === true, 'an update cannot set a bookkeeping field');
    const good = run([held], [{ match, action: 'update', reason: 'new date', set: { next_date: '2027-01-15', next_date_end: '2027-01-17' } }]);
    ok(good.applied.length === 1 && good.events[0].next_date === '2027-01-15' && good.events[0].needs_curator === '',
      'a valid update applies and clears needs_curator', JSON.stringify(good.applied[0]?.changes));
  }
  {
    const r = run([held], [{ match, action: 'remove', reason: '' }]);
    ok(r.refused.length === 1 && r.events.length === 1, 'remove without a reason is refused');
    const gone = run([held], [{ match, action: 'remove', reason: 'cancelled for good, per its site' }]);
    ok(gone.applied.length === 1 && gone.events.length === 0, 'remove with a reason removes the record');
  }
  {
    const r = run([held], [{ match, action: 'resolve', reason: 'checked: the change was a new sponsor list' }]);
    ok(r.applied.length === 1 && r.events[0].needs_curator === '', 'resolve clears needs_curator', JSON.stringify(r.events[0].needs_curator));
    const noReason = run([held], [{ match, action: 'resolve' }]);
    ok(noReason.refused.length === 1 && noReason.events[0].needs_curator === held.needs_curator, 'resolve without a reason is refused');
  }
  {
    const r = run([held, script], [{ match: { name: 'AI Night', city: 'Toronto' }, action: 'update', reason: 'x', set: { venue: 'MaRS' } }]);
    ok(r.refused.length === 1 && /script-collected/.test(r.refused[0].why) && r.events[1].venue === script.venue,
      'an op matching a script-collected event is refused', JSON.stringify(r.refused));
  }
  {
    const r = run([held], [{ match, action: 'update', reason: 'renamed', set: { name: 'Hack Canada North' } },
      { match: { name: 'Hack Canada North', city: 'Toronto' }, action: 'update', reason: 'venue', set: { venue: 'Bahen Centre' } }]);
    ok(r.applied.length === 2 && r.events[0].venue === 'Bahen Centre' && r.events[0].decided_title === 'Hack Canada North',
      'a later op in the same file finds a record an earlier op renamed');
  }
  {
    // Manhattan, Kansas is not New York: identity carries the region (review finding 1).
    const ks = { ...held, name: 'Bank Tech Showcase', city: 'Manhattan', region: 'Kansas', country: 'United States' };
    const r = run([ks], [{ match: { name: ks.name, city: 'Manhattan', region: 'Kansas' }, action: 'update', reason: 'x', set: { venue: 'K-State' } }]);
    ok(r.applied.length === 1 && r.applied[0].region === 'Kansas' && r.applied[0].match?.region === 'Kansas',
      'an op matching on name, city and region finds a Manhattan, Kansas event, and the applied entry carries the region', JSON.stringify(r.refused));
  }
}

console.log('\nevents file');
{
  const dir = mkdtempSync(join(tmpdir(), 'events-file-'));
  try {
    const p = join(dir, 'events.json');
    const a = { name: 'B', city: 'Toronto', region: 'Ontario', next_date: '2027-01-01', last_date: '' };
    const b = { name: 'A', city: 'Ottawa', region: 'Ontario', next_date: '', last_date: '2026-01-01', hand_checked: true };
    const c = { name: 'C', city: 'Toronto', region: 'Ontario', next_date: '2027-05-01', last_date: '' };
    writeEvents([a, b, c], p);
    const { meta, events } = readEvents(p);
    ok(meta.event_count === 3 && meta.city_count === 2 && /^\d{4}-\d{2}-\d{2}$/.test(meta.generated_on), 'counts are recomputed', JSON.stringify(meta));
    ok(events.map((e) => e.name).join('') === 'ACB', 'sorted by city, then latest date first', events.map((e) => e.name).join(''));
    ok(events[0].sort_date === '2026-01-01' && events[1].sort_date === '2027-05-01', 'sort_date is recomputed');
    ok(isHandChecked(events[0]) && !isHandChecked(events[1]), 'isHandChecked reads the flag');
    ok(isDecided({ tech_decision: false }) && !isDecided({}) && shownOnSite({ tech_decision: true }) && !shownOnSite({ tech_decision: false }),
      'decided iff tech_decision is a boolean; shown iff true');
    ok(keyOf({ name: 'Foo Conf!', city: 'NYC', region: 'New York' }) === keyOf({ name: 'foo conf', city: 'New York', region: 'New York' }),
      'keyOf folds case, punctuation and city spelling');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

console.log('\nWrite guard');
{
  const dir = mkdtempSync(join(tmpdir(), 'write-guard-'));
  const caught = (fn) => { try { fn(); return null; } catch (err) { return err; } };
  const refusal = (path) => `${path} changed since it was read; nothing was written. Run this step again.`;
  try {
    const f = join(dir, 'bytes.txt');
    ok(fileStamp(f) === '', 'a missing file stamps as an empty string');
    writeFileSync(f, 'one');
    const s1 = fileStamp(f);
    writeFileSync(f, 'two');
    ok(/^[0-9a-f]{40}$/.test(s1) && fileStamp(f) !== s1, 'fileStamp changes when the bytes change', s1);

    const rec = { name: 'A', city: 'Toronto', region: 'Ontario', next_date: '2027-01-01', last_date: '' };
    const more = { ...rec, name: 'B' };
    const ep = join(dir, 'events.json');
    writeEvents([rec], ep);
    let { stamp } = readEvents(ep);
    ok(stamp === fileStamp(ep), 'readEvents returns the stamp of what it read');
    writeEvents([rec, more], ep, { stamp });
    ok(readEvents(ep).events.length === 2, 'writeEvents with a matching stamp writes');
    let before = readFileSync(ep, 'utf8');
    let err = caught(() => writeEvents([rec], ep, { stamp }));
    ok(err?.code === 'FILE_CHANGED' && err.message === refusal(ep), 'writeEvents with a stale stamp throws FILE_CHANGED', err?.message);
    ok(readFileSync(ep, 'utf8') === before, 'and leaves the events file as it was');
    writeEvents([rec], ep);
    ok(readEvents(ep).events.length === 1, 'writeEvents with no stamp still writes');

    const op = join(dir, 'organisers.json');
    const missing = readOrganisersStamped(op);
    ok(missing.stamp === '' && missing.organisers.length === 0, 'a missing organiser list reads as empty, with an empty stamp');
    writeOrganisers([{ id: 'meetup:a' }], op, {}, { stamp: missing.stamp });
    ({ stamp } = readOrganisersStamped(op));
    ok(stamp === fileStamp(op), 'readOrganisersStamped returns the stamp of what it read');
    writeOrganisers([{ id: 'meetup:a' }, { id: 'meetup:b' }], op, {}, { stamp });
    ok(readOrganisersStamped(op).organisers.length === 2, 'writeOrganisers with a matching stamp writes');
    before = readFileSync(op, 'utf8');
    err = caught(() => writeOrganisers([], op, {}, { stamp }));
    ok(err?.code === 'FILE_CHANGED' && err.message === refusal(op), 'writeOrganisers with a stale stamp throws FILE_CHANGED', err?.message);
    ok(readFileSync(op, 'utf8') === before, 'and leaves the organiser list as it was');
    writeOrganisers([], op);
    ok(readOrganisersStamped(op).organisers.length === 0, 'writeOrganisers with no stamp still writes');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/**
 * apply-patches.mjs end to end, on a copy of itself in a throwaway directory
 * with its own data/ — never this checkout's.
 */
console.log('\napply-patches (sandboxed copy)');
{
  const NOW = '2026-10-21';
  const HERE = dirname(fileURLToPath(import.meta.url));
  const rec = {
    name: 'Foo Conf', type: 'conference', topics: ['web'], city: 'Toronto', region: 'Ontario',
    country: 'Canada', venue: '', cadence: 'annual', month: 'March',
    next_date: '2027-03-04', next_date_end: '2027-03-05', last_date: '2026-03-05', status: 'upcoming',
    attendance: '', cost: 'paid', audience: '', url: 'https://fooconf.example/',
    description: 'A web conference.', source: 'https://fooconf.example/',
  };
  function sandbox(events = []) {
    const dir = mkdtempSync(join(tmpdir(), 'apply-selftest-'));
    mkdirSync(join(dir, 'scripts'));
    cpSync(join(HERE, 'apply-patches.mjs'), join(dir, 'scripts', 'apply-patches.mjs'));
    cpSync(join(HERE, 'lib'), join(dir, 'scripts', 'lib'), { recursive: true });
    mkdirSync(join(dir, 'data', 'review'), { recursive: true });
    writeFileSync(join(dir, 'data', 'events.json'), JSON.stringify({ generated_on: NOW, event_count: events.length, city_count: 1, events }));
    return {
      put: (f, json) => writeFileSync(join(dir, 'data', 'review', f), JSON.stringify(json)),
      run: (...a) => execFileSync(process.execPath, [join(dir, 'scripts', 'apply-patches.mjs'), ...a],
        { env: { ...process.env, TODAY: NOW }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }),
      logPath: join(dir, 'data', 'review', 'APPLIED.md'),
      found: () => JSON.parse(readFileSync(join(dir, 'data', 'events.json'), 'utf8')).events.filter((e) => e.name === rec.name),
      log: () => (existsSync(join(dir, 'data', 'review', 'APPLIED.md')) ? readFileSync(join(dir, 'data', 'review', 'APPLIED.md'), 'utf8') : ''),
      done: () => rmSync(dir, { recursive: true, force: true }),
    };
  }
  const sb = [];
  try {
    {
      const s = sandbox(); sb.push(s);
      s.put('oct21-x-fixes.json', [{ action: 'add', reason: 'found on its own site', record: rec }]);
      const dry = s.run('--dry-run');
      ok(/ADD/.test(dry) && s.found().length === 0 && !s.log(), '--dry-run reports the add and writes nothing');
      s.run();
      ok(s.found().length === 1 && s.found()[0].hand_checked === true, 'the add lands in data/events.json, hand-checked');
      ok(/- oct21-x-fixes\.json: ADD Foo Conf \(Toronto\) — found on its own site/.test(s.log()) && /- oct21-x-fixes\.json: FILE /.test(s.log()),
        'APPLIED.md logs the op with its reason, and the file as applied');
      s.put('oct22-x-fixes.json', [{ match: { name: rec.name, city: rec.city }, action: 'update', reason: 'venue', set: { venue: 'MTCC' } }]);
      const again = s.run();
      ok(!/oct21-x-fixes\.json — /.test(again) && s.found().length === 1 && s.found()[0].venue === 'MTCC',
        'an applied file is not replayed; a new file applies', again.split('\n').filter((l) => /fixes/.test(l)).join(' | '));
    }
    {
      // A later pass that reuses an applied name: its fixes are skipped, and said so.
      const s = sandbox(); sb.push(s);
      s.put('oct21-x-fixes.json', [{ action: 'add', reason: 'found on its own site', record: rec }]);
      s.run();
      ok(!/WARNING/.test(s.run()), 'an applied file left as it was: skipped with no warning');
      s.put('oct21-x-fixes.json', [{ match: { name: rec.name, city: rec.city }, action: 'update', reason: 'venue', set: { venue: 'MTCC' } }]);
      const reused = s.run();
      ok(/WARNING: oct21-x-fixes\.json was skipped/.test(reused) && s.found()[0].venue === '',
        'a reused pass name: the skipped file is warned about by name', reused.trim().split('\n')[0]);
      s.put('oct22-x-fixes.json', [{ action: 'resolve', match: { name: rec.name, city: rec.city }, reason: 'checked' }]);
      ok(/WARNING: oct21-x-fixes\.json was skipped/.test(s.run()), 'warned alongside a new file too');
      s.put('audit-log.json', { runs: [] });
      writeFileSync(s.logPath, `${s.log()}- audit-log.json: FILE applied before the new workflow\n`);
      ok(!/audit-log/.test(s.run()), 'a logged file that is not an array of ops: no warning');
    }
    {
      const s = sandbox(); sb.push(s);
      for (const f of ['confirm-x.json', 'sources-x.json', 'discover-x.json', 'tech-2026-10-21-b1.json']) {
        s.put(f, [{ action: 'add', reason: 'not a patch', record: rec }]);
      }
      s.run();
      ok(s.found().length === 0, 'confirm-, sources-, discover- and tech- files are never applied');
    }
    {
      const s = sandbox(); sb.push(s);
      let threw = false;
      try { s.run('--frobnicate'); } catch { threw = true; }
      ok(threw, 'an unknown flag is an error, nothing written');
    }
  } finally {
    for (const s of sb) s.done();
  }
}

console.log('discovery-plan');
{
  const ev = (city, region, type, extra = {}) => ({ name: `${type} ${city}`, type, city, region, country: 'United States', hand_checked: true, ...extra });
  const events = [
    ev('Austin', 'Texas', 'hackathon'), ev('Austin', 'Texas', 'conference'), ev('Austin', 'Texas', 'conference'),
    ev('Boise', 'Idaho', 'summit'),
    ev('Cary', 'North Carolina', 'ctf'),
    ev('Denver', 'Colorado', 'conference', { hand_checked: undefined }),   // script-collected: not hand-checked
    ev('Paris', 'Ile-de-France', 'conference', { country: 'France' }),
    { ...ev('Toronto', 'Ontario', 'hackathon'), country: 'Canada' },
  ];
  const registry = [{ city: 'Denver', region: 'Colorado', country: 'United States' },
    { city: 'Lyon', region: 'Rhone', country: 'France' }];
  const plan = (searched = {}, limit = 10) => planCities({ events, discovery: registry, searched, limit });
  const names = (rows) => rows.map((r) => r.city);

  const cities = candidateCities(events, registry);
  ok(cities.has('Denver|Colorado') && cities.get('Denver|Colorado').count === 0, 'a registry city with no curated record is a candidate with count 0');
  ok(!cities.has('Paris|Ile-de-France') && !cities.has('Lyon|Rhone'), 'cities outside the US and Canada are left out');
  ok(cities.get('Austin|Texas').count === 3, 'curated records are counted per city');

  ok(names(plan()).join() === 'Denver,Boise,Cary,Toronto,Austin', 'registry never-searched first, then other never-searched by fewest records then name', names(plan()).join());
  const searched = { 'Denver|Colorado': '2026-10-01', 'Boise|Idaho': '2026-08-01', 'Austin|Texas': '2026-08-01' };
  ok(names(plan(searched)).join() === 'Cary,Toronto,Boise,Austin,Denver',
    'never-searched before searched; searched by longest ago, ties by fewest records', names(plan(searched)).join());
  ok(plan({}, 2).length === 2 && plan({}, 2)[0].city === 'Denver', '--limit trims the list');

  const austin = plan().find((r) => r.city === 'Austin');
  ok(austin.curated_count === 3 && austin.missing_types === TYPES.filter((t) => t !== 'hackathon' && t !== 'conference').join(','),
    'missing_types are the listed types with no curated record there', austin.missing_types);
  ok(plan().find((r) => r.city === 'Denver').missing_types === TYPES.join(','), 'a feed-only city is missing every type');
  ok(!plan().some((r) => r.missing_types.split(',').includes('expo')), 'only the listed types are ever reported');

  const logs = [
    { pass: 'a', date: '2026-10-21', cities: [{ city: 'Austin', region: 'Texas' }, { city: 'Cary', region: 'North Carolina' }] },
    { pass: 'b', date: '2026-10-10', cities: [{ city: 'Austin', region: 'Texas' }] },
    { pass: 'c', date: '2026-10-22', returning: [{ name: 'X', verdict: 'rejected' }] },
    { pass: 'd', date: '2026-10-22', cities: [{ region: 'Texas' }, null] },
  ];
  const merged = mergeSearched({ 'Austin|Texas': '2026-09-01', 'Boise|Idaho': '2026-08-01' }, logs);
  ok(merged['Austin|Texas'] === '2026-10-21', 'a logged city takes the later date, whichever log comes last');
  ok(merged['Cary|North Carolina'] === '2026-10-21' && merged['Boise|Idaho'] === '2026-08-01', 'new cities are added and others kept');
  ok(mergeSearched({ 'Austin|Texas': '2026-11-01' }, logs)['Austin|Texas'] === '2026-11-01', 'an older log never lowers a date');
  ok(JSON.stringify(mergeSearched(merged, logs)) === JSON.stringify(merged), 'recording twice changes nothing (idempotent)');
  {
    const more = [...events, ...[1, 2, 3].map((n) => ({ ...ev('Reno', 'Nevada', 'summit'), name: 'r' + n }))];
    const reg = [{ city: 'Reno', region: 'Nevada', country: 'United States' }];
    const p = planCities({ events: more, discovery: reg, searched: {} }).map((r) => r.city);
    ok(p[0] === 'Reno', 'a registry city with more records beats a non-registry city with fewer', p.join());
    const p2 = planCities({ events: more, discovery: reg, searched: { 'Reno|Nevada': '2026-01-01' } }).map((r) => r.city);
    ok(p2[p2.length - 1] === 'Reno' && p2[0] !== 'Reno', 'a never-searched non-registry city beats a searched registry city', p2.join());
    ok(!('inRegistry' in plan()[0]), 'the registry flag is not written to the plan rows');
  }
  const warned = [];
  const bad = mergeSearched({}, [{ pass: 'e', date: '10/21/2026', cities: [{ city: 'Austin', region: 'Texas' }] }, { pass: 'f', cities: [{ city: 'Boise', region: 'Idaho' }] }], (m) => warned.push(m));
  ok(Object.keys(bad).length === 0 && warned.length === 2, 'a log whose date is not YYYY-MM-DD is ignored with a warning', warned.join(' | '));
  ok(Object.keys(merged).length === 3, 'logs with no cities, or a city entry with no name, add nothing');
}

console.log('\nchanges since the last publish');
{
  const T = '2026-10-25';
  const feed = (name, feed_id, next_date, o = {}) => ({ name, city: 'Toronto', region: 'Ontario', type: 'meetup', feed_source: 'luma',
    feed_id, feed_organiser: 'Org', next_date, tech_decision: true, ...o });
  const cur = (name, next_date, o = {}) => ({ name, city: 'Toronto', region: 'Ontario', type: 'conference', next_date, hand_checked: true, tech_decision: true, ...o });
  const before = [
    feed('Stays', 'luma:1', '2026-11-01'),
    feed('Aged out', 'luma:2', '2026-08-01'),
    feed('Renamed away', 'luma:3', '2026-11-02'),
    feed('Pulled', 'luma:4', '2026-11-03'),
    feed('Now curated', 'luma:5', '2026-11-04'),
    feed('Weekly', 'luma:6', '2026-10-20'),
    cur('Summit', '2026-11-10'),
    cur('Dropped conf', '2026-12-01'),
    cur('Moved conf', '2026-11-20'),
  ];
  const after = [
    feed('Stays', 'luma:1', '2026-11-01'),
    feed('Weekly', 'luma:6', '2026-10-27'),
    feed('Brand new', 'luma:7', '2026-11-05', { city: 'Waterloo' }),
    feed('Renamed: wine night', 'luma:3', '2026-11-02', { tech_decision: undefined }),
    feed('Judged out', 'luma:8', '2026-11-06', { tech_decision: false }),
    feed('Waiting', 'luma:9', '2026-11-07', { tech_decision: undefined }),
    cur('Summit', '2026-11-10', { city: 'Mississauga' }),
    cur('Moved conf', '2026-11-27'),
    cur('Now curated', '2026-11-04'),
    cur('Hack Canada', '2027-01-08'),
  ];
  const d = diffEvents(before, after, { today: T });
  const names = (l) => l.map((x) => x.e.name).sort();
  ok(JSON.stringify(names(d.added)) === JSON.stringify(['Brand new', 'Hack Canada']), 'added: only events the site now shows', names(d.added).join(', '));
  ok(d.added.find((x) => x.e.name === 'Hack Canada').curated && !d.added.find((x) => x.e.name === 'Brand new').curated,
    'added: hand-checked and script-collected told apart by hand_checked');
  const why = Object.fromEntries(d.removed.map((x) => [x.e.name, x.why]));
  ok(why['Aged out'] === 'aged out', 'removed: held over 60 days ago is aged out', JSON.stringify(why));
  ok(why['Renamed away'] === 'hidden: undecided, awaiting the AI tech pass', 'removed: an event unlocked by a title change is hidden, and says so');
  ok(why['Pulled'] === 'no longer listed', 'removed: anything else is no longer listed by its source');
  ok(why['Now curated'] === 'now a hand-checked record', 'removed: a script copy replaced by a hand-checked record says so');
  ok(why['Dropped conf'] === 'hand-checked record removed', 'removed: hand-checked removals are flagged as such');
  ok(!('Summit' in why) && !d.added.some((x) => x.e.name === 'Summit'), 'a city correction is neither a removal nor an addition');
  ok(d.redated.length === 1 && d.redated[0].e.name === 'Moved conf' && d.redated[0].from === '2026-11-20',
    'redated: a date still to come that moved; a weekly series moving on is not', d.redated.map((x) => x.e.name).join(', '));
  ok(d.before === 9 && d.after === 7 && d.hidden.undecided === 2 && d.hidden.not_tech === 1, 'totals: shown before and after, and what is held back',
    JSON.stringify({ before: d.before, after: d.after, hidden: d.hidden }));
  const md = changesMarkdown(d, { since: 'abc1234 (2026-10-22)', today: T });
  ok(/\| Added \| 2 \|/.test(md) && /aged out/.test(md) && /Moved conf/.test(md) && /scripts\/report\.mjs/.test(md), 'the report lists counts, reasons and changes');
  ok(/no earlier version/.test(changesMarkdown(null, { since: '', today: T })), 'no baseline: says so instead of failing');
  const many = Array.from({ length: 40 }, (_, i) => feed(`Gone ${i}`, `luma:g${i}`, '2026-11-01'));
  const allListed = changesMarkdown(diffEvents(many, [], { today: T }), { since: 'x', today: T });
  ok(/Gone 39/.test(allListed), 'every removed event is listed');

  // The last publish before the move has no tech_decision anywhere: everything
  // in it was shown, and a record without feed_source was hand-checked.
  const legacy = [{ name: 'Old conf', city: 'Toronto', next_date: '2026-11-10' }, { name: 'Old meetup', city: 'Toronto', feed_source: 'luma', feed_id: 'luma:o', next_date: '2026-11-10' }];
  const moved = diffEvents(legacy, [cur('Old conf', '2026-11-10'), feed('Old meetup', 'luma:o', '2026-11-10')], { today: T });
  ok(!moved.added.length && !moved.removed.length && moved.before === 2, 'the published file from before the move compares cleanly', JSON.stringify(moved.removed.map((x) => x.why)));

  // The same event under a new feed_id: a source's new URL, a Meetup copy
  // replaced by the Luma one, sessions folded into a series row.
  const relisted = diffEvents(
    [feed('Knowns and Unknowns', 'meetup:1', '2026-11-17'), feed('Campus Tour', 'eventbrite:9', '2026-11-06'),
      feed('Campus Tour', 'eventbrite:8', '2026-11-13'), feed('Other talk', 'meetup:2', '2026-11-20')],
    [feed('Knowns and Unknowns', 'luma:evt-x', '2026-11-17', { feed_source: 'luma' }),
      feed('Campus Tour', 'series:abc', '2026-11-06', { feed_dates: ['2026-11-06', '2026-11-13'] }),
      feed('Other talk', 'meetup:3', '2026-11-27')],
    { today: T });
  ok(relisted.relisted === 3 && relisted.removed.length === 1 && relisted.added.length === 1,
    're-listed under a new id (same name, city and date, or a series holding the date) is neither removed nor added',
    `relisted ${relisted.relisted}, removed ${relisted.removed.map((x) => x.e.name)}, added ${relisted.added.map((x) => x.e.name)}`);
}

console.log('\nrefresh history and delistings');
{
  const T = '2026-10-29';
  const ev = (name, feed_id, o = {}) => ({ name, city: 'Austin', feed_source: 'meetup', feed_id, feed_organiser: 'Org', next_date: '2026-11-10', tech_decision: true, ...o });
  const before = Array.from({ length: 1000 }, (_, i) => ev(`Talk ${i}`, `meetup:${i}`));
  const after = before.slice(60).concat([ev('New one', 'meetup:new'), { name: 'Conf', city: 'Austin', next_date: '2027-03-01', hand_checked: true, tech_decision: true }]);
  const d = diffEvents(before, after, { today: T });
  const row = historyRow(d, { base: 'abc1234', today: T });
  ok(row.added.total === 2 && row.added.curated === 1 && row.added.feed === 1, 'row: added split hand-checked and script-collected', JSON.stringify(row.added));
  ok(row.removed.feed === 60 && row.removed_by_reason['no longer listed'] === 60 && row.before === 1000 && row.after === 942,
    'row: removals by reason and totals');

  const r1 = upsertHistory([], row);
  const r2 = upsertHistory(r1, { ...row, added: { total: 5, curated: 0, feed: 5 } });
  ok(r2.length === 1 && r2[0].added.total === 5, 'history: a rebuild against the same base replaces its row');
  const r3 = upsertHistory(r2, { ...row, base: 'def5678' });
  ok(r3.length === 2 && r3.map((r) => r.base).join() === 'abc1234,def5678', 'history: a new base adds a row');
  const none = { ...row, base: 'fff0000', added: { total: 0 }, removed: { total: 0 }, redated: { total: 0 } };
  ok(upsertHistory(r3, none).length === 2, 'history: a build that changed nothing adds no row');

  const flagged = delistings(d, before);
  ok(flagged.length === 1 && flagged[0].source === 'meetup' && flagged[0].removed === 60 && !flagged[0].failed,
    'delistings: above 50 and 5% of a source is flagged', JSON.stringify(flagged));
  ok(delistings(d, before, new Set(['meetup']))[0].failed, 'delistings: a source that failed this run is marked');
  ok(!delistings(diffEvents(before, before.slice(40), { today: T }), before).length, 'delistings: 40 events is not flagged');
  const many = Array.from({ length: 5000 }, (_, i) => ev(`Big ${i}`, `meetup:b${i}`));
  ok(!delistings(diffEvents(many, many.slice(100), { today: T }), many).length, 'delistings: 100 of 5000 (2%) is not flagged');
}

console.log('\nlast curator discovery');
{
  const dir = mkdtempSync(join(tmpdir(), 'discovery-date-'));
  try {
    ok(lastCuratorDiscovery(dir) === '' && lastCuratorDiscovery(join(dir, 'none')) === '',
      'no discovery log, or no review folder: empty string');
    const log = (f, date) => writeFileSync(join(dir, f), JSON.stringify({ date }));
    log('discover-dec20-d1.json', '2026-12-03');
    log('discover-dec03-d1.json', '2026-12-20');
    log('discovery-log.json', '2026-12-25');   // the city log, not a curator's
    writeFileSync(join(dir, 'discover-broken.json'), '{');
    ok(lastCuratorDiscovery(dir) === '2026-12-20', 'the latest date across discover-*.json, whatever the file names', lastCuratorDiscovery(dir));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log('\nreport safety check');
{
  const good = { name: 'AI Night', city: 'Toronto', country: 'Canada', url: 'https://luma.com/x', tech_decision: true };
  ok(!safetyProblems([good]).length, 'a complete shipped record passes');
  const mx = { ...good, name: 'Hack CDMX', city: 'Mexico City', country: 'Mexico' };
  const p = safetyProblems([good, mx]);
  ok(p.length === 1 && /Hack CDMX/.test(p[0]) && /country/.test(p[0]), 'report safety check fails on a shipped record with country Mexico', p.join(' | '));
  ok(!safetyProblems([good, { ...mx, tech_decision: false }]).length, 'and passes when that record is tech_decision: false');
  ok(!safetyProblems([{ ...mx, tech_decision: undefined }]).length, 'an undecided record does not ship, so it is not checked');
  const broken = safetyProblems([{ ...good, name: ' ' }, { ...good, url: 'luma.com/x' }, { ...good, city: '' }]);
  ok(broken.length === 3 && /name/.test(broken[0]) && /link/.test(broken[1]) && /city/.test(broken[2]), 'no name, no http(s) link, no city: each refused', broken.join(' | '));
}

/**
 * report.mjs end to end, in a throwaway git repository with its own data/. The
 * baseline is a git tree (no commit, so no identity needed): --since takes any
 * tree-ish, not only a commit.
 */
console.log('\nreport (sandboxed copy)');
{
  const HERE = dirname(fileURLToPath(import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'report-selftest-'));
  try {
    cpSync(join(HERE, 'report.mjs'), join(dir, 'scripts', 'report.mjs'));
    cpSync(join(HERE, 'lib'), join(dir, 'scripts', 'lib'), { recursive: true });
    mkdirSync(join(dir, 'data', 'review'), { recursive: true });
    const ev = (name, extra = {}) => ({ name, city: 'Toronto', region: 'Ontario', country: 'Canada', url: 'https://x.example/', next_date: '2027-01-01',
      feed_source: 'luma', feed_id: `luma:${name}`, tech_decision: true, ...extra });
    const write = (events) => writeFileSync(join(dir, 'data', 'events.json'), JSON.stringify({ generated_on: '2026-12-01', event_count: events.length, city_count: 1, events }));
    const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
    git('init', '-q');
    write([ev('Stays'), ev('Goes')]);
    const blob = git('hash-object', '-w', join('data', 'events.json'));
    const dataTree = execFileSync('git', ['mktree'], { cwd: dir, input: `100644 blob ${blob}\tevents.json\n`, encoding: 'utf8' }).trim();
    const root = execFileSync('git', ['mktree'], { cwd: dir, input: `040000 tree ${dataTree}\tdata\n`, encoding: 'utf8' }).trim();
    const report = (...a) => {
      try { return { code: 0, out: execFileSync(process.execPath, [join(dir, 'scripts', 'report.mjs'), ...a], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }; }
      catch (err) { return { code: err.status, out: `${err.stdout}${err.stderr}` }; }
    };
    write([ev('Stays'), ev('New')]);
    const ok1 = report('--since', root);
    const md = readFileSync(join(dir, 'data', 'review', 'CHANGES.md'), 'utf8');
    ok(ok1.code === 0 && /\| Added \| 1 \|/.test(md) && /Goes/.test(md) && !/undefined/.test(md + ok1.out) && md.includes(root.slice(0, 7)),
      '--since takes a tree: the report compares against it and names it', ok1.out.split('\n')[0]);
    ok(/\*\*Curators \(optional\):\*\* 0 hand-checked event\(s\) flagged\. Curator discovery has not run yet — run \/discover-events/.test(md),
      'with nothing flagged and no discovery log, the report says so', (md.match(/\*\*Curators.*$/m) || [''])[0]);
    writeFileSync(join(dir, 'data', 'review', 'discover-x.json'), JSON.stringify({ date: '2026-01-01' }));
    write([ev('Stays'), ev('New', { hand_checked: true, needs_curator: 'page could not be read' })]);
    report('--since', root);
    const md1 = readFileSync(join(dir, 'data', 'review', 'CHANGES.md'), 'utf8');
    ok(/1 hand-checked event\(s\) flagged — run \/curate-events to settle them\. Curator discovery last ran 2026-01-01 \(\d+ days ago\) — run \/discover-events to look for new events\./.test(md1),
      'the report points at the two curator skills', (md1.match(/\*\*Curators.*$/m) || [''])[0]);
    write([ev('Stays'), ev('Hack CDMX', { city: 'Mexico City', country: 'Mexico' })]);
    const bad = report('--since', root);
    ok(bad.code === 1 && /Hack CDMX/.test(bad.out) && existsSync(join(dir, 'data', 'review', 'CHANGES.md')),
      'a shipped record outside the US and Canada: exit 1, named', bad.out.split('\n').filter((l) => /!/.test(l)).join(' | '));
    write([ev('Stays'), ev('New')]);
    const tp = (f, n) => writeFileSync(join(dir, 'data', 'review', f), JSON.stringify({ applied: n, tech: n, not_tech: 0, refused: [], marked: [], missing: [] }));
    tp('tech-applied-2026-12-01.json', 3);
    tp('tech-applied-2026-12-01-r2.json', 4);
    report('--since', root);
    const md2 = readFileSync(join(dir, 'data', 'review', 'CHANGES.md'), 'utf8');
    ok(/7 applied/.test(md2) && /2026-12-01-r2/.test(md2), 'the AI tech pass counts every round of a date', (md2.match(/\*\*AI tech pass.*$/m) || [''])[0]);
    mkdirSync(join(dir, 'data', 'feeds'), { recursive: true });
    writeFileSync(join(dir, 'data', 'feeds', 'last-run.json'), JSON.stringify({ run_on: '2026-12-01', totals: { candidates: 40 },
      counts: { title_sure: 9, decided_sure: 7 }, marked: ['luma-cal:cal-a'] }));
    report('--since', root);
    const md3 = readFileSync(join(dir, 'data', 'review', 'CHANGES.md'), 'utf8');
    ok(/decided tech on a sure title term: 7 \(skip the AI pass\); organisers marked from these: 1/.test(md3),
      'the report shows how many events step 1 decided on a sure term', (md3.match(/\*\*Step 1\*\*.*$/m) || [''])[0]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

console.log('\npatch file order');
{
  const order = (names, now) => orderPatchFiles(names, now).join(' ');
  ok(order(['nov05-r1-fixes.json', 'oct29-t1-fixes.json', 'oct05-r1-fixes.json'], '2026-11-05')
    === 'oct05-r1-fixes.json oct29-t1-fixes.json nov05-r1-fixes.json',
    'by date, not name: a November fix replays after the October one it supersedes');
  ok(order(['jan03-r1-fixes.json', 'dec30-r1-fixes.json'], '2027-01-10')
    === 'dec30-r1-fixes.json jan03-r1-fixes.json', 'across the new year: December is last year');
  ok(order(['nov05-r1-fixes.json', 'nov05-audit-fixes.json', 'nov05-c1-fixes.json'], '2026-11-05')
    === 'nov05-audit-fixes.json nov05-c1-fixes.json nov05-r1-fixes.json', 'same day: name order');
  ok(order(['oct05-r1-fixes.json', 'research-2026-10.json'], '2026-11-05')
    === 'research-2026-10.json oct05-r1-fixes.json', 'undated names first, so any dated pass can supersede them');
  // Passes are named by the Eastern date; today() is Honolulu's, up to a day behind (audit 2026-11-12-i1-B1).
  ok(order(['nov12-t1-fixes.json', 'oct31-t1-fixes.json'], '2026-11-11')
    === 'oct31-t1-fixes.json nov12-t1-fixes.json', 'a pass dated a day ahead of today() is this year, not last');
  ok(order(['jan01-t1-fixes.json', 'dec30-t1-fixes.json'], '2026-12-31')
    === 'dec30-t1-fixes.json jan01-t1-fixes.json', 'a day ahead across the new year: next year, not last');
}

console.log('\npage date matching (step 1 hand-checked refresh)');
{
  const NOW = '2026-11-12';
  const pad = (s) => s + ' '.repeat(600);   // judgePage treats a body under 500 bytes as a stub
  const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
  // The Techstars accelerator page, cut down: a timeline in separate elements, and
  // JSON-LD for the programme (not an event) whose startDate is the programme start.
  const techstars = pad(
    '<div><span>Mar 08</span><span>2027</span><p>Accelerator Starts</p></div>' +
    '<div><span>Jun 03</span><span>2027</span><p>Demo Day</p></div>' +
    ld({ '@context': 'https://schema.org', '@graph': [
      { '@type': 'EducationalOccupationalProgram', name: 'Techstars Boston Accelerator', startDate: '2027-03-08' },
      { '@type': 'BreadcrumbList', itemListElement: [] }] }));
  const demoDay = { name: 'Techstars Boston Demo Day', next_date: '2027-06-03' };

  ok(renderings('2027-06-03').includes('jun 03 2027'), 'renders a zero-padded day with a month name');
  ok(judgePage(demoDay, techstars, NOW).verdict === 'confirmed',
    'Techstars: "Jun 03 2027" in separate elements confirms the stored date (audit 2026-11-12)');

  const gone = { name: 'Techstars Boston Demo Day', next_date: '2027-05-20' };
  const v = judgePage(gone, techstars, NOW);
  ok(v.verdict === 'ambiguous', 'a programme\'s startDate is never proposed as an event\'s move', v.verdict);

  const moved = pad('<p>Our next meetup</p>' +
    ld({ '@context': 'https://schema.org', '@type': 'Event', name: 'Meetup', startDate: '2026-12-10T18:00:00-05:00', endDate: '2026-12-10T21:00:00-05:00' }));
  const m = judgePage({ name: 'Meetup', next_date: '2026-12-03' }, moved, NOW);
  ok(m.verdict === 'moved' && m.proposed.start === '2026-12-10', 'an Event\'s JSON-LD still proposes a move', JSON.stringify(m));

  const typed = jsonLdEvents(ld({ '@graph': [
    { '@type': ['Event', 'Hackathon'], startDate: '2027-01-17' },
    { '@type': 'BusinessEvent', startDate: '2027-02-01', endDate: '2027-02-02' },
    { '@type': 'Course', startDate: '2027-01-05' },
    { '@type': 'Event', startDate: '2026-10-01' }] }), NOW);
  ok(typed.map((e) => e.start).join(' ') === '2027-01-17 2027-02-01',
    'jsonLdEvents keeps upcoming Event-typed objects only, soonest first', JSON.stringify(typed));
  ok(jsonLdEvents('<script type="application/ld+json">{not json</script>', NOW).length === 0,
    'unparseable JSON-LD is skipped, not fatal');
}

console.log('dates in page text (date-match)');
{
  const NOW = '2026-12-26';
  const read = (s, today = NOW) => textDates(`<p>${s}</p>`, today).map((d) => `${d.start}..${d.end}`).join();
  const cases = [
    ['April 21st, 2027', '2027-04-21..2027-04-21'],
    ['June 10 - 11, 2027', '2027-06-10..2027-06-11'],
    ['June 10th-11th, 2027', '2027-06-10..2027-06-11'],
    ['Mar 3\u20135 2027', '2027-03-03..2027-03-05'],
    ['2027-09-13', '2027-09-13..2027-09-13'],
    ['21 April 2027', '2027-04-21..2027-04-21'],
    ['10&ndash;11 June 2027', '2027-06-10..2027-06-11'],
    ['June 30 - July 2, 2027', '2027-06-30..2027-07-02'],
    ['Sept. 13, 2027 - Sept. 15, 2027', '2027-09-13..2027-09-15'],
  ];
  for (const [text, want] of cases) ok(read(text) === want, `reads "${text}"`, read(text));
  ok(read('June 10, 2026 and February 30, 2027 and June 12') === '', 'past, impossible and yearless dates are ignored');
  ok(read('Early bird ends Sep 10, 2026', '2026-08-01') === '' && read('Register by March 1, 2027') === ''
    && read('Call for speakers closes: March 1, 2027') === '', 'a deadline or ticket-sales date is not an event date');
  ok(read('Dec 30 - Jan 2, 2027') === '2026-12-30..2027-01-02', 'a range over New Year printing one year starts the year before', read('Dec 30 - Jan 2, 2027'));
  ok(read('May 4 and June 9, 2027') === '2027-05-04..2027-05-04,2027-06-09..2027-06-09', '"and" joins two dates, not a range', read('May 4 and June 9, 2027'));
  ok(read('Jan 5 & 19, 2027') === '2027-01-05..2027-01-05,2027-01-19..2027-01-19', '"&" joins two days, not a range', read('Jan 5 & 19, 2027'));
  ok(read('5 and 19 January 2027') === '2027-01-05..2027-01-05,2027-01-19..2027-01-19', 'the same with the day first', read('5 and 19 January 2027'));
  ok(read('Register by May 4 and June 9, 2027') === '', 'a deadline cue covers both of the joined dates');
  const two = textDates('<p>May 4 and June 9, 2027</p>', NOW);
  ok(two.length === 2 && stripHtml('<p>May 4 and June 9, 2027</p>').slice(two[1].at).startsWith('june 9'), '`at` of the second date points at it');
  const [a, b] = ['<p>Hack Canada June 10, 2027</p>', '<p>Other Summit June 10, 2027</p>'];
  ok(nearName(a, 'Hack Canada', 1) && !nearName(b, 'Hack Canada', 1) && nearName(b, 'Other Summit', 1) && nearName(a, 'Hack Canada', 1),
    'what is remembered of one page is not used for another');
  const page = `<p>Hack Canada returns June 10-11, 2027.</p><p>${'x '.repeat(300)}Early bird ends Sep 10, 2026</p>`;
  const found = textDates(page, '2026-08-01');
  ok(found.length === 1 && found[0].start === '2027-06-10' && stripHtml(page).slice(found[0].at).startsWith('june 10'),
    'the event date is read and `at` points at it in the readable text', JSON.stringify(found));
  ok(nearName(page, 'Hack Canada 2027', found[0].at) && !nearName(page, 'Hack Canada', found[0].at + 600),
    'near the name, its year aside; not far from it');
  const after = '<h2>June 10, 2027</h2><h1>The 10th Hack&nbsp;Canada (HC)</h1>';
  ok(nearName(after, '10th Hack Canada (HC)', textDates(after, NOW)[0].at), 'a name after the date, edition number and brackets aside');
  ok(!nearName('<p>Shack Canadas June 10, 2027</p>', 'Hack Canada', 14), 'the name is matched as whole words');

  // Task 18, fix 2: deadlines on either side, page "today" headers and article datelines are no event dates.
  ok(read('Feb 28, 2027 CFP closes') === '' && read('March 1, 2027 is the submission deadline') === ''
    && read('January 9, 2027 registration closes') === '', 'a deadline word just after the date drops it too');
  ok(read('open from November 1, 2026 through January 5, 2027', '2026-12-20') === '' && read('submissions thru January 5, 2027') === '',
    'the end of a period ("through", like "until") is no event date');
  ok(read('CFP: March 1, 2027') === '' && read('Call for papers March 1, 2027') === '' && read('Registration: January 5, 2027') === '',
    'CFP, call for papers and registration before the date drop it');
  ok(read('Posted on December 16, 2026', '2026-12-10') === '' && read('Published December 30, 2026') === ''
    && read('Last updated: January 2, 2027') === '', 'an article dateline is no event date');
  ok(read('Today is Sunday, December 27, 2026') === '' && read('Today: Dec 27, 2026') === '', 'a page header "today" date is no event date');
  ok(read('Hack Canada returns June 10, 2027 in Toronto. Register today.') === '2027-06-10..2027-06-10'
    && read('Join us today! June 10, 2027') === '2027-06-10..2027-06-10', 'the event date itself is still read');

  // Task 18, fix 1: the date must sit near the event's city, with no other place nearer.
  const places = placeFinder(['San Francisco', 'Pune', 'Washington', 'Seattle', 'Boston', 'Cambridge', 'Union']);
  const where = (city, extra = {}) => ({ city, region: '', country: '', name: '', venue: '', places, ...extra });
  const listing = '<p>SREday Pune: January 16, 2027</p><p>SREday San Francisco: April 16, 2027</p>';
  const [jan, apr] = textDates(listing, NOW);
  ok(!nearCity(listing, where('San Francisco'), jan.at) && nearCity(listing, where('San Francisco'), apr.at),
    'a listing: the date nearer another city is that city\'s', JSON.stringify([jan, apr]));
  ok(!nearCity('<p>Hack Canada June 10, 2027</p>', where('Toronto'), 12), 'the city not printed near the date: no');
  ok(nearCity(`<p>Toronto</p><p>${'x '.repeat(10)}</p><p>June 10, 2027</p>`, where('Toronto'), 30)
    && !nearCity(`<p>Toronto</p><p>${'x '.repeat(200)}</p><p>June 10, 2027</p>`, where('Toronto'), 410), 'near is within 300 characters');
  const sea = '<p>Seattle, Washington, June 10, 2027</p>';
  ok(nearCity(sea, where('Seattle', { region: 'Washington' }), stripHtml(sea).indexOf('june')) && !nearCity(sea, where('Seattle'), stripHtml(sea).indexOf('june')),
    'the record\'s own region or country is no other place');
  const state = '<p>INTERFACE Montana | July 28th, 2027</p>';
  ok(nearCity(state, where('Bozeman', { region: 'Montana', name: 'INTERFACE Montana' }), 22)
    && !nearCity(state, where('Bozeman', { region: 'Montana', name: 'Hack Canada' }), 22), 'an event named for its region: the region near the date is its place');
  const jam = '<p>Boston TechJam, June 10, 2027, Cambridge</p>';
  ok(nearCity(jam, where('Cambridge', { name: 'Boston TechJam' }), stripHtml(jam).indexOf('june')), 'a place inside the event\'s name is no other place');
  ok(nearCity('<p>Montréal, June 10, 2027</p>', where('Montreal'), 10) && nearCity('<p>Saint Louis, June 10, 2027</p>', where('St. Louis'), 13)
    && nearCity('<p>NYC: June 10, 2027</p>', where('New York'), 5), 'accents, Saint for St. and a few common short names');
  ok(nearCity('<p>Seattle June 10, 2027, union station</p>', where('Seattle'), 8), 'a place that is also a common word is not counted');
  ok(!nearCity('<p>Online, June 10, 2027</p>', where('Multiple cities'), 8) && !nearCity('<p>June 10, 2027</p>', where(''), 1),
    'no real city on the record: never near');
  ok(cityIn('the hall, 1 main st, seattle, washington, us', where('Seattle')) && !cityIn('pune, maharashtra', where('San Francisco'))
    && !cityIn('', where('Seattle')), 'cityIn: a JSON-LD place names the city or not');
  ok(placeFinder(['Toronto']).keys.has('toronto') && placeFinder(['Pune']).keys.has('london'), 'the finder also knows the world\'s big tech cities');

  // Task 18, fix 4: a tentative date.
  const tent = '<p>Tentative dates: May 4-6, 2027</p>';
  ok(tentativeAt(tent, textDates(tent, NOW)[0].at) && tentativeAt('<p>June 10, 2027 (TBA)</p>', 1) && tentativeAt('<p>June 10, 2027, venue to be announced</p>', 1)
    && !tentativeAt('<p>Hack Canada June 10, 2027 in Toronto</p>', 12), 'tentative, TBA or to be announced near the date');

  // JSON-LD places, for fix 1 on structured dates.
  const placed = jsonLdEvents('<script type="application/ld+json">{"@type":"Event","name":"X","startDate":"2027-02-01",'
    + '"location":{"@type":"Place","name":"Just The Tap","address":{"@type":"PostalAddress","addressLocality":"Seattle","addressRegion":"Washington"}}}</script>', NOW);
  ok(/just the tap/.test(placed[0]?.place) && /seattle/.test(placed[0]?.place) && /washington/.test(placed[0]?.place), 'jsonLdEvents gives the place\'s name and address', JSON.stringify(placed));
}

console.log('canonPlace');
{
  // Audit 2026-11-27-i1-B1: a bare 'manhattan' alias published Manhattan, KS as New York.
  const at = (c, r) => { const p = canonPlace(c, r); return `${p.city}|${p.region}`; };
  ok(at('Manhattan', 'Kansas') === 'Manhattan|Kansas', 'Manhattan, Kansas keeps its own city', at('Manhattan', 'Kansas'));
  ok(at('Manhattan', 'New York') === 'New York|New York', 'Manhattan, New York folds into New York', at('Manhattan', 'New York'));
  ok(at('Manhattan', 'NY') === 'New York|New York', 'Manhattan, NY folds into New York', at('Manhattan', 'NY'));
  ok(at('Manhattan', '') === 'New York|New York', 'Manhattan with no region folds into New York', at('Manhattan', ''));
}

console.log('\nAI tech pass');
{
  const NOW = '2026-12-04';
  const ev = (id, org, extra = {}) => ({ name: `Event ${id}`, city: 'Toronto', feed_source: 'luma', feed_id: id, feed_organiser: 'Org',
    feed_organiser_id: org, ...extra });
  const organisers = [{ id: 'meetup:marked', tech: true, judged: { tech: 0, not_tech: 0 }, titles_seen: [] }];
  const events = [
    ev('luma:evt-1', 'luma-cal:cal-a'),
    ev('luma:evt-2', 'meetup:marked'),                                   // organiser marked: skips the pass
    ev('luma:evt-3', 'luma-cal:cal-a', { tech_decision: false }),        // decided
    { name: 'Hack Canada', city: 'Toronto', hand_checked: true },        // hand-checked
    ev('luma:evt-4', 'title:luma:Toronto:Happy Hour'),
  ];
  const p = pending(events, organisers).map((e) => e.feed_id);
  ok(p.join() === 'luma:evt-1,luma:evt-4', 'pending excludes hand-checked, decided and marked-organiser events', p.join());
  // Sure-word titles are decided by step 1 (maintainer, 2026-12-01), so the AI pass never sees them.
  const runRec = (id, name, relevance) => ({ ...ev(id, 'luma-cal:cal-a', { name }), region: 'Ontario', country: 'Canada', next_date: '2026-12-20',
    url: `https://luma.com/${id}`, feed_relevance: relevance, feed_first_seen: NOW, feed_last_seen: NOW });
  const step1 = mergeRun([], [runRec('luma:evt-sure', 'Rust Hackathon', 'title: sure hackathon, rust'),
    runRec('luma:evt-ctx', 'Decrypting DeSci', 'context: sure blockchain'), runRec('luma:evt-hint', 'AI Night', 'title: hint ai')],
  { today: NOW, organisers });
  const ps = pending(step1.events, step1.organisers).map((e) => e.feed_id);
  ok(ps.join() === 'luma:evt-ctx,luma:evt-hint', 'pending no longer sees an event step 1 decided on a sure title term', ps.join());

  const many = Array.from({ length: 400 }, (_, i) => ({ feed_id: `e${i}` }));
  const b1 = batches(many, { seed: 7 }), b2 = batches(many, { seed: 7 }), b3 = batches(many, { seed: 8 });
  ok(b1.every((b) => b.length <= 150) && b1.flat().length === 400 && new Set(b1.flat().map((e) => e.feed_id)).size === 400,
    'batches never exceed 150 and hold every event once', b1.map((b) => b.length).join());
  ok(JSON.stringify(b1) === JSON.stringify(b2) && JSON.stringify(b1) !== JSON.stringify(b3), 'two runs with one seed are equal; another seed shuffles differently');
  ok(b1[0][0].feed_id !== 'e0' || b1[0][1].feed_id !== 'e1', 'shuffled, not in input order');

  // Three tech decisions on one organiser's events earn its mark.
  const three = [ev('luma:evt-a', 'luma-cal:cal-z'), ev('luma:evt-b', 'luma-cal:cal-z'), ev('luma:evt-c', 'luma-cal:cal-z')];
  const ids = new Set(three.map((e) => e.feed_id));
  const dec = (id, t) => ({ feed_id: id, tech_decision: t, reason: t ? 'a developer meetup' : 'a wine tasting' });
  const r = applyDecisions(three, [], [dec('luma:evt-a', true), dec('luma:evt-b', true), dec('luma:evt-c', true)], ids, { today: NOW });
  const z = r.organisers.find((o) => o.id === 'luma-cal:cal-z');
  ok(r.applied.length === 3 && r.events.every((e) => e.tech_decision === true && e.decided_title === e.name && e.decided_on === NOW && e.decision_reason),
    'decisions are applied and locked on the current title');
  ok(z?.tech === true && z.url === 'https://api.lu.ma/ics/get?entity=calendar&id=cal-z' && z.reason === `auto: 3 judged tech, ${NOW}`
    && r.marked.includes('luma-cal:cal-z'), 'a third tech decision marks the organiser with a URL', JSON.stringify(z));
  ok(z.judged.tech === 3 && z.titles_seen.length === 3, 'the tally and titles seen are kept');
  // A marked organiser gets a home from the event that earned the mark, so --city= runs read it.
  const placed = [1, 2, 3].map((i) => ev(`luma:evt-p${i}`, 'luma-cal:cal-p', { city: i < 3 ? 'Toronto' : 'Ottawa', region: 'Ontario', country: 'Canada' }));
  const rp = applyDecisions(placed, [], placed.map((e) => dec(e.feed_id, true)), new Set(placed.map((e) => e.feed_id)), { today: NOW });
  const op = rp.organisers.find((o) => o.id === 'luma-cal:cal-p');
  ok(op?.tech === true && JSON.stringify(op.home) === JSON.stringify({ city: 'Ottawa', region: 'Ontario', country: 'Canada' }),
    'a newly marked organiser gets its home from the event that earned the mark', JSON.stringify(op?.home));
  const homed = [{ id: 'luma-cal:cal-h', home: { city: 'Boston', region: 'Massachusetts', country: 'United States' }, judged: { tech: 2, not_tech: 0 }, titles_seen: [] }];
  const rh = applyDecisions([placed[0]].map((e) => ({ ...e, feed_organiser_id: 'luma-cal:cal-h' })), homed, [dec('luma:evt-p1', true)], new Set(['luma:evt-p1']), { today: NOW });
  ok(rh.organisers[0].tech === true && rh.organisers[0].home.city === 'Boston', 'an organiser that already has a home keeps it', JSON.stringify(rh.organisers[0].home));

  const stand = [1, 2, 3].map((i) => ev(`luma:evt-s${i}`, 'title:luma:Toronto:Happy Hour'));
  const rs = applyDecisions(stand, [], stand.map((e) => dec(e.feed_id, true)), new Set(stand.map((e) => e.feed_id)), { today: NOW });
  const so = rs.organisers.find((o) => o.id === 'title:luma:Toronto:Happy Hour');
  ok(so && so.judged.tech === 3 && so.tech !== true && !rs.marked.length, 'a stand-in organiser at 3 is not marked', JSON.stringify(so));

  const mixed = [ev('m1', 'meetup:g'), ev('m2', 'meetup:g'), ev('m3', 'meetup:g'), ev('m4', 'meetup:g')];
  const mids = new Set(mixed.map((e) => e.feed_id));
  const first = applyDecisions(mixed, [], [dec('m1', false), dec('m2', true), dec('m3', true)], mids, { today: NOW });
  const g1 = first.organisers.find((o) => o.id === 'meetup:g');
  ok(g1.judged.not_tech === 1 && g1.judged.tech === 2 && g1.tech !== true, 'a not-tech decision increments not_tech');
  const second = applyDecisions(first.events, first.organisers, [dec('m4', true)], mids, { today: NOW });
  ok(second.organisers.find((o) => o.id === 'meetup:g').tech === true, 'and does not block a later mark');
  ok(second.events.find((e) => e.feed_id === 'm1').tech_decision === false, 'a not-tech event stays in the file, locked false');
  // An event re-judged after a title change moves its count; it is not counted twice (review finding 4).
  const once = applyDecisions([ev('r1', 'meetup:h')], [], [dec('r1', true)], new Set(['r1']), { today: NOW });
  const unlockedEv = once.events.map(({ tech_decision, decided_title, decided_on, decision_reason, ...rest }) => rest);
  const twice = applyDecisions(unlockedEv, once.organisers, [dec('r1', true)], new Set(['r1']), { today: NOW });
  const h = twice.organisers.find((o) => o.id === 'meetup:h');
  ok(once.events[0].tallied === 'tech' && h.judged.tech === 1, 'a re-judged event is counted once', JSON.stringify(h.judged));
  const flipped = applyDecisions(unlockedEv, once.organisers, [dec('r1', false)], new Set(['r1']), { today: NOW });
  const hf = flipped.organisers.find((o) => o.id === 'meetup:h');
  ok(hf.judged.tech === 0 && hf.judged.not_tech === 1 && flipped.events[0].tallied === 'not_tech', 'a changed verdict moves its count');

  const out = applyDecisions(events, organisers, [dec('luma:evt-1', true), dec('luma:evt-9', true)], new Set(['luma:evt-1']), { today: NOW });
  ok(out.applied.length === 1 && out.refused.length === 1 && /not in this batch/.test(out.refused[0].why), 'a decision for an event outside its batch is refused', JSON.stringify(out.refused));
  const again = applyDecisions(events, organisers, [dec('luma:evt-3', true)], new Set(['luma:evt-3']), { today: NOW });
  ok(again.refused.length === 1 && /already decided/.test(again.refused[0].why) && again.events.find((e) => e.feed_id === 'luma:evt-3').tech_decision === false,
    'a decision for an event already decided is refused');
  const bad = applyDecisions(events, organisers, [{ feed_id: 'luma:evt-1', tech_decision: 'yes', reason: 'x' }], new Set(['luma:evt-1']), { today: NOW });
  ok(bad.refused.length === 1 && !('tech_decision' in bad.events[0]), 'a decision that is not true or false is refused');
}

console.log('\nAI tech pass: prepare and apply (sandboxed copy)');
{
  const NOW = '2026-12-04';
  const HERE = dirname(fileURLToPath(import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'techpass-selftest-'));
  try {
    for (const d of ['tech-pass', 'lib']) cpSync(join(HERE, d), join(dir, 'scripts', d), { recursive: true });
    mkdirSync(join(dir, 'scripts', 'feeds', 'lib'), { recursive: true });
    cpSync(join(HERE, 'feeds', 'lib', 'organisers.mjs'), join(dir, 'scripts', 'feeds', 'lib', 'organisers.mjs'));
    mkdirSync(join(dir, 'data', 'feeds'), { recursive: true });
    mkdirSync(join(dir, 'data', 'review'), { recursive: true });
    const events = Array.from({ length: 5 }, (_, i) => ({ name: `Night ${i}`, city: 'Toronto', region: 'Ontario', country: 'Canada',
      next_date: '2026-12-20', last_date: '', feed_source: 'luma', feed_id: `luma:evt-${i}`, feed_organiser: 'Org', feed_organiser_id: 'luma-cal:cal-q',
      feed_hosts: ['Ada'], feed_calendar_description: 'devs', feed_guest_count: 40, venue: 'MaRS', type: 'meetup', description: 'x' }));
    events.push({ name: 'Hack Canada', city: 'Toronto', region: 'Ontario', hand_checked: true, tech_decision: true, next_date: '', last_date: '' });
    writeFileSync(join(dir, 'data', 'events.json'), JSON.stringify({ generated_on: NOW, event_count: events.length, city_count: 1, events }));
    writeFileSync(join(dir, 'data', 'feeds', 'organisers.json'), JSON.stringify({ _about: 'x', organisers: [] }));
    const node = (script, ...a) => execFileSync(process.execPath, [join(dir, 'scripts', 'tech-pass', script), ...a],
      { env: { ...process.env, TODAY: NOW }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const review = (f) => join(dir, 'data', 'review', f);

    node('prepare.mjs', `--date=${NOW}`, '--seed=3', '--limit=4');
    const batch = JSON.parse(readFileSync(review(`tech-batch-${NOW}-b1.json`), 'utf8'));
    ok(batch.length === 4 && !existsSync(review(`tech-batch-${NOW}-b2.json`)), '--limit caps the events prepared', String(batch.length));
    ok(Object.keys(batch[0]).sort().join() === ['feed_id', 'name', 'feed_organiser', 'feed_calendar_description', 'feed_hosts', 'feed_guest_count',
      'venue', 'city', 'type', 'description'].sort().join(), 'a batch row carries the event\'s own fields only', Object.keys(batch[0]).join());

    writeFileSync(review(`tech-${NOW}-b1.json`), JSON.stringify(batch.map((e, i) => ({ feed_id: e.feed_id, tech_decision: i < 3, reason: 'r' }))));
    const out = node('apply.mjs', `--date=${NOW}`);
    const after = JSON.parse(readFileSync(join(dir, 'data', 'events.json'), 'utf8')).events;
    const orgs = JSON.parse(readFileSync(join(dir, 'data', 'feeds', 'organisers.json'), 'utf8')).organisers;
    ok(after.filter((e) => typeof e.tech_decision === 'boolean').length === 5 && after.filter((e) => e.tech_decision === false).length === 1,
      'apply locks every decided event (true and false)', out.split('\n').filter(Boolean).slice(-3).join(' | '));
    ok(orgs.find((o) => o.id === 'luma-cal:cal-q')?.tech === true, 'and marks the organiser after three tech decisions');
    const summary = JSON.parse(readFileSync(review(`tech-applied-${NOW}.json`), 'utf8'));
    ok(summary.applied === 4 && summary.marked.length === 1 && summary.refused.length === 0, 'a summary is written for the report', JSON.stringify(summary));
    const applied1 = readFileSync(join(dir, 'data', 'events.json'), 'utf8');
    const again = node('apply.mjs', `--date=${NOW}`);
    ok(readFileSync(join(dir, 'data', 'events.json'), 'utf8') === applied1, 'applying a round a second time changes nothing', again.trim().split('\n').pop());

    // A second refresh on the same date: its new events go into round 2, alongside round 1's files.
    const more = [1, 2].map((i) => ({ ...events[0], name: `Later ${i}`, feed_id: `meetup:later-${i}`, feed_source: 'meetup', feed_organiser_id: 'meetup:later' }));
    const file = JSON.parse(applied1);
    writeFileSync(join(dir, 'data', 'events.json'), JSON.stringify({ ...file, events: [...file.events, ...more] }));
    let p2 = '';
    try { p2 = node('prepare.mjs', `--date=${NOW}`); } catch (err) { p2 = String(err.stderr || err.message); }
    const r2 = existsSync(review(`tech-batch-${NOW}-r2-b1.json`)) ? JSON.parse(readFileSync(review(`tech-batch-${NOW}-r2-b1.json`), 'utf8')) : [];
    ok(r2.map((e) => e.feed_id).sort().join() === 'meetup:later-1,meetup:later-2' && existsSync(review(`tech-batch-${NOW}-b1.json`)),
      'a second prepare on an applied date writes round 2 with only the events still pending', p2.trim().split('\n').pop());
    let threw = false;
    try { node('prepare.mjs', `--date=${NOW}`); } catch { threw = true; }
    ok(!threw && existsSync(review(`tech-batch-${NOW}-r2-b1.json`)) && !existsSync(review(`tech-batch-${NOW}-r3-b1.json`)),
      'preparing again before round 2 is judged replaces round 2, not a new round');
    writeFileSync(review(`tech-${NOW}-r2-b1.json`), JSON.stringify([
      ...r2.map((e) => ({ feed_id: e.feed_id, tech_decision: true, reason: 'r' })),
      { feed_id: batch[0].feed_id, tech_decision: !(after.find((e) => e.feed_id === batch[0].feed_id).tech_decision), reason: 'again' },
    ]));
    threw = false;
    try { node('prepare.mjs', `--date=${NOW}`); } catch { threw = true; }
    ok(threw, 'prepare refuses to replace a round that already has decisions');
    node('apply.mjs', `--date=${NOW}`);
    const after2 = JSON.parse(readFileSync(join(dir, 'data', 'events.json'), 'utf8')).events;
    const s2 = existsSync(review(`tech-applied-${NOW}-r2.json`)) ? JSON.parse(readFileSync(review(`tech-applied-${NOW}-r2.json`), 'utf8')) : {};
    ok(after2.filter((e) => /^meetup:later/.test(e.feed_id)).every((e) => e.tech_decision === true) && s2.applied === 2,
      'apply applies round 2 and writes its own summary', JSON.stringify(s2));
    ok(s2.refused?.length === 1 && after2.find((e) => e.feed_id === batch[0].feed_id).tech_decision === after.find((e) => e.feed_id === batch[0].feed_id).tech_decision,
      'an event decided in round 1 is not decided again in round 2');
    const applied2 = readFileSync(join(dir, 'data', 'events.json'), 'utf8');
    node('apply.mjs', `--date=${NOW}`);
    ok(readFileSync(join(dir, 'data', 'events.json'), 'utf8') === applied2, 'applying round 2 a second time changes nothing');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

console.log('\none-time migration');
{
  const NOW = '2026-11-30';
  const hand = { name: 'Hack Canada', city: 'Toronto', next_date: '2027-01-08', source_file: 'canada', id: 'hack-canada-toronto', sort_date: '2027-01-08' };
  const feed = { name: 'AI Night', city: 'Toronto', feed_source: 'luma', feed_id: 'evt-1', source_file: 'feed' };
  const [h, f] = migrateEvents([hand, feed], NOW);
  ok(h.hand_checked === true && h.tech_decision === true, 'a hand-checked record is flagged and decided tech', JSON.stringify(h));
  ok(h.needs_curator === '' && h.page_seen === '', 'a hand-checked record starts with no curator flag and no page seen');
  ok(h.decided_title === 'Hack Canada' && h.decided_on === NOW && h.decision_reason === 'kept before the new workflow' && h.details_done === true,
    'the decision is locked on the current title');
  ok(f.tech_decision === true && !('hand_checked' in f) && !('needs_curator' in f), 'a feed record is decided tech, not hand-checked', JSON.stringify(f));
  ok(f.details_done === true, 'a feed record is marked "details done", so its description is never fetched');
  ok(!('source_file' in h) && !('source_file' in f), 'source_file (the deleted raw file) is dropped');

  const orgs = migrateOrganisers([
    { id: 'meetup:a', tech: true, reason: 'track record', checked: '2026-10-01' },
    { id: 'meetup:b', tech: true, judgeEvents: true, reason: 'city calendar' },
    { id: 'meetup:c', tech: false, reason: 'retired by x' },
    { id: 'eventbrite:1', tech: false, reason: 'no tech signal in organiser', checked: '2026-10-01' },
  ]);
  const by = Object.fromEntries(orgs.map((o) => [o.id, o]));
  ok(by['meetup:a'].tech === true && by['meetup:a'].reason === 'marked before the new workflow', 'a tech mark is kept', JSON.stringify(by['meetup:a']));
  ok(!('tech' in by['meetup:b']) && !('judgeEvents' in by['meetup:b']), 'a judge_each organiser loses its mark', JSON.stringify(by['meetup:b']));
  ok(!('tech' in by['meetup:c']) && by['meetup:c'].reason === 'retired by x', 'a ban is dropped; the entry stays with no mark', JSON.stringify(by['meetup:c']));
  ok(!('tech' in by['eventbrite:1']) && !('checked' in by['eventbrite:1']), 'an automatic "not tech" mark is dropped');
  ok(orgs.every((o) => o.judged?.tech === 0 && o.judged?.not_tech === 0 && Array.isArray(o.titles_seen) && !o.titles_seen.length),
    'every organiser starts with a tally of 0');
}

console.log('data-only (which pushes skip the browser tests)');
{
  const refresh = ['data/events.json', 'data/feeds/organisers.json', 'data/feeds/run-history.json', 'data/review/CHANGES.md', 'data/review/tech-2026-12-30-b1.json'];
  ok(dataOnly(refresh), 'a refresh changes only event data');
  ok(!dataOnly([...refresh, 'web/src/App.tsx']), 'a refresh pushed together with code is not data-only');
  ok(!dataOnly(['data/feeds/companies.json']) && !dataOnly(['data/places.json']), 'data kept by hand, which the site is built from, is not event data');
  ok(!dataOnly(['data/events.json.ts']) && !dataOnly(['data/reviewer/x.json']), 'a name that only starts like a listed path is not on the list');
  ok(!dataOnly([]), 'no changed files is not a reason to skip');

  const asked = [];
  const tools = (o = {}) => ({
    gh: (...a) => { asked.push(a.join(' ')); return 'base' in o ? o.base : 'a'.repeat(40); },
    git: (...a) => { asked.push(a.join(' ')); if (o.gone?.includes(a[0])) throw new Error('gone'); return a[0] === 'diff' ? (o.files || refresh).join('\0') + '\0' : ''; },
  });
  ok(sinceTested(tools()) === true, 'only event data since the last push that passed: skip');
  ok(asked.some((a) => a.includes('status=success')) && asked.some((a) => a.startsWith('diff') && a.includes('a'.repeat(40))),
    'compared with the last push that passed, so code that failed its tests cannot ride in on a refresh', asked.join(' | '));
  ok(asked.some((a) => a.startsWith('diff') && a.includes('--no-renames')), 'a code file moved into data/review still counts as changed code');
  ok(!asked.some((a) => a.startsWith('fetch')), 'a commit already here is not fetched: that would make a full clone shallow');
  ok(sinceTested(tools({ gone: ['cat-file'] })) === true && asked.some((a) => a.startsWith('fetch')), 'on GitHub, where it is missing, it is');
  ok(sinceTested(tools({ files: ['web/src/App.tsx', 'data/events.json'] })) === false, 'code changed since then: test');
  ok(sinceTested(tools({ base: '' })) === false && sinceTested(tools({ gone: ['cat-file', 'fetch'] })) === false, 'nothing to compare with: test');
}

console.log(failed ? `\n${failed} CHECK(S) FAILED` : `\nALL ${passed} SCRIPT CHECKS PASSED`);
process.exit(failed ? 1 : 0);
