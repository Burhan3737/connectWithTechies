/**
 * Luma discovery: a city's upcoming in-person events, and the organiser
 * calendars behind them.
 *
 * Reads the listing Luma's map view uses: every public event around a point,
 * paged. (The city listing it replaced is only Luma's featured picks — 23 events
 * for Toronto where the map holds 378 — so most events never reached us.) It is
 * undocumented — Luma's official API only lists calendars you manage — so it
 * is read gently: one request at a time, paused, cached. Once an organiser is found, its calendar is re-read
 * through the endpoint Luma's own calendar pages call, which gives each event's
 * city, region and time zone. Luma's iCal subscription does not: it withholds
 * the address until you register, so a calendar that runs events in Dublin,
 * Taipei and San Francisco looks the same in iCal for all three.
 *
 * A city search misses events: those in cities we do not search, and some in
 * cities we do. So Luma's own tech, ai and crypto categories are also read,
 * across the whole of the US and Canada (sweepCategories).
 */
import { getJSON } from '../lib/http.mjs';
import { fromParts, fromText, knownCities, localDate, sameOffset, zoneCountry } from '../lib/geo.mjs';

// A ceiling, not a target: a city's listing ends when Luma says it has no more.
const PAGES = Number(process.env.LUMA_PAGES || 60);
const CALENDAR_PAGES = Number(process.env.LUMA_CALENDAR_PAGES || 4);

// Words that are city names in the hand-checked data but stand in titles for
// something else as often: a university (Columbia), a person (Jackson, Lincoln),
// a street (Wall), a plain word (Union, Liberty, Mission). Never read as a place.
const NOT_A_PLACE = new Set(['columbia', 'union', 'wall', 'logan', 'sandy', 'troy', 'aurora', 'independence', 'liberty',
  'commerce', 'normal', 'temple', 'mission', 'eureka', 'paradise', 'hope', 'jackson', 'lincoln']);

/**
 * The city named in a title, for an event whose address Luma hides until you
 * register (geo_address_info is just {mode: 'obfuscated'}). Organisers put the
 * city at one end: "Claude SMB Workshop with X - Austin", "Chicago | Build Day",
 * "Workshop with Y: Los Angeles". Luma sets an event's zone from its venue, so:
 *  - the zone must be a US or Canadian one, and the place must be in that zone's
 *    country (a Toronto-zone "Cambridge | …" is never Massachusetts; a
 *    Mexico City-zone "Durango | …" is never Colorado);
 *  - the place must keep the event's own clock at its start ("Toronto | …" in
 *    Pacific time is refused);
 *  - a name is placed only as a "City, ST" address or as a city the hand-checked
 *    events list, and only when exactly one such city fits (Portland in Pacific
 *    time is Oregon; two same-clock Springfields would be refused).
 * null when nothing fits: never a guess.
 */
