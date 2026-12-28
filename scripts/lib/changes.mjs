/**
 * What a refresh changed on the site: the events added, removed and re-dated
 * since the last published data/events.json, and the safety check that refuses
 * to publish a broken record. Used by the report step (scripts/report.mjs),
 * which writes data/review/CHANGES.md and data/review/refresh-history.json.
 *
 * The site shows an event only once it is decided tech (`tech_decision: true`),
 * so the comparison is between what was shown then and what is shown now; an
 * event still in the file but held back says why (undecided, or judged not
 * tech). Hand-checked and script-collected events are told apart by
 * `hand_checked: true`.
 *
 * The last publish before the move to this flow has no `tech_decision` on any
 * record: everything in it was shown, and a record without feed_source was
 * hand-checked. That file is read that way.
 *
 * Identity: a script-collected record by its feed_id, a hand-checked one by its
 * name (a city correction must not read as one removal and one addition).
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Script-collected events stay under Past this long after they are held (scripts/feeds/lib/merge.mjs). */
const KEEP_PAST_DAYS = 60;

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** How to read one file: the legacy (pre-move) shape, or the one-file flow. */
function reader(events) {
  const legacy = !events.some((e) => e && 'tech_decision' in e);
  return {
    shown: (e) => legacy || e.tech_decision === true,
    hand: (e) => e.hand_checked === true || (legacy && !e.feed_source),
  };
}

function keyed(events, hand) {
  const m = new Map();
  for (const e of events) {
    let k = hand(e) ? `cur:${norm(e.name)}` : `feed:${e.feed_id}`;
    // Two hand-checked events sharing a name are kept apart by city.
    if (m.has(k)) k = `${k}|${norm(e.city)}`;
    m.set(k, e);
  }
  return m;
}

/**
 * before, after: every record of the published file and of the current one.
 * -> { before, after (counts shown), added, removed, redated, relisted, hidden: { undecided, not_tech } }
 */
export function diffEvents(before, after, { today }) {
  const B = reader(before), A = reader(after);
  const shownBefore = before.filter(B.shown), shownAfter = after.filter(A.shown);
  const a = keyed(shownBefore, B.hand), b = keyed(shownAfter, A.hand);
  const all = keyed(after, A.hand);
  const added = [], removed = [], redated = [];

  /** Why a record the site showed is no longer shown. */
  const whyGone = (k, e) => {
    if (B.hand(e)) return 'hand-checked record removed';
    const still = all.get(k);
    if (still && !A.shown(still)) return still.tech_decision === false ? 'hidden: judged not tech' : 'hidden: undecided, awaiting the AI tech pass';
    if (shownAfter.some((x) => A.hand(x) && norm(x.name) === norm(e.name))) return 'now a hand-checked record';
    const held = e.next_date || e.last_date;
    if (held && days(held, today) > KEEP_PAST_DAYS) return 'aged out';
    return 'no longer listed';
  };

  // A feed id can change while the event does not: a source's new URL, a
  // Meetup copy replaced by the organiser's Luma one, sessions folded into a
  // series row. Same name, city and date (or a series holding the date) is
  // the same event, re-listed — neither removed nor added.
  const fresh = [...b].filter(([k, e]) => !a.has(k) && !A.hand(e));
  const claimed = new Set();
  let relisted = 0;
  const sameEvent = (old, e) => norm(old.name) === norm(e.name) && norm(old.city) === norm(e.city) &&
    (old.next_date === e.next_date || (e.feed_dates || []).includes(old.next_date));
  for (const [k, e] of a) {
    if (b.has(k)) continue;
    const twin = !B.hand(e) && fresh.find(([, f]) => sameEvent(e, f));
    if (twin) { relisted++; claimed.add(twin[0]); continue; }
    removed.push({ e, curated: B.hand(e), why: whyGone(k, e) });
  }
  // A script copy taken over by a hand-checked record is the same event, not a new one.
  const takenOver = new Set(removed.filter((x) => x.why === 'now a hand-checked record').map((x) => norm(x.e.name)));
  for (const [k, e] of b) {
    if (a.has(k) || claimed.has(k) || (A.hand(e) && takenOver.has(norm(e.name)))) continue;
    added.push({ e, curated: A.hand(e) });
  }
  for (const [k, e] of b) {
    const old = a.get(k);
    // Moved while it was still to come: a postponement or a correction. A
    // series moving on to its next session is not news.
    if (old?.next_date && e.next_date && old.next_date !== e.next_date && old.next_date >= today) {
      redated.push({ e, curated: A.hand(e), from: old.next_date, to: e.next_date });
    }
  }
  const held = after.filter((e) => !A.shown(e));
  return { before: shownBefore.length, after: shownAfter.length, added, removed, redated, relisted,
    hidden: { undecided: held.filter((e) => e.tech_decision !== false).length, not_tech: held.filter((e) => e.tech_decision === false).length } };
}

