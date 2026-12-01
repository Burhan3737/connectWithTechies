/**
 * Area 3 — step 1 writing into data/events.json with locks carried forward (plan Task 8).
 * Spec: "The AI tech pass" (F1: re-judged only if the title changes), "One file for all events"
 * (flag rules, Protection), "Organiser tech marks" (board / marked organiser skip the checks).
 */
import { fn, fixtureEvents, fixtureOrganisers, clone, canon, canonSet, byName, byFeedId, isDecided, IdSet, result, short, TODAY, asList } from '../lib/harness.mjs';

const MERGE = 'scripts/feeds/lib/merge.mjs';
const DECISION_FIELDS = ['tech_decision', 'decided_title', 'decided_on', 'decision_reason'];

/**
 * A fresh record as step 1 would build it from the source this run: no decision,
 * no carried history, feed_first_seen/last_seen = today.
 */
function fresh(e, patch = {}) {
  const r = clone(e);
  for (const k of [...DECISION_FIELDS, 'details_done', 'sort_date']) delete r[k];
  r.feed_first_seen = TODAY;
  r.feed_last_seen = TODAY;
  return { ...r, ...patch };
}
const scriptEvents = (evs) => evs.filter((e) => e.hand_checked !== true);
const handChecked = (evs) => evs.filter((e) => e.hand_checked === true);
/** Every source the fixture's script events came from, read in full this run. */
const allSeen = () => new IdSet(['luma-area:Toronto', 'luma-area:Miami', 'guild', 'mlh', 'meetup:denver-code-coffee', 'luma-cal:cal-evalMarked', 'luma', 'meetup']);

async function merge(prev, run, seen = allSeen(), organisers = fixtureOrganisers()) {
  const mergeRun = await fn(MERGE, 'mergeRun');
  const r = mergeRun(prev, run, { seenSources: seen, today: TODAY, organisers });
  return { events: asList(r?.events, 'events'), unlocked: r?.unlocked || [], protectionErrors: r?.protectionErrors || [],
    organisers: asList(r?.organisers, 'organisers'), decidedSure: r?.decidedSure || [], marked: r?.marked || [] };
}
/** A new event this run from Steel City Builders (unmarked; 2 judged tech so far), with a sure term in its title. */
const sureNew = (prev, patch = {}) => fresh(byFeedId(prev, 'meetup:310001'), {
  name: 'Rust Belt Hackathon', feed_id: 'meetup:310099', url: 'https://www.meetup.com/steel-city-builders/events/310099/',
  source: 'https://www.meetup.com/steel-city-builders/events/310099/', feed_relevance: 'title: sure hackathon', ...patch,
});
const orgStr = (o) => (o ? `tech=${JSON.stringify(o.tech)} judged=${JSON.stringify(o.judged)} url=${short(o.url, 50)} reason=${short(o.reason, 36)} home=${o.home?.city}` : 'missing');
const lockStr = (e) => (e ? `tech_decision=${JSON.stringify(e.tech_decision)} decided_title=${short(e.decided_title, 40)} reason=${short(e.decision_reason, 40)}` : 'missing');
const unlockedHas = (list, id) => list.some((x) => x === id || (typeof x === 'string' && x.includes(id)) || x?.feed_id === id);

