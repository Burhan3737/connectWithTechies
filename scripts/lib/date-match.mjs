/**
 * Reading a known date off an organiser's page: the judgement behind
 * step 1's hand-checked refresh (scripts/feeds/lib/handchecked.mjs), kept free of network
 * and files so it can be tested.
 *
 *   confirmed   the stored date is still on the page
 *   moved       the page's JSON-LD publishes a different date for an event
 *   ambiguous   the page loads but says nothing we can read
 *   unreadable  captcha, 403, empty
 */

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * Every way a site might print a date we already know.
 *
 * The point is recall, not precision: we already know the date, so a generous
 * set of renderings costs nothing and a missed rendering costs a false alarm.
 * Zero-padded days with a month name ("Jun 03 2027") were missing, so the
 * Techstars timeline never confirmed and fell through to a wrong JSON-LD move
 * (2026-11-12). The decoy test in judgePage covers the extra forms too.
 */
export function renderings(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const M = MONTHS[m - 1], Mon = M.slice(0, 3);
  const dd = String(d).padStart(2, '0'), mm = String(m).padStart(2, '0');
  const out = [
    iso,
    `${M} ${d}, ${y}`, `${M} ${d} ${y}`, `${M} ${d}`,
    `${Mon} ${d}, ${y}`, `${Mon} ${d} ${y}`, `${Mon}. ${d}, ${y}`, `${Mon} ${d}`,
    `${M} ${dd}, ${y}`, `${M} ${dd} ${y}`, `${Mon} ${dd}, ${y}`, `${Mon} ${dd} ${y}`,
    `${d} ${M} ${y}`, `${d} ${Mon} ${y}`, `${dd} ${M} ${y}`, `${dd} ${Mon} ${y}`,
    `${m}/${d}/${y}`, `${mm}/${dd}/${y}`, `${mm}/${dd}`,
    `${y}/${mm}/${dd}`, `${dd}.${mm}.${y}`,
  ];
  return [...new Set(out.map((s) => s.toLowerCase()))];
}

/** Readable text only, lower-cased: scripts, styles and tags become spaces. */
export const stripHtml = (h) => h
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&#8211;|&ndash;|&mdash;|&#8212;/g, '-')
  .replace(/\s+/g, ' ')
  .toLowerCase();

const MONTH_WORD = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?';
const DAY = '(\\d{1,2})(?:st|nd|rd|th)?';
const THROUGH = '\\s*(-|\u2013|\u2014|&|\\bto\\b|\\band\\b)\\s*';   // captured: "&" and "and" are no range
const YEAR = '(?:,\\s*|\\s+)(20\\d\\d)\\b';
/** "April 21st, 2027", "June 10 - 11, 2027", "June 30 - July 2, 2027", "May 4 and June 9, 2027" */
const MONTH_FIRST = new RegExp(`\\b${MONTH_WORD}\\s*${DAY}(?:${THROUGH}(?:${MONTH_WORD}\\s*)?${DAY})?${YEAR}`, 'dg');
/** "21 April 2027", "10-11 June 2027" */
const DAY_FIRST = new RegExp(`\\b${DAY}(?:${THROUGH}${DAY})?\\s+${MONTH_WORD}${YEAR}`, 'dg');
const ISO = /\b(20\d\d)-(\d\d)-(\d\d)(?!\d)/g;
/**
 * Words just before a date that make it a deadline or a sales date, not the day
 * of the event; or an article's dateline ("posted on", "updated"), or the page
 * header's "today".
 */
const DEADLINE = new RegExp('(early[- ]bird|deadline|submissions?|applications?|registration|\\bcfp\\b'
  + '|\\bcall for (?:papers|proposals|speakers|talks|sessions|submissions|abstracts|participation)\\b'
  + '|\\b(?:ends?|closes?|closing|opens|due|until|before|through|thru)\\b|\\b(?:register|apply|submit|rsvp) by\\b'
  + '|\\b(?:posted|published|updated)\\b)[^.!?|]{0,25}$'
  + '|\\btoday(?: is)?\\s*[:,-]?\\s*(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\\.?,?\\s*)?$');
