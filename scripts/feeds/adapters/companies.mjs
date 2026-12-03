/**
 * Big tech companies' own event listings, read where the company publishes
 * them in one machine-readable piece (research: docs/research/big-tech-company-events.md).
 * Most companies' events reach us through Luma calendars, Meetup groups and
 * Bevy sites we already follow; these three have a listing of their own:
 *
 *   awsbuilder  AWS Builder Center: Builder Loft SF, the Skills Center, watch
 *               parties. GET api.builder.aws.com/sms/entities?eventCategory=EVENT,
 *               20 a page, paged by nextToken, upcoming only, furthest first.
 *               The page builder.aws.com/connect/events reads the same API.
 *   databricks  databricks.com/events, whose Gatsby page data carries the whole
 *               calendar (about a year back and everything announced): World
 *               Tour stops, DevConnect, user groups. One 3 MB request.
 *   microsoft   microsoft.com/en-us/events, through the endpoint its own cards
 *               call: POST /msonecloudapi/events/cards, filtered to in person in
 *               North America. Also lists third-party shows Microsoft attends
 *               (Gartner, NRF, NVIDIA GTC), whose own data there is wrong (a
 *               "FabCon Atlanta" placed in San Francisco): only events on a
 *               microsoft.com page are kept.
 *
 * Each company is its own source: it vouches for its own events (feed_via),
 * has its own count in Health, and a failed read throws, so its events are
 * carried forward rather than taken down. robots.txt allows each path read.
 */
import { getJSON, postJSON } from '../lib/http.mjs';
import { fromParts, fromText, knownCity, localDate } from '../lib/geo.mjs';
import { today } from '../../lib/today.mjs';

const CAP = 600;
const text = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/[*_#>`]+/g, ' ').replace(/\s+/g, ' ').trim();
const cap = (s) => (s.length <= CAP ? s : `${s.slice(0, CAP - 1).replace(/\s+\S*$/, '')}…`);
const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };

/* ---- AWS Builder Center ------------------------------------------------- */

const AWS_PAGES = 15;   // 5 pages reached today on 2026-12-02 (82 events worldwide)

/** One Builder Center event -> a feed event, or null if not a public in-person event. */
export function awsBuilderEvent(x) {
  if (!x || x.privacy !== 'PUBLIC' || x.status !== 'PUBLISHED') return null;
  if (x.eventType !== 'IN_PERSON' && x.eventType !== 'HYBRID') return null;
  const a = x.location?.addressDetails || {};
  const place = fromParts({ city: a.city, region: a.state, country: a.country }) || null;
  if (!place) return null;   // abroad, or no address: nothing to place
  // The venue's own zone first: one SF Loft event is labelled America/New_York.
  const tz = place.tz || x.timezone;
  const start = localDate(x.startTime, tz);
  const end = x.endTime ? localDate(x.endTime, tz) : '';
  return {
    feed: 'awsbuilder', feed_id: `awsbuilder:${x.eventId}`,
    title: String(x.title || '').trim(), description: cap(text(x.description)),
    organiser: { id: 'aws-builder-center', name: 'AWS Builder Center', website: 'https://builder.aws.com/connect/events' },
    url: `https://builder.aws.com/connect/event/${x.eventId}`,
    start_date: start, end_date: end && end !== start ? end : '',
    place, venue: x.isLoftEvent ? 'AWS Builder Loft' : '', online: false, cost: 'varies', tz: tz || '',
  };
}

export async function awsBuilder() {
  const out = [];
  let token = '';
  for (let page = 0; page < AWS_PAGES; page++) {
    const url = 'https://api.builder.aws.com/sms/entities?eventCategory=EVENT' + (token ? `&nextToken=${encodeURIComponent(token)}` : '');
    const { ok, status, data } = await getJSON(url);
    if (!ok || !data) throw new Error(`AWS Builder Center page ${page + 1} unreadable (${status})`);
    for (const x of data.entityInfoWithMetadataList || []) {
      const e = awsBuilderEvent(x);
      if (e) out.push(e);
    }
    token = data.nextToken || '';
    if (!token) return out;
  }
  // The listing runs furthest-first, so a cut-off read is missing the soonest events.
  throw new Error(`AWS Builder Center: more than ${AWS_PAGES} pages; raise AWS_PAGES`);
}

/* ---- Databricks --------------------------------------------------------- */

// Of the hub's types: Workshop and Webinar are webinar landing pages, Virtual
// Event is online, Training and Certification is a course catalogue.
const DBX_TYPES = new Set(['In-Person Event', 'DevConnect', 'User Group Meetup', 'Industry Event']);

