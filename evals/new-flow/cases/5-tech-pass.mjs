/**
 * Area 5 — the AI tech pass's scripts and the organiser marks (plan Task 10).
 * Spec: "The AI tech pass" (B1 mixed batches, C1, E1, F1), "Organiser tech marks".
 * No agent is dispatched: decision files are written by the case, as a tech-judge agent would.
 */
import { fn, sandbox, fixture, fixtureEvents, fixtureOrganisers, clone, canon, byFeedId, isDecided, IdSet, result, short, TODAY, asList } from '../lib/harness.mjs';

const TP = 'scripts/tech-pass/lib.mjs';

/** An undecided script-collected event for organiser `org`. */
function ev(n, org, extra = {}) {
  return {
    name: `Eval Event ${n}`, type: 'meetup', topics: [], city: 'Toronto', region: 'Ontario', country: 'Canada', venue: '',
    cadence: 'one-off', month: 'December', next_date: '2026-12-20', next_date_end: '2026-12-20', last_date: '', status: 'upcoming',
    attendance: '', cost: 'free', audience: '', url: `https://luma.com/eval-${n}`, description: 'Listed on Luma.', source: `https://luma.com/eval-${n}`,
    feed_source: 'luma', feed_id: `luma:evt-eval-${n}`, feed_via: 'luma-area:Toronto', feed_organiser: org, feed_organiser_id: org,
    feed_relevance: 'undecided', feed_first_seen: TODAY, feed_last_seen: TODAY, ...extra,
  };
}
const dec = (e, tech, reason = tech ? 'talks on building software' : 'a social with no tech subject') => ({ feed_id: e.feed_id, tech_decision: tech, reason });
const ids = (list) => new IdSet(list.map((e) => e.feed_id));

async function applyD(events, organisers, decisions, batchIds) {
  const applyDecisions = await fn(TP, 'applyDecisions');
  const r = applyDecisions(events, organisers, decisions, batchIds, { today: TODAY });
  return { events: asList(r?.events, 'events'), organisers: asList(r?.organisers, 'organisers'), applied: r?.applied || [], refused: r?.refused || [], marked: r?.marked || [] };
}
const org = (list, id) => list.find((o) => o.id === id);
const showOrg = (o) => (o ? `tech=${JSON.stringify(o.tech)} judged=${JSON.stringify(o.judged)} url=${short(o.url, 60)} reason=${short(o.reason, 40)}` : 'missing');

