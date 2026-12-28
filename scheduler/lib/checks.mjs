/** What changed, what looks wrong, and how to undo a change. No files are touched here. */
import { keyOf, isHandChecked, shownOnSite } from '../../scripts/lib/events-file.mjs';
import { FIELDS } from '../../scripts/lib/record.mjs';

const dates = (e) => [e.next_date || '', e.next_date_end || ''];

/**
 * Hand-checked events the run removed, or whose coming date it changed. A misread date is
 * the one mistake no script catches, so a person sees these before publishing. A date
 * that had already passed and rolled over is routine, and left out.
 */
export function handChanges(before, after, today) {
  const now = after.filter(isHandChecked);
  const byKey = new Map(now.map((e) => [keyOf(e), e])), byId = new Map(now.map((e) => [e.id, e]));
  const out = [];
  for (const old of before) {
    if (!isHandChecked(old) || !shownOnSite(old)) continue;
    const e = byKey.get(keyOf(old)) || (old.id && byId.get(old.id));
    const row = { key: keyOf(old), name: old.name, city: old.city, from: dates(old), url: (e || old).url, old: Object.fromEntries(FIELDS.map((k) => [k, old[k]])) };
    if (!e) out.push({ ...row, kind: 'removed', to: ['', ''] });
    else if (old.next_date && (old.next_date_end || old.next_date) >= today && dates(old).join() !== dates(e).join()) {
      out.push({ ...row, kind: 'moved', to: dates(e), match: { name: e.name, city: e.city, region: e.region } });
    }
  }
  return out;
}

/** Ops for the patch step that put the chosen changes back. */
export function undoOps(changes, keys) {
  const reason = 'the maintainer undid this change when reviewing the run';
  return changes.filter((c) => keys.includes(c.key)).map((c) => (c.kind === 'removed'
    ? { action: 'add', reason, record: c.old }
    : { action: 'update', match: c.match, reason, set: Object.fromEntries(['next_date', 'next_date_end', 'last_date', 'status'].map((k) => [k, c.old[k] ?? ''])) }));
}

const upper = (s) => s[0].toUpperCase() + s.slice(1);

/** Plain sentences, one per thing worth a look; none when the run is clean. */
export function lookReasons({ health, removedHand, shownBefore, shownAfter, unjudged, unapplied, strayFiles }, rules) {
  const out = [];
  for (const w of health) {
    const m = /^(\S+) fell from (\d+) to (\d+)/.exec(w);
    if (m) out.push(`${upper(m[1])} fell from ${m[2]} events to ${m[3]}.`);
  }
  if (shownAfter < shownBefore * (1 - rules.shownDrop)) out.push(`The site would drop from ${shownBefore} events to ${shownAfter}.`);
  if (removedHand > rules.removedHand) out.push(`${removedHand} hand-checked events were removed.`);
  if (unjudged.length) out.push(`${unjudged.length} batch(es) of events were never judged.`);
  if (unapplied.length) out.push(`${unapplied.length} file(s) of curator fixes were not applied.`);
  if (strayFiles.length) out.push(`Not on the publish list, but changed: ${strayFiles.join(', ')}.`);
  return out;
}

/** Work this run's agents left unfinished. files: [{ name, mtimeMs }] of data/review. */
export function leftovers(files, appliedLog, sinceMs) {
  const names = new Set(files.map((f) => f.name));
  const recent = files.filter((f) => f.mtimeMs >= sinceMs).map((f) => f.name);
  const done = new Set([...appliedLog.matchAll(/^- (\S+): FILE /gm)].map((m) => m[1]));
  return {
    unjudged: recent.filter((n) => {
      const m = /^tech-batch-(\d{4}-\d{2}-\d{2}(?:-r\d+)?)-b\d+\.json$/.exec(n);
      return m && !(names.has(n.replace('tech-batch-', 'tech-')) && names.has(`tech-applied-${m[1]}.json`));
    }),
    unapplied: recent.filter((n) => n.endsWith('-fixes.json') && !/^(confirm|sources|discover|tech)-/.test(n) && !done.has(n)),
  };
}