/** The same just after it: "Feb 28, 2027 CFP closes", "January 9, 2027 registration closes". */
const DEADLINE_AFTER = /^[^.!?|]{0,25}?(early[- ]bird|deadline|registration|\bcfp\b|\bcall for\b|\b(?:closes?|closing)\b|\bsubmissions?\b|\bapplications? (?:are )?(?:due|close))/;

const monthOf = (word) => MONTHS.findIndex((m) => m.toLowerCase().startsWith(word.slice(0, 3))) + 1;

/** "YYYY-MM-DD", or '' for a day the calendar does not have. */
function isoOf(y, m, d) {
  const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const t = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(s) ? s : '';
}

/**
 * The last page read, kept so that asking about each of its dates in turn does
 * not strip the page, or search it for the name, again each time.
 */
let lastPage = { body: null, text: '', names: new Map() };
function readPage(body) {
  if (body !== lastPage.body) lastPage = { body, text: stripHtml(String(body || '')), names: new Map() };
  return lastPage;
}

/**
 * The dates, today or later, that a page's readable text prints with their
 * year, in the order they appear. A date without a year is left alone: it may
 * be last year's. `at` is where the date starts in stripHtml(body).
 *
 *   textDates(body, today) -> [{ start, end, at }]
 */
export function textDates(body, today) {
  const { text } = readPage(body);
  const found = [];
  // `cue` is where a deadline word would stand before: for joined dates, before the first.
  const add = (at, to, start, end, cue = at) => {
    if (start) found.push({ start, end: end && end >= start ? end : start, at, to, cue });
  };
  // One match of MONTH_FIRST or DAY_FIRST: a day or two, and the one year printed.
  const read = (m, month, day, sep, endMonth, endDay, year, secondAt) => {
    const to = m.index + m[0].length;
    // "Dec 30 - Jan 2, 2027": the year printed is the second date's.
    const firstYear = endDay && monthOf(endMonth) < monthOf(month) ? year - 1 : year;
    const first = isoOf(firstYear, monthOf(month), day);
    const second = endDay ? isoOf(year, monthOf(endMonth), endDay) : '';
    if (sep !== '&' && sep !== 'and') { add(m.index, to, first, second); return; }
    add(m.index, secondAt, first, '');
    add(secondAt, to, second, '', m.index);
  };
  for (const m of text.matchAll(MONTH_FIRST)) {
    const [, month, day, sep, endMonth, endDay, year] = m;
    read(m, month, day, sep, endMonth || month, endDay, year, (m.indices[4] || m.indices[5])?.[0]);
  }
  for (const m of text.matchAll(DAY_FIRST)) {
    const [, day, sep, endDay, month, year] = m;
    read(m, month, day, sep, month, endDay, year, m.indices[3]?.[0]);
  }
  for (const m of text.matchAll(ISO)) add(m.index, m.index + m[0].length, isoOf(m[1], Number(m[2]), Number(m[3])), '');
  found.sort((a, b) => a.at - b.at);

  // "Sept. 13, 2027 - Sept. 15, 2027" is one event, printed as two dates.
  const merged = [];
  for (const d of found) {
    const prev = merged.at(-1);
    if (prev && d.start >= prev.start && /^\s*(-|\u2013|\u2014|to)\s*$/.test(text.slice(prev.to, d.at))) {
      prev.end = d.end;
      prev.to = d.to;
    } else merged.push(d);
  }
  return merged.filter((d) => d.start >= today && !DEADLINE.test(text.slice(Math.max(0, d.cue - 60), d.cue))
    && !DEADLINE_AFTER.test(text.slice(d.to, d.to + 60)))
    .map(({ start, end, at }) => ({ start, end, at }));
}

