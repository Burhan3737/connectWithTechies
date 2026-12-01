/**
 * The patch step: the single entrance for every change to a hand-checked event.
 *
 * Curators never edit data/events.json. They write fix files to data/review/,
 * and scripts/apply-patches.mjs applies them through applyOps; step 1's
 * hand-checked refresh applies its own date fixes and rollovers through the
 * same function (scripts/feeds/lib/handchecked.mjs), so every change gets the
 * same checks and lands in data/review/APPLIED.md.
 *
 * Ops act on hand-checked events only:
 *
 *   { "action": "add", "reason": "...", "record": { ...every field of data/SCHEMA.md } }
 *   { "action": "update", "match": { "name", "city" }, "reason": "...", "set": { field: value } }
 *   { "action": "remove", "match": { "name", "city" }, "reason": "required" }
 *   { "action": "resolve", "match": { "name", "city" }, "reason": "required" }
 *
 * add      validated by validateRecord; refused if a hand-checked event already
 *          holds the name+city (patch it with update instead).
 * update   the resulting record must pass validateRecord, or the whole op is
 *          refused and the record is left as it was. Only schema fields can be set.
 * remove   needs a written reason.
 * resolve  a curator looked and nothing needs changing: clears needs_curator.
 *          Needs a written reason (the evidence).
 *
 * Any applied update, remove or resolve clears needs_curator.
 *
 *   applyOps(events, ops, { file, today }) -> { events, applied, refused }
 *     applied: [{ file, action, name, city, match?, reason, changes }]  (match: an update's record before it)
 *     refused: [{ file, op, why }]
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { validateRecord, FIELDS } from './record.mjs';
import { canonPlace } from './places.mjs';
import { isHandChecked, keyOf } from './events-file.mjs';
import { today as todayInDirectory } from './today.mjs';

const pickFields = (r) => Object.fromEntries(FIELDS.map((k) => [k, r[k]]));
const show = (v) => (Array.isArray(v) ? v.join(',') : String(v ?? ''));
const placeOf = (r) => {
  const p = canonPlace(r.city, r.region);
  return { ...r, city: p.city, region: p.region };
};

export function applyOps(events, ops, { file = '', today = todayInDirectory() } = {}) {
  const list = events.map((e) => e);           // records replaced, never mutated in place
  const applied = [], refused = [];
  const refuse = (op, why) => refused.push({ file, op, why });
  const findAll = (m) => {
    const k = keyOf({ name: m?.name, city: m?.city, region: m?.region });
    return list.map((e, i) => [e, i]).filter(([e]) => e && keyOf(e) === k);
  };

  for (const op of Array.isArray(ops) ? ops : []) {
    const reason = String(op?.reason || '').trim();

    if (op?.action === 'add') {
      const rec = op.record;
      const problems = validateRecord(rec, today);
      if (problems.length) { refuse(op, `invalid record: ${problems.join('; ')}`); continue; }
      const placed = placeOf(pickFields(rec));
      const held = findAll(placed);
      if (held.some(([e]) => isHandChecked(e))) { refuse(op, 'a hand-checked event already has this name and city: patch it with update instead'); continue; }
      list.push({ ...placed, hand_checked: true, needs_curator: '', page_seen: '',
        tech_decision: true, decided_title: placed.name, decided_on: today, decision_reason: 'added by curator', details_done: true });
      applied.push({ file, action: 'add', name: placed.name, city: placed.city, region: placed.region, reason, changes: [] });
      continue;
    }

    if (!['update', 'remove', 'resolve'].includes(op?.action)) { refuse(op, `unknown action ${JSON.stringify(op?.action)}`); continue; }
    const hits = findAll(op.match);
    const hand = hits.filter(([e]) => isHandChecked(e));
    if (!hand.length) {
      refuse(op, hits.length ? 'matches a script-collected event: only hand-checked events are patched'
        : `no hand-checked event named ${JSON.stringify(op.match?.name)} in ${JSON.stringify(op.match?.city)}`);
      continue;
    }
    if (hand.length > 1) { refuse(op, 'matches more than one hand-checked event'); continue; }
    const [[rec, i]] = hand;

    if (op.action === 'remove') {
      if (!reason) { refuse(op, 'remove needs a reason'); continue; }
      list[i] = null;
      applied.push({ file, action: 'remove', name: rec.name, city: rec.city, region: rec.region, reason, changes: [] });
      continue;
    }
    if (op.action === 'resolve') {
      if (!reason) { refuse(op, 'resolve needs a reason'); continue; }
      list[i] = { ...rec, needs_curator: '' };
      applied.push({ file, action: 'resolve', name: rec.name, city: rec.city, region: rec.region, reason, changes: [] });
      continue;
    }

    // update
    const set = op.set && typeof op.set === 'object' && !Array.isArray(op.set) ? op.set : null;
    if (!set) { refuse(op, 'update needs a "set" object'); continue; }
    const foreign = Object.keys(set).filter((k) => !FIELDS.includes(k));
    if (foreign.length) { refuse(op, `cannot set ${foreign.join(', ')}: not a schema field`); continue; }
    let next = { ...rec, ...set };
    const changes = [];
    // Never let a new next_date erase the edition it replaces: a passed date
    // being overwritten is carried into last_date unless the op sets last_date.
    if ('next_date' in set && !('last_date' in set) && rec.next_date && rec.next_date < today
        && rec.next_date !== set.next_date && (!rec.last_date || rec.last_date < rec.next_date)) {
      next.last_date = rec.next_date;
    }
    if ('city' in set || 'region' in set) next = placeOf(next);
    const problems = validateRecord(pickFields(next), today);
    if (problems.length) { refuse(op, `the updated record would be invalid: ${problems.join('; ')}`); continue; }
    if (keyOf(next) !== keyOf(rec) && list.some((e, j) => j !== i && e && isHandChecked(e) && keyOf(e) === keyOf(next))) {
      refuse(op, 'another hand-checked event already has the new name and city'); continue;
    }
    for (const k of FIELDS) {
      if (show(rec[k]) !== show(next[k])) changes.push(`${k}: ${JSON.stringify(rec[k] ?? '')} -> ${JSON.stringify(next[k])}`);
    }
    if (next.name !== rec.name) next.decided_title = next.name;
    next.needs_curator = '';
    list[i] = next;
    applied.push({ file, action: 'update', name: next.name, city: next.city, region: next.region, match: { name: rec.name, city: rec.city, region: rec.region }, reason, changes });
  }
  return { events: list.filter(Boolean), applied, refused };
}

/** APPLIED.md lines for one run of ops (without the leading "- "). */
export function appliedLines(applied, refused) {
  return [
    ...applied.map((a) => `${a.file}: ${a.action.toUpperCase()} ${a.name} (${a.city}) — ${a.reason}${a.changes.length ? ` — ${a.changes.join('; ')}` : ''}`),
    ...refused.map((r) => `${r.file}: REFUSED ${r.op?.action || '?'} ${r.op?.match?.name ?? r.op?.record?.name ?? '?'} (${r.op?.match?.city ?? r.op?.record?.city ?? '?'}) — ${r.why}`),
  ];
}

/** Appends a dated section to APPLIED.md. */
export function appendApplied(path, lines, on = todayInDirectory()) {
  if (!lines.length) return;
  const prior = existsSync(path) ? readFileSync(path, 'utf8') : '# Applied review patches\n';
  writeFileSync(path, `${prior}\n## ${on}\n\n${lines.map((l) => `- ${l}`).join('\n')}\n`, 'utf8');
}
