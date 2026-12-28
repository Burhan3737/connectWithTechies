/**
 * The organiser list and the city list (data/feeds/organisers.json, data/feeds/cities.json).
 *
 * An organiser has one possible mark: tech. `tech: true` means followed — step 1
 * reads its calendar every run and its events skip the tech checks. Every other
 * entry is an organiser with a tally (`judged: { tech, not_tech }`), not read;
 * three events judged tech by the AI tech pass earn the mark
 * (scripts/tech-pass/lib.mjs). The list only grows: nothing removes a mark.
 *
 * Organiser IDs: `luma-cal:<calendar id>`, `meetup:<group>`, `eventbrite:<number>`,
 * `tribe:<host>`, `ical:<url>`, and the stand-in `title:<source>:<city>:<title>`
 * for events whose site names no organiser. A stand-in never earns a mark.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampOf, assertUnchanged } from '../../lib/events-file.mjs';

const FEEDS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'feeds');
export const ORGANISERS_PATH = join(FEEDS, 'organisers.json');
export const CITIES_PATH = join(FEEDS, 'cities.json');

/** { organisers, stamp }: the list, and the write guard's stamp of the bytes it came from. */
export function readOrganisersStamped(path = ORGANISERS_PATH) {
  if (!existsSync(path)) return { organisers: [], stamp: '' };
  const bytes = readFileSync(path);
  return { organisers: JSON.parse(bytes.toString('utf8')).organisers || [], stamp: stampOf(bytes) };
}

export function readOrganisers(path = ORGANISERS_PATH) {
  return readOrganisersStamped(path).organisers;
}

/**
 * The sources-*.json files step 1 has already read. Each is read once, like a
 * fix file: re-read every run, an old file's follow would re-mark an organiser
 * a later file had banned under the old rules (the move to this flow dropped
 * those bans and their marks alike).
 */
export function readSourcesRead(path = ORGANISERS_PATH) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).sources_read || [] : [];
}

/**
 * Writes the list, keeping the file's other keys; `extra` replaces any of them.
 * With the `stamp` readOrganisersStamped gave, writes nothing if the file has
 * changed since.
 */
export function writeOrganisers(list, path = ORGANISERS_PATH, extra = {}, { stamp } = {}) {
  assertUnchanged(path, stamp);
  const { organisers, ...rest } = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  writeFileSync(path, JSON.stringify({ ...rest, ...extra, organisers: list }, null, 2) + '\n', 'utf8');
}

export function readCities(path = CITIES_PATH) {
  return JSON.parse(readFileSync(path, 'utf8')).cities || [];
}

/** The followed calendars: every entry marked tech. */
export const followed = (list) => list.filter((o) => o?.tech === true);

export const isStandIn = (id) => /^title:/.test(String(id || ''));

/**
 * The organiser ID a feed event is saved with (`feed_organiser_id`): the
 * followed calendar it was read from, else the ID its site gives (a Luma
 * calendar, a Meetup group, an Eventbrite organiser), else the stand-in
 * `title:<source>:<city>:<event title>` — the source and city keep generic
 * titles ("Happy Hour") on different sites or in different cities apart.
 */
export function feedOrganiserId(e, name) {
  const id = e.registryId || (e.feed === 'luma' ? (e.organiser?.id ? `luma-cal:${e.organiser.id}` : '')
    : e.feed === 'meetup' ? (e.organiser?.id ? `meetup:${e.organiser.id}` : '')
    : e.feed === 'eventbrite' ? (e.organiser?.id || '') : '');
  return id || `title:${e.feed}:${e.place?.city || ''}:${name}`;
}

/** The calendar step 1 reads for an organiser, worked out from its ID; null when there is none. */
export function calendarUrlFor(id) {
  const s = String(id || '');
  let m;
  if ((m = s.match(/^luma-cal:(.+)$/))) return `https://api.lu.ma/ics/get?entity=calendar&id=${m[1]}`;
  if ((m = s.match(/^meetup:(.+)$/))) return `https://www.meetup.com/${m[1]}/events/ical/`;
  if ((m = s.match(/^eventbrite:(.+)$/))) return `https://www.eventbrite.com/o/${m[1]}`;
  return null;
}

/**
 * One sources-*.json proposal, already resolved to an organiser entry (`src`),
 * applied to the list in place. A URL with no "tech": false marks the organiser
 * tech (followed), adding it if unknown. "tech": false is ignored with a warning:
 * there are no bans. "judge_each" is ignored too: that mark no longer exists.
 * -> { result: 'added' | 'marked' | 'already' | 'ignored', warning? }
 */
export function proposeOrganiser(list, src, p, file, on) {
  if (p?.tech === false) {
    return { result: 'ignored', warning: `${file}: "tech": false for ${p.url || src.id} ignored — organisers are never banned` };
  }
  if (p?.judge_each) {
    return { result: 'ignored', warning: `${file}: "judge_each" for ${p.url || src.id} ignored — the only organiser mark is tech` };
  }
  const reason = `proposed in ${file}${p?.reason ? `: ${p.reason}` : ''}`;
  const existing = list.find((o) => o.id === src.id);
  if (existing?.tech === true) return { result: 'already' };
  if (existing) {
    Object.assign(existing, { ...Object.fromEntries(Object.entries(src).filter(([k, v]) => v && !existing[k])), tech: true, reason });
    return { result: 'marked' };
  }
  list.push({ ...src, tech: true, reason, added: on, judged: { tech: 0, not_tech: 0 }, titles_seen: [] });
  return { result: 'added' };
}

/** A readable organiser entry for an ID (platform, kind, url, page), as step 1's readers expect. */
export function organiserFromId(id, { name = '' } = {}) {
  const s = String(id || '');
  const base = { id: s, name, description: '', website: '', home: null, url: calendarUrlFor(s) };
  let m;
  if ((m = s.match(/^luma-cal:(.+)$/))) return { ...base, kind: 'luma-calendar', platform: 'luma', page: '' };
  if ((m = s.match(/^meetup:(.+)$/))) return { ...base, kind: 'meetup-group', platform: 'meetup', page: `https://www.meetup.com/${m[1]}/` };
  if ((m = s.match(/^eventbrite:(.+)$/))) return { ...base, kind: 'eventbrite-organizer', platform: 'eventbrite', page: base.url };
  return { ...base, kind: '', platform: '', page: '' };
}