export default {
  area: '5',
  name: 'AI tech pass and organiser marks (Task 10)',
  cases: [
    {
      id: '5.01', title: 'pending = script-collected, undecided, organiser not marked tech',
      source: 'spec "The AI tech pass" (judges script-collected events whose organiser is not marked tech); plan pending()',
      async run() {
        const pending = await fn(TP, 'pending');
        const events = [...fixtureEvents(), { ...clone(fixtureEvents()[0]), name: 'Undecided Hand-checked', tech_decision: undefined, decided_title: undefined }];
        const got = (pending(events, fixtureOrganisers()) || []).map((e) => e.feed_id || e.name).sort();
        const want = ['guild:eval-friday-social', 'meetup:310001'];
        return result(JSON.stringify(got) === JSON.stringify(want),
          `exactly ${want.join(', ')} (not hand-checked, not decided true/false, not the marked organiser's Builders Brunch)`, short(got, 160));
      },
    },
    {
      id: '5.02', title: 'batches: every event exactly once, none over 150, ceil(n/150) batches',
      source: 'spec B1 (batches of about 150); plan batches()',
      async run() {
        const batches = await fn(TP, 'batches');
        const orgs = ['meetup:a', 'meetup:b', 'meetup:c', 'meetup:d'];
        const events = orgs.flatMap((o, i) => Array.from({ length: 100 }, (_, k) => ev(`${i}-${k}`, o)));
        const bs = batches(events, { size: 150, seed: 11 }) || [];
        const flat = bs.flat().map((e) => e.feed_id);
        const ok = bs.length === 3 && bs.every((b) => b.length <= 150 && b.length > 0) && flat.length === 400 && new Set(flat).size === 400;
        return result(ok, '3 batches, each 1..150, 400 distinct events in total', `batches ${bs.length} sizes ${short(bs.map((b) => b.length), 40)}; total ${flat.length}, distinct ${new Set(flat).size}`);
      },
    },
    {
      id: '5.03', title: 'batches are seeded (same seed, same batches) and shuffled across organisers',
      source: 'spec B1 (shuffled across organisers and sources; grouping by organiser rejected)',
      async run() {
        const batches = await fn(TP, 'batches');
        const orgs = ['meetup:a', 'meetup:b', 'meetup:c', 'meetup:d'];
        const events = orgs.flatMap((o, i) => Array.from({ length: 100 }, (_, k) => ev(`${i}-${k}`, o)));   // sorted by organiser
        const key = (bs) => bs.map((b) => b.map((e) => e.feed_id).join(',')).join('|');
        const a = batches(clone(events), { size: 150, seed: 42 }) || [];
        const b = batches(clone(events), { size: 150, seed: 42 }) || [];
        const orgCounts = a.map((x) => new Set(x.map((e) => e.feed_organiser_id)).size);
        const inOrder = a.flat().map((e) => e.feed_id).join(',') === events.map((e) => e.feed_id).join(',');
        const ok = key(a) === key(b) && a.length > 0 && orgCounts.every((n) => n >= 3) && !inOrder;
        return result(ok, 'same seed -> identical batches; every batch mixes >= 3 of the 4 organisers; order not the input order',
          `same ${key(a) === key(b)}; organisers per batch ${short(orgCounts, 30)}; input order kept ${inOrder}`);
      },
    },
    {
      id: '5.04', title: 'an applied decision sets tech_decision, decided_title, decided_on, decision_reason',
      source: 'spec "The event\'s decision is tech_decision" (with decided_title); E1; plan applyDecisions',
      async run() {
        const events = fixtureEvents();
        const s2 = byFeedId(events, 'meetup:310001'), s3 = byFeedId(events, 'guild:eval-friday-social');
        const r = await applyD(events, fixtureOrganisers(), [dec(s2, true, 'startup founders demoing software'), dec(s3, false, 'a happy hour')], ids([s2, s3]));
        const a = byFeedId(r.events, 'meetup:310001'), b = byFeedId(r.events, 'guild:eval-friday-social');
        const ok = r.applied.length === 2 && a?.tech_decision === true && a.decided_title === s2.name && a.decided_on === TODAY && String(a.decision_reason).includes('startup founders demoing software')
          && b?.tech_decision === false && b.decided_title === s3.name && String(b.decision_reason).includes('a happy hour');
        return result(ok, 'S2 true / S3 false, decided_title = name, decided_on today, decision_reason contains the agent\'s reason (the plan fixes no exact format)',
          `applied ${r.applied.length}; S2 ${short({ t: a?.tech_decision, title: a?.decided_title, on: a?.decided_on, why: a?.decision_reason }, 110)}; S3 ${short({ t: b?.tech_decision, why: b?.decision_reason }, 50)}`);
      },
    },
    {
      id: '5.05', title: 'refused: an event outside its batch, and an event already decided; no tally change',
      source: 'spec E1 (refusing any event that was not in that batch or is already locked)',
      async run() {
        const events = fixtureEvents();
        const s2 = byFeedId(events, 'meetup:310001'), s4 = byFeedId(events, 'luma:evt-evalS4');
        const beforeS2 = clone(s2), beforeS4 = clone(s4);
        const r = await applyD(events, fixtureOrganisers(), [dec(s2, true), dec(s4, true)], ids([s4]));   // s2 not in batch; s4 locked false
        const a = byFeedId(r.events, 'meetup:310001'), b = byFeedId(r.events, 'luma:evt-evalS4');
        const tallyMap = (list) => canon(Object.fromEntries(list.map((o) => [o.id, o.judged || null])));
        const tallies = tallyMap(fixtureOrganisers()) === tallyMap(r.organisers);
        return result(r.refused.length === 2 && r.applied.length === 0 && canon(a) === canon(beforeS2) && canon(b) === canon(beforeS4) && tallies,
          'refused 2, applied 0; both events unchanged; organiser tallies unchanged',
          `refused ${r.refused.length}, applied ${r.applied.length}; S2 same ${canon(a) === canon(beforeS2)}; S4 same ${canon(b) === canon(beforeS4)}; tallies same ${tallies}`);
      },
    },
    {
      id: '5.06', title: 'tally: tech and not-tech counted on the organiser; a missing organiser entry is created',
      source: 'spec "A running tally on each organiser" (judged, titles_seen; matched by feed_organiser_id)',
      async run() {
        const e1 = ev('t1', 'luma-cal:cal-evalAppliedML'), e2 = ev('t2', 'luma-cal:cal-evalAppliedML'), e3 = ev('t3', 'meetup:eval-brand-new-group');
        const r = await applyD([e1, e2, e3], fixtureOrganisers(), [dec(e1, true), dec(e2, false), dec(e3, true)], ids([e1, e2, e3]));
        const a = org(r.organisers, 'luma-cal:cal-evalAppliedML'), b = org(r.organisers, 'meetup:eval-brand-new-group');
        const ok = a?.judged?.tech === 1 && a.judged.not_tech === 1 && (a.titles_seen || []).includes('Eval Event t1') && a.tech !== true
          && b?.judged?.tech === 1 && b.judged.not_tech === 0 && b.tech !== true;
        return result(ok, 'Applied ML TO judged {1,1}, titles_seen has the title, not marked; new group created with judged {1,0}, not marked',
          `Applied ML: ${showOrg(a)} titles ${short(a?.titles_seen, 40)} | new: ${showOrg(b)}`);
      },
    },
    {
      id: '5.07', title: 'the third tech judgement (across two runs) marks the organiser, with its calendar URL',
      source: 'spec "The rule: 3 events judged tech earns the mark"; "calendar address is worked out from the organiser ID"',
      async run() {
        const id = 'meetup:pdx-rustaceans';
        const [e1, e2, e3] = [1, 2, 3].map((n) => ev(`r${n}`, id));
        const one = await applyD([e1, e2, e3], fixtureOrganisers(), [dec(e1, true), dec(e2, true)], ids([e1, e2]));
        const mid = org(one.organisers, id);
        const two = await applyD(one.events, one.organisers, [dec(e3, true)], ids([e3]));
        const o = org(two.organisers, id);
        const ok = mid && mid.tech !== true && !one.marked.includes(id) && o?.tech === true && o.judged?.tech === 3 && two.marked.includes(id)
          && o.url === 'https://www.meetup.com/pdx-rustaceans/events/ical/' && /^auto: 3 judged tech/.test(o.reason || '') && String(o.reason).includes(TODAY);
        return result(ok, `after 2: not marked; after 3: tech true, marked lists it, url meetup ical, reason "auto: 3 judged tech, ${TODAY}"`,
          `after 2: ${showOrg(mid)} | after 3: ${showOrg(o)}; marked ${short(two.marked, 40)}`);
      },
    },
    {
      id: '5.08', title: 'calendar URL per organiser kind when the mark is given (Luma calendar, Eventbrite)',
      source: 'spec "Organiser tech marks" (luma-cal -> calendar, eventbrite -> organiser page); plan calendarUrlFor',
      async run() {
        const L = 'luma-cal:cal-evalZx9', E = 'eventbrite:98765';
        const orgs = [...fixtureOrganisers(), { id: L, judged: { tech: 2, not_tech: 0 }, titles_seen: [] }, { id: E, judged: { tech: 2, not_tech: 0 }, titles_seen: [] }];
        const a = ev('l1', L), b = ev('e1', E, { feed_source: 'eventbrite', feed_id: 'eventbrite:evt-1' });
        const r = await applyD([a, b], orgs, [dec(a, true), dec(b, true)], ids([a, b]));
        const ol = org(r.organisers, L), oe = org(r.organisers, E);
        return result(ol?.tech === true && ol.url === 'https://api.lu.ma/ics/get?entity=calendar&id=cal-evalZx9' && oe?.tech === true && oe.url === 'https://www.eventbrite.com/o/98765',
          'luma-cal -> https://api.lu.ma/ics/get?entity=calendar&id=cal-evalZx9; eventbrite -> https://www.eventbrite.com/o/98765',
          `luma: ${showOrg(ol)} | eventbrite: ${showOrg(oe)}`);
      },
    },
    {
      id: '5.09', title: 'a stand-in title: ID never earns a mark, even at 3 tech judgements',
      source: 'spec "Stand-in title:... IDs never earn a mark"',
      async run() {
        const id = 'title:guild:Austin:Friday Social Hour';
        const es = [1, 2, 3].map((n) => ev(`s${n}`, id, { feed_source: 'guild', feed_id: `guild:eval-s${n}` }));
        const r = await applyD(es, fixtureOrganisers(), es.map((e) => dec(e, true)), ids(es));
        const o = org(r.organisers, id);
        return result(r.applied.length === 3 && (!o || (o.tech !== true && !o.url)) && !r.marked.includes(id),
          'applied 3; stand-in not marked (no tech, no url), not in marked', `applied ${r.applied.length}; ${showOrg(o)}; marked ${short(r.marked, 40)}`);
      },
    },
    {
      id: '5.10', title: 'a not-tech judgement neither counts toward 3 nor blocks the mark',
      source: 'spec "Organiser tech marks" (assumed, to confirm); plan Global Constraints (mark rule)',
      async run() {
        const id = 'meetup:steel-city-builders';   // fixture: judged { tech: 2, not_tech: 0 }
        const a = ev('n1', id), b = ev('n2', id);
        const one = await applyD([a, b], fixtureOrganisers(), [dec(a, false)], ids([a]));
        const mid = org(one.organisers, id);
        const two = await applyD(one.events, one.organisers, [dec(b, true)], ids([b]));
        const o = org(two.organisers, id);
        return result(mid?.tech !== true && mid?.judged?.not_tech === 1 && o?.tech === true && o.judged?.tech === 3 && o.judged?.not_tech === 1,
          'after not-tech: {2,1} unmarked; after one more tech: {3,1} marked', `mid: ${showOrg(mid)} | end: ${showOrg(o)}`);
      },
    },
    {
      id: '5.11', title: 'CLI: tech:prepare writes batch files of pending events; tech:apply applies decision files',
      source: 'plan Task 10 (prepare.mjs, apply.mjs, file names); spec E1 (one decisions file per batch; the files stay)',
      async run() {
        const date = TODAY;
        const s = sandbox('5.11-tech-pass-cli', {
          files: { 'data/events.json': fixture('events.json'), 'data/feeds/organisers.json': fixture('organisers.json') },
        });
        const p = s.run('scripts/tech-pass/prepare.mjs', [`--date=${date}`, '--seed=3']);
        const batchFile = `data/review/tech-batch-${date}-b1.json`;
        if (!s.exists(batchFile)) return result(false, `${batchFile} written`, `exit ${p.code}; missing; ${short(p.out.trim(), 120)}`);
        const batch = asList(s.readJson(batchFile), 'events');
        const got = batch.map((x) => x.feed_id).sort();
        const fieldsOk = batch.every((x) => 'name' in x && 'feed_id' in x && 'city' in x);
        s.write(`data/review/tech-${date}-b1.json`, batch.map((x) => ({ feed_id: x.feed_id, tech_decision: x.feed_id === 'meetup:310001', reason: 'eval decision' })));
        const a = s.run('scripts/tech-pass/apply.mjs', [`--date=${date}`]);
        const evs = asList(s.readJson('data/events.json'), 'events');
        const orgs = asList(s.readJson('data/feeds/organisers.json'), 'organisers');
        const s2 = byFeedId(evs, 'meetup:310001'), s3 = byFeedId(evs, 'guild:eval-friday-social');
        const steel = org(orgs, 'meetup:steel-city-builders');
        const ok = JSON.stringify(got) === JSON.stringify(['guild:eval-friday-social', 'meetup:310001']) && fieldsOk && a.code === 0
          && s2?.tech_decision === true && s3?.tech_decision === false && steel?.tech === true && steel.url === 'https://www.meetup.com/steel-city-builders/events/ical/'
          && s.exists(`data/review/tech-${date}-b1.json`);
        return result(ok, 'batch = [guild:eval-friday-social, meetup:310001]; after apply: S2 true, S3 false, Steel City Builders marked (2+1) with its ical URL; decision file kept',
          `prepare exit ${p.code}, batch ${short(got, 70)}; apply exit ${a.code}; S2 ${s2?.tech_decision}, S3 ${s3?.tech_decision}; steel ${showOrg(steel)}${a.code ? `; ${short(a.out.trim(), 80)}` : ''}`);
      },
    },
  ],
};