/** "Tentative", "TBA", "to be announced" or "to be confirmed" within `window` characters of position `at`. */
const TENTATIVE = /\b(tentative(ly)?|tba|tbc|to be (announced|confirmed))\b/;
export function tentativeAt(body, at, window = 100) {
  const { text } = readPage(body);
  return TENTATIVE.test(text.slice(Math.max(0, at - window), at + window));
}

/**
 * Places, to tell one city's date from another's on a page listing several.
 * The cities the events are in come from the caller (placeFinder(names)); these
 * are added so a regional or foreign edition is seen as one.
 */
export const WORLD_PLACES = ['Europe', 'EMEA', 'APAC', 'Asia', 'Asia Pacific', 'LATAM', 'Latin America', 'Africa', 'Middle East',
  'India', 'United Kingdom', 'Australia', 'Japan', 'Germany', 'France', 'Netherlands', 'Spain', 'Italy', 'Brazil', 'Mexico',
  'London', 'Paris', 'Berlin', 'Amsterdam', 'Munich', 'Dublin', 'Madrid', 'Barcelona', 'Lisbon', 'Stockholm', 'Copenhagen',
  'Oslo', 'Helsinki', 'Zurich', 'Geneva', 'Vienna', 'Prague', 'Warsaw', 'Milan', 'Rome', 'Brussels', 'Tel Aviv', 'Dubai',
  'Bangalore', 'Bengaluru', 'Pune', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Singapore', 'Tokyo', 'Seoul', 'Beijing',
  'Shanghai', 'Hong Kong', 'Sydney', 'Melbourne', 'Auckland', 'Sao Paulo', 'Mexico City', 'Buenos Aires', 'Bogota',
  'Cape Town', 'Lagos', 'Nairobi'];
// City names that are also everyday words: a page using the word is not naming the place.
const NOT_PLACES = new Set(['union', 'wall', 'normal', 'mobile', 'reading', 'orange', 'commerce', 'independence', 'surprise',
  'opportunity', 'liberty', 'paradise', 'online', 'virtual', 'multiple cities', 'remote', 'various']);
// A few short names a page uses for a city.
const ALIASES = { 'new york': ['nyc', 'new york city'], 'san francisco': ['sf'], washington: ['dc', 'd c', 'washington dc'], 'las vegas': ['vegas'] };

