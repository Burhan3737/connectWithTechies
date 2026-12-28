/**
 * Step 1's refresh of every hand-checked event (spec: "Step 1 also refreshes
 * every hand-checked event, every run").
 *
 * Each run visits every hand-checked event's page, compares its readable text
 * with what it saw last cycle (page_seen: "<date> <sha1 of the readable text>")
 * and acts:
 *
 *   date has passed                         rollover, whatever the page says (an update op)
 *   page could not be read                  needs_curator "page could not be read"
 *   page unchanged                          nothing
 *   changed, known date still on it         confirmed (no op)
 *   changed, an Event's JSON-LD gives
 *     a different date                      update op with the new dates
 *   changed in any other way                needs_curator "page changed: <note>"
 *
 * Ops are ordinary patch ops: run.mjs applies them through the patch step's
 * applyOps (scripts/lib/patch.mjs), so they get the same checks and are logged
 * in APPLIED.md. needs_curator and page_seen are bookkeeping, written directly.
 *
 * Two cases the table does not settle, decided here:
 *  - First visit (no page_seen yet): there is no earlier text to compare with,
 *    so the page is recorded and only a rollover, an unreadable page or a
 *    JSON-LD move acts. Otherwise the first run would send every hand-checked
 *    event whose page does not print its date — most of them — to a curator.
 *  - An event with no date held (recurring-tbd): a JSON-LD date on its changed
 *    page goes to a curator with that date in the note, not straight in; the
 *    page may list another event.
 *
 * RULES are extra judgements, each measured against what curators decided
 * (handchecked-eval.mjs) before it may act here. RULES_ON holds one switch per
 * rule: a rule that has not passed the ship bar stays off, and is still measured.
 *
 *  Every date a rule reads (Task 18):
 *    - sits near the event's name and its city, with no other city nearer
 *      (textDateNearName, namedEvents): a listing of sister events or regional
 *      editions gives each city's date near its own city. ctx.places: the
 *      cities the events are in.
 *    - is no deadline (CFP, registration, early bird, "closes" on either side),
 *      no page "today" header and no article dateline (date-match.mjs textDates;
 *      ctx.readOn(url): the day a page was read, when later than today).
 *    - is a flag, not a date, when a page calls it tentative or TBA. A flag is
 *      raised on a changed page only (take).
 *
 *  - pageTextDate: a changed page, on a record with no upcoming date (TBD, or
 *    rolled over by this run), prints a date in its text near the event's name.
 *    A feed's date for the same record (lib/curated.mjs) is applied after this
 *    one and so wins: a feed's date is structured, this one is read from prose.
 *
 *  - nextEditionUrl, nextEditionUrlText: many annual events give each edition
 *    its own url (/2026/ -> /2027/). On a record with no upcoming date the url
 *    is tried with the year moved on, and a page there that names the event
 *    gives the date: from its JSON-LD, or (the Text variant, switched and
 *    measured on its own) from its text. The rules read that page through
 *    ctx.fetchPage(url), which answers at once: run.mjs fetches the
 *    nextEditionCandidates before calling refreshOne. A url that redirected
 *    away from its edition (ctx.finalUrl(url) drops the moved year) is refused.
 *
 *  - ticketPage: many organiser pages print no date but link to a ticket page
 *    (ti.to, Eventbrite, Luma, Meetup) whose JSON-LD has it. On an annual
 *    event's record with no upcoming date, or a changed page with no readable
 *    date, the first of up to 3 ticket links that is one event's page (not a
 *    calendar or listing) with an Event of the record's name gives the date, and
 *    the venue when the record has none. A link confirming the held date wins. Read through ctx.fetchPage, like the next
 *    edition's page: run.mjs fetches the ticketCandidates first. A date from the
 *    next edition's own page wins over it; it wins over pageTextDate's.
 *
 *  - pagePostponed: a changed page says "postponed" or "cancelled" near the
 *    name of an upcoming event: its date is cleared, so the site shows TBD
 *    rather than a wrong date.
 *  - onlineOnly, nameGone: a changed page says "online only" or "virtual only"
 *    near the name, or no longer prints the name at all. Flags for a curator.
 *
 *   refreshOne(e, body, today, rulesOn = RULES_ON, ctx)
 *     -> { op | null, needs_curator: string | null, page_seen: string | null }
 *     (null: leave the field as it is)
 */
