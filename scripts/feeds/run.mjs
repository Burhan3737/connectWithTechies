#!/usr/bin/env node
/**
 * Step 1 of a refresh cycle: the script check.
 *
 *   node scripts/feeds/run.mjs              every source: followed calendars, datasets and
 *                                           Bevy, city searches, Luma's categories
 *   node scripts/feeds/run.mjs --dry-run    report, write nothing
 *   --no-details                            do not fetch new Luma events' descriptions this run
 *   --handchecked-limit=N                   refresh only the first N hand-checked events (0: none)
 *   --city=Toronto[,Ottawa]                 only these cities: their city searches, and the
 *                                           followed calendars whose home is one of them
 *
 * Collects script-collected events from every source: the tech-only datasets
 * (MLH, Devpost, confs.tech, Bevy's chapter sites...), the Luma, Meetup and
 * Eventbrite city searches, Luma's tech, ai and crypto categories across the
 * US and Canada, and every followed calendar — an organiser marked
 * `tech: true` in data/feeds/organisers.json. Each event passes the basic
 * checks (in person, in the US or Canada, a valid upcoming date, a link) and
 * the tech check (lib/relevance.mjs: board, marked organiser, the title against
 * the three word lists, then its context), is de-duplicated across sources and
 * against the hand-checked events, which win (a copy giving one that holds no
 * upcoming date a new date fills it in instead, lib/curated.mjs), and is written into
 * data/events.json beside them. It also refreshes every hand-checked event: visits
 * its page, rolls it over once held, applies a machine-readable date move, and
 * flags it needs_curator when its page changed in a way a script cannot read
 * (lib/handchecked.mjs; its fixes go through the patch step's applyOps).
 * It refuses to save if a hand-checked event changed any other way.
 * An event whose title has a sure term is decided tech here and skips the AI
 * tech pass (maintainer, 2026-12-01); it counts toward its organiser's tally
 * like an AI tech judgement, so step 1 writes the tallies to organisers.json.
 * Marks come only from that tally (3 judged tech) or a sources-*.json proposal.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { today } from '../lib/today.mjs';
import { fromParts, isUsCaZone } from './lib/geo.mjs';
import { stats, get, getJSON } from './lib/http.mjs';
import { judge, countKey } from './lib/relevance.mjs';
import { loadLists } from './lib/terms.mjs';
import { ORGANISERS_PATH, readOrganisersStamped, writeOrganisers, readCities, readSourcesRead, followed, organiserFromId, proposeOrganiser, feedOrganiserId } from './lib/organisers.mjs';
import * as luma from './adapters/luma.mjs';
import * as meetup from './adapters/meetup.mjs';
import * as eventbrite from './adapters/eventbrite.mjs';
import * as ical from './adapters/ical.mjs';
import { readCalendar as readLuma } from './adapters/luma.mjs';
import { readGroup as readMeetup } from './adapters/meetup.mjs';
import { mlh, devpost, confsTech, developersEvents, hackClub } from './adapters/datasets.mjs';
import { guild } from './adapters/guild.mjs';
import { localist } from './adapters/localist.mjs';
import { bevy } from './adapters/bevy.mjs';
import { awsBuilder, databricks, microsoft } from './adapters/companies.mjs';
import { needsDetails, fetchDetails, lockNotTech } from './lib/details.mjs';
import { emptyReadVouches } from './lib/history.mjs';
import { parseRunArgs, RUN_USAGE } from './lib/args.mjs';
import { mergeRun, checkHandChecked } from './lib/merge.mjs';
import { EVENTS_PATH, readEvents, writeEvents, assertUnchanged, isHandChecked, isDecided, keyOf } from '../lib/events-file.mjs';
import { applyOps, appliedLines, appendApplied } from '../lib/patch.mjs';
import { refreshOne, trimPage, RULES_ON, nextEditionCandidates, ticketCandidates } from './lib/handchecked.mjs';
import { runEntry, health } from './lib/health.mjs';
import { typeOf, words } from './lib/type.mjs';
import * as tribe from './adapters/tribe.mjs';
import { mapInOrder } from './lib/parallel.mjs';
import { matchCurated, nests } from './lib/curated.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REPORT = join(ROOT, 'data', 'feeds', 'last-run.json');
const HISTORY = join(ROOT, 'data', 'feeds', 'run-history.json');

// The flags, checked before anything is read or written (lib/args.mjs): an
// unknown or malformed flag is an error, never a silent full run.
const parsed = parseRunArgs(process.argv.slice(2), readCities().map((c) => c.city));
if (parsed.help) { console.log(RUN_USAGE); process.exit(0); }
if (parsed.error) { console.error(`${parsed.error}. Nothing was read or written.\n\n${RUN_USAGE}`); process.exit(2); }
if (parsed.notice) console.log(parsed.notice);
const { dryRun: DRY, noDetails: NO_DETAILS, handcheckedLimit: HANDCHECKED_LIMIT, cities: onlyCities } = parsed;
const TODAY = today();

const log = (...a) => console.log(...a);
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

const { events: previousEvents, stamp: eventsStamp } = readEvents();
const { organisers, stamp: organisersStamp } = readOrganisersStamped();
const cityList = readCities();
const LISTS = loadLists();
const report = { run_on: TODAY, bySource: {}, dropped: {}, samples: { kept: [], dropped: [] },
  // decided_sure is not a gate bucket: the events step 1 itself decided tech this
  // run on a sure title term (lib/merge.mjs), which skip the AI tech pass.
  counts: { board: 0, organiser: 0, title_sure: 0, title_hint: 0, title_mixed: 0, context: 0, context_mixed: 0, undecided: 0, dropped_title: 0, dropped_context: 0, decided_sure: 0 },
  lumaCategories: {}, newOrganisers: [], warnings: [], failedSources: [], marked: [], unplaced: [] };
const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

/* ---- 1. collect -------------------------------------------------------- */

