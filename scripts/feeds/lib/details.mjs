/**
 * A new Luma event's description, fetched once.
 *
 * Luma's city search carries no event description (2% of Luma events have a
 * real one in it). For each Luma event first seen from now on, step 1 fetches
 * it once, through the endpoint Luma's own event pages use, at the usual
 * per-host gap; it is capped at 600 characters and carried forward on later
 * runs (`details_done: true`), never fetched again. Events already in
 * data/events.json at the move to this flow were marked `details_done`, so
 * there is no backfill.
 *
 * Endpoint, confirmed 2026-11-30 by one request for a cached event:
 *   https://api.lu.ma/event/get?event_api_id=<evt-...>   -> 200, JSON whose
 *   `description_mirror` is the description as a ProseMirror document.
 * (`?api_id=` answers 400.) parseDescription also reads an event page's
 * og:description or JSON-LD description, as a fallback should the body be HTML.
 */
import { get } from './http.mjs';

const CAP = 600;
const collapse = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const cap = (s) => (s.length <= CAP ? s : `${s.slice(0, CAP - 1).replace(/\s+\S*$/, '')}…`);
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/** The text of a ProseMirror document: text nodes in order, blocks separated by a space. */
function docText(node) {
  if (!node || typeof node !== 'object') return '';
  if (node.type === 'text') return String(node.text || '');
  const inner = (node.content || []).map(docText);
  return node.type === 'paragraph' || node.type === 'heading' || node.type === 'listItem' ? `${inner.join('')} ` : inner.join(' ');
}

/** A description from Luma's event JSON or an event page's HTML; '' when there is none. */
export function parseDescription(body) {
  const text = String(body || '');
  try {
    const j = JSON.parse(text);
    const doc = j?.description_mirror || j?.event?.description_mirror;
    if (doc) return cap(collapse(docText(doc)));
    return cap(collapse(j?.event?.description || j?.description || ''));
  } catch { /* not JSON: an HTML page, or nothing */ }
  const og = text.match(/<meta[^>]+property=["']og:description["'][^>]*content=["']([^"']*)["']/i)?.[1]
    || text.match(/<meta[^>]+content=["']([^"']*)["'][^>]*property=["']og:description["']/i)?.[1];
  if (og) return cap(collapse(decode(og)));
  for (const m of text.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const d = [JSON.parse(m[1])].flat().find((x) => x && typeof x.description === 'string');
      if (d) return cap(collapse(d.description));
    } catch { /* not JSON-LD we can read */ }
  }
  return '';
}

const lumaEventId = (r) => String(r?.feed_id || '').match(/^luma:(evt-[A-Za-z0-9]+)$/)?.[1] || '';

/** A Luma event with an event ID whose previous record (if any) has not had its description fetched. */
export function needsDetails(record, previous) {
  return record?.feed_source === 'luma' && !!lumaEventId(record) && previous?.details_done !== true;
}

/** -> { description } or null when the request failed. */
export async function fetchDetails(record) {
  const id = lumaEventId(record);
  if (!id) return null;
  const res = await get(`https://api.lu.ma/event/get?event_api_id=${encodeURIComponent(id)}`);
  if (res.status !== 200) return null;
  return { description: parseDescription(res.body) };
}

/**
 * A new Luma event its fetched description shows is not tech (it was kept only
 * as undecided before). It is kept in data/events.json locked not tech, like
 * the AI tech pass's "not tech" events, rather than dropped: dropped, it would
 * be new again on the next run and its description fetched again, every run.
 */
export function lockNotTech(record, verdict, today) {
  return { ...record, tech_decision: false, decided_title: record.name, decided_on: today,
    decision_reason: `step 1, on its fetched description: ${verdict.reason}` };
}