export default {
  area: '3',
  name: 'Step-1 merge and locks (Task 8)',
  cases: [
    {
      id: '3.01', title: 'two runs in a row: the second changes nothing (no duplicates, no unlocks)',
      source: 'plan Review Focus 1; spec F1',
      async run() {
        const prev = fixtureEvents();
        const run = scriptEvents(prev).map((e) => fresh(e));
        const a = await merge(prev, run);
        const b = await merge(clone(a.events), run.map(clone));
        const ids = b.events.filter((e) => e.feed_id).map((e) => e.feed_id);
        // ...and nothing decided before the two runs lost or changed its decision.
        const lost = prev.filter(isDecided).filter((e) => byFeedId(b.events, e.feed_id)?.tech_decision !== e.tech_decision && e.feed_id).map((e) => e.feed_id);
        const ok = canonSet(a.events) === canonSet(b.events) && b.unlocked.length === 0 && b.protectionErrors.length === 0
          && new Set(ids).size === ids.length && b.events.length === prev.length && !lost.length;
        return result(ok, `second merge identical to first; ${prev.length} events; every earlier decision kept; 0 unlocked; 0 protection errors; no duplicate feed_id`,
          `identical ${canonSet(a.events) === canonSet(b.events)}; events ${a.events.length}->${b.events.length}; decisions lost ${short(lost, 60)}; unlocked ${short(b.unlocked, 60)}; protection ${b.protectionErrors.length}; dup ids ${ids.length - new Set(ids).size}`);
      },
    },
    {
      id: '3.02', title: 'decision, details_done, first-seen and a fetched description are carried forward by feed_id',
      source: 'plan Task 8 (carried forward by feed_id); spec "Description fetched once ... carried forward"',
      async run() {
        const prev = fixtureEvents();
        const was = byFeedId(prev, 'luma:evt-evalS1');
        const run = [fresh(was, { description: 'Listed on Luma by Applied ML TO.' })];
        const r = await merge(prev, run);
        const e = byFeedId(r.events, 'luma:evt-evalS1');
        const ok = e && e.tech_decision === true && e.decided_title === was.decided_title && e.decision_reason === was.decision_reason
          && e.details_done === true && e.feed_first_seen === '2026-11-20' && e.description === was.description;
        return result(ok, 'tech_decision true, decided_title/reason kept, details_done true, feed_first_seen 2026-11-20, fetched description kept',
          e ? `${lockStr(e)} details_done=${e.details_done} first_seen=${e.feed_first_seen} description=${short(e.description, 40)}` : 'missing');
      },
    },
    {
      id: '3.03', title: 'a source that failed this run keeps its events and their locks',
      source: 'plan Review Focus 2; spec "keeping the list current" (source failed)',
      async run() {
        const prev = fixtureEvents();
        const run = scriptEvents(prev).filter((e) => e.feed_via !== 'luma-area:Toronto').map((e) => fresh(e));
        const seen = allSeen(); seen.delete('luma-area:Toronto'); seen.delete('luma');
        const r = await merge(prev, run, seen);
        const e = byFeedId(r.events, 'luma:evt-evalS1');
        return result(e && e.tech_decision === true && e.decided_title === 'Toronto Applied ML Night',
          'S1 still present with tech_decision true and its decided_title', lockStr(e));
      },
    },
    {
      id: '3.04', title: 'a source read in full that no longer lists an upcoming event: it is taken down',
      source: 'spec "keeping the list current" (taken down); counterpart of 3.03',
      async run() {
        const prev = fixtureEvents();
        const run = scriptEvents(prev).filter((e) => e.feed_via !== 'luma-area:Toronto').map((e) => fresh(e));
        const r = await merge(prev, run, allSeen());
        return result(!byFeedId(r.events, 'luma:evt-evalS1'), 'S1 (upcoming, its luma-area:Toronto listing read in full) removed',
          byFeedId(r.events, 'luma:evt-evalS1') ? 'still present' : 'removed');
      },
    },
    {
      id: '3.05', title: 'a title change unlocks the event (decision removed, ID listed in unlocked)',
      source: 'spec F1 (a different title has its lock removed by the script)',
      async run() {
        const prev = fixtureEvents();
        const was = byFeedId(prev, 'luma:evt-evalS4');
        const run = scriptEvents(prev).map((e) => (e === was ? fresh(e, { name: 'Sunset Founders Poker & Product Demos' }) : fresh(e)));
        const r = await merge(prev, run);
        const e = byFeedId(r.events, 'luma:evt-evalS4');
        const ok = e && !isDecided(e) && !e.decided_title && !e.decision_reason && unlockedHas(r.unlocked, 'luma:evt-evalS4')
          && r.unlocked.length === 1 && e.name === 'Sunset Founders Poker & Product Demos';
        return result(ok, 'S4 undecided (no tech_decision/decided_title/decision_reason), unlocked = [luma:evt-evalS4] only',
          `${lockStr(e)}; unlocked ${short(r.unlocked, 80)}`);
      },
    },
    {
      id: '3.06', title: 'a series keeps its lock when its next session moves on',
      source: 'plan Review Focus 3; spec F1 (same title keeps the lock)',
      async run() {
        const prev = fixtureEvents();
        const was = byFeedId(prev, 'series:evalc0ffee000001');
        // From an organiser that is NOT marked tech, judged by the AI pass: only the carried lock can keep it decided.
        Object.assign(was, {
          feed_organiser_id: 'meetup:eval-coffee-coders', feed_via: 'meetup:eval-coffee-coders', feed_relevance: 'undecided',
          decision_reason: 'developers coding together', decided_on: '2026-12-01',
        });
        const run = scriptEvents(prev).map((e) => (e === was ? fresh(e, {
          next_date: '2026-12-12', feed_dates: ['2026-12-12', '2026-12-19', '2026-12-26'],
          description: 'Meets weekly; also Dec 19, Dec 26. Listed on Meetup by Denver Code & Coffee.',
        }) : fresh(e)));
        const r = await merge(prev, run);
        const e = byFeedId(r.events, 'series:evalc0ffee000001');
        return result(e && e.tech_decision === true && e.decision_reason === 'developers coding together' && e.decided_on === '2026-12-01'
          && e.next_date === '2026-12-12' && !unlockedHas(r.unlocked, 'series:evalc0ffee000001'),
          'series keeps its own decision (true, "developers coding together", 2026-12-01), next_date 2026-12-12, not unlocked', `${lockStr(e)} next_date=${e?.next_date}; unlocked ${short(r.unlocked, 60)}`);
      },
    },
    {
      id: '3.07', title: 'a new tech-board event is decided tech by step 1',
      source: 'plan Task 8 (board records get tech_decision true, reason "tech board"); spec C1 (shown if from a tech board)',
      async run() {
        const prev = fixtureEvents();
        const board = fresh(byFeedId(prev, 'mlh:frostbyte-hacks-2027'), {
          name: 'Polar Night Hacks', feed_id: 'mlh:polar-night-hacks-2027', url: 'https://polar-night-hacks.example/',
          source: 'https://polar-night-hacks.example/', feed_organiser_id: 'title:mlh:Minneapolis:Polar Night Hacks', feed_relevance: 'tech board',
        });
        const run = [...scriptEvents(prev).map((e) => fresh(e)), board];
        const r = await merge(prev, run);
        const e = byFeedId(r.events, 'mlh:polar-night-hacks-2027');
        return result(e && e.tech_decision === true && e.decided_title === 'Polar Night Hacks' && /board/i.test(e.decision_reason || ''),
          'tech_decision true, decided_title = name, decision_reason "tech board"', lockStr(e));
      },
    },
    {
      id: '3.08', title: 'a new event from an organiser marked tech is decided tech by step 1',
      source: 'plan Task 8 (organiser-marked records get tech_decision true, "organiser marked tech")',
      async run() {
        const prev = fixtureEvents();
        const run = scriptEvents(prev).map((e) => fresh(e));   // includes "Builders Brunch" by luma-cal:cal-evalMarked, undecided before
        const r = await merge(prev, run);
        const e = byFeedId(r.events, 'luma:evt-evalS7');
        return result(e && e.tech_decision === true && e.decided_title === 'Builders Brunch' && /organiser/i.test(e.decision_reason || ''),
          'tech_decision true, decided_title = name, decision_reason "organiser marked tech"', lockStr(e));
      },
    },
    {
      id: '3.09', title: 'hand-checked events pass through byte-identical',
      source: 'spec "First pass ... leaving hand-checked events untouched"; flag rules (never removed when not found)',
      async run() {
        const prev = fixtureEvents();
        const run = scriptEvents(prev).map((e) => fresh(e));
        const r = await merge(prev, run, new IdSet());
        const before = handChecked(prev).map(canon).sort().join('\n');
        const after = handChecked(r.events).map(canon).sort().join('\n');
        return result(before === after, `${handChecked(prev).length} hand-checked records identical before and after`,
          `${handChecked(r.events).length} hand-checked after; identical ${before === after}`);
      },
    },
    {
      id: '3.10', title: 'a script record duplicating a hand-checked event is dropped; the hand-checked one wins',
      source: 'spec flag-rules table ("Duplicate of the other kind: the script\'s copy is dropped")',
      async run() {
        const prev = fixtureEvents();
        const h = byName(prev, 'Lakeshore Rust Meetup');
        const twin = {
          name: h.name, type: 'meetup', topics: [], city: h.city, region: h.region, country: h.country, venue: h.venue,
          cadence: 'one-off', month: 'December', next_date: h.next_date, next_date_end: h.next_date, last_date: '', status: 'upcoming',
          attendance: '', cost: 'free', audience: '', url: h.url, description: 'Listed on Meetup.', source: h.url,
          feed_source: 'meetup', feed_id: 'meetup:eval-dupH2', feed_via: '', feed_organiser: 'Lakeshore Rust',
          feed_organiser_id: 'meetup:lakeshore-rust', feed_relevance: 'title: hint rust', feed_first_seen: TODAY, feed_last_seen: TODAY,
        };
        const r = await merge(prev, [...scriptEvents(prev).map((e) => fresh(e)), twin]);
        const copies = r.events.filter((e) => e.name === h.name && e.city === h.city);
        return result(!byFeedId(r.events, 'meetup:eval-dupH2') && copies.length === 1 && copies[0].hand_checked === true,
          'script twin absent; exactly one "Lakeshore Rust Meetup" (hand-checked)', `twin present ${!!byFeedId(r.events, 'meetup:eval-dupH2')}; copies ${copies.length}`);
      },
    },
    {
      id: '3.11', title: 'protection: a run record trying to change a hand-checked event never changes it silently',
      source: 'spec "Protection" (refuses to save if a hand-checked event changed without a fix); plan Task 8 protectionErrors',
      async run() {
        const prev = fixtureEvents();
        const h = byName(prev, 'Northwind DevConf');
        // A collected record that claims to be the hand-checked event, with other dates.
        const intruder = {
          ...clone(h), next_date: '2027-07-07', next_date_end: '2027-07-08', venue: 'Changed outside the patch step',
          feed_source: 'luma', feed_id: 'luma:evt-evalIntruder', feed_via: 'luma-area:Winnipeg', feed_organiser: 'Someone',
          feed_organiser_id: 'luma-cal:cal-evalSomeone', feed_first_seen: TODAY, feed_last_seen: TODAY,
        };
        const r = await merge(prev, [...scriptEvents(prev).map((e) => fresh(e)), intruder]);
        const named = r.protectionErrors.some((m) => String(typeof m === 'string' ? m : JSON.stringify(m)).includes('Northwind DevConf'));
        const handCopies = r.events.filter((e) => e.name === h.name && e.city === h.city && e.hand_checked === true);
        const untouched = handCopies.length === 1 && canon(handCopies[0]) === canon(h);
        return result(named || untouched,
          'either protectionErrors names "Northwind DevConf", or exactly one hand-checked copy remains, byte-identical',
          `protectionErrors ${short(r.protectionErrors, 80)}; hand-checked copies ${handCopies.length}; untouched ${untouched}`);
      },
    },
    {
      id: '3.12', title: 'past script events not seen are kept up to 60 days, then expire',
      source: 'spec "keeping the list current" (60 days under Past)',
      async run() {
        const prev = fixtureEvents();
        const base = byFeedId(prev, 'luma:evt-evalS1');
        const recent = { ...clone(base), name: 'Recent Past ML Night', feed_id: 'luma:evt-evalPast1', next_date: '2026-11-01', next_date_end: '2026-11-01', url: 'https://luma.com/eval-p1', source: 'https://luma.com/eval-p1', decided_title: 'Recent Past ML Night' };
        const old = { ...clone(base), name: 'Old Past ML Night', feed_id: 'luma:evt-evalPast2', next_date: '2026-09-20', next_date_end: '2026-09-20', url: 'https://luma.com/eval-p2', source: 'https://luma.com/eval-p2', decided_title: 'Old Past ML Night' };
        const r = await merge([...prev, recent, old], scriptEvents(prev).map((e) => fresh(e)));
        const a = byFeedId(r.events, 'luma:evt-evalPast1'), b = byFeedId(r.events, 'luma:evt-evalPast2');
        return result(a && a.tech_decision === true && !b, '33 days past: kept with its lock; 75 days past: gone',
          `33 days: ${a ? lockStr(a) : 'gone'}; 75 days: ${b ? 'kept' : 'gone'}`);
      },
    },
    {
      id: '3.13', title: 'a new event with a sure term in its title is decided tech by step 1 and tallied (3rd tech: organiser marked)',
      source: 'maintainer 2026-12-01 (sure-word events skip the AI pass); accuracy report test 3; spec "Organiser tech marks"',
      async run() {
        const prev = fixtureEvents();
        const r = await merge(prev, [...scriptEvents(prev).map((e) => fresh(e)), sureNew(prev)]);
        const e = byFeedId(r.events, 'meetup:310099');
        const o = r.organisers.find((x) => x.id === 'meetup:steel-city-builders');
        const pending = await fn('scripts/tech-pass/lib.mjs', 'pending');
        const sent = pending(r.events, r.organisers).some((x) => x.feed_id === 'meetup:310099');
        const ok = e && e.tech_decision === true && e.decided_title === 'Rust Belt Hackathon' && e.decided_on === TODAY
          && e.decision_reason === 'sure term: hackathon' && e.tallied === 'tech' && !sent
          && o && o.judged.tech === 3 && o.titles_seen.at(-1) === 'Rust Belt Hackathon' && o.tech === true
          && o.url === 'https://www.meetup.com/steel-city-builders/events/ical/' && o.reason === `auto: 3 judged tech, ${TODAY}`
          && o.home?.city === 'Pittsburgh' && r.marked.includes('meetup:steel-city-builders');
        return result(ok, 'decided true, reason "sure term: hackathon", tallied tech, not pending; Steel City Builders 3 judged tech -> marked, iCal URL, home Pittsburgh',
          `${lockStr(e)} tallied=${e?.tallied} pending=${sent}; ${orgStr(o)}; marked ${short(r.marked, 60)}`);
      },
    },
    {
      id: '3.14', title: 'a sure term only in the context does not decide: the event still goes to the AI pass',
      source: 'maintainer 2026-12-01 (only the title counts)',
      async run() {
        const prev = fixtureEvents();
        const r = await merge(prev, [...scriptEvents(prev).map((e) => fresh(e)),
          sureNew(prev, { name: 'Steel City Social', feed_relevance: 'context: sure blockchain, web3' })]);
        const e = byFeedId(r.events, 'meetup:310099');
        const o = r.organisers.find((x) => x.id === 'meetup:steel-city-builders');
        const pending = await fn('scripts/tech-pass/lib.mjs', 'pending');
        const sent = pending(r.events, r.organisers).some((x) => x.feed_id === 'meetup:310099');
        return result(e && !isDecided(e) && sent && !r.decidedSure.length && (!o || (o.judged?.tech === 2 && o.tech !== true)),
          'undecided, pending for the AI pass; Steel City Builders still 2 judged tech, not marked',
          `${lockStr(e)} pending=${sent}; decidedSure ${short(r.decidedSure, 40)}; ${orgStr(o)}`);
      },
    },
    {
      id: '3.15', title: 'a title change re-opens a sure-term decision; its tally moves, it is not added to',
      source: 'spec F1; "Organiser tech marks" (tallied); maintainer 2026-12-01',
      async run() {
        const prev = fixtureEvents();
        const first = await merge(prev, [...scriptEvents(prev).map((e) => fresh(e)), sureNew(prev)]);
        // The title loses its sure term: re-opened for the AI pass, still counted once.
        const toHint = await merge(clone(first.events), [...scriptEvents(prev).map((e) => fresh(e)), sureNew(prev, { name: 'Rust Belt Mixer', feed_relevance: 'title: hint rust' })],
          allSeen(), clone(first.organisers));
        const h = byFeedId(toHint.events, 'meetup:310099');
        const oh = toHint.organisers.find((x) => x.id === 'meetup:steel-city-builders');
        // The title changes but keeps a sure term: decided again at once, the count moves.
        const toSure = await merge(clone(first.events), [...scriptEvents(prev).map((e) => fresh(e)), sureNew(prev, { name: 'Rust Belt Hackathon 2027', feed_relevance: 'title: sure hackathon' })],
          allSeen(), clone(first.organisers));
        const s = byFeedId(toSure.events, 'meetup:310099');
        const os = toSure.organisers.find((x) => x.id === 'meetup:steel-city-builders');
        const ok = h && !isDecided(h) && h.tallied === 'tech' && unlockedHas(toHint.unlocked, 'meetup:310099') && oh.judged.tech === 3
          && s && s.tech_decision === true && s.decided_title === 'Rust Belt Hackathon 2027' && !unlockedHas(toSure.unlocked, 'meetup:310099') && os.judged.tech === 3;
        return result(ok, 'hint title: undecided, unlocked, tallied kept, count stays 3; new sure title: decided on it, not left unlocked, count stays 3',
          `hint: ${lockStr(h)} tallied=${h?.tallied} unlocked=${short(toHint.unlocked, 40)} tech=${oh?.judged?.tech}; sure: ${lockStr(s)} unlocked=${short(toSure.unlocked, 40)} tech=${os?.judged?.tech}`);
      },
    },
  ],
};
