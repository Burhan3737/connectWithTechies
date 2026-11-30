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
 *   refreshOne(e, body, today) -> { op | null, needs_curator: string | null, page_seen: string | null }
 *     (null: leave the field as it is)
 */
import { createHash } from 'node:crypto';
import { judgePage, stripHtml, jsonLdEvents } from '../../lib/date-match.mjs';

const hashOf = (body) => createHash('sha1').update(stripHtml(String(body || '')).trim()).digest('hex');
const hashPart = (seen) => String(seen || '').split(' ')[1] || '';

/** "<date> <sha1 of the page's readable text>" */
export const fingerprint = (body, today) => `${today} ${hashOf(body)}`;

/** What is kept of a page in the cache: its JSON-LD and its readable text. */
export function trimPage(html) {
  const ld = [...String(html || '').matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>[\s\S]*?<\/script>/gi)].map((m) => m[0]);
  return `${ld.join('\n')}\n${stripHtml(String(html || ''))}`;
}

const match = (e) => ({ name: e.name, city: e.city, region: e.region });

export function refreshOne(e, body, today) {
  const r = decide(e, body, today);
  // A page that could not be read last time and reads now: that flag is stale.
  if (r.needs_curator === null && e.needs_curator === 'page could not be read' && body && body.length >= 500) r.needs_curator = '';
  return r;
}

function decide(e, body, today) {
  const end = e.next_date_end || e.next_date;
  if (e.next_date && end < today) {
    const finished = e.cadence === 'one-off' || e.status === 'discontinued';
    const set = { last_date: !e.last_date || e.next_date > e.last_date ? e.next_date : e.last_date,
      next_date: '', next_date_end: '', status: finished ? 'past' : 'recurring-tbd' };
    const readable = body && body.length >= 500;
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
  if (!body || body.length < 500) {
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