const count = (list, f) => list.filter(f).length;
const tally = (list, key) => {
  const m = new Map();
  for (const x of list) m.set(key(x), (m.get(key(x)) || 0) + 1);
  return [...m.entries()].sort((p, q) => q[1] - p[1]);
};
const label = (e) => `${e.name} — ${e.city}${e.next_date ? `, ${e.next_date}` : ''}`;
const source = (e) => e.feed_source || 'hand-checked';

/** The report. diff null: there was nothing to compare with. `cycle`: markdown lines for "This cycle". */
export function changesMarkdown(diff, { since, today, cycle = [] }) {
  const md = ['# Changes since the last publish', ''];
  if (!diff) {
    md.push(`Generated ${today}. There is no earlier version of data/events.json to compare with, so nothing is listed.`, '');
    if (cycle.length) md.push('## This cycle', '', ...cycle, '');
    return md.join('\n') + '\n';
  }
  const { added, removed, redated } = diff;
  md.push(`Generated ${today} by \`scripts/report.mjs\`, against \`data/events.json\` at ${since}. Every run`,
    'rewrites this file. Counts are of events the site shows (`tech_decision: true`).', '');
  const row = (name, list) => `| ${name} | ${list.length} | ${count(list, (x) => x.curated)} | ${count(list, (x) => !x.curated)} |`;
  md.push('| | Total | Hand-checked | Script-collected |', '|---|---|---|---|',
    `| Events shown | ${diff.before} → ${diff.after} | | |`,
    row('Added', added), row('Removed', removed), row('Re-dated', redated),
    `| Re-listed under a new id | ${diff.relisted} | | ${diff.relisted} |`,
    `| Held back: undecided | ${diff.hidden?.undecided ?? 0} | | |`,
    `| Held back: judged not tech | ${diff.hidden?.not_tech ?? 0} | | |`, '');
  if (cycle.length) md.push('## This cycle', '', ...cycle, '');
  md.push('## Removed', '');
  if (!removed.length) md.push('Nothing.', '');
  else {
    md.push('| Reason | Events |', '|---|---|', ...tally(removed, (x) => x.why).map(([w, n]) => `| ${w} | ${n} |`), '');
    const cur = removed.filter((x) => x.curated);
    if (cur.length) {
      md.push('Hand-checked records removed — each needs a reason in `data/review/APPLIED.md`:', '');
      md.push(...cur.map((x) => `- ${label(x.e)}`), '');
    }
    for (const [why] of tally(removed.filter((x) => !x.curated), (x) => x.why)) {
      const list = removed.filter((x) => !x.curated && x.why === why);
      md.push(`**${why}** (${list.length}):`, '', ...list.map((x) => `- ${label(x.e)} (${source(x.e)})`), '');
    }
  }
  md.push('## Added', '');
  if (!added.length) md.push('Nothing.', '');
  else {
    md.push(`By source: ${tally(added, (x) => source(x.e)).map(([s, n]) => `${s} ${n}`).join(' · ')}`, '');
    md.push(`Top cities: ${tally(added, (x) => `${x.e.city}`).slice(0, 12).map(([c, n]) => `${c} ${n}`).join(' · ')}`, '');
    const cur = added.filter((x) => x.curated);
    if (cur.length) md.push('Hand-checked:', '', ...cur.map((x) => `- ${label(x.e)}`), '');
    const fd = added.filter((x) => !x.curated);
    if (fd.length) {
      md.push(`Script-collected (${fd.length}; the first 30):`, '', ...fd.slice(0, 30).map((x) => `- ${label(x.e)} (${source(x.e)})`), '');
    }
  }
  md.push('## Re-dated', '', 'Dates still to come that moved — postponements and corrections.', '');
  if (!redated.length) md.push('Nothing.', '');
  else {
    md.push(...redated.slice(0, 50).map((x) => `- ${x.e.name} — ${x.e.city}: ${x.from} → ${x.to}${x.curated ? '' : ` (${source(x.e)})`}`));
    if (redated.length > 50) md.push(`- … and ${redated.length - 50} more`);
    md.push('');
  }
  return md.join('\n') + '\n';
}

