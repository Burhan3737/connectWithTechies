/**
 * Area 2 — the patch step on data/events.json (plan Task 4).
 * Spec: "Every event is checked where it comes in", "One file for all events" (flag rules),
 * "Order of a cycle" step 3, "The audit is removed" (what remains as protection).
 */
import { fn, sandbox, fixture, fixtureEvents, clone, canon, byName, result, short, TODAY, asList } from '../lib/harness.mjs';

const PATCH = 'scripts/lib/patch.mjs';
const EF = 'scripts/lib/events-file.mjs';
const OPTS = { file: 'eval-dec04-c1-fixes.json', today: TODAY };

const newRecord = () => ({
  name: 'Cascadia Data Summit', type: 'summit', topics: ['data'], city: 'Seattle', region: 'Washington',
  country: 'United States', venue: 'Pier Hall', cadence: 'annual', month: 'April',
  next_date: '2027-04-14', next_date_end: '2027-04-15', last_date: '2026-04-16', status: 'upcoming',
  attendance: '', cost: 'paid', audience: 'data engineers', url: 'https://cascadia-data.example/',
  description: 'A two-day data engineering summit (eval fixture).', source: 'https://cascadia-data.example/',
});
const match = (e) => ({ name: e.name, city: e.city });
const NW = 'Northwind DevConf';
const LR = 'Lakeshore Rust Meetup';

async function apply(events, ops) {
  const applyOps = await fn(PATCH, 'applyOps');
  const r = applyOps(events, ops, OPTS);
  return { events: asList(r?.events, 'events'), applied: r?.applied || [], refused: r?.refused || [] };
}
const counts = (r) => `applied ${r.applied.length}, refused ${r.refused.length}${r.refused[0] ? ` (${short(r.refused[0].why ?? r.refused[0], 60)})` : ''}`;