const candidates = [];          // { ...event, sourceIsTech, organiserIsTech }
const seenSources = new Set();  // feeds read successfully this run

// Reviewed corrections for feed events a source gets wrong (data/feeds/place-overrides.json):
// a corrected place, or `"drop": true` for a listing that is not a real event.
const OVERRIDES_FILE = join(ROOT, 'data', 'feeds', 'place-overrides.json');
const placeOverrides = existsSync(OVERRIDES_FILE) ? JSON.parse(readFileSync(OVERRIDES_FILE, 'utf8')) : {};

function take(list, flags) {
  for (const raw of list) {
    const fix = placeOverrides[raw.feed_id];
    const e = fix?.drop ? { ...raw, reviewDrop: fix.reason || 'dropped on review' }
      : fix ? { ...raw, place: fromParts(fix) || raw.place, venue: fix.venue ?? raw.venue } : raw;
    candidates.push({ ...e, ...flags });
    bump(report.bySource, e.feed);
  }
}

log('Datasets: MLH, Devpost, confs.tech, developers.events, Hack Club, Guild.host, Localist, AWS Builder Center, Databricks, Microsoft, Bevy');
// Sources are read side by side (lib/parallel.mjs) and taken afterwards in the
// order listed, so which duplicate wins does not depend on which answered first.
const datasets = [['mlh', mlh], ['devpost', devpost], ['confstech', confsTech],
  ['devevents', developersEvents], ['hackclub', hackClub], ['guild', guild], ['localist', localist],
  ['awsbuilder', awsBuilder], ['databricks', databricks], ['microsoft', microsoft], ['bevy', bevy]];
const datasetReads = await mapInOrder(datasets, datasets.length, ([, fn]) => fn());
for (const [i, [name]] of datasets.entries()) {
  try {
    const list = datasetReads[i];
    if (list.error) throw list.error;
    // Guild.host and Localist are the datasets that are not tech by construction:
    // Guild hosts civic-tech and maker nights beside dev meetups, and also "Yappy
    // Hour" and "Laid Off Lounge"; a campus calendar is mostly lectures and
    // concerts. Their events go through the tech check like Luma's. Both
    // also vouch for their events by name (viaDataset), so one the site does not show
    // is let go when it drops off a listing read in full; a failed read throws and skips seenSources.
    // Bevy vouches the same way; its events carry sourceIsTech per site (Startup
    // Grind is judged, GDG is not), which flags must not override.
    // Microsoft's own events are partly business (a "Frontier Transformation Day"), so they are
    // judged too; AWS Builder Center and Databricks events are for builders by construction.
    take(list, (name === 'guild' || name === 'localist' || name === 'bevy' || name === 'microsoft') ? { viaDataset: name } : { sourceIsTech: true });
    if (!emptyReadVouches(name, list.length, previousEvents)) {
      report.failedSources.push(`${name}: returned no events; its held events are kept`);
      log(`  ${name.padEnd(10)} 0 (treated as a failed read)`);
      continue;
    }
    seenSources.add(name);
    log(`  ${name.padEnd(10)} ${list.length}`);
  } catch (err) {
    report.failedSources.push(`${name}: ${err.message}`);
    log(`  ${name.padEnd(10)} FAILED ${err.message}`);
  }
}

{
  const sources = [['luma', luma], ['meetup', meetup], ['eventbrite', eventbrite]];
  const cities = cityList.filter((c) => !onlyCities.size || onlyCities.has(c.city));
  log(`\nDiscovery across ${cities.length} cities: ${sources.map(([n]) => n).join(', ')}`);
  // The three sources side by side, each walking the cities one at a time. Taken
  // city by city, then source by source: the order candidates have always had.
  const reads = await mapInOrder(sources, sources.length, ([, mod]) => mapInOrder(cities, 1, (city) => mod.discover(city)));
  for (const [c, city] of cities.entries()) {
    const counts = [];
    for (const [s, [name]] of sources.entries()) {
      try {
        const { events, unvouched = [], complete, error } = reads[s][c];
        if (error) throw error;
        // A listing read to its end vouches for its events: one missing from it next
        // time, not yet started and never shown, is let go (lib/history.mjs).
        const area = complete ? `${name}-area:${city.city}` : '';
        take(events, area ? { viaArea: area } : {});
        take(unvouched, {});   // Eventbrite's keyword hits: no listing answers for them
        seenSources.add(`${name}:${city.city}`);
        // An empty listing of a city that held events is a failed read (an API hiccup), not a city emptied.
        if (area && emptyReadVouches(area, events.length, previousEvents)) seenSources.add(area);
        else if (area) report.failedSources.push(`${area}: returned no events; its held events are kept`);
        counts.push(`${name} ${events.length + unvouched.length}`);
      } catch (err) {
        report.failedSources.push(`${name}:${city.city}: ${err.message}`);
        counts.push(`${name} FAILED`);
      }
    }
    log(`  ${city.city.padEnd(16)} ${counts.join('  ')}`);
  }
}

