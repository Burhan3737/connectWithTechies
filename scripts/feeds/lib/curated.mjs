/**
 * Feed copies of hand-checked events (step 1, section 5 of run.mjs).
 *
 * A hand-checked event wins over a feed's copy of it: the copy is absorbed and
 * never becomes a second listing. But curators are optional now, so a copy
 * that lists the event on a newer date is the best news the record will get;
 * dropping it would leave the record TBD or on last year's date. So:
 *
 *   strict match (the same normalised URL in the record's city, or the same
 *   city and the same name once years, edition numbers and case are removed;
 *   a URL copy in another city is absorbed and does nothing else)
 *     same date as next_date                 absorbed
 *     a new date, today or later, after
 *     last_date, on a record holding no
 *     upcoming date                          absorbed, and an update op gives the record it
 *     the same, on a record that still holds
 *     an upcoming date, or is discontinued,
 *     or is a one-off that is over, or from
 *     a company feed on the name alone       absorbed, and the record flagged with the date
 *     a date in the past or not after
 *     last_date                              absorbed (an old listing proves nothing)
 *   loose match (one name inside the other, same city)
 *     the record holds that date             absorbed
 *     the record holds no date               kept, and the record flagged for a curator:
 *                                            "AI Summit Happy Hour" may be the AI Summit
 *                                            or a side event, which a script cannot tell
 *     the record holds another date          kept (another event under a similar name)
 *   a session of a curated series under
 *   another title, from the organiser page
 *   the series links to                      absorbed
 *
 * The ops are ordinary patch ops: run.mjs applies them with the hand-checked
 * refresh's, after them, so a rollover of the same record runs first and its
 * last_date survives.
 *
 *   matchCurated(feedEvents, handChecked, { organiserById, today })
 *     -> { fresh, absorbed, ops, flags }
 *     fresh     the feed events that stay
 *     absorbed  how many were taken as copies of a hand-checked event
 *     ops       update ops, at most one per record (next_date, next_date_end,
 *               status, and month when it names a single month)
 *     flags     Map<keyOf(record), needs_curator text>, at most one per record
 */
import { words } from './type.mjs';
import { canonPlace } from '../../lib/places.mjs';
import { keyOf } from '../../lib/events-file.mjs';

export { words };

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const site = (u) => norm(String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, ''));
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
// Vendors title their own side events after the host conference (Microsoft's
// day at CES is "CES 2027"): from their feeds a name alone is a lead, not a date.
const COMPANY_FEEDS = new Set(['microsoft', 'awsbuilder', 'databricks']);
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];

/** One name inside the other. Also compared without spaces: "BSidesAtlanta" and "BSides Atlanta" are one event. */
export const nests = (a, b) => {
  const x = words(a), y = words(b);
  if (x.includes(y) || y.includes(x)) return true;
  const xs = x.replace(/ /g, ''), ys = y.replace(/ /g, '');
  return xs.length >= 6 && ys.length >= 6 && (xs.includes(ys) || ys.includes(xs));
};