import { createHash } from 'node:crypto';
import { judgePage, stripHtml, jsonLdEvents, textDates, nearName, renderings, MONTHS, readableLength,
  nearCity, cityIn, placeFinder, tentativeAt } from '../../lib/date-match.mjs';
import { bareName, nests } from './curated.mjs';

const hashOf = (body) => createHash('sha1').update(stripHtml(String(body || '')).trim()).digest('hex');
const hashPart = (seen) => String(seen || '').split(' ')[1] || '';

/** "<date> <sha1 of the page's readable text>" */
export const fingerprint = (body, today) => `${today} ${hashOf(body)}`;

// One event's own page on a ticket host; a host's home, profile or group page is not one.
// ti.to/<organiser> alone is the organiser's page; a Meetup group's past or calendar view is a listing.
// A Luma url does not say whether it is an event or a calendar: its page does (eventPage).
const TICKET_LINKS = [
  /^ti\.to\/[^/]+\/[^/]+/,
  /^(www\.)?eventbrite\.[a-z.]+\/e\/[^/]+/,
  /^(www\.)?(lu\.ma|luma\.com)\/(?!(signin|discover|home|pricing|create|embed|user|u|calendar)(\/|$))[^/]+/,
  /^(www\.)?meetup\.com\/([^/]+\/)+events\/(?!(past|upcoming|calendar|create|draft)(\/|$))[^/]+/,
];