/* ---- 2. organisers an agent proposed: data/review/sources-*.json --------- */
//
// The hand-off from discovery by judgement to maintenance by script. A curator
// who finds a university club's Luma calendar or an accelerator's Meetup group
// lists it once:
//
//   [{ "url": "https://luma.com/genai-sf", "reason": "largest AI meetup in SF" },
//    { "url": "https://www.meetup.com/sf-python/", "reason": "..." },
//    { "url": "https://example.org/events.ics", "name": "...", "reason": "..." }]
//
// and the organiser is marked tech, so its calendar is read from this run on.
// There are no bans: "tech": false is ignored with a warning. Each file is read
// once (organisers.json's sources_read), so an old file never re-marks anyone.

const sourcesRead = new Set(readSourcesRead());
const proposals = existsSync(join(ROOT, 'data', 'review'))
  ? readdirSync(join(ROOT, 'data', 'review')).filter((f) => /^sources-.*\.json$/.test(f) && !sourcesRead.has(f)).sort() : [];
for (const file of proposals) {
  let list;
  try { list = JSON.parse(readFileSync(join(ROOT, 'data', 'review', file), 'utf8')); }
  catch (err) { report.failedSources.push(`${file}: unreadable (${err.message})`); continue; }
  let unresolved = 0;
  for (const p of Array.isArray(list) ? list : []) {
    if (p?.tech === false || p?.judge_each) {
      report.warnings.push(proposeOrganiser(organisers, { id: p.url }, p, file, TODAY).warning);
      continue;
    }
    const src = await resolveProposal(p).catch(() => null);
    if (!src) { unresolved++; report.failedSources.push(`${file}: could not resolve ${p?.url}`); continue; }
    const { result } = proposeOrganiser(organisers, src, p, file, TODAY);
    if (result === 'added' || result === 'marked') report.newOrganisers.push(`${src.name || src.id} (${src.platform}) — ${result} tech by ${file}`);
  }
  // A proposal that could not be resolved (a failed request) is tried again next run.
  if (!unresolved) sourcesRead.add(file);
}

