/**
 * data/events.json: the one file for every event, the file the site loads.
 *
 * Hand-checked events (found and confirmed by a curator) carry
 * `hand_checked: true`; everything else was collected by step 1's scripts.
 * Hand-checked events change only through the patch step (scripts/lib/patch.mjs);
 * script-collected ones are rewritten by step 1 every run.
 *
 * An event is decided (locked) iff `tech_decision` is a boolean, and the site
 * shows it iff `tech_decision === true` (web/build/eventsData.ts).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonPlace } from './places.mjs';
import { today } from './today.mjs';

export const EVENTS_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'events.json');

export const isHandChecked = (e) => e?.hand_checked === true;
export const isDecided = (e) => typeof e?.tech_decision === 'boolean';
export const shownOnSite = (e) => e?.tech_decision === true;

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
/** A hand-checked event's identity: its name and canonical city, case and punctuation folded. */
export const keyOf = (e) => `${norm(e?.name)}|${norm(canonPlace(e?.city || '', e?.region || '').city)}`;

/** "Collision 2026" and "collision" share a slug; the site's id is name + city. */
const slug = (s) => String(s || '').toLowerCase().replace(/\b(19|20)\d{2}\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

/*
 * The write guard. A script reads a file, works for a while and rewrites it
 * whole, so anything saved in between would be lost without a word. Each reader
 * takes a stamp of the bytes it read, and each writer refuses when the file no
 * longer matches it.
 */
export const stampOf = (bytes) => createHash('sha1').update(bytes).digest('hex');
/** The stamp of a file as it is now; '' when there is no file. */
export const fileStamp = (path) => (existsSync(path) ? stampOf(readFileSync(path)) : '');

/** Throws FILE_CHANGED when `path` no longer matches `stamp`; no stamp, no check. */
export function assertUnchanged(path, stamp) {
  if (stamp === undefined || fileStamp(path) === stamp) return;
  throw Object.assign(new Error(`${path} changed since it was read; nothing was written. Run this step again.`), { code: 'FILE_CHANGED' });
}

/** { meta, events, stamp }: meta is everything in the file but the events. */
export function readEvents(path = EVENTS_PATH) {
  const bytes = readFileSync(path);
  const { events = [], ...meta } = JSON.parse(bytes.toString('utf8'));
  return { meta, events, stamp: stampOf(bytes) };
}

/**
 * Writes the file: sorted by city, then latest date first, with sort_date, id
 * and the counts recomputed. Returns what it wrote. With the `stamp` readEvents
 * gave, writes nothing if the file has changed since.
 */
export function writeEvents(events, path = EVENTS_PATH, { on = today(), stamp } = {}) {
  assertUnchanged(path, stamp);
  const out = events.map((e) => {
    const r = { ...e, sort_date: e.next_date || e.last_date || '' };
    r.id = `${slug(r.name)}-${slug(r.city)}`.replace(/\s+/g, '-');
    return r;
  }).sort((a, b) => String(a.city).localeCompare(String(b.city)) || String(b.sort_date).localeCompare(String(a.sort_date)));
  const payload = {
    generated_on: on,
    event_count: out.length,
    city_count: new Set(out.map((e) => `${e.city}, ${e.region}`)).size,
    events: out,
  };
  writeFileSync(path, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return payload;
}
