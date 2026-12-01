/**
 * The AI tech pass (spec: "The AI tech pass", "Organiser tech marks").
 *
 * After the patch step, every script-collected event that is still undecided
 * and whose organiser is not marked tech is judged by a `tech-judge` agent
 * (Sonnet), one shuffled batch of ~150 per agent, each event on its own fields:
 * "would you meet tech people here?". The agents write decisions; a script
 * applies them, locking each event (`tech_decision`, `decided_title`, ...) and
 * adding it to its organiser's tally. Three events judged tech earn the
 * organiser the tech mark — it is then followed and its events skip every
 * check. A "not tech" judgement neither counts toward the three nor blocks.
 * Stand-in organiser IDs (`title:…`) never earn a mark.
 *
 *   pending(events, organisers) -> event[]
 *   batches(events, { size = 150, seed }) -> event[][]
 *   applyDecisions(events, organisers, decisions, batchIds, { today })
 *     -> { events, organisers, applied, refused, marked }
 *   tallyDecisions(organisers, counted, { today }) -> { organisers, marked }
 *     the tally and the mark, shared with step 1's sure-term decisions
 *   roundTag(k), roundsOf(files, date) -> the rounds of a date's pass (file names)
 */
import { isHandChecked, isDecided } from '../lib/events-file.mjs';
import { calendarUrlFor, organiserFromId, isStandIn } from '../feeds/lib/organisers.mjs';

export const MARK_AT = 3;
const TITLES_KEPT = 20;

/** The organiser an event's decision counts for: its feed_organiser_id, else the title stand-in. */
export const organiserOf = (e) => e.feed_organiser_id || `title:${e.feed_source || ''}:${e.city || ''}:${e.name || ''}`;

/**
 * Script-collected, undecided events whose organiser is not marked tech. Events
 * with a sure term in the title are not among them: step 1 decides those itself
 * (maintainer, 2026-12-01; scripts/feeds/lib/merge.mjs).
 */
export function pending(events, organisers) {
  const marked = new Set(organisers.filter((o) => o?.tech === true).map((o) => o.id));
  return events.filter((e) => !isHandChecked(e) && !isDecided(e) && !marked.has(organiserOf(e)));
}

/**
 * A date can have several rounds of the pass (a second refresh the same day, or
 * one crossing midnight). Round 1 keeps the plain names; round k > 1 adds `-r<k>`:
 *   tech-batch-<date>[-r<k>]-b<n>.json   batches (prepare.mjs)
 *   tech-<date>[-r<k>]-b<n>.json         decisions (tech-judge agents)
 *   tech-applied-<date>[-r<k>].json      the round is applied (apply.mjs)
 */
export const roundTag = (k) => (k > 1 ? `-r${k}` : '');

/** A date's rounds found among file names: [{ round, batches, decisions, applied }], in round order. */
export function roundsOf(files, date) {
  const re = new RegExp(`^tech-(batch-|applied-)?${date}(?:-r(\\d+))?(?:-b(\\d+))?\\.json$`);
  const rounds = new Map();
  for (const f of [...files].sort()) {
    const m = f.match(re);
    if (!m || (m[1] === 'applied-') === Boolean(m[3])) continue;
    const k = m[2] ? Number(m[2]) : 1;
    if (!rounds.has(k)) rounds.set(k, { round: k, batches: [], decisions: [], applied: false });
    const r = rounds.get(k);
    if (m[1] === 'applied-') r.applied = true;
    else (m[1] ? r.batches : r.decisions).push(f);
  }
  const num = (f) => Number(f.match(/-b(\d+)\.json$/)[1]);
  for (const r of rounds.values()) for (const list of [r.batches, r.decisions]) list.sort((a, b) => num(a) - num(b));
  return [...rounds.values()].sort((a, b) => a.round - b.round);
}