/**
 * The safety check: a shipped record (tech_decision: true) with no name, no
 * http(s) link, no city, or a country other than the US or Canada. The report
 * refuses to pass such a file rather than fixing or dropping it quietly.
 */
export function safetyProblems(events) {
  const out = [];
  for (const e of events) {
    if (e?.tech_decision !== true) continue;
    const who = `${String(e.name || '').trim() || '(unnamed)'} (${e.city || '?'})`;
    if (!String(e.name || '').trim()) out.push(`${who}: no name`);
    if (!/^https?:\/\/\S+$/i.test(String(e.url || ''))) out.push(`${who}: no http(s) link (${JSON.stringify(e.url ?? '')})`);
    if (!String(e.city || '').trim()) out.push(`${who}: no city`);
    if (!['United States', 'Canada'].includes(e.country)) out.push(`${who}: country ${JSON.stringify(e.country ?? '')} is not the United States or Canada`);
  }
  return out;
}

/**
 * When a curator last searched for new events: the latest `date` across the
 * discovery logs (data/review/discover-*.json), '' when there is none.
 * Discovery runs only when the maintainer asks for it, so the report says how
 * long ago that was. The date inside counts, not the file's name or age.
 */
export function lastCuratorDiscovery(reviewDir) {
  let files = [];
  try { files = readdirSync(reviewDir); } catch { /* no review folder */ }
  let last = '';
  for (const f of files) {
    if (!/^discover-.*\.json$/.test(f)) continue;
    let date;
    try { date = JSON.parse(readFileSync(join(reviewDir, f), 'utf8')).date; } catch { continue; }
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date > last) last = date;
  }
  return last;
}

/**
 * The counts of a diff, as one row of data/review/refresh-history.json.
 * base: the commit compared against — the last publish. (`curated` and `feed`
 * keep their names from before the move: hand-checked and script-collected.)
 */
export function historyRow(diff, { base, today }) {
  const split = (list) => ({ total: list.length, curated: count(list, (x) => x.curated), feed: count(list, (x) => !x.curated) });
  return {
    base, built_on: today, before: diff.before, after: diff.after,
    added: split(diff.added), removed: split(diff.removed), redated: split(diff.redated),
    removed_by_reason: Object.fromEntries(tally(diff.removed, (x) => x.why)),
    relisted: diff.relisted,
  };
}

/**
 * One row per publish. A cycle reports several times against the same base, so
 * a row for that base is replaced, not added to; a run that changed nothing
 * writes no row — a report straight after a publish is not a refresh.
 */
export function upsertHistory(rows, row) {
  const rest = rows.filter((r) => r.base !== row.base);
  const empty = !row.added.total && !row.removed.total && !row.redated.total;
  return empty ? rest : [...rest, row];
}

/**
 * Sources that lost more events than a refresh normally does. Past refreshes
 * lost 0.5–2% of a source as "no longer listed", once 9%; this flags a source
 * above both bars. failed: platforms with a source that failed this run
 * (data/feeds/last-run.json) — a loss behind a failure is a partial read, not
 * events withdrawn.
 */
export const DELIST_MIN = 50, DELIST_SHARE = 0.05;
export function delistings(diff, before, failed = new Set()) {
  const { hand } = reader(before);
  const held = new Map();
  for (const e of before) if (!hand(e)) held.set(e.feed_source, (held.get(e.feed_source) || 0) + 1);
  return tally(diff.removed.filter((x) => !x.curated && x.why === 'no longer listed'), (x) => x.e.feed_source)
    .filter(([s, n]) => n > DELIST_MIN && n > DELIST_SHARE * (held.get(s) || 0))
    .map(([source, n]) => ({ source, removed: n, held: held.get(source) || 0, failed: failed.has(source) }));
}