/** Accents off, keeping every position: a fold that would change the length is not used. */
const fold = (s) => {
  const plain = s.normalize('NFD').replace(/\p{M}/gu, '');
  return plain.length === s.length ? plain : s;
};
const keyOf = (s) => (fold(String(s || '').toLowerCase()).match(/[\p{L}\p{N}]+/gu) || []).join(' ');
const wordsPattern = (key) => key.split(' ').join('[^\\p{L}\\p{N}]{0,4}');
const wordsRe = (keys) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${keys.map(wordsPattern).join('|')})(?![\\p{L}\\p{N}])`, 'gu');

/** names -> { re, keys }: every place, longest first, as whole words. */
export function placeFinder(names = []) {
  const keys = new Set([...names, ...WORLD_PLACES].map(keyOf).filter((k) => k.length >= 4 && !NOT_PLACES.has(k)));
  return { keys, re: wordsRe([...keys].sort((a, b) => b.length - a.length)) };
}
const WORLD = placeFinder();

/** The ways a page may print the record's city: "View Royal (Victoria)" is two, "St. Louis" is also "Saint Louis". */
function cityKeys(city) {
  const keys = new Set();
  for (const part of String(city || '').split(/[/(),]/)) {
    const k = keyOf(part);
    if (k.length < 2 || NOT_PLACES.has(k)) continue;
    keys.add(k);
    if (/^st /.test(k)) keys.add(k.replace(/^st /, 'saint '));
    if (/^saint /.test(k)) keys.add(k.replace(/^saint /, 'st '));
    for (const a of ALIASES[k] || []) keys.add(a);
  }
  return [...keys];
}

/** Whether a short text (a JSON-LD place) names the record's city. */
export function cityIn(text, where) {
  const keys = cityKeys(where.city);
  return keys.length > 0 && wordsRe(keys).test(fold(String(text || '').toLowerCase()));
}

const spansOf = (text, re) => [...text.matchAll(re)].map((m) => [m.index, m.index + m[0].length, keyOf(m[0])]);
const overlaps = (a, b) => a[0] < b[1] && b[0] < a[1];

/**
 * Whether the record's city is printed within `window` characters of position
 * `at`, and no other place is printed nearer. On a page listing a series' other
 * cities (sister events, a regional edition), each date sits nearest its own.
 *   where = { city, region, country, name, venue, places: placeFinder(...) }
 * The record's region and country are no other place ("Seattle, Washington"),
 * nor is a place inside the event's name or venue ("Boston TechJam" in Cambridge).
 */
export function nearCity(body, where, at, window = 300) {
  const keys = cityKeys(where.city);
  // An event named for its region ("INTERFACE Montana", in Bozeman): the region is its place too.
  const region = keyOf(where.region);
  if (keys.length && region.length >= 4 && ` ${keyOf(where.name)} `.includes(` ${region} `)) keys.push(region);
  if (!keys.length) return false;
  const page = readPage(body);
  page.plain ??= fold(page.text);
  const dist = ([from, to]) => (from <= at ? at - to : from - at);
  const own = spansOf(page.plain, wordsRe(keys));
  const near = Math.min(...own.map(dist));
  if (!(near <= window)) return false;
  const places = where.places || WORLD;
  page.places ??= new Map();
  if (!page.places.has(places)) page.places.set(places, spansOf(page.plain, places.re));
  const neutral = new Set([...keys, keyOf(where.region), keyOf(where.country)]);
  const named = [where.name, where.venue].filter(Boolean).flatMap((n) => namedAt(page.text, n));
  return !page.places.get(places).some((s) => !neutral.has(s[2]) && !own.some((o) => overlaps(o, s))
    && !named.some((n) => overlaps(n, s)) && dist(s) < near);
}

/**
 * Whether the event's name is printed within `window` characters of position
 * `at` in the page's readable text. The name is matched as whole words, without
 * its year, edition number or bracketed part, which a page often words
 * differently from the record.
 */
export function nearName(body, name, at, window = 300) {
  const page = readPage(body);
  if (!page.names.has(name)) page.names.set(name, namedAt(page.text, name));
  return page.names.get(name).some(([from, to]) => (from <= at ? at - to : from - at) <= window);
}

/** Where the text prints the name: [[from, to]]. */
function namedAt(text, name) {
  const tokens = String(name || '').toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(19|20)\d\d\b|[#\u2116]\s*\d+\b|\b\d+(st|nd|rd|th)\b/g, ' ')
    .match(/[\p{L}\p{N}]+/gu);
  if (!tokens) return [];
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${tokens.join('[^\\p{L}\\p{N}]{0,4}')}(?![\\p{L}\\p{N}])`, 'gu');
  return [...text.matchAll(re)].map((m) => [m.index, m.index + m[0].length]);
}

/** schema.org types that are events: Event, its subtypes (BusinessEvent, …), Hackathon, Festival. */
const isEventType = (t) => [].concat(t || []).some((x) => /(^|\/)(\w*Event|Hackathon|Festival)$/.test(String(x)));

/**
 * Upcoming events the page's JSON-LD describes, soonest first.
 *
 * Only objects typed as events count. Matching any "startDate" in the raw HTML
 * took the Techstars accelerator's EducationalOccupationalProgram start
 * (2027-03-08) as its Demo Day (2027-06-03) — a programme, a course or an
 * offer has a startDate too, and none of them is the event.
 */
