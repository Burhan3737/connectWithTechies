/**
 * Area 4 — step 1's refresh of every hand-checked event (plan Task 9).
 * Spec: "Step 1 also refreshes every hand-checked event, every run" (the table), rollover option A.
 */
import { fn, fixtureEvents, fixtureText, clone, byName, result, short, TODAY, asList } from '../lib/harness.mjs';

const HC = 'scripts/feeds/lib/handchecked.mjs';
const PATCH = 'scripts/lib/patch.mjs';
const page = (f) => fixtureText(`pages/${f}`);
const NW = () => clone(byName(fixtureEvents(), 'Northwind DevConf'));   // next_date 2027-06-09; pages/page-a.html shows it

/** A fingerprint of `body` as if recorded on an earlier day (same text, older date prefix). */
async function seenEarlier(body) {
  const fingerprint = await fn(HC, 'fingerprint');
  const fp = String(fingerprint(body));
  return /^\d{4}-\d{2}-\d{2} /.test(fp) ? `2026-11-27 ${fp.slice(11)}` : fp;
}
const hashPart = (fp) => String(fp || '').replace(/^\d{4}-\d{2}-\d{2} /, '');
async function refresh(e, body) { return (await fn(HC, 'refreshOne'))(e, body, TODAY); }
const setOf = (op) => op?.set || op?.record || {};
const showR = (r) => (r ? `op=${r.op ? `${r.op.action} ${short(setOf(r.op), 110)}` : 'null'} needs_curator=${JSON.stringify(r.needs_curator)}` : String(r));