/** A name without its year or edition number: "Hack Canada 2028", "DevFest #5" and "10th DevFest" name the event. */
export const bareName = (name) => words(String(name || '')
  .replace(/\b(19|20)\d{2}\b/g, ' ')
  .replace(/[#№]\s*\d+\b/g, ' ')
  .replace(/\b\d+(st|nd|rd|th)\b/gi, ' ')).trim();

export function matchCurated(feedEvents, handChecked, { organiserById = new Map(), today } = {}) {
  const curated = handChecked.map((r) => ({ r, city: canonPlace(r.city || '', r.region || '').city, site: site(r.url), bare: bareName(r.name) }));
  const bySite = new Map();
  for (const c of curated) if (c.site) bySite.set(c.site, [...(bySite.get(c.site) || []), c]);

  const strict = new Map();   // record -> its feed copies
  const loose = new Map();    // undated record -> feed events that may be it
  const add = (m, c, e) => { if (!m.has(c)) m.set(c, []); m.get(c).push(e); };
  const fresh = [];
  let absorbed = 0;

  for (const e of feedEvents) {
    const city = e.place?.city;
    const u = site(e.url);
    const sameSite = u ? bySite.get(u) || [] : [];
    const bare = bareName(e.title);
    const sameName = bare ? curated.filter((c) => c.city === city && c.bare === bare) : [];
    if (sameSite.length || sameName.length) {
      absorbed++;
      // A site can be shared (a series of city editions, a vendor's events
      // page): the URL names a record only in that record's city. Absorbed
      // regardless, as before: it is a copy of one of them.
      const bySiteCity = sameSite.filter((c) => c.city === city);
      if (bySiteCity.length === 1) add(strict, bySiteCity[0], { e, byName: false });
      else if (!sameSite.length && sameName.length === 1) add(strict, sameName[0], { e, byName: true });
      continue;
    }

    const near = curated.filter((c) => c.city === city && nests(c.r.name, e.title));
    if (near.some((c) => c.r.next_date && c.r.next_date === e.start_date)) { absorbed++; continue; }

    // A curated series that links to the organiser this event came from, meeting
    // that day, is this event under another title ("Milwaukee Tech Hub Code &
    // Coffee" is Mitobyte's "November Code & Coffee").
    const page = site(organiserById.get(e.registryId)?.page);
    // A weekly or monthly series stands for all its sessions, not just the next.
    // Only sessions of that series, though: the same organiser's other events
    // ("Hackreation", "Code + Brews") stay, and an undated group record absorbs
    // nothing — its dated sessions are the better listing.
    const SERIES = /^(weekly|biweekly|monthly)$/;
    const core = ` ${words(e.title.replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\b/gi, ' ')
      .replace(/\d+/g, ' ')).trim()} `;
    const sameSeries = (r) => r.next_date === e.start_date ||
      (SERIES.test(r.cadence || '') && !!r.next_date && core.trim().length > 3 && words(r.name).includes(core));
    if (page && curated.some((c) => c.city === city && sameSeries(c.r) && c.site === page)) { absorbed++; continue; }

    fresh.push(e);
    // A record whose date has passed holds none: this run rolls it over.
    for (const c of near) if (!c.r.next_date || (c.r.next_date_end || c.r.next_date) < today) add(loose, c, e);
  }

  // A date worth reporting: today or later, and after the edition the record last held.
  const newer = (r, list) => list.filter((e) => isDate(e.start_date) && e.start_date >= today && (!r.last_date || e.start_date > r.last_date))
    .sort((a, b) => a.start_date.localeCompare(b.start_date))[0];

  const ops = [];
  const flags = new Map();
  const leadOf = (e) => `a feed lists a possible new date: ${e.start_date} at ${e.url}`;
  for (const [c, hits] of strict) {
    const r = c.r;
    const list = hits.map((h) => h.e);
    // Sessions of a series arrive one by one; one on the held date means the record is right.
    if (r.next_date && list.some((e) => e.start_date === r.next_date)) continue;
    const any = newer(r, list);
    if (!any) continue;
    const e = newer(r, hits.filter((h) => !(h.byName && COMPANY_FEEDS.has(h.e.feed))).map((h) => h.e));
    // A feed fills a date the record lacks; it does not overrule one a curator
    // set. A date still held (an edition to come, or running today) against a
    // feed's other date is a conflict, and the feed is the likelier to be wrong:
    // Microsoft's own day at CES is listed as "CES". Nor does it revive an event
    // a curator called discontinued, or a one-off that is over.
    // A one-off whose date has passed is over even before this run's rollover
    // marks it past (lib/handchecked.mjs).
    const passed = r.next_date && (r.next_date_end || r.next_date) < today;
    const holds = r.next_date && !passed;
    const ended = r.status === 'discontinued' || (r.cadence === 'one-off' && (r.status === 'past' || passed));
    if (holds || ended || !e) { flags.set(keyOf(r), leadOf(any)); continue; }
    const set = { next_date: e.start_date, next_date_end: isDate(e.end_date) && e.end_date > e.start_date ? e.end_date : '', status: 'upcoming' };
    // The held edition goes into last_date, as in the step 1 rollover (lib/handchecked.mjs).
    if (passed) set.last_date = !r.last_date || r.next_date > r.last_date ? r.next_date : r.last_date;
    // month is the typical month: rewritten when it names one month, so it
    // agrees with the new date; a range ("May-June"), a list or "Varies" says more.
    if (MONTH.includes(r.month)) set.month = MONTH[Number(e.start_date.slice(5, 7)) - 1];
    ops.push({
      action: 'update',
      match: { name: r.name, city: r.city, region: r.region },
      reason: `step 1: ${e.feed} lists this event on ${e.start_date} at ${e.url}`,
      set,
    });
  }

  const moved = new Set(ops.map((op) => keyOf(op.match)));
  for (const [c, list] of loose) {
    const k = keyOf(c.r);
    if (moved.has(k) || flags.has(k)) continue;
    const e = newer(c.r, list);
    if (e) flags.set(k, leadOf(e));
  }
  return { fresh, absorbed, ops, flags };
}
