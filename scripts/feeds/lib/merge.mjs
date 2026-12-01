/**
 * Step 1's write: this run's script-collected records merged into data/events.json.
 *
 *   mergeRun(previousEvents, runRecords, { seenSources, today, turnedAway, dropIds, organisers })
 *     -> { events, unlocked: feed_id[], protectionErrors: string[],
 *          decidedSure: feed_id[], organisers, marked: organiser id[] }
 *
 * - Hand-checked events pass through untouched (they change only through the
 *   patch step; step 1's refresh applies its fixes before this).
 * - A run record replaces the previous record with its feed_id, carrying
 *   forward feed_first_seen, the AI tech pass's decision (tech_decision,
 *   decided_title, decided_on, decision_reason), details_done and a fetched
 *   description the read does not bring again.
 * - A different title removes the decision (spec F1): the event is undecided
 *   again, hidden, and judged by the next AI tech pass. A series (feed_id
 *   `series:…`) is compared without its dates and session numbers, so "#41"
 *   becoming "#42" as its next session moves on keeps the lock.
 * - A record from a tech board or a marked organiser is decided tech here.
 * - So is an undecided record whose title has a sure term (feed_relevance
 *   "title: sure …"; a sure term only in the context does not count): reason
 *   "sure term: <terms>", skipping the AI tech pass (maintainer, 2026-12-01;
 *   test 3 of docs/superpowers/reports/2026-11-30-accuracy-test.md: on 100
 *   sure-word events the AI pass fixed as many as it broke). It counts toward
 *   its organiser's tally like an AI tech judgement and can earn the mark
 *   (tech-pass/lib.mjs tallyDecisions); `organisers` comes back with the tallies.
 * - An event that moves between a single listing and a series row (same
 *   source, organiser, city and title without dates or numbers) keeps its lock
 *   and is listed once. `tallied` (the AI tech pass has counted it toward its
 *   organiser) survives an unlock, so a re-judged event is not counted twice.
 * - A previous script record not seen this run is kept if its source failed or
 *   was not read (lib/history.mjs), removed if taken down, and kept under Past
 *   for 60 days once held.
 * - A script record that duplicates a hand-checked event is dropped.
 *
 * checkHandChecked(before, after, applied) is the protection step 1 runs before
 * saving: every hand-checked event must be as it was, except through an op
 * applied this run; needs_curator and page_seen are bookkeeping.
 */
import { fromParts } from './geo.mjs';
import { takenDown } from './history.mjs';
import { isHandChecked, isDecided, keyOf } from '../../lib/events-file.mjs';
import { tallyDecisions } from '../../tech-pass/lib.mjs';

export const KEEP_PAST_DAYS = 60;
const DECISION = ['tech_decision', 'decided_title', 'decided_on', 'decision_reason'];
const BOOKKEEPING = new Set(['needs_curator', 'page_seen', 'sort_date', 'id']);

// The stand-in text written when a source gives no description.
const SERIES_PREFIX = /^Meets [^.]*\. /;
const isStandIn = (d = '', title = '') => !d || /^Listed on .+\.$/.test(String(d).replace(SERIES_PREFIX, '')) ||
  (!!title && String(d).trim().toLowerCase() === String(title).trim().toLowerCase());
const titleKey = (name, city) => `${String(name).toLowerCase()}|${city}`;
const pageOf = (u) => String(u || '').toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/+$/, '');