export default {
  area: '4',
  name: 'Hand-checked refresh (Task 9)',
  cases: [
    // 4.01/4.02 use a page that does NOT show the stored date (as most hand-checked pages do not),
    // so "unchanged" cannot be confused with "confirmed": a wrong comparison sends it to a curator.
    {
      id: '4.01', title: 'page unchanged since last cycle (fingerprint from an earlier day): no op, no curator',
      source: 'spec refresh table row "page unchanged"',
      async run() {
        const e = NW(); e.page_seen = await seenEarlier(page('page-changed.html'));
        const r = await refresh(e, page('page-changed.html'));
        return result(r && r.op == null && !r.needs_curator, 'op null, needs_curator ""', showR(r));
      },
    },
    {
      id: '4.02', title: 'only scripts/styles/markup changed: still "unchanged" (readable text compared)',
      source: 'spec "compares the page\'s readable text"; plan fingerprint = sha1 of stripHtml',
      async run() {
        const fingerprint = await fn(HC, 'fingerprint');
        const same = hashPart(fingerprint(page('page-a.html'))) === hashPart(fingerprint(page('page-a-script.html')))
          && hashPart(fingerprint(page('page-changed.html'))) === hashPart(fingerprint(page('page-changed-script.html')));
        const e = NW(); e.page_seen = await seenEarlier(page('page-changed.html'));
        const r = await refresh(e, page('page-changed-script.html'));
        return result(same && r && r.op == null && !r.needs_curator, 'same fingerprint for markup-only edits (ignoring date prefix); op null; needs_curator ""',
          `same fingerprint ${same}; ${showR(r)}`);
      },
    },
    {
      id: '4.03', title: 'page changed but the known date is still on it: confirmed, nothing to do, page_seen updated',
      source: 'spec refresh table row "page changed, known date still on it"',
      async run() {
        const e = NW(); e.page_seen = await seenEarlier(page('page-a.html'));
        const r = await refresh(e, page('page-a-edited.html'));
        const updated = r && hashPart(r.page_seen) !== hashPart(e.page_seen) && String(r.page_seen).startsWith(TODAY);
        return result(r && r.op == null && !r.needs_curator && updated, `op null, needs_curator "", page_seen = "${TODAY} <new hash>"`,
          `${showR(r)} page_seen=${short(r?.page_seen, 30)}`);
      },
    },
    {
      id: '4.04', title: 'page changed with a new date in an Event\'s JSON-LD: update op with the new dates',
      source: 'spec refresh table row "a new date in machine-readable form"; "Proposed moves"',
      async run() {
        const e = NW(); e.page_seen = await seenEarlier(page('page-a.html'));
        const r = await refresh(e, page('page-moved.html'));
        const s = setOf(r?.op);
        return result(r?.op?.action === 'update' && s.next_date === '2027-09-15' && s.next_date_end === '2027-09-16' && !r.needs_curator,
          'update op set next_date 2027-09-15, next_date_end 2027-09-16; no curator', showR(r));
      },
    },
    {
      id: '4.05', title: 'page changed in any other way: needs_curator "page changed: ...", no op',
      source: 'spec refresh table row "page changed in any other way" -> curator this cycle',
      async run() {
        const e = NW(); e.page_seen = await seenEarlier(page('page-a.html'));
        const r = await refresh(e, page('page-changed.html'));
        return result(r && r.op == null && /^page changed/i.test(r.needs_curator || ''), 'op null; needs_curator starts "page changed"', showR(r));
      },
    },
    {
      id: '4.06', title: 'page could not be read (stub / empty): needs_curator "page could not be read"',
      source: 'spec refresh table row "page could not be read"',
      async run() {
        const e = NW(); e.page_seen = await seenEarlier(page('page-a.html'));
        const a = await refresh(e, page('page-stub.html'));
        const b = await refresh(NW(), '');
        const ok = a && a.op == null && a.needs_curator === 'page could not be read' && b && b.op == null && b.needs_curator === 'page could not be read';
        return result(ok, 'both: op null, needs_curator "page could not be read"', `stub: ${showR(a)} | empty: ${showR(b)}`);
      },
    },
    {
      id: '4.07', title: 'date passed (annual): rollover update, even when the page cannot be read',
      source: 'spec "Rollover" option A (last_date = held date; next dates cleared; recurring-tbd); plan "regardless of the page"',
      async run() {
        const e = NW(); Object.assign(e, { next_date: '2026-11-28', next_date_end: '2026-11-29', last_date: '2025-11-29' });
        const r = await refresh(e, page('page-stub.html'));
        const s = setOf(r?.op);
        return result(r?.op?.action === 'update' && s.last_date === '2026-11-28' && s.next_date === '' && s.next_date_end === '' && s.status === 'recurring-tbd',
          'update set last_date 2026-11-28, next_date "", next_date_end "", status recurring-tbd', showR(r));
      },
    },
    {
      id: '4.08', title: 'date passed for a one-off or a discontinued event: rollover to past',
      source: 'spec "Rollover" (past for a one-off or discontinued event)',
      async run() {
        const one = clone(byName(fixtureEvents(), 'Harbour Hack Night'));
        Object.assign(one, { next_date: '2026-11-21', next_date_end: '2026-11-22' });
        const disc = NW(); Object.assign(disc, { next_date: '2026-11-28', next_date_end: '2026-11-29', status: 'discontinued' });
        const a = await refresh(one, page('page-changed.html'));
        const b = await refresh(disc, page('page-changed.html'));
        const sa = setOf(a?.op), sb = setOf(b?.op);
        return result(sa.status === 'past' && sa.last_date === '2026-11-21' && sa.next_date === '' && sb.status === 'past' && sb.last_date === '2026-11-28',
          'one-off: status past, last_date 2026-11-21; discontinued: status past, last_date 2026-11-28', `one-off: ${showR(a)} | discontinued: ${showR(b)}`);
      },
    },
    {
      id: '4.09', title: 'a rollover op goes through the patch step and yields a valid record',
      source: 'spec "applied within step 1 using the patch step\'s code"; plan Task 9 (ops go through applyOps)',
      async run() {
        const applyOps = await fn(PATCH, 'applyOps');
        const events = fixtureEvents();
        const e = byName(events, 'Northwind DevConf');
        Object.assign(e, { next_date: '2026-11-28', next_date_end: '2026-11-29', last_date: '2025-11-29' });
        const r = await refresh(clone(e), page('page-a.html'));
        if (!r?.op) return result(false, 'a rollover op to apply', showR(r));
        const out = applyOps(events, [r.op], { file: `step1-refresh-${TODAY}`, today: TODAY });
        const after = byName(asList(out?.events, 'events'), 'Northwind DevConf');
        return result((out?.applied || []).length === 1 && (out?.refused || []).length === 0 && after?.status === 'recurring-tbd' && after?.last_date === '2026-11-28',
          'applied 1, refused 0; record status recurring-tbd, last_date 2026-11-28',
          `applied ${(out?.applied || []).length}, refused ${short(out?.refused, 80)}; status ${after?.status}, last_date ${after?.last_date}`);
      },
    },
  ],
};