/** "Chicago, IL", "Washington, D.C.", a bare "Toronto": the place, or null. */
function dbxPlace(city) {
  const c = String(city || '').replace(/\bD\.\s?C\.?/i, 'DC').trim();
  if (!c) return null;
  const full = fromText(c);
  if (full) return full;
  const us = knownCity(c, 'United States'), ca = knownCity(c, 'Canada');
  return us && ca ? null : (us || ca);   // a bare name in both countries is not guessed
}

/** One Databricks hub event -> a feed event, or null. Upcoming or not: the gate drops the past. */
export function databricksEvent(x) {
  if (!x || !DBX_TYPES.has(x.fieldEventType?.entity?.name)) return null;
  if (/^databricks at\b/i.test(String(x.title || '').trim())) return null;   // a booth at someone else's show
  if (!(x.fieldEventRegions || []).some((r) => /north america/i.test(r?.entity?.name || ''))) return null;
  // Times are placeholders ("14:49:12 UTC" on events of every kind); the date as written is the one meant.
  const day = (s) => String(s || '').match(/^(\d{4}-\d{2}-\d{2})/)?.[1] || '';
  const start = day(x.fieldDateTimeTimezone?.startDate);
  const end = day(x.fieldDateTimeTimezone?.endDate);
  if (!start || Number(start.slice(0, 4)) < Number(today().slice(0, 4)) - 1) return null;   // "0026-12-02"
  const path = x.entityUrl?.path || '';
  return {
    feed: 'databricks', feed_id: `databricks:${x.nid || path}`,
    title: String(x.title || '').trim(), description: cap(text(x.body?.value)),
    organiser: { id: 'databricks', name: 'Databricks', website: 'https://www.databricks.com/events' },
    url: path ? `https://www.databricks.com${path}` : (x.fieldEventUrl?.uri || ''),
    start_date: start, end_date: end && end !== start ? end : '',
    place: dbxPlace(x.fieldCity), venue: '', online: false, cost: 'varies',
  };
}

export async function databricks() {
  const { ok, status, data } = await getJSON('https://www.databricks.com/en-website-assets/page-data/events/page-data.json');
  const list = data?.result?.pageContext?.globalContext?.eventsData?.eventsEN;
  if (!ok || !Array.isArray(list)) throw new Error(`Databricks events page data unreadable (${status})`);
  const now = today();
  return list.map(databricksEvent).filter((e) => e && (e.end_date || e.start_date) >= now);
}

/* ---- Microsoft ---------------------------------------------------------- */

const MS_URL = 'https://www.microsoft.com/msonecloudapi/events/cards';
const MS_PAGES = 10;

/** One microsoft.com events card -> a feed event, or null. */
export function microsoftEvent(card) {
  const x = card?.content || card;
  if (!x?.id || !/in.?person/i.test(x.format || x.formatEnglishName || '')) return null;
  const href = x.action?.href || '';
  if (!/(^|\.)microsoft\.com$/.test(hostOf(href))) return null;   // a show Microsoft only attends
  const l = x.location || {};
  const place = fromParts({ city: l.city, region: l.state, country: l.country }) || null;
  // Dates are instants (GTC's end, 2027-03-19T00:00Z, is 5pm Pacific on the 18th): read in the venue's zone.
  const day = (s) => (s ? localDate(s, place?.tz) : '');
  const start = day(x.eventDates?.startDate);
  const end = day(x.eventDates?.endDate);
  return {
    feed: 'microsoft', feed_id: `microsoft:${x.id}`,
    title: String(x.title || x.name || '').trim(), description: cap(text(x.description)),
    organiser: { id: 'microsoft-events', name: 'Microsoft', website: 'https://www.microsoft.com/en-us/events' },
    url: href, start_date: start, end_date: end && end !== start ? end : '',
    place, venue: '', online: false, cost: 'varies',
  };
}

export async function microsoft() {
  const out = [];
  let seen = 0;
  for (let page = 0; page < MS_PAGES; page++) {
    const body = { locale: 'en-us', top: '100', skip: String(page * 100), filters: 'format:in-person,region:north-america', scenario: 'Events' };
    const { ok, status, data } = await postJSON(MS_URL, body);
    if (!ok || !Array.isArray(data?.cards)) throw new Error(`Microsoft events page ${page + 1} unreadable (${status})`);
    seen += data.cards.length;
    for (const c of data.cards) {
      const e = microsoftEvent(c);
      if (e) out.push(e);
    }
    if (!data.hasMorePages) {
      // A listing cut short would read as complete and take the rest down: check it against its own total.
      if (Number.isFinite(data.totalCount) && seen < data.totalCount) throw new Error(`Microsoft events: read ${seen} of ${data.totalCount}`);
      return out;
    }
  }
  throw new Error(`Microsoft events: more than ${MS_PAGES} pages`);
}