/** The ticket pages the page links to, without query or fragment: at most 3. */
export function ticketLinks(html) {
  const found = new Set();
  for (const m of String(html || '').matchAll(/\bhref\s*=\s*(["'])\s*(https?:\/\/[^"'\s]+)\s*\1/gi)) {
    const url = m[2].split(/[?#]/)[0];
    if (TICKET_LINKS.some((re) => re.test(url.replace(/^https?:\/\//i, '')))) found.add(url);
    if (found.size === 3) break;
  }
  return [...found];
}

/** Links kept in a block stripHtml drops: they change neither the fingerprint nor anything read from the text. */
export const linkBlock = (urls) => `<script type="text/x-ticket-links">${urls.map((u) => `<a href="${u}"></a>`).join('')}</script>`;

/**
 * What is kept of a page in the cache: its JSON-LD, its readable text and its
 * ticket links.
 */
export function trimPage(html) {
  const ld = [...String(html || '').matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>[\s\S]*?<\/script>/gi)].map((m) => m[0]);
  const links = ticketLinks(html);
  return `${ld.join('\n')}\n${stripHtml(String(html || ''))}${links.length ? `\n${linkBlock(links)}` : ''}`;
}

const match = (e) => ({ name: e.name, city: e.city, region: e.region });

const addMonths = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * The next edition's date as the page's own text prints it: the earliest future
 * date near the event's name. An annual event's next edition is 6 to 18 months
 * after its last, so a date outside that is some other date; with no last_date
 * there is nothing to measure from, and the rule says nothing.
 *
 * "Changed page" is refreshOne's test, not the rule's: the answer sheet asks
 * only whether the date read is the one a curator set.
 */
export function pageTextDate(e, body, today, ctx) {
  if (!awaitsDate(e, today)) return null;
  const date = textDateNearName(e, body, today, ctx, e.url);
  if (!date || !plausibleNext(e, date.start, today)) return null;
  const { start, end } = date;
  if (tentativeAt(body, date.at)) return tentative(start, end);
  return { op: { action: 'update', match: match(e), set: dateSet(e, start, end),
    reason: `step 1: the page text gives ${span(start, end)} near the event's name at ${e.url}` } };
}

const span = (start, end) => `${start}${end !== start ? `..${end}` : ''}`;

/** A date the page calls tentative, or "TBA": a curator decides whether it is the date. */
const tentative = (start, end) => ({ flag: `page gives a tentative date: ${span(start, end)}` });
/** Whether a page prints this date with "tentative", "TBA" or "to be announced" near it. */
const calledTentative = (body, start) => Boolean(body) && textDates(body, '0000-00-00').some((d) => d.start === start && tentativeAt(body, d.at));

/**
 * Where the record is, for nearCity and cityIn. ctx.places: the cities the
 * events are in (a page naming one of them nearer a date gives that city's
 * date); without it only the world's big cities and regions are known.
 */
const finders = new WeakMap();
function whereOf(e, ctx) {
  const names = ctx?.places;
  let places;
  if (Array.isArray(names)) {
    places = finders.get(names);
    if (!places) finders.set(names, (places = placeFinder(names)));
  }
  return { city: e.city, region: e.region, country: e.country, name: e.name, venue: e.venue, places };
}

/**
 * The day after which a page's dates may be the event's: today, or the day the
 * page was read (ctx.readOn(url), for a page read later than today). A date on
 * or before it is the page's own "today" header or an article's dateline.
 */
const readAfter = (today, ctx, url) => {
  const read = ctx?.readOn?.(url);
  return read && read > today ? read : today;
};
const hasPassed = (e, today) => Boolean(e.next_date) && (e.next_date_end || e.next_date) < today;

/** No upcoming date, and another edition may still come. */
function awaitsDate(e, today) {
  const passed = hasPassed(e, today);
  if (e.next_date && !passed) return false;
  return !(e.status === 'discontinued' || (e.cadence === 'one-off' && (e.status === 'past' || passed)));
}

/** The start of the last edition held, counting one that has passed and is not yet rolled over. */
const lastHeld = (e, today) => (hasPassed(e, today) && !(e.last_date > e.next_date) ? e.next_date : e.last_date);

function plausibleNext(e, start, today) {
  if (e.cadence !== 'annual') return true;
  const last = lastHeld(e, today);
  return Boolean(last) && start >= addMonths(last, 6) && start <= addMonths(last, 18);
}

/**
 * The earliest date the page's text prints near the event's name and its city,
 * with no other city nearer (on a listing of sister events or regional editions,
 * each date sits nearest its own city), after the day the page was read.
 */
function textDateNearName(e, body, today, ctx, url) {
  const after = readAfter(today, ctx, url);
  const where = whereOf(e, ctx);
  return textDates(body, today).filter((d) => d.start > after && nearName(body, e.name, d.at) && nearCity(body, where, d.at))
    .sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end))[0];
}

/**
 * The page's JSON-LD Events of the record's name (years and edition numbers
 * aside) in its city: the place names the city or, with no place given, the
 * Event's name does. Soonest first, from the day the page was read.
 */
function namedEvents(e, page, today, ctx, url) {
  const name = bareName(e.name.replace(/\([^)]*\)/g, ' '));
  if (!name) return [];
  const where = whereOf(e, ctx);
  return jsonLdEvents(page, readAfter(today, ctx, url)).filter((x) => bareName(x.name) && nests(name, bareName(x.name))
    && (x.place ? cityIn(x.place, where) : cityIn(x.name, where)));
}

function dateSet(e, start, end) {
  const set = { next_date: start, next_date_end: end !== start ? end : '', status: 'upcoming' };
  // As for a feed's date: month is rewritten only when it names one month.
  if (MONTHS.includes(e.month)) set.month = MONTHS[Number(start.slice(5, 7)) - 1];
  return set;
}

// Hosts whose paths are opaque ids, and words that take a number that is no year.
const ID_HOSTS = /^(www\.)?(lu\.ma|luma\.com|bit\.ly|t\.co|tinyurl\.com)$/i;
const NUMBERED = /^(room|hall|booth|suite|floor|gate|unit|bldg|day|page|track|area|zone|apt|table|stage)$/i;

/**
 * Where the edition after lastYear's would be, going by the url: lastYear moved
 * on by one in the path or query, as four digits (/2026/, -2026-kansas-city) or
 * as two ending a short lettered path segment (/anc26/). A span of years
 * (/2025-2026/) moves both. The host, port and fragment are left alone: a year
 * there is not this edition's page. [] when nothing moved.
 */
export function nextEditionUrls(url, lastYear) {
  const year = Number(lastYear);
  if (!url || !year) return [];
  const [, scheme = '', host, path, query = '', fragment = ''] =
    /^([a-z][a-z\d+.-]*:\/\/)?([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(String(url)) || [];
  if (host === undefined) return [];
  // One pass, so a span is never moved twice. Two years that are not consecutive stay.
  const move = (part) => part.replace(/(?<!\d)((?:19|20)\d\d)(?:([-_])((?:19|20)\d\d))?(?!\d)/g, (all, a, sep, b) => {
    if (!b) return Number(a) === year ? String(year + 1) : all;
    const ours = Number(b) === Number(a) + 1 && (Number(a) === year || Number(b) === year);
    return ours ? `${Number(a) + 1}${sep}${Number(b) + 1}` : all;
  });
  let nextPath = move(path);
  if (!ID_HOSTS.test(host.split(':')[0])) {
    const short = (y) => String(y).slice(2);
    nextPath = nextPath.replace(new RegExp(`(?<=/)([a-z]{2,6})${short(year)}(?=/|$)`, 'gi'),
      (all, word) => (NUMBERED.test(word) ? all : `${word}${short(year + 1)}`));
  }
  const next = `${scheme}${host}${nextPath}${move(query)}${fragment}`;
  return next === url ? [] : [next];
}

/** The next-edition urls worth fetching for this record today. */
export function nextEditionCandidates(e, today) {
  if (!awaitsDate(e, today)) return [];
  return nextEditionUrls(e.url, String(lastHeld(e, today) || '').slice(0, 4));
}

// The edition tokens a url carries: a year (2027), or a short lettered segment ending in two digits (/anc27/).
const EDITION = /(?<!\d)(?:19|20)\d\d(?!\d)|(?<=\/)[a-z]{2,6}\d\d(?=\/|$)/g;
const pathPart = (u) => (/^(?:[a-z][a-z\d+.-]*:\/\/)?[^/?#]*([^#]*)/i.exec(String(u || ''))?.[1] || '').toLowerCase();

/**
 * Whether the next edition's url, after its redirects, is still that edition's
 * page: every token moved on from the record's url (url -> candidate) is still in
 * the url it landed on. A redirect to the home page or a listing drops it.
 * No landed url known: not redirected.
 */
export function keepsEdition(url, candidate, landed) {
  if (!landed || landed === candidate) return true;
  const before = new Set(pathPart(url).match(EDITION) || []);
  const now = pathPart(landed);
  return (pathPart(candidate).match(EDITION) || []).filter((t) => !before.has(t)).every((t) => now.includes(t));
}

/**
 * The next edition's own page, read by dateOn(record, page, today, ctx, url).
 * The page has to name the event (a 200 may be a "not found" page or the home
 * page), and its url must not have redirected away from the edition
 * (ctx.finalUrl(url): where the fetch landed).
 */
function fromNextEdition(e, body, today, ctx, dateOn) {
  for (const url of nextEditionCandidates(e, today)) {
    const page = ctx?.fetchPage?.(url);
    // Window Infinity: named anywhere on the page.
    if (!page || !nearName(page, e.name, 0, Infinity) || !keepsEdition(e.url, url, ctx?.finalUrl?.(url))) continue;
    const date = dateOn(e, page, today, ctx, url);
    if (!date || !plausibleNext(e, date.start, today)) continue;
    const { start, end } = date;
    if ((date.at !== undefined ? tentativeAt(page, date.at) : calledTentative(page, start)) || calledTentative(body, start)) return tentative(start, end);
    return { page, op: { action: 'update', match: match(e), set: { ...dateSet(e, start, end), url, source: url },
      reason: `step 1: next edition page ${url} lists ${span(start, end)}` } };
  }
  return null;
}

/** The first JSON-LD Event of the record's name, in its city. */
export function nextEditionUrl(e, body, today, ctx) {
  return fromNextEdition(e, body, today, ctx, (record, page, day, c, url) => namedEvents(record, page, day, c, url)[0]);
}

export function nextEditionUrlText(e, body, today, ctx) {
  return fromNextEdition(e, body, today, ctx, textDateNearName);
}

/** A dated record's page that no longer shows the date and publishes none. */
const noReadableDate = (e, body, today) => {
  if (readableLength(body) < 500 || jsonLdEvents(body, today).length) return false;
  const text = stripHtml(body);
  return !renderings(e.next_date).some((r) => text.includes(r));
};

/**
 * Whether the ticket rule would read this record's ticket links today. Annual
 * events only: a recurring group's links are its next session, or its calendar.
 */
export function wantsTickets(e, body, today) {
  if (e.cadence !== 'annual') return false;
  const dated = e.next_date && !hasPassed(e, today);
  return dated ? noReadableDate(e, body, today) : awaitsDate(e, today);
}

/** The ticket links worth fetching for this record today. */
export function ticketCandidates(e, body, today) {
  return wantsTickets(e, body, today) ? ticketLinks(body) : [];
}

/** One event's own page: its JSON-LD holds one Event and no list of them (a calendar, an organiser's or a listing page). */
const eventPage = (page) => jsonLdEvents(page, '0000-00-00').length === 1 && !/"@type"\s*:\s*\[?\s*"ItemList"/.test(page);

/** A venue field that only says where to look is not a venue. */
const NO_VENUE = /\b(register|rsvp|sign up|tba|tbd|to be (announced|determined)|online|virtual)\b/i;

/**
 * The date on a linked ticket page: an event page (not a calendar or listing)
 * whose Event has the record's name (years and edition numbers aside: a ticket
 * link may be for a side event) and is in its city. Any link confirming the
 * held date settles it, whatever an earlier link gave.
 */
export function ticketPage(e, body, today, ctx) {
  const name = bareName(e.name.replace(/\([^)]*\)/g, ' '));
  if (!name) return null;
  const named = (x) => bareName(x.name) && nests(name, bareName(x.name));
  const dated = e.next_date && !hasPassed(e, today);
  let found = null;
  for (const url of ticketCandidates(e, body, today)) {
    const page = ctx?.fetchPage?.(url);
    if (!page || !eventPage(page)) continue;
    // The held date confirmed: nothing to change.
    if (dated && jsonLdEvents(page, today).some((x) => named(x) && x.start === e.next_date)) return null;
    const hit = !found && namedEvents(e, page, today, ctx, url).find((x) => plausibleNext(e, x.start, today));
    if (hit) found = { ...hit, url, page };
  }
  if (!found) return null;
  const { start, end, venue, url, page } = found;
  if (calledTentative(page, start) || calledTentative(body, start)) return tentative(start, end);
  const set = dateSet(e, start, end);
  if (venue && !e.venue && !NO_VENUE.test(venue) && venue !== e.city) set.venue = venue;
  return { op: { action: 'update', match: match(e), set,
    reason: `step 1: ticket page ${url} lists ${span(start, end)}` } };
}

// "If the event is cancelled, tickets are refunded" is a term, not news.
const CONDITION = /\b(if|unless|in case|in the event|should|may be|might be|reserves? the right)\b[^.!?|]{0,80}$/;

/** Whether the page prints one of the words near the event's name. */
function saysNearName(e, body, words) {
  if (readableLength(body) < 500) return false;
  const text = stripHtml(body);
  return [...text.matchAll(words)].some((m) => !CONDITION.test(text.slice(Math.max(0, m.index - 100), m.index))
    && nearName(body, e.name, m.index));
}

export function pagePostponed(e, body, today) {
  if (!e.next_date || hasPassed(e, today) || !saysNearName(e, body, /\b(postponed|cancell?ed)\b/g)) return null;
  return { op: { action: 'update', match: match(e), reason: 'step 1: page says postponed',
    set: { next_date: '', next_date_end: '', status: 'recurring-tbd' } } };
}

export function onlineOnly(e, body) {
  return saysNearName(e, body, /\b(online|virtual)[- ]only\b/g) ? { flag: 'page says online only' } : null;
}

/** A page too short to read says nothing about the name: that is "could not be read". */
export function nameGone(e, body) {
  if (readableLength(body) < 500 || nearName(body, e.name, 0, Infinity)) return null;
  return { flag: 'page no longer names the event' };
}

export const RULES = [pageTextDate, nextEditionUrl, nextEditionUrlText, ticketPage, pagePostponed, onlineOnly, nameGone];
// After Task 18's fixes (acted/agreed/wrong, wrong date changes), seen set (since 2026-12-10) and
// held-out set (before it, measured once): pageTextDate 54/28/26 (25) and 45/39/6 (6);
// nextEditionUrlText 5/5/0 and 1/1/0 (too few); ticketPage 2/2/0 and 4/4/0 (too few);
// nextEditionUrl and pagePostponed never acted; onlineOnly 6/0/6 and 0; nameGone 222/37/185 and 29/27/2.
// None passes the ship bar (at least 5 acted, 95% agreed, no wrong date change) on both sets.
export const RULES_ON = { pageTextDate: false, nextEditionUrl: false, nextEditionUrlText: false,
  ticketPage: false, pagePostponed: false, onlineOnly: false, nameGone: false };

export function refreshOne(e, body, today, rulesOn = RULES_ON, ctx = {}) {
  const r = decide(e, body, today);
  // Before pageTextDate: a date on the next edition's own page beats one in the old page's prose.
  // A rule's answer, a date or a tentative date's flag, ends the search for one.
  let done = false;
  for (const rule of [nextEditionUrl, nextEditionUrlText]) {
    if (!rulesOn[rule.name]) continue;
    const found = rule(r.op ? { ...e, ...r.op.set } : e, body, today, ctx);
    if (!found) continue;
    take(r, e, found);
    // The record now points at the new page, so that is the one seen.
    if (found.op) r.page_seen = fingerprint(found.page, today);
    done = true;
    break;
  }
  if (rulesOn.ticketPage && !done) done = readTicketPage(r, e, body, today, ctx);
  if (rulesOn.pageTextDate && !done) readTextDate(r, e, body, today, ctx);
  readStatus(r, e, body, today, rulesOn);
  // A page that could not be read last time and reads now: that flag is stale.
  if (r.needs_curator === null && e.needs_curator === 'page could not be read' && readableLength(body) >= 500) r.needs_curator = '';
  return r;
}

/** The status rules, on a changed page only, on top of decide()'s answer. */
function readStatus(r, e, body, today, rulesOn) {
  // As in readTextDate: read, and differs from what was seen.
  if (!e.page_seen || !r.page_seen) return;
  const now = r.op ? { ...e, ...r.op.set } : e;
  // Not over an op: a date the JSON-LD moved to is newer than the notice about the old one.
  const off = rulesOn.pagePostponed && !r.op && pagePostponed(now, body, today);
  if (off) {
    r.op = off.op;
    r.needs_curator = null;
  }
  for (const rule of [nameGone, onlineOnly]) {
    const found = rulesOn[rule.name] && rule(now, body);
    if (!found) continue;
    r.needs_curator = found.flag;
    return;
  }
}

/** Lets pageTextDate fill in the date on a changed page, on top of decide()'s answer. */
function readTextDate(r, e, body, today, ctx) {
  // page_seen is set only when the page was read and differs; a first visit has nothing to differ from.
  if (!e.page_seen || !r.page_seen) return;
  const rolled = r.op ? { ...e, ...r.op.set } : e;
  const found = pageTextDate(rolled, body, today, ctx);
  if (found) take(r, e, found);
}

/** Lets ticketPage fill in the date: always while none is held, else only on a changed page. -> whether it answered */
function readTicketPage(r, e, body, today, ctx) {
  const now = r.op ? { ...e, ...r.op.set } : e;
  // As in readTextDate for a held date; a JSON-LD move already made is left alone.
  if (now.next_date && (r.op || !e.page_seen || !r.page_seen)) return false;
  const found = ticketPage(now, body, today, ctx);
  if (found) take(r, e, found);
  return Boolean(found);
}

/**
 * A rule's answer, on top of decide()'s. A flag (a tentative date) is raised on
 * a changed page only: otherwise it would come back every run after a curator
 * had settled it.
 */
function take(r, e, found) {
  if (found.op) addDate(r, found);
  else if (found.flag && e.page_seen && r.page_seen) r.needs_curator = found.flag;
}

/** One op per event: a rollover keeps its own changes, and the new date goes on top. */
function addDate(r, found) {
  r.op = r.op ? { ...r.op, reason: `${r.op.reason}; ${found.op.reason}`, set: { ...r.op.set, ...found.op.set } } : found.op;
  r.needs_curator = null;
}

function decide(e, body, today) {
  const end = e.next_date_end || e.next_date;
  if (e.next_date && end < today) {
    const finished = e.cadence === 'one-off' || e.status === 'discontinued';
    const set = { last_date: !e.last_date || e.next_date > e.last_date ? e.next_date : e.last_date,
      next_date: '', next_date_end: '', status: finished ? 'past' : 'recurring-tbd' };
    const readable = readableLength(body) >= 500;
    const changed = readable && hashPart(e.page_seen) !== hashOf(body);
    return {
      op: { action: 'update', match: match(e), reason: `step 1 rollover: held ${e.next_date}${end !== e.next_date ? `..${end}` : ''}, ` +
        (finished ? 'a one-off or discontinued event' : 'next edition not yet announced'), set },
      // The page changed since last seen: it may already announce the next edition,
      // and once its new text is recorded nothing would send it to a curator again.
      needs_curator: changed && e.page_seen && !finished ? 'rolled over; page changed: check for the next edition' : null,
      page_seen: changed ? fingerprint(body, today) : null,
    };
  }

  const firstVisit = !e.page_seen;
  if (readableLength(body) < 500) {
    return { op: null, needs_curator: 'page could not be read', page_seen: null };
  }
  if (!firstVisit && hashPart(e.page_seen) === hashOf(body)) return { op: null, needs_curator: null, page_seen: null };
  const seen = fingerprint(body, today);

  if (!e.next_date) {
    const ld = jsonLdEvents(body, today);
    if (firstVisit) return { op: null, needs_curator: null, page_seen: seen };
    return { op: null, page_seen: seen,
      needs_curator: ld.length ? `page changed: its JSON-LD gives an event on ${ld[0].start}${ld[0].end !== ld[0].start ? `..${ld[0].end}` : ''}`
        : 'page changed: no date held, check for the next edition' };
  }

  const v = judgePage(e, body, today);
  if (v.verdict === 'unreadable') return { op: null, needs_curator: 'page could not be read', page_seen: null };
  if (v.verdict === 'confirmed') return { op: null, needs_curator: null, page_seen: seen };
  if (v.verdict === 'moved') {
    const { start, end: until } = v.proposed;
    return {
      op: { action: 'update', match: match(e), reason: `step 1 refresh: ${e.next_date} is no longer on ${e.url}; ${v.note}`,
        set: { next_date: start, next_date_end: until !== start ? until : '', status: 'upcoming' } },
      needs_curator: null, page_seen: seen,
    };
  }
  return { op: null, page_seen: seen, needs_curator: firstVisit ? null : `page changed: ${v.note}` };
}