/** A proposal's URL -> an organiser entry, or null if it is not a followable source. */
async function resolveProposal(p) {
  const url = String(p.url || '').trim();
  const lumaSlug = url.match(/^https?:\/\/(?:www\.)?(?:luma\.com|lu\.ma)\/([^/?#]+)\/?$/i)?.[1];
  if (lumaSlug) {
    const { ok, data } = await getJSON(`https://api.lu.ma/url?url=${encodeURIComponent(lumaSlug)}`);
    const cal = ok && data?.kind === 'calendar' ? data.data?.calendar : null;
    if (!cal?.api_id) return null;
    return { id: `luma-cal:${cal.api_id}`, kind: 'luma-calendar', platform: 'luma',
      url: `https://api.lu.ma/ics/get?entity=calendar&id=${cal.api_id}`,
      name: p.name || cal.name || lumaSlug, description: cal.description_short || '', website: cal.website || '',
      home: null, page: `https://luma.com/${lumaSlug}` };
  }
  // A calendar with no public slug can only be given by its feed URL.
  const lumaCal = url.match(/^https?:\/\/api\.lu\.ma\/ics\/get\?entity=calendar&id=(cal-[A-Za-z0-9]+)$/)?.[1];
  if (lumaCal) {
    return { id: `luma-cal:${lumaCal}`, kind: 'luma-calendar', platform: 'luma', url,
      name: p.name || '', description: '', website: '', home: null, page: '' };
  }
  const ebOrg = url.match(/^https?:\/\/(?:www\.)?eventbrite\.(?:com|ca)\/o\/(?:[a-z0-9-]*-)?(\d{6,})/i)?.[1];
  if (ebOrg) {
    const page = `https://www.eventbrite.com/o/${ebOrg}`;
    return { id: `eventbrite:${ebOrg}`, kind: 'eventbrite-organizer', platform: 'eventbrite', url: page, page,
      name: p.name || '', description: '', website: '', home: null };
  }
  const group = url.match(/^https?:\/\/(?:www\.)?meetup\.com\/([^/?#]+)/i)?.[1];
  if (group && group !== 'find') {
    return { id: `meetup:${group}`, kind: 'meetup-group', platform: 'meetup',
      url: `https://www.meetup.com/${group}/events/ical/`, name: p.name || group,
      description: '', website: '', home: null, page: `https://www.meetup.com/${group}/` };
  }
  if (/\/wp-json\/tribe\/events\/v1/i.test(url)) {
    const base = url.replace(/(\/wp-json\/tribe\/events\/v1).*$/i, '$1');
    const host = new URL(base).host;
    return { id: `tribe:${host}`, kind: 'tribe-rest', platform: 'tribe', url: base,
      name: p.name || host, description: '', website: `https://${host}`, home: null, page: p.page || '' };
  }
  if (/^(https?|webcal):\/\//i.test(url) && /\.ics(\?|$)|ical/i.test(url)) {
    return { id: `ical:${url}`, kind: 'ical', platform: 'ical', url: url.replace(/^webcal:/i, 'https:'),
      name: p.name || new URL(url.replace(/^webcal:/i, 'https:')).host, description: '', website: '',
      home: null, page: p.page || '' };
  }
  return null;
}

/* ---- 3. followed calendars: every organiser marked tech ----------------- */

// With --city, only the calendars whose home is one of those cities: a smoke
// run of one city should not read 1,500 calendars. The others are not read, so
// their events are carried forward, not taken down.
const toRead = followed(organisers).filter((o) => !onlyCities.size || onlyCities.has(o.home?.city));
const followedIds = new Set(followed(organisers).map((o) => o.id));
const organiserById = new Map(organisers.map((o) => [o.id, o]));
log(`\nReading ${toRead.length} followed calendar(s)${onlyCities.size ? ` (of ${followedIds.size}; --city)` : ''}`);
let feedOk = 0, feedEvents = 0;
const calendarReads = await mapInOrder(toRead, 8, (src) => {
  // Luma calendars and Meetup groups are read where they give places; any
  // other followed source through its iCal feed. An entry marked by the AI
  // tech pass's tally carries only its ID and address: its platform comes from the ID.
  const platform = src.platform || organiserFromId(src.id).platform;
  const entry = platform === 'meetup' && !src.page ? { ...organiserFromId(src.id), ...src, page: organiserFromId(src.id).page } : src;
  const reader = platform === 'luma' ? readLuma : platform === 'meetup' ? readMeetup
    : platform === 'eventbrite' ? eventbrite.readOrganizer
    : platform === 'tribe' ? tribe.read : ical.read;
  return reader(entry);
});
for (const [i, src] of toRead.entries()) {
  try {
    const { events, ok, partial, name, error } = calendarReads[i];
    if (error) throw error;
    if (!ok) { report.failedSources.push(`${src.id}: feed unreadable`); continue; }
    if (!src.name && name) src.name = name;
    feedOk++;
    feedEvents += events.length;
    // Only a complete read can show an event was taken down.
    if (!partial) seenSources.add(src.id);
    take(events, { organiserIsTech: true, registryId: src.id });
    src.last_read = TODAY;
    src.last_count = events.length;
  } catch (err) {
    report.failedSources.push(`${src.id}: ${err.message}`);
  }
}
log(`  read ${feedOk} feed(s), ${feedEvents} event(s)`);

/* ---- 3b. Luma's categories, for what the city search does not reach ------ */

// After the city search and the calendars, so an event they also have keeps
// their copy: it names the source that vouches for it, and so its company and
// organiser. A category hit names none (lib/history.mjs).
// Not with --city: a sweep covers the whole of the US and Canada.
if (!onlyCities.size) {
  log(`\nLuma categories across the US and Canada: ${luma.CATEGORIES.join(', ')}`);
  const { events, counts, failures } = await luma.sweepCategories(candidates.map((e) => e.feed_id));
  take(events, {});
  report.lumaCategories = counts;
  report.failedSources.push(...failures);
  for (const [slug, c] of Object.entries(counts)) log(`  ${slug.padEnd(16)} ${c.read} read, ${c.added} not found elsewhere`);
  failures.forEach((f) => log(`  FAILED ${f}`));
}

/* ---- 4. the gate ------------------------------------------------------- */

const orgIdOf = (e) => (e.registryId || (e.feed === 'luma' ? (e.organiser?.id ? `luma-cal:${e.organiser.id}` : '') :
  e.feed === 'meetup' ? (e.organiser?.id ? `meetup:${e.organiser.id}` : '') :
  e.feed === 'eventbrite' ? (e.organiser?.id || '') : ''));

const gated = [];
for (const e of candidates) {
  const why = e.reviewDrop ? 'dropped on review'
    // An event with no place in a time zone outside the US and Canada is abroad,
    // not lost: kept apart so "no US/Canada location" counts only what we failed to place.
    : !e.place && e.tz && !isUsCaZone(e.tz) ? 'abroad'
    : !e.place ? 'no US/Canada location'
    : e.online ? 'online'
    : !/^\d{4}-\d{2}-\d{2}$/.test(e.start_date || '') ? 'no date'
    // Past once it has ended: a conference on its second day is still on.
    : (e.end_date || e.start_date) < TODAY ? 'already past'
    : !e.url ? 'no link'
    : '';
  if (why) {
    bump(report.dropped, why);
    // In person, in a US or Canadian time zone, and still unplaced: named, so the
    // maintainer can place one by hand in data/feeds/place-overrides.json.
    if (why === 'no US/Canada location' && !e.online && e.tz && report.unplaced.length < 300) {
      report.unplaced.push({ title: e.title, feed: e.feed, organiser: e.organiser?.name || '', tz: e.tz,
        start: e.start_date || '', url: e.url || '', feed_id: e.feed_id });
    }
    continue;
  }
  const v = judge({ title: e.title, description: e.description, calendarDescription: e.calendarDescription, hosts: e.hosts },
    { sourceIsTech: e.sourceIsTech, organiserIsTech: e.organiserIsTech || followedIds.has(orgIdOf(e)), lists: LISTS });
  bump(report.counts, countKey(v));
  if (!v.keep) {
    bump(report.dropped, 'not tech');
    if (report.samples.dropped.length < 300) report.samples.dropped.push(`${e.title} [${e.feed}] — ${v.reason}`);
    continue;
  }
  gated.push({ ...e, relevance: v.reason, judgedBy: v.by });
  if (report.samples.kept.length < 40) report.samples.kept.push(`${e.title} [${e.feed}] — ${v.reason}`);
}

/* ---- 5. de-duplicate: across sources, then against the curated data ----- */

// Where one event is listed on several platforms, prefer the organiser's own.
// Bevy is the exception, last although a chapter's page is its own: its few
// hundred page reads can fail as a whole, and carried-forward records are not
// de-duplicated again. Winning on a good run, its copy would then sit beside the
// Luma or iCal twin read fresh; losing, its copy never enters the feed (it is in
// also_on instead).
const RANK = { mlh: 1, confstech: 2, devevents: 2, tribe: 3, luma: 3, awsbuilder: 3, databricks: 3, microsoft: 3, guild: 4, meetup: 4, localist: 5, hackclub: 5, devpost: 5, ical: 5, eventbrite: 6, bevy: 7 };
gated.sort((a, b) => (RANK[a.feed] || 9) - (RANK[b.feed] || 9));
const unique = [];
const byId = new Set();
// feed_id -> the feed_id it is listed under instead ('hand': a hand-checked
// record). Only a copy that is itself shown can replace a shown event (lib/merge.mjs).
const copies = new Map();
for (const e of gated) {
  if (byId.has(e.feed_id)) { bump(report.dropped, 'duplicate within a source'); continue; }
  byId.add(e.feed_id);
  const twin = unique.find((u) => u.place.city === e.place.city && u.start_date === e.start_date &&
    (norm(u.url) === norm(e.url) || nests(u.title, e.title)));
  if (twin) { bump(report.dropped, 'same event on another platform'); (twin.also_on ||= []).push(e.url); copies.set(e.feed_id, twin.feed_id); continue; }
  unique.push(e);
}

// Hand-checked events are verified by hand and win, but a copy that gives a new
// date to one holding none fills it in, and a copy that disagrees with a held
// date, or loosely matches an undated one, flags it for a curator
// (lib/curated.mjs). Its ops are applied with the refresh's, in section 7.
const feedCopies = matchCurated(unique, previousEvents.filter(isHandChecked), { organiserById, today: TODAY });
const fresh = feedCopies.fresh;
if (feedCopies.absorbed) bump(report.dropped, 'already curated', feedCopies.absorbed);
const freshIds = new Set(fresh.map((e) => e.feed_id));
for (const e of unique) if (!freshIds.has(e.feed_id)) copies.set(e.feed_id, 'hand');

/* ---- 5b. a recurring series is one listing, not fifty -------------------- */
//
// Meetup groups publish their weekly events a year ahead: "Meet n Code" every
// Tuesday is 50 rows that bury everything else in the city. Occurrences from
// the same organiser, with the same title, in the same city collapse into one
// series record carrying its next date — the shape the curated data already
// uses for meetup series. Its id is stable, so when this week's session passes
// the next run simply moves next_date on.

const seriesTitle = (t) => words(String(t)
  .replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\b/gi, ' ')
  .replace(/[#№]?\d+(st|nd|rd|th)?\b/gi, ' ')).trim();
const groups = new Map();
for (const e of fresh) {
  const k = [orgIdOf(e) || e.organiser?.name || e.feed, seriesTitle(e.title), e.place.city].join('|');
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(e);
}
const seriesId = (key) => `series:${createHash('sha1').update(key).digest('hex').slice(0, 16)}`;
const collapsed = [];
const folded = new Set();   // every occurrence's own id, so history does not resurrect them
for (const [k, list] of groups) {
  if (list.length < 2 || !seriesTitle(list[0].title)) { collapsed.push(...list); continue; }
  list.sort((a, b) => a.start_date.localeCompare(b.start_date));
  list.forEach((e) => { folded.add(e.feed_id); copies.set(e.feed_id, seriesId(k)); });
  const dates = [...new Set(list.map((e) => e.start_date))];
  const gaps = dates.slice(1).map((d, i) => (Date.parse(d) - Date.parse(dates[i])) / 86400000).sort((a, b) => a - b);
  const median = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
  const cadence = median <= 9 ? 'weekly' : median <= 45 ? 'monthly' : median <= 100 ? 'quarterly' : 'rolling';
  collapsed.push({ ...list[0], series: { key: k, dates, cadence } });
  bump(report.dropped, 'later dates folded into a series', list.length - 1);
}

/* ---- 6. to our schema ---------------------------------------------------- */

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];

const shortDate = (d) => `${MONTH[Number(d.slice(5, 7)) - 1].slice(0, 3)} ${Number(d.slice(8, 10))}`;
const describe = (e) => {
  const base = e.description ||
    `Listed on ${({ luma: 'Luma', meetup: 'Meetup', eventbrite: 'Eventbrite', awsbuilder: 'AWS Builder Center', databricks: 'Databricks', microsoft: 'Microsoft', tribe: e.organiser?.name, ical: e.organiser?.name })[e.feed] || e.feed}` +
    `${e.organiser?.name ? ` by ${e.organiser.name}` : ''}.`;
  if (!e.series) return base;
  const next = e.series.dates.slice(1, 5).map(shortDate).join(', ');
  return `Meets ${e.series.cadence === 'rolling' ? 'regularly' : e.series.cadence}; also ${next}` +
    `${e.series.dates.length > 5 ? ' and later' : ''}. ${base}`;
};

const toRecord = (e) => ({
  name: String(e.title).replace(/\s+/g, ' ').trim(),
  type: e.series && typeOf(e) === 'meetup' ? 'meetup-series' : typeOf(e),
  topics: e.topics || [],
  city: e.place.city,
  region: e.place.region,
  country: e.place.country,
  venue: String(e.venue || '').trim(),
  cadence: e.series?.cadence || 'one-off',
  month: e.series ? 'Varies' : MONTH[Number(e.start_date.slice(5, 7)) - 1],
  next_date: e.start_date,
  next_date_end: e.end_date || '',
  last_date: '',
  status: 'upcoming',
  attendance: '',
  cost: e.cost || 'varies',
  audience: '',
  url: e.url,
  description: describe(e),
  source: e.url,
  feed_source: e.feed,
  // A series keeps one id across runs, whichever session is next.
  feed_id: e.series ? seriesId(e.series.key) : e.feed_id,
  ...(e.series ? { feed_dates: e.series.dates.slice(0, 12) } : {}),
  // The followed calendar or dataset it was read from; discovery hits carry none.
  feed_via: e.registryId || e.viaArea || e.viaDataset || (e.sourceIsTech ? e.feed : ''),
  feed_organiser: e.organiser?.name || organiserById.get(orgIdOf(e))?.name || '',
  feed_relevance: e.relevance,
  feed_organiser_id: feedOrganiserId(e, String(e.title).replace(/\s+/g, ' ').trim()),
  // Context the city search carries (lib/relevance.mjs reads it; so does the AI tech pass).
  ...(e.feed === 'luma' && !e.registryId ? { feed_hosts: e.hosts || [], feed_calendar_description: e.calendarDescription || '',
    feed_guest_count: e.guestCount ?? null } : {}),
  feed_first_seen: TODAY,
  feed_last_seen: TODAY,
});

const records = collapsed.map((e) => [e, toRecord(e)]);
const previousScript = new Map(previousEvents.filter((r) => !isHandChecked(r)).map((r) => [r.feed_id, r]));
const turnedAway = new Set([...candidates.map((e) => e.feed_id), ...folded]);

/* ---- 6b. descriptions for new Luma events, fetched once ------------------ */
//
// Luma's city search carries no description. A kept Luma event first seen now
// has its description fetched once (lib/details.mjs) and never again
// (details_done). One kept only as undecided — no term in its title or the
// context the city search carried — is judged again on it; if it is not tech it is kept locked not tech.

let detailsFetched = 0, detailsFailed = 0;
if (!NO_DETAILS) {
  const want = records.filter(([, r]) => needsDetails(r, previousScript.get(r.feed_id)));
  if (want.length) log(`\nFetching ${want.length} new Luma description(s)`);
  for (const [e, r] of want) {
    const got = await fetchDetails(r).catch(() => null);
    if (!got) { detailsFailed++; continue; }   // retried next run
    detailsFetched++;
    r.details_done = true;
    if (got.description) r.description = got.description;
    if (e.judgedBy !== 'none' || !got.description) continue;
    const v = judge({ title: e.title, description: got.description, calendarDescription: e.calendarDescription, hosts: e.hosts },
      { lists: LISTS });
    if (v.by === 'none') continue;
    report.counts.undecided--;
    bump(report.counts, countKey(v));
    r.feed_relevance = v.reason;
    // Not tech on its description: kept, locked not tech (hidden), so the next
    // run finds it decided and never fetches it again (lib/details.mjs lockNotTech).
    if (!v.keep) {
      Object.assign(r, lockNotTech(r, v, TODAY));
      if (report.samples.dropped.length < 300) report.samples.dropped.push(`${e.title} [${e.feed}] — ${v.reason} (kept, locked not tech)`);
    }
  }
}
const runRecords = records.map(([, r]) => r);

/* ---- 7. hand-checked refresh, then merge into data/events.json ---------- */

// Every hand-checked event's page is visited (lib/handchecked.mjs). Its fixes —
// rollovers and JSON-LD date moves — go through the patch step's applyOps, so
// they are checked and logged like a curator's; needs_curator and page_seen are
// bookkeeping, written directly. --handchecked-limit=N visits the first N; 0 none.
// A feed's newer date (section 5) goes through the same applyOps call, after
// the refresh's ops: a rollover of the same record runs first, so the edition
// it rolls into last_date is kept.
let afterRefresh = previousEvents;
const refreshApplied = [];
const refreshLog = [];
const hc = { visited: 0, unchanged: 0, confirmed: 0, updated: 0, rolled_over: 0, updated_from_feed: 0, to_curator: 0, feed_leads: 0, unreadable: 0, refused: 0 };
{
  const handList = previousEvents.filter(isHandChecked).slice(0, HANDCHECKED_LIMIT);
  if (handList.length) log(`\nRefreshing ${handList.length} hand-checked event(s)`);
  const results = [];
  let cursor = 0;
  // landed: url -> where its fetch ended after redirects (a next edition's url must not redirect away from it).
  const readPage = async (url, landed) => {
    try {
      const res = await get(url, { trim: trimPage });
      if (landed && res.url) landed.set(url, res.url);
      return res.status >= 200 && res.status < 300 ? res.body : '';
    } catch { return ''; }   // an unusable URL reads as an unreadable page
  };
  const nextOn = RULES_ON.nextEditionUrl || RULES_ON.nextEditionUrlText;
  // The cities the events are in: a page date nearer another of them is that city's (lib/handchecked.mjs whereOf).
  const places = [...new Set(previousEvents.map((x) => x.city).filter(Boolean))];
  const worker = async () => {
    while (cursor < handList.length) {
      const e = handList[cursor++];
      const body = await readPage(e.url);
      // The rules cannot wait for a fetch, so next year's pages and the ticket pages are read here.
      const linked = new Map();
      const landed = new Map();
      const wanted = [...(nextOn ? nextEditionCandidates(e, TODAY) : []),
        ...(RULES_ON.ticketPage ? ticketCandidates(e, body, TODAY) : [])];
      for (const url of wanted) linked.set(url, await readPage(url, landed));
      results.push({ e, ...refreshOne(e, body, TODAY, RULES_ON,
        { fetchPage: (url) => linked.get(url), finalUrl: (url) => landed.get(url), places }) });
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  hc.visited = results.length;

  const file = `step1-refresh-${TODAY}`;
  const r = applyOps(previousEvents, [...results.map((x) => x.op).filter(Boolean), ...feedCopies.ops], { file, today: TODAY });
  refreshApplied.push(...r.applied);
  refreshLog.push(...appliedLines(r.applied, r.refused));
  // Keyed by the op itself: a refusal is matched to the event that produced it, not re-derived from a key.
  const refusedOps = new Map(r.refused.map((x) => [x.op, x.why]));
  const notes = new Map();
  for (const x of results) {
    const k = keyOf(x.e);
    if (x.op) {
      if (refusedOps.has(x.op)) { hc.refused++; notes.set(k, { needs_curator: `step 1 fix refused: ${refusedOps.get(x.op)}`, page_seen: x.page_seen }); continue; }
      if (/rollover/.test(x.op.reason)) hc.rolled_over++; else hc.updated++;
    } else if (x.needs_curator === 'page could not be read') hc.unreadable++;
    else if (x.needs_curator) hc.to_curator++;
    else if (x.page_seen) hc.confirmed++;
    else hc.unchanged++;
    if (x.needs_curator != null || x.page_seen != null) notes.set(k, { needs_curator: x.needs_curator, page_seen: x.page_seen });
  }
  for (const op of feedCopies.ops) {
    if (!refusedOps.has(op)) { hc.updated_from_feed++; continue; }
    hc.refused++;
    const k = keyOf(op.match);
    if (!notes.get(k)?.needs_curator) notes.set(k, { ...notes.get(k), needs_curator: `step 1 fix refused: ${refusedOps.get(op)}` });
  }
  afterRefresh = r.events.map((e) => {
    if (!isHandChecked(e)) return e;
    let n = notes.get(keyOf(e));
    // A feed's possible date is a lead for a curator. It does not replace a
    // flag already standing, this run's or one still waiting for a curator,
    // except an older lead of its own kind.
    const lead = feedCopies.flags.get(keyOf(e));
    const standing = n?.needs_curator != null ? n.needs_curator : e.needs_curator;
    if (lead && (!standing || standing.startsWith('a feed lists a possible new date'))) { n = { ...n, needs_curator: lead }; hc.feed_leads++; }
    if (!n) return e;
    return { ...e, ...(n.needs_curator != null ? { needs_curator: n.needs_curator } : {}), ...(n.page_seen != null ? { page_seen: n.page_seen } : {}) };
  });
  if (handList.length || feedCopies.ops.length || feedCopies.flags.size) {
    log(`  ${Object.entries(hc).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
    // A few of the feed's moves and leads, so a dry run shows what they would do.
    for (const op of feedCopies.ops.slice(0, 5)) log(`  from a feed: ${op.match.name} (${op.match.city}) -> ${op.set.next_date}${refusedOps.has(op) ? ` REFUSED: ${refusedOps.get(op)}` : ''} — ${op.reason}`);
    for (const [k, lead] of [...feedCopies.flags].slice(0, 5)) log(`  feed lead: ${k} — ${lead}`);
  }
}
report.handchecked = hc;

const dropIds = new Set(Object.entries(placeOverrides).filter(([, v]) => v?.drop).map(([k]) => k));
// A sure term in the title decides the event here (skipping the AI pass) and
// counts toward its organiser's tally, which can earn the mark (lib/merge.mjs).
const merged = mergeRun(afterRefresh, runRecords, { seenSources, today: TODAY, turnedAway, copies, dropIds, organisers });
const events = merged.events;
report.counts.decided_sure = merged.decidedSure.length;
report.marked = merged.marked;
// Every shown event this run let go, by reason: an event leaves only 60 days
// after it is held, as a copy of one still shown, or dropped by hand.
report.removedShown = {};
for (const x of merged.removedShown) (report.removedShown[x.why] ||= []).push(`${x.name} (${x.city})`);

/* ---- 8. protect, then write ---------------------------------------------- */

// Step 1 writes the file that holds the hand-checked events, so it refuses to
// save if any of them went missing or changed other than through a fix applied
// this run (needs_curator and page_seen are bookkeeping).
const protectionErrors = [...new Set([...merged.protectionErrors, ...checkHandChecked(previousEvents, events, refreshApplied)])];

const scriptOut = events.filter((e) => !isHandChecked(e));
const outIds = new Set(scriptOut.map((e) => e.feed_id));
const carried = scriptOut.length - runRecords.filter((r) => outIds.has(r.feed_id)).length;
report.unlocked = merged.unlocked;
report.details = { fetched: detailsFetched, failed: detailsFailed, skipped: NO_DETAILS };
report.totals = {
  candidates: candidates.length, passed_gate: gated.length, unique: unique.length,
  new_or_updated: runRecords.length, carried_forward: carried,
  written: scriptOut.length, hand_checked: events.length - scriptOut.length, events: events.length,
  undecided: scriptOut.filter((e) => !isDecided(e)).length, unlocked: merged.unlocked.length,
  organisers_followed: followedIds.size,
  http: stats,
};

log(`\nGate:   ${candidates.length} candidates -> ${gated.length} in scope`);
log(`Tech check: ${Object.entries(report.counts).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
for (const [k, v] of Object.entries(report.dropped).sort((a, b) => b[1] - a[1])) log(`          dropped ${String(v).padStart(5)}  ${k}`);
if (report.unplaced.length) log(`          ${report.unplaced.length} in-person event(s) in a US/Canadian time zone could not be placed: listed under "unplaced" in data/feeds/last-run.json (place one with data/feeds/place-overrides.json)`);
log(`Output: ${events.length} events — ${scriptOut.length} script-collected (${runRecords.length} from this run, ${carried} carried forward;` +
  ` ${report.totals.undecided} undecided, ${merged.unlocked.length} unlocked by a title change), ${events.length - scriptOut.length} hand-checked`);
log(`Shown events let go: ${Object.entries(report.removedShown).map(([k, v]) => `${k} ${v.length}`).join(' · ') || 'none'}`);
if (!NO_DETAILS) log(`Descriptions: ${detailsFetched} fetched, ${detailsFailed} failed (retried next run)`);
log(`Decided on a sure title term: ${merged.decidedSure.length} (skip the AI pass); organisers marked tech by the tally: ${merged.marked.length}` +
  `${merged.marked.length ? ` — followed from the next run: ${merged.marked.slice(0, 25).join(', ')}` : ''}`);
if (report.newOrganisers.length) {
  log(`\nOrganisers marked tech by a sources-*.json proposal (${report.newOrganisers.length}) — followed from the next run:`);
  report.newOrganisers.slice(0, 25).forEach((s) => log(`  + ${s}`));
  if (report.newOrganisers.length > 25) log(`  ... and ${report.newOrganisers.length - 25} more`);
}
log(`\nHTTP: ${stats.requests} requests, ${stats.cached} from cache, ${stats.failed} failed, ${stats.throttled} throttled and retried`);
// Named here too: a dry run does not write last-run.json.
if (report.failedSources.length) {
  log(`Failed sources: ${report.failedSources.length} (all in data/feeds/last-run.json after a real run)`);
  report.failedSources.slice(0, 25).forEach((s) => log(`  ! ${s}`));
}
if (report.warnings.length) {
  log(`\nWarnings (${report.warnings.length}):`);
  report.warnings.slice(0, 25).forEach((w) => log(`  ! ${w}`));
}

// Judged against earlier runs, and remembered for later ones. A --city run
// reads part of the map, so it is neither judged nor recorded.
const history = existsSync(HISTORY) ? JSON.parse(readFileSync(HISTORY, 'utf8')) : [];
const entry = runEntry(report);
report.health = onlyCities.size ? [] : health(history, entry);
if (report.health.length) {
  log(`\nHealth (${report.health.length}) — read before publishing:`);
  report.health.forEach((w) => log(`  ! ${w}`));
}

if (protectionErrors.length) {
  console.error(`\nREFUSED TO SAVE: ${protectionErrors.length} hand-checked event(s) changed without a logged fix:`);
  protectionErrors.slice(0, 50).forEach((x) => console.error(`  ! ${x}`));
  console.error('Nothing was written.');
  process.exit(1);
}
if (DRY) { log('\n--dry-run: nothing written.'); process.exit(0); }
// Both files are checked before either is written, so a refusal leaves both as they were.
try {
  assertUnchanged(EVENTS_PATH, eventsStamp);
  assertUnchanged(ORGANISERS_PATH, organisersStamp);
  writeEvents(events, EVENTS_PATH, { stamp: eventsStamp });
  appendApplied(join(ROOT, 'data', 'review', 'APPLIED.md'), refreshLog, TODAY);
  writeOrganisers(merged.organisers, ORGANISERS_PATH, { sources_read: [...sourcesRead].sort() }, { stamp: organisersStamp });
} catch (err) {
  if (err.code !== 'FILE_CHANGED') throw err;
  console.error(`\n${err.message}`);
  process.exit(3);
}
writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');
if (!onlyCities.size) writeFileSync(HISTORY, JSON.stringify([...history, entry].slice(-120), null, 1) + '\n', 'utf8');
log(`\nWrote data/events.json, data/feeds/organisers.json, data/feeds/last-run.json${onlyCities.size ? '' : ', data/feeds/run-history.json'}`);