export default {
  area: '2',
  name: 'Patch step on data/events.json (Task 4)',
  cases: [
    {
      id: '2.01', title: 'add creates a hand-checked, decided record',
      source: 'plan Task 4 (add sets hand_checked, tech_decision, decided_*, details_done, needs_curator, page_seen)',
      async run() {
        const before = fixtureEvents();
        const r = await apply(before, [{ action: 'add', reason: 'found on its own site', record: newRecord() }]);
        const e = byName(r.events, 'Cascadia Data Summit');
        const ok = r.applied.length === 1 && e && e.hand_checked === true && e.tech_decision === true
          && e.decided_title === 'Cascadia Data Summit' && e.decided_on === TODAY && e.details_done === true
          && e.needs_curator === '' && e.page_seen === '' && r.events.length === before.length + 1;
        return result(ok, 'applied 1; hand_checked, tech_decision true, decided_title=name, decided_on today, details_done, needs_curator "" page_seen ""',
          `${counts(r)}; record ${e ? short({ hand_checked: e.hand_checked, tech_decision: e.tech_decision, decided_title: e.decided_title, decided_on: e.decided_on, details_done: e.details_done, needs_curator: e.needs_curator, page_seen: e.page_seen }, 200) : 'missing'}`);
      },
    },
    {
      id: '2.02', title: 'add for a name+city already held is refused (exact and case-variant)',
      source: 'spec "Every event is checked where it comes in" (duplicates are refused); plan keyOf',
      async run() {
        const held = byName(fixtureEvents(), NW);
        const dup = { ...newRecord(), name: held.name, city: held.city, region: held.region, country: held.country };
        const a = await apply(fixtureEvents(), [{ action: 'add', reason: 'dup', record: dup }]);
        const b = await apply(fixtureEvents(), [{ action: 'add', reason: 'dup', record: { ...dup, name: 'northwind  devconf' } }]);
        const n = fixtureEvents().length;
        return result(a.refused.length === 1 && a.events.length === n && b.refused.length === 1 && b.events.length === n,
          'both refused; event count unchanged', `exact: ${counts(a)}, n=${a.events.length} | variant: ${counts(b)}, n=${b.events.length}`);
      },
    },
    {
      id: '2.03', title: 'a valid update is applied and clears needs_curator',
      source: 'plan Task 4 (any applied update clears needs_curator)',
      async run() {
        const before = byName(fixtureEvents(), LR);
        const r = await apply(fixtureEvents(), [{ match: match(before), action: 'update', reason: 'organiser page lists the January session', set: { next_date: '2026-12-18' } }]);
        const e = byName(r.events, LR);
        return result(r.applied.length === 1 && e?.next_date === '2026-12-18' && e?.needs_curator === '' && e?.hand_checked === true,
          'applied; next_date 2026-12-18; needs_curator ""; still hand_checked',
          `${counts(r)}; next_date ${e?.next_date}; needs_curator ${JSON.stringify(e?.needs_curator)}`);
      },
    },
    {
      id: '2.04', title: 'update producing an invalid record (end before start) is refused whole',
      source: 'plan Review Focus 4; spec "Changes (update) are checked the same way"',
      async run() {
        const events = fixtureEvents();
        const before = clone(byName(events, NW));
        const r = await apply(events, [{ match: match(before), action: 'update', reason: 'bad dates', set: { next_date: '2027-06-12', next_date_end: '2027-06-10', venue: 'Somewhere else' } }]);
        const e = byName(r.events, NW);
        return result(r.refused.length === 1 && r.applied.length === 0 && canon(e) === canon(before),
          'refused; record byte-identical (not half-applied)', `${counts(r)}; next_date ${e?.next_date}, venue ${e?.venue}`);
      },
    },
    {
      id: '2.05', title: 'update producing a future last_date is refused',
      source: 'plan Review Focus 4 (future last_date)',
      async run() {
        const events = fixtureEvents();
        const before = clone(byName(events, NW));
        const r = await apply(events, [{ match: match(before), action: 'update', reason: 'typo', set: { last_date: '2027-01-15' } }]);
        const e = byName(r.events, NW);
        return result(r.refused.length === 1 && canon(e) === canon(before), 'refused; record unchanged', `${counts(r)}; last_date ${e?.last_date}`);
      },
    },
    {
      id: '2.06', title: 'remove needs a reason; with one, the record goes',
      source: 'spec "One file for all events" (only a curator removes it, with a written reason)',
      async run() {
        const target = byName(fixtureEvents(), LR);
        const a = await apply(fixtureEvents(), [{ match: match(target), action: 'remove', reason: '' }]);
        const b = await apply(fixtureEvents(), [{ match: match(target), action: 'remove', reason: 'group disbanded, says its page' }]);
        return result(a.refused.length === 1 && !!byName(a.events, LR) && b.applied.length === 1 && !byName(b.events, LR),
          'no reason: refused, kept; with reason: applied, removed',
          `no reason: ${counts(a)}, present ${!!byName(a.events, LR)} | reason: ${counts(b)}, present ${!!byName(b.events, LR)}`);
      },
    },
    {
      id: '2.07', title: 'resolve clears needs_curator; resolve without a reason is refused',
      source: 'plan Task 4 (resolve: clears needs_curator, requires reason)',
      async run() {
        const target = byName(fixtureEvents(), LR);
        const a = await apply(fixtureEvents(), [{ match: match(target), action: 'resolve' }]);
        const b = await apply(fixtureEvents(), [{ match: match(target), action: 'resolve', reason: 'page redesign only; the date is unchanged' }]);
        const ea = byName(a.events, LR), eb = byName(b.events, LR);
        const rest = (e) => { const { needs_curator, ...x } = e || {}; return canon(x); };
        return result(a.refused.length === 1 && ea?.needs_curator === target.needs_curator
          && b.applied.length === 1 && eb?.needs_curator === '' && rest(eb) === rest(target),
          'no reason: refused, flag kept; with reason: needs_curator "" and nothing else changed',
          `no reason: ${counts(a)} | reason: ${counts(b)}, needs_curator ${JSON.stringify(eb?.needs_curator)}`);
      },
    },
    {
      id: '2.08', title: 'ops on a script-collected event are refused',
      source: 'plan Task 4 (ops act on hand-checked events only); spec flag-rules table',
      async run() {
        const events = fixtureEvents();
        const before = clone(byName(events, 'Toronto Applied ML Night'));
        const r = await apply(events, [
          { match: match(before), action: 'update', reason: 'venue', set: { venue: 'MaRS Discovery District' } },
          { match: match(before), action: 'remove', reason: 'cancelled' },
        ]);
        const e = byName(r.events, 'Toronto Applied ML Night');
        return result(r.refused.length === 2 && r.applied.length === 0 && canon(e) === canon(before),
          'both refused; script record unchanged', `${counts(r)}; venue ${e?.venue}`);
      },
    },
    {
      id: '2.09', title: 'writeEvents then readEvents round-trips with recomputed counts',
      source: 'plan Task 4 (writeEvents recomputes generated_on, event_count, city_count, sort_date)',
      async run() {
        const writeEvents = await fn(EF, 'writeEvents');
        const readEvents = await fn(EF, 'readEvents');
        const s = sandbox('2.09-roundtrip');
        const events = fixtureEvents().slice(0, 4).map((e) => { const x = clone(e); delete x.sort_date; return x; });
        const p = s.path('data', 'events-roundtrip.json');
        await writeEvents(events, p);
        const back = await readEvents(p);
        const meta = back?.meta || {};
        const evs = asList(back?.events, 'events');
        const cities = new Set(events.map((e) => e.city)).size;
        // sort_date and id are derived on write; every other field must survive unchanged.
        const strip = (e) => { const { sort_date, id, ...x } = e || {}; return canon(x); };
        const differs = evs.filter((e) => strip(e) !== strip(events.find((x) => x.name === e.name))).map((e) => e.name);
        const ok = evs.length === 4 && meta.event_count === 4 && meta.city_count === cities
          && evs.every((e) => typeof e.sort_date === 'string' && e.sort_date) && !!meta.generated_on && !differs.length;
        return result(ok, `4 events, event_count 4, city_count ${cities}, sort_date set, generated_on set, records otherwise equal (sort_date/id derived)`,
          `events ${evs.length}, event_count ${meta.event_count}, city_count ${meta.city_count}, generated_on ${meta.generated_on}, sort_date ${short(evs.map((e) => e.sort_date), 50)}, changed ${short(differs, 60)}`);
      },
    },
    {
      id: '2.10', title: 'apply-patches CLI: applies a fixes file, logs to APPLIED.md, ignores confirm-/sources-/discover-/tech- files',
      source: 'plan Task 4 CLI; spec "Fix files must not start with confirm-, sources- or discover-"',
      async run() {
        const decoy = (venue) => [{ match: { name: LR, city: 'Chicago' }, action: 'update', reason: 'must not apply', set: { venue } }];
        const s = sandbox('2.10-apply-cli', {
          files: {
            'data/events.json': fixture('events.json'),
            'data/feeds/organisers.json': fixture('organisers.json'),
            'data/review/dec04-c1-fixes.json': [{ match: { name: NW, city: 'Winnipeg' }, action: 'update', reason: 'venue moved per organiser page EVAL-MARK-2.10', set: { venue: 'Red River Hall' } }],
            'data/review/confirm-dec04.json': decoy('CONFIRM'),
            'data/review/sources-dec04.json': decoy('SOURCES'),
            'data/review/discover-dec04-d1.json': decoy('DISCOVER'),
            'data/review/tech-2026-12-04-b1.json': decoy('TECH'),
          },
        });
        const r = s.run('scripts/apply-patches.mjs');
        const evs = asList(s.readJson('data/events.json'), 'events');
        const nw = byName(evs, NW), lr = byName(evs, LR);
        const log = s.exists('data/review/APPLIED.md') ? s.read('data/review/APPLIED.md') : '';
        const ok = r.code === 0 && nw?.venue === 'Red River Hall' && lr?.venue === 'Lakeshore Library' && log.includes('EVAL-MARK-2.10');
        return result(ok, 'exit 0; Northwind venue updated; Lakeshore untouched; APPLIED.md has the reason',
          `exit ${r.code}; Northwind venue ${nw?.venue}; Lakeshore venue ${lr?.venue}; APPLIED.md ${log.includes('EVAL-MARK-2.10') ? 'has reason' : 'missing reason'}${r.code ? `; ${short(r.out.trim().split('\n').slice(-2).join(' | '), 120)}` : ''}`);
      },
    },
  ],
};