const MONTHS = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\b/gi;
const plain = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
const seriesCore = (t) => plain(t).replace(MONTHS, ' ').replace(/[#№]?\d+(st|nd|rd|th)?\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
export const sameTitle = (a, b, series = false) => (series ? seriesCore(a) === seriesCore(b) : plain(a) === plain(b));

const STEP1_DECIDED = { 'tech board': 'tech board', 'organiser marked tech': 'organiser marked tech' };
// The sure terms of a title judged by step 1 (lib/relevance.mjs: "title: sure a, b").
const SURE_TITLE = /^title: sure (.+)$/;

export function mergeRun(previousEvents, runRecords, { seenSources = new Set(), today, turnedAway = new Set(), dropIds = new Set(), organisers = [] } = {}) {
  const daysAgo = (iso) => (Date.parse(today) - Date.parse(iso)) / 86400000;
  const hand = previousEvents.filter(isHandChecked);
  const handKeys = new Set(hand.map(keyOf));
  const handPages = new Set(hand.map((h) => `${pageOf(h.url)}|${h.city}`));
  const twinOfHand = (r) => handKeys.has(keyOf(r)) || handPages.has(`${pageOf(r.url)}|${r.city}`);

  const prevScript = previousEvents.filter((e) => !isHandChecked(e));
  const prevById = new Map(prevScript.map((r) => [r.feed_id, r]));
  const prevByTitle = new Map(prevScript.filter((r) => !isStandIn(r.description, r.name)).map((r) => [titleKey(r.name, r.city), r.description]));
  // One event can move between a single listing and a series row (two or more
  // sessions listed, or only one): same source, organiser, city and title
  // without dates or numbers. Its lock goes with it, and it is listed once.
  const isSeries = (r) => /^series:/.test(r.feed_id || '');
  const seriesKey = (r) => [r.feed_source, r.feed_organiser || '', r.city, seriesCore(r.name)].join('|');
  const prevBySeriesKey = new Map();
  for (const r of prevScript) {
    const k = seriesKey(r);
    if (!prevBySeriesKey.has(k) || (isDecided(r) && !isDecided(prevBySeriesKey.get(k)))) prevBySeriesKey.set(k, r);
  }
  const runSeriesKeys = new Map(runRecords.map((r) => [seriesKey(r), r]));

  const unlocked = [];
  const decidedSure = [];
  const counted = [];   // sure-term decisions, for the organiser tally
  const out = [];
  const ids = new Set();
  for (const run of runRecords) {
    if (ids.has(run.feed_id) || twinOfHand(run)) continue;
    ids.add(run.feed_id);
    const r = { ...run };
    let was = prevById.get(r.feed_id);
    let seriesLink = isSeries(r);
    if (!was) {
      const kin = prevBySeriesKey.get(seriesKey(r));
      if (kin && kin.feed_id !== r.feed_id && (isSeries(kin) || isSeries(r))) { was = kin; seriesLink = true; }
    }
    if (was) {
      r.feed_first_seen = was.feed_first_seen || r.feed_first_seen || today;
      if (was.details_done === true && was.feed_id === r.feed_id) r.details_done = true;
      if (was.tallied) r.tallied = was.tallied;
      if (isDecided(was)) for (const k of DECISION) if (k in was) r[k] = was[k];
    }
    // A read that brings no description must not erase one already held (a
    // fetched one included); a new session of a recurring event borrows its sibling's.
    const held = was && !isStandIn(was.description, was.name) ? was.description : prevByTitle.get(titleKey(r.name, r.city));
    if (isStandIn(r.description, r.name) && held) {
      r.description = (String(r.description || '').match(SERIES_PREFIX)?.[0] || '') + String(held).replace(SERIES_PREFIX, '');
    }
    // F1: decided on another title -> undecided again.
    if (isDecided(r) && !sameTitle(r.decided_title, r.name, seriesLink)) {
      for (const k of DECISION) delete r[k];
      unlocked.push(r.feed_id);
    }
    const reason = STEP1_DECIDED[r.feed_relevance];
    if (reason) {
      const standing = was?.tech_decision === true && was.decision_reason === reason && sameTitle(was.decided_title, r.name, seriesLink);
      Object.assign(r, { tech_decision: true, decided_title: standing ? was.decided_title : r.name,
        decided_on: standing ? was.decided_on : today, decision_reason: reason });
      const u = unlocked.indexOf(r.feed_id);
      if (u >= 0) unlocked.splice(u, 1);
    }
    const sure = !isDecided(r) && String(r.feed_relevance || '').match(SURE_TITLE);
    if (sure) {
      counted.push({ event: { ...r }, verdict: 'tech' });
      r.tallied = 'tech';   // before the decision, the order a carried-forward record has
      Object.assign(r, { tech_decision: true, decided_title: r.name, decided_on: today, decision_reason: `sure term: ${sure[1]}` });
      decidedSure.push(r.feed_id);
      const u = unlocked.indexOf(r.feed_id);
      if (u >= 0) unlocked.splice(u, 1);
    }
    out.push(r);
  }

  for (const prev of prevScript) {
    if (ids.has(prev.feed_id)) continue;
    // Seen this run and turned away (judged off-topic, a duplicate, folded into a series): not brought back.
    if (turnedAway.has(prev.feed_id) || dropIds.has(prev.feed_id) || twinOfHand(prev)) continue;
    // Re-listed this run as a single session or as a series row: the same event, listed once.
    const relisted = runSeriesKeys.get(seriesKey(prev));
    if (relisted && (isSeries(prev) || isSeries(relisted)) && !(prev.next_date && prev.next_date <= today)) continue;
    // History keeps an event between reads, not past the rules: a place today's
    // checks would reject is not carried forward, and today's spelling is taken.
    const place = fromParts({ city: prev.city, region: prev.region, country: prev.country });
    if (!place) continue;
    const r = place.city === prev.city ? prev : { ...prev, city: place.city };
    // Held once it has started (feeds stop listing an event the moment it begins):
    // kept under Past for a while, then let go.
    if (r.next_date && r.next_date <= today) {
      if (daysAgo(r.next_date_end || r.next_date) > KEEP_PAST_DAYS) continue;
      ids.add(r.feed_id);
      out.push((r.next_date_end || r.next_date) < today && r.status !== 'past' ? { ...r, status: 'past' } : r);
      continue;
    }
    // Upcoming but not seen: taken down if its source was read in full, else kept.
    if (takenDown(r, seenSources)) continue;
    ids.add(r.feed_id);
    out.push(r);
  }

  const events = [...hand, ...out];
  const tally = tallyDecisions(organisers, counted, { today });
  return { events, unlocked, protectionErrors: checkHandChecked(previousEvents, events, []),
    decidedSure, organisers: tally.organisers, marked: tally.marked };
}

/** Hand-checked records changed, removed or added outside the ops applied this run. */
export function checkHandChecked(before, after, applied = []) {
  const touched = new Set();
  for (const a of applied) {
    touched.add(keyOf({ name: a.name, city: a.city, region: a.region }));
    if (a.match) touched.add(keyOf(a.match));
  }
  const strip = (e) => JSON.stringify(Object.fromEntries(Object.keys(e).filter((k) => !BOOKKEEPING.has(k)).sort().map((k) => [k, e[k]])));
  const afterByKey = new Map(after.filter(isHandChecked).map((e) => [keyOf(e), e]));
  const beforeKeys = new Set();
  const errors = [];
  for (const b of before.filter(isHandChecked)) {
    const k = keyOf(b);
    beforeKeys.add(k);
    if (touched.has(k)) continue;
    const a = afterByKey.get(k);
    if (!a) { errors.push(`hand-checked event missing without a logged fix: ${b.name} (${b.city})`); continue; }
    if (strip(a) !== strip(b)) {
      const fields = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((f) => !BOOKKEEPING.has(f) && JSON.stringify(a[f]) !== JSON.stringify(b[f]));
      errors.push(`hand-checked event changed without a logged fix: ${b.name} (${b.city}): ${fields.join(', ')}`);
    }
  }
  for (const [k, a] of afterByKey) {
    if (!beforeKeys.has(k) && !touched.has(k)) errors.push(`hand-checked event appeared without a logged fix: ${a.name} (${a.city})`);
  }
  return errors;
}