export function titlePlace(title, tz, instant) {
  const t = String(title || '');
  const country = zoneCountry(tz);
  if (!country) return null;
  const at = (sep) => t.lastIndexOf(sep);
  const cands = [];
  if (at(' - ') > 0) cands.push(t.slice(at(' - ') + 3));
  if (t.indexOf(' | ') > 0) cands.push(t.slice(0, t.indexOf(' | ')), t.slice(at(' | ') + 3));
  if (at(': ') > 0) cands.push(t.slice(at(': ') + 2));
  for (const raw of cands) {
    const c = raw.trim().replace(/[.!]+$/, '');
    // A city name, not a phrase: short, no digits, none of the marks titles join things with.
    if (!c || c.length > 40 || /[\d/+&@#()]/.test(c)) continue;
    if (NOT_A_PLACE.has(c.toLowerCase())) continue;
    const full = fromText(c);
    const options = (full ? [full] : knownCities(c, country))
      .filter((p) => p.country === country && sameOffset(p.tz, tz, instant));
    const distinct = new Set(options.map((p) => `${p.city}|${p.region}`));
    if (distinct.size === 1) return options[0];
  }
  return null;
}

/**
 * A Luma entry as a feed event; place is null when no US/Canada city is known.
 * `searchCity` is the city whose search returned the entry, if a city search did.
 */
export function toEvent(x, cal, { searchCity } = {}) {
  const ev = x.event || {};
  const g = ev.geo_address_info || {};
  const hidden = !g.city && ev.location_type === 'offline';
  let place = fromParts({ city: g.city, region: g.region, country: g.country })
    // A hidden address names no city at all; the title often does.
    || (hidden ? titlePlace(ev.name, ev.timezone, ev.start_at) : null);
  // Failing that, the search itself says roughly where: it covers a radius round
  // its city, so an event on that city's clock is very likely in its metro. The
  // radius crosses the border (Detroit's reaches Windsor) and the clock does not
  // tell countries apart, so the event's zone must be in the city's country.
  // Accepted limits: where several searches return one event, the runner keeps
  // the first city in cities.json, not the nearest; and a followed calendar's
  // copy, read with no city, is still listed under "unplaced" in last-run.json.
  let placedBy = '';
  const searched = !place && hidden && searchCity ? fromParts(searchCity) : null;
  if (searched && zoneCountry(ev.timezone) === searched.country && sameOffset(searched.tz, ev.timezone, ev.start_at)) {
    place = searched;
    placedBy = 'search city';
  }
  const tz = ev.timezone || place?.tz;
  return {
    feed: 'luma',
    // Some listings only point elsewhere (Partiful): no event id, and a full URL
    // in place of a slug. Fall back to that URL so two such events never share
    // an id and one never silently replaces the other.
    feed_id: `luma:${ev.api_id || x.api_id || ev.url || ev.name}`,
    title: ev.name,
    description: '',
    organiser: { id: cal.api_id, name: cal.name, description: cal.description_short, website: cal.website },
    url: !ev.url ? '' : /^https?:\/\//i.test(ev.url) ? ev.url : `https://luma.com/${ev.url}`,
    start_date: localDate(ev.start_at, tz),
    end_date: ev.end_at ? localDate(ev.end_at, tz) : '',
    place,
    ...(placedBy ? { placedBy } : {}),
    venue: g.address || '',
    // Luma names the video service for a call: 'zoom' and 'meet' are online too.
    online: /^(online|zoom|meet|google_meet|microsoft_teams|teams)$/.test(ev.location_type || ''),
    tz: ev.timezone || '',
    cost: x.ticket_info?.is_free ? 'free' : (x.ticket_info ? 'paid' : 'varies'),
    // Context for the tech check, which the city search carries with every event
    // and a calendar read does not: the hosts and featured guests by name, the
    // host calendar's short description and the number going.
    hosts: [...new Set([...(x.hosts || []), ...(x.featured_guests || [])].map((h) => String(h?.name || '').trim()).filter(Boolean))],
    calendarDescription: String(x.calendar?.description_short || '').trim(),
    guestCount: Number.isFinite(x.guest_count) ? x.guest_count : null,
  };
}

/**
 * One listing of Luma's, read page by page: around a point, or a category
 * within a map area. `query` is its URL parameters.
 *   -> { entries, complete, pages, stopped }  pages: how many were read;
 *      stopped: why it ended early, '' when complete
 */
async function readListing(query, read) {
  const entries = [];
  let cursor = '';
  for (let page = 0; page < PAGES; page++) {
    const url = `https://api.lu.ma/discover/get-paginated-events?${query}&pagination_limit=50` +
      (cursor ? `&pagination_cursor=${encodeURIComponent(cursor)}` : '');
    const res = await read(url);
    if (!res.ok || !res.data) return { entries, complete: false, pages: page, stopped: res.status === 200 ? 'unreadable answer' : `HTTP ${res.status}` };
    entries.push(...(res.data.entries || []).filter((x) => x.event?.location_type !== 'online'));
    // complete: the listing was read to its end, so an event missing from it
    // has been taken down. A listing cut short by the page ceiling proves nothing.
    if (!res.data.has_more || !res.data.next_cursor) return { entries, complete: true, pages: page + 1, stopped: '' };
    cursor = res.data.next_cursor;
  }
  return { entries, complete: false, pages: PAGES, stopped: 'page ceiling' };
}

export async function discover(city, read = getJSON) {
  if (city.lat == null || city.lng == null) return { events: [], organisers: [] };
  const events = [];
  const organisers = new Map();
  const { entries, complete, pages, stopped } = await readListing(`latitude=${city.lat}&longitude=${city.lng}`, read);
  if (!pages) throw new Error(stopped);
  for (const x of entries) {
    const cal = x.calendar || {};
    const e = toEvent(x, cal, { searchCity: city });
    events.push(e);
    // Discovery learns a calendar's home from addresses and titles, not from which
    // search found it. This covers discovery only: the tech pass (tech-pass/lib.mjs)
    // may still home a calendar from a search-placed event.
    const place = e.placedBy ? null : e.place;

    // Personal calendars are one person's events, not an organiser worth following.
    if (cal.api_id && !cal.is_personal && !organisers.has(cal.api_id)) {
      organisers.set(cal.api_id, {
        id: `luma-cal:${cal.api_id}`,
        kind: 'luma-calendar',
        platform: 'luma',
        url: `https://api.lu.ma/ics/get?entity=calendar&id=${cal.api_id}`,
        name: cal.name || '',
        description: cal.description_short || '',
        website: cal.website || '',
        home: place ? { city: place.city, region: place.region, country: place.country } : null,
        page: cal.slug ? `https://luma.com/${cal.slug}` : '',
      });
    }
  }
  return { events, organisers: [...organisers.values()], complete };
}

/** The Luma categories worth reading; the others are arts, fitness, food and the like. */
export const CATEGORIES = ['tech', 'ai', 'crypto'];

/**
 * The US and Canada in four map areas. One area over all of it drops its far
 * corners (Miami, measured 2026-12-26: 39 of 891 tech events). These four lose
 * nothing: halves, quarters and single metro areas all returned the same events.
 */
export const AREAS = [
  { north: 72, south: 40, east: -100, west: -170 },
  { north: 40, south: 18, east: -100, west: -170 },
  { north: 72, south: 40, east: -52, west: -100 },
  { north: 40, south: 18, east: -52, west: -100 },
];

/**
 * Every in-person event Luma files under CATEGORIES in AREAS, each once: Luma's
 * answers spill over an area's edges, and an event can be in two categories.
 * `have` holds the feed_ids already read this run, which are skipped, so an
 * event the city search found keeps that copy. An area that fails is reported
 * and costs only its own events. A category is Luma's label, not a vetting:
 * these events go through the tech check like any city search's.
 *   -> { events, counts: { <category>: { read, added } }, failures: string[] }
 */
export async function sweepCategories(have, read = getJSON) {
  const seen = new Set(have);
  const events = [];
  const counts = {};
  const failures = [];
  for (const slug of CATEGORIES) {
    const found = new Set();
    const failedBefore = failures.length;
    let added = 0;
    for (const a of AREAS) {
      const { entries, complete, stopped } = await readListing(
        `slug=${slug}&north=${a.north}&south=${a.south}&east=${a.east}&west=${a.west}`, read);
      if (!complete) {
        failures.push(`luma:category ${slug}, area ${a.south}..${a.north}N ${a.west}..${a.east}E: ${stopped} after ${entries.length} event(s)`);
      }
      for (const x of entries) {
        const e = toEvent(x, x.calendar || {});
        found.add(e.feed_id);
        if (seen.has(e.feed_id)) continue;
        seen.add(e.feed_id);
        events.push(e);
        added++;
      }
    }
    // Never true of a live category: Luma has probably renamed it, and its count
    // is too small a part of Luma's for the health check to notice.
    if (!found.size && failures.length === failedBefore) {
      failures.push(`luma:category ${slug}: returned no events in any area; has Luma renamed it?`);
    }
    counts[slug] = { read: found.size, added };
  }
  return { events, counts, failures };
}

/**
 * Maintenance: a registered Luma calendar's upcoming events, with places.
 * Returns the same shape as the iCal reader, so the runner treats both alike.
 */
export async function readCalendar(source) {
  const id = source.id.replace(/^luma-cal:/, '');
  const cal = { api_id: id, name: source.name, description_short: source.description, website: source.website };
  const events = [];
  let cursor = '';
  // Complete unless a later page failed or the page cap cut the calendar short;
  // the runner only takes events down after a complete read.
  let partial = false;
  for (let page = 0; page < CALENDAR_PAGES; page++) {
    const url = 'https://api.lu.ma/calendar/get-items?calendar_api_id=' + encodeURIComponent(id) +
      '&pagination_limit=50&period=future' + (cursor ? `&pagination_cursor=${encodeURIComponent(cursor)}` : '');
    const { ok, status, data } = await getJSON(url);
    if (!ok || !data) {
      // The first page failing means the calendar was not read at all.
      if (page === 0) return { events: [], ok: false, status };
      partial = true;
      break;
    }
    for (const x of data.entries || []) events.push(toEvent(x, cal));
    if (!data.has_more || !data.next_cursor) break;
    cursor = data.next_cursor;
    if (page === CALENDAR_PAGES - 1) partial = true;
  }
  return { events, ok: true, status: 200, partial };
}