export function jsonLdEvents(body, today) {
  const found = [];
  const walk = (o) => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!o || typeof o !== 'object') return;
    const start = String(o.startDate || '').slice(0, 10);
    if (isEventType(o['@type']) && /^\d{4}-\d{2}-\d{2}$/.test(start)) {
      const end = String(o.endDate || '').slice(0, 10);
      // The first physical place only: a VirtualLocation is no venue.
      const physical = [].concat(o.location || []).filter((l) => l && !/VirtualLocation/.test(String(l['@type'])));
      const venue = physical.find((l) => l?.name)?.name;
      // Where it is, as one lower-cased text: the places' names and addresses.
      const place = physical.flatMap((l) => (typeof l === 'string' ? [l] : [l.name, ...(typeof l.address === 'string' ? [l.address]
        : ['streetAddress', 'addressLocality', 'addressRegion', 'addressCountry'].map((k) => l.address?.[k]?.name ?? l.address?.[k]))]))
        .filter((x) => typeof x === 'string' && x.trim()).join(', ').toLowerCase();
      found.push({ start, end: /^\d{4}-\d{2}-\d{2}$/.test(end) ? end : start, name: String(o.name || ''),
        ...(typeof venue === 'string' && venue.trim() && { venue: venue.trim() }), ...(place && { place }) });
    }
    Object.values(o).forEach(walk);
  };
  for (const m of body.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1])); } catch { /* a page's broken JSON-LD is not ours to fix */ }
  }
  return found.filter((x) => x.start >= today).sort((a, b) => a.start.localeCompare(b.start));
}

/**
 * How much page a body holds, for the "too short to read" checks: the ticket-link
 * block a cached page carries (feeds/lib/handchecked.mjs) is not page text.
 */
export const readableLength = (body) => String(body || '').replace(/\n?<script type="text\/x-ticket-links">[\s\S]*?<\/script>/g, '').length;

/** The verdict for one event against one fetched page body. */
export function judgePage(e, body, today) {
  if (readableLength(body) < 500) return { verdict: 'unreadable', note: body ? `${readableLength(body)}-byte stub, likely a captcha` : 'no response' };

  /**
   * Match against readable text only, never the raw HTML.
   *
   * Matching the source let hits land inside another event's JSON-LD, an .ics
   * href query string, and The Events Calendar's own `selected_end_datetime`
   * view window — which made an ISO match close to self-fulfilling on any
   * WordPress events page.
   */
  const text = stripHtml(body);
  const hit = renderings(e.next_date).find((r) => text.includes(r));

  if (hit) {
    /**
     * The decoy test: does this page also "confirm" dates the event does not
     * have? If it does, it is a page the matcher cannot read — a listing of
     * many events, a calendar grid, a run of unrelated dates — and a hit on the
     * real date there is a coincidence, not evidence.
     *
     * An audit measured this: on listing pages, 32% of confirmations also
     * matched a fabricated date. Those were being recorded as settled, so
     * nothing would ever look at them again. An unchecked event is recoverable;
     * a falsely-confirmed one is not.
     */
    const decoys = [7, -21, 35, 14].map((d) => {
      const dt = new Date(`${e.next_date}T00:00:00Z`);
      dt.setUTCDate(dt.getUTCDate() + d);   // pure date arithmetic, pinned to UTC
      return dt.toISOString().slice(0, 10);
    });
    const fooled = decoys.filter((d) => renderings(d).some((r) => text.includes(r)));
    if (fooled.length) {
      return {
        verdict: 'ambiguous',
        note: `"${hit}" appears, but so do ${fooled.length} date(s) this event does not have ` +
              `(e.g. ${fooled[0]}) — the page lists too many dates for a match to mean anything`,
      };
    }
    return { verdict: 'confirmed', note: `page shows "${hit}" and no decoy date` };
  }

  // Not found. Only an event's JSON-LD is trusted to say where it went.
  const ld = jsonLdEvents(body, today);
  if (ld.length && ld[0].start !== e.next_date) {
    return { verdict: 'moved', note: `page JSON-LD gives ${ld[0].start}${ld[0].end !== ld[0].start ? '..' + ld[0].end : ''}`, proposed: ld[0] };
  }
  return { verdict: 'ambiguous', note: 'page loads but the stored date is not on it and it publishes no structured event date' };
}