/** mulberry32: a small seeded generator, so a seed always gives the same shuffle. */
function rng(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number from a string, for a seed taken from a date. */
export const seedOf = (s) => [...String(s)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/**
 * Shuffled across organisers and sources, then cut into batches of at most
 * `size`, as even as possible. Never grouped by organiser: a run of one
 * organiser's events anchors the judgement of the next (spec, B1).
 */
export function batches(events, { size = 150, seed = 1 } = {}) {
  const list = [...events];
  const next = rng(seed);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const n = Math.ceil(list.length / size);
  const per = Math.ceil(list.length / Math.max(n, 1));
  const out = [];
  for (let i = 0; i < list.length; i += per) out.push(list.slice(i, i + per));
  return out;
}

/**
 * One batch's decisions, applied. A decision is refused when its event is not
 * in this batch, is not in the file, is already decided, or is not true/false.
 */
export function applyDecisions(events, organisers, decisions, batchIds, { today }) {
  const evs = events.map((e) => e);
  const byId = new Map(evs.map((e, i) => [e.feed_id, i]));
  const applied = [], refused = [], counted = [];
  const done = new Set();

  for (const d of Array.isArray(decisions) ? decisions : []) {
    const refuse = (why) => refused.push({ feed_id: d?.feed_id, why });
    if (!batchIds.has(d?.feed_id)) { refuse('not in this batch'); continue; }
    if (done.has(d.feed_id)) { refuse('decided twice in this batch'); continue; }
    if (typeof d.tech_decision !== 'boolean') { refuse(`tech_decision must be true or false (got ${JSON.stringify(d.tech_decision)})`); continue; }
    const i = byId.get(d.feed_id);
    if (i === undefined) { refuse('no such event in data/events.json'); continue; }
    const e = evs[i];
    if (isHandChecked(e)) { refuse('a hand-checked event is not judged by the tech pass'); continue; }
    if (isDecided(e)) { refuse('already decided'); continue; }
    done.add(d.feed_id);
    const verdict = d.tech_decision ? 'tech' : 'not_tech';
    evs[i] = { ...e, tech_decision: d.tech_decision, decided_title: e.name, decided_on: today,
      decision_reason: `AI tech pass: ${String(d.reason || '').trim() || (d.tech_decision ? 'tech' : 'not tech')}`, tallied: verdict };
    applied.push({ feed_id: d.feed_id, name: e.name, tech_decision: d.tech_decision });
    counted.push({ event: e, verdict });
  }
  const { organisers: orgs, marked } = tallyDecisions(organisers, counted, { today });
  return { events: evs, organisers: orgs, applied, refused, marked };
}

/**
 * Decisions counted toward their organisers' tallies, in order, and the tech
 * mark given at MARK_AT judged tech (spec, "Organiser tech marks"). Shared by
 * the AI pass (applyDecisions) and step 1, which decides sure-word titles
 * itself (scripts/feeds/lib/merge.mjs).
 *
 *   counted: [{ event, verdict: 'tech' | 'not_tech' }] — `event` as it was
 *     before this decision: a `tallied` it carries (an earlier decision,
 *     re-opened by a title change) moves that count instead of adding one.
 *   -> { organisers, marked: id[] }
 *
 * The list passed in is not changed: a touched entry is copied, an organiser
 * met for the first time is added; untouched entries are returned as they were.
 * Stand-in organiser IDs (`title:…`) are tallied but never marked.
 */
export function tallyDecisions(organisers, counted, { today }) {
  const orgs = [...organisers];
  const at = new Map(orgs.map((o, i) => [o?.id, i]));
  const touched = new Set();
  const marked = [];
  for (const { event: e, verdict } of counted) {
    const id = organiserOf(e);
    let i = at.get(id);
    if (i === undefined) {
      i = orgs.push({ id, name: e.feed_organiser || '', judged: { tech: 0, not_tech: 0 }, titles_seen: [], added: today }) - 1;
      at.set(id, i);
      touched.add(i);
    } else if (!touched.has(i)) {
      const o = orgs[i];
      orgs[i] = { ...o, judged: { tech: 0, not_tech: 0, ...(o.judged || {}) }, titles_seen: [...(o.titles_seen || [])] };
      touched.add(i);
    }
    const o = orgs[i];
    // Each event counts once: one re-judged after a title change (it carries
    // `tallied` from its first decision) moves its count instead of adding one.
    if (e.tallied === 'tech' || e.tallied === 'not_tech') o.judged[e.tallied] = Math.max(0, o.judged[e.tallied] - 1);
    o.judged[verdict]++;
    o.titles_seen = [...o.titles_seen, e.name].slice(-TITLES_KEPT);
    if (o.tech !== true && o.judged.tech >= MARK_AT && !isStandIn(id) && calendarUrlFor(id)) {
      const made = organiserFromId(id, { name: o.name });
      for (const k of ['kind', 'platform', 'page', 'description', 'website', 'home']) if (o[k] == null || o[k] === '') o[k] = made[k];
      // A home from the event that earned the mark: step 1's --city= runs read only followed calendars homed there.
      if (!o.home && e.city) o.home = { city: e.city, region: e.region || '', country: e.country || '' };
      Object.assign(o, { tech: true, url: calendarUrlFor(id), reason: `auto: ${o.judged.tech} judged tech, ${today}` });
      marked.push(id);
    }
  }
  return { organisers: orgs, marked };
}
