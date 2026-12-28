#!/usr/bin/env node
/**
 * The answer sheet: measures step 1's hand-checked rules against what curators
 * decided, so no rule is turned on before it has been shown to agree with them.
 *
 *   npm run eval:handchecked [-- --since=YYYY-MM-DD]     (default 2026-12-20)
 *   npm run eval:handchecked -- --until=YYYY-MM-DD        (decisions before that cycle)
 *   npm run eval:handchecked -- --holdout                 (the locked held-out set: totals only)
 *
 * The held-out set (heldOut) is the decisions no rule was fitted to. It prints
 * only each rule's totals and the coverage counts: no example, name, url or
 * date, so it can be measured without being looked at. Measure it once, after
 * a rule's last change; a rule fitted to it is no longer measured by it.
 *
 * The decisions are the curator lines of data/review/APPLIED.md (step 1's own
 * lines, additions and refusals are not decisions on an existing page). Each is
 * one verdict:
 *
 *   resolve  nothing needed changing
 *   redate   next_date "" -> a date
 *   move     next_date a date -> another date
 *   clear    next_date a date -> ""
 *   fix      only other fields changed
 *   remove   the event was removed
 *
 * A rule is (record, body, today, ctx) -> { op?, flag? } | null, registered in
 * RULES in lib/handchecked.mjs. It is run on the record as it stood before the
 * decision (the logged changes are undone, so its url is the page step 1 saw),
 * on the cached copy of that page, with the decision's cycle date as today.
 * ctx is { events, fetchPage }. events: the events as they are now, but for the
 * scored one, which is as it stood before the decision (step 1's own later
 * changes are undone too). fetchPage(url): another page, from the same cache.
 *
 * How a rule's answer is scored against the curator's resulting next_date:
 *
 *   null, or neither op nor flag   abstained: not counted as acting
 *   op "update"    agreed when the next_date it leaves (set.next_date, else the
 *                  record's) is the curator's; wrong otherwise. It is a wrong
 *                  date change when that date also differs from the record's.
 *   op "resolve"   agreed when the curator left next_date as it was
 *   op "remove"    agreed only when the curator removed the event
 *   any op         wrong when the curator removed the event, except "remove"
 *   flag, no op    agreed when the curator did anything but resolve
 *
 * Only next_date is compared: an agreed update may still differ in next_date_end
 * or other fields. An op decides the score even when a flag comes with it.
 *
 * The cache keeps each url's last fetch, so only recent cycles measure what the
 * curator saw. A removed event has no record left to run a rule on.
 */
import { readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cachePath, cachedFinalUrl } from './lib/http.mjs';
import { today, DIRECTORY_TZ } from '../lib/today.mjs';
import * as handchecked from './lib/handchecked.mjs';
import { keyOf, readEvents } from '../lib/events-file.mjs';
import { FIELDS } from '../lib/record.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SINCE = '2026-12-20';
export const VERDICTS = ['resolve', 'redate', 'move', 'clear', 'fix', 'remove'];

const CARRIED = ' (carried from the replaced next_date)';

/** The end of the JSON value starting at s[i], or -1. */
function jsonEnd(s, i) {
  let depth = 0, inStr = false;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (inStr) {
      if (c === '\\') j++;
      else if (c === '"') { inStr = false; if (!depth) return j + 1; }
    } else if (c === '"') inStr = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { if (--depth === 0) return j + 1; }
    else if (!depth && (c === ';' || c === ' ')) return j;
  }
  return depth || inStr ? -1 : s.length;
}

/**
 * `field: <json> -> <json>; ...` up to the end of the line, or null when s is
 * not that. Reasons hold dashes and values hold "; ", so nothing can be split
 * on a separator: the whole tail has to read as changes.
 */
function parseChanges(s) {
  const set = {};
  let i = 0;
  const value = () => {
    const end = jsonEnd(s, i);
    if (end < 0) throw new Error('unclosed value');
    const text = s.slice(i, end);
    i = end;
    return text === 'undefined' ? '' : JSON.parse(text);
  };
  const eat = (t) => { if (!s.startsWith(t, i)) throw new Error('not changes'); i += t.length; };
  try {
    for (;;) {
      const field = /^[a-z_]+/.exec(s.slice(i))?.[0];
      if (!FIELDS.includes(field)) return null;
      i += field.length;
      eat(': ');
      const from = value();
      eat(' -> ');
      set[field] = { from, to: value() };
      // Older lines say where a carried-over last_date came from.
      if (s.startsWith(CARRIED, i)) i += CARRIED.length;
      if (i === s.length) return set;
      eat('; ');
    }
  } catch { return null; }
}

/** "Name (with parentheses) (City)" -> { name, city }, by the last bracket pair. */
function nameAndCity(head) {
  let depth = 0;
  for (let i = head.length - 1; i >= 0; i--) {
    if (head[i] === ')') depth++;
    else if (head[i] === '(' && --depth === 0) return { name: head.slice(0, i).trim(), city: head.slice(i + 1, -1) };
  }
  return null;
}

function verdictOf(action, set) {
  if (action !== 'UPDATE') return action.toLowerCase();
  const d = set.next_date;
  if (!d || d.from === d.to) return 'fix';
  return !d.from ? 'redate' : !d.to ? 'clear' : 'move';
}

/**
 * Curator decisions on or after `since`, in the log's order. `date` is the
 * cycle's. With `step1`, step 1's own changes come too, marked `step1: true`:
 * they are not decisions, but evaluate has to undo them.
 */
export function answerSheet(appliedMd, { since = '', step1 = false } = {}) {
  const rows = [];
  let date = '';
  for (const line of String(appliedMd || '').split(/\r?\n/)) {
    const heading = /^## .*?(\d{4}-\d{2}-\d{2})/.exec(line);
    if (heading) { date = heading[1]; continue; }
    const m = /^- ([^:]+): (RESOLVE|UPDATE|REMOVE) (.*)$/.exec(line);
    if (!m || date < since) continue;
    const own = m[1].startsWith('step1-');
    if (own && !step1) continue;
    const [, pass, action, rest] = m;
    const at = rest.indexOf(') — ');
    const who = at < 0 ? null : nameAndCity(rest.slice(0, at + 1));
    if (!who) continue;
    let reason = rest.slice(at + 4), set = {};
    if (action === 'UPDATE') {
      for (let k = reason.indexOf(' — '); k >= 0; k = reason.indexOf(' — ', k + 1)) {
        const parsed = parseChanges(reason.slice(k + 3));
        if (parsed) { set = parsed; reason = reason.slice(0, k); break; }
      }
    }
    rows.push({ ...who, verdict: verdictOf(action, set), set, reason, pass, date, ...(own && { step1: true }) });
  }
  return rows;
}

/** The page as step 1's cache holds it (already trimmed), however old; null when none. */
export function cachedPage(url, cacheDir) {
  if (!url) return null;
  try { return readFileSync(cachePath(url, cacheDir), 'utf8'); } catch { return null; }
}

/**
 * cachedPage, with its ticket links. Pages cached before trimPage kept them have
 * none: a later read of the page, cached under "<url>#ticket-links", gives them.
 */
export function linkedPage(url, cacheDir) {
  const body = cachedPage(url, cacheDir);
  if (!body || handchecked.ticketLinks(body).length) return body;
  const links = handchecked.ticketLinks(cachedPage(`${url}#ticket-links`, cacheDir));
  return links.length ? `${body}\n${handchecked.linkBlock(links)}` : body;
}

/**
 * Each row's record as it stood before that decision: the current record with
 * that row's changes, and every later one's on the same event, undone.
 *   -> [{ record, current }] by row; current is the object in `events`.
 */
function recordsBefore(sheet, events) {
  const state = new Map(events.filter((e) => e.hand_checked).map((e) => [keyOf(e), { record: e, current: e }]));
  const out = new Array(sheet.length);
  for (let i = sheet.length - 1; i >= 0; i--) {
    const row = sheet[i];
    const key = keyOf(row);
    const later = state.get(key);
    if (!later) continue;
    const record = { ...later.record };
    for (const [field, { from }] of Object.entries(row.set)) record[field] = from;
    out[i] = { record, current: later.current };
    // A rename: earlier lines know the event by its old name or city.
    state.delete(key);
    state.set(keyOf(record), out[i]);
  }
  return out;
}

/** 'abstained', or { agreed, wrongDate, did } for one answer to one decision. */
function score(answer, row, record) {
  const { op, flag } = answer || {};
  if (!op && !flag) return 'abstained';
  if (!op) return { agreed: row.verdict !== 'resolve', wrongDate: false, did: `flag: ${flag}` };
  const held = record.next_date || '';
  const curator = row.set.next_date ? row.set.next_date.to : held;
  const left = op.action === 'update' ? op.set?.next_date ?? held : held;
  const agreed = op.action === 'remove' ? row.verdict === 'remove' : row.verdict !== 'remove' && left === curator;
  return { agreed, wrongDate: !agreed && left !== held && left !== curator,
    did: `${op.action} next_date ${JSON.stringify(left)}, curator ${row.verdict === 'remove' ? 'removed it' : JSON.stringify(curator)}` };
}

/**
 * rules: functions, reported under their names. pages: url -> body, as a
 * function or a Map. opts:
 *   scored(row, record)  which rows are scored and counted (default all); the
 *                        others are still undone, so earlier rows see their record
 *   readOn(url)          the day the page was read, for ctx (lib/handchecked.mjs readAfter)
 *   finalUrl(url)        where its fetch landed after redirects, for ctx
 * ctx.places: the cities the events are in.
 *   -> { perRule: { <name>: { acted, agreed, wrong, wrongDate, flagged, abstained, examples } },
 *        coverage: { rows, withRecord, withPage, byVerdict: { <verdict>: { rows, withPage } } } }
 */
export function evaluate(rules, sheet, events, pages, { scored = () => true, readOn, finalUrl } = {}) {
  const page = typeof pages === 'function' ? pages : (url) => pages.get(url);
  const coverage = { rows: 0, withRecord: 0, withPage: 0,
    byVerdict: Object.fromEntries(VERDICTS.map((v) => [v, { rows: 0, withPage: 0 }])) };
  const before = recordsBefore(sheet, events);
  const places = [...new Set(events.map((e) => e.city).filter(Boolean))];
  const cases = [];
  sheet.forEach((row, i) => {
    if (row.step1 || !scored(row, before[i]?.record)) return;
    coverage.rows++;
    coverage.byVerdict[row.verdict].rows++;
    if (!before[i]) return;
    const { record, current } = before[i];
    coverage.withRecord++;
    const body = page(record.url);
    if (!body) return;
    coverage.withPage++;
    coverage.byVerdict[row.verdict].withPage++;
    cases.push({ row, record, current, body });
  });

  const perRule = {};
  rules.forEach((rule, n) => {
    const t = { acted: 0, agreed: 0, wrong: 0, wrongDate: 0, flagged: 0, abstained: 0, examples: [] };
    for (const { row, record, current, body } of cases) {
      // The scored event as it was, or a rule could read the curator's answer off it.
      const seen = events.map((e) => (e === current ? { ...record } : e));
      const answer = rule({ ...record }, body, row.date, { events: seen, fetchPage: page, readOn, finalUrl, places });
      const s = score(answer, row, record);
      if (s === 'abstained') { t.abstained++; continue; }
      t.acted++;
      if (!answer.op) t.flagged++;
      if (s.agreed) { t.agreed++; continue; }
      t.wrong++;
      if (s.wrongDate) t.wrongDate++;
      t.examples.push({ name: row.name, city: row.city, url: record.url, verdict: row.verdict, did: s.did, wrongDate: s.wrongDate });
    }
    t.examples = t.examples.sort((a, b) => b.wrongDate - a.wrongDate).slice(0, 5);
    perRule[rule.name || `rule-${n + 1}`] = t;
  });
  return { perRule, coverage };
}

/**
 * The held-out set (--holdout): decisions before HOLDOUT_UNTIL that no rule was
 * fitted to. The cache holds only each page's latest read, so only rows whose
 * page should still show the same edition count: the next_date the curator left
 * (for a resolve, the one the record held) is after today.
 */
export const HOLDOUT_UNTIL = '2026-12-10';
export function heldOut(row, record, today) {
  if (row.date >= HOLDOUT_UNTIL || row.verdict === 'remove') return false;
  const left = row.set.next_date ? row.set.next_date.to : record?.next_date;
  return Boolean(left) && left > today;
}

const USAGE = 'usage: npm run eval:handchecked -- [--since=YYYY-MM-DD] [--until=YYYY-MM-DD] | --holdout';

/**
 * The CLI's arguments -> { since, until, holdout }. --until is the first cycle
 * not read (since <= date < until); with --until and no --since every earlier
 * decision counts. --holdout is the locked held-out set: it takes no other flag.
 * Anything unrecognised is refused, not ignored.
 */
export function argsFrom(args) {
  const got = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--holdout') { got.holdout = true; continue; }
    const m = /^--(since|until)(?:=(.*))?$/.exec(args[i]);
    const value = m && (m[2] ?? args[++i]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) throw new Error(USAGE);
    got[m[1]] = value;
  }
  if (got.holdout && (got.since || got.until)) throw new Error(`${USAGE}\n--holdout is a fixed set: it takes no --since or --until`);
  if (got.holdout) return { since: '', until: HOLDOUT_UNTIL, holdout: true };
  return { since: got.since ?? (got.until ? '' : SINCE), until: got.until || '', holdout: false };
}

/** The CLI's arguments -> the since date. */
export const sinceFrom = (args) => argsFrom(args).since;

/** The held-out report: totals per rule and coverage counts only, never a row's name, url or date. */
export function holdoutReport(perRule, coverage) {
  const lines = [`Held-out set (decisions before ${HOLDOUT_UNTIL}, date still ahead): ${coverage.rows} curator decisions, `
    + `${coverage.withRecord} with a record, ${coverage.withPage} with a cached page`, '  verdict    rows  with page'];
  for (const v of VERDICTS) {
    const c = coverage.byVerdict[v];
    lines.push(`  ${v.padEnd(9)}${String(c.rows).padStart(6)}${String(c.withPage).padStart(11)}`);
  }
  for (const [name, t] of Object.entries(perRule)) {
    lines.push(`${name}: acted ${t.acted} (${t.flagged} flags), agreed ${t.agreed}, wrong ${t.wrong} (${t.wrongDate} wrong date changes), abstained ${t.abstained}`);
  }
  return lines;
}

/** The day a cached page was read, on the directory's clock (lib/today.mjs). */
function cachedOn(url) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: DIRECTORY_TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
      .format(statSync(cachePath(url)).mtime);
  } catch { return undefined; }
}

function main() {
  let args;
  try { args = argsFrom(process.argv.slice(2)); } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
    return;
  }
  const { since, until, holdout } = args;
  const sheet = answerSheet(readFileSync(join(ROOT, 'data', 'review', 'APPLIED.md'), 'utf8'), { since, step1: true });
  const rules = handchecked.RULES || [];
  const now = today();
  const scored = holdout ? (row, record) => heldOut(row, record, now) : (row) => !until || row.date < until;
  const { perRule, coverage } = evaluate(rules, sheet, readEvents().events, linkedPage,
    { scored, readOn: cachedOn, finalUrl: (url) => cachedFinalUrl(url) });

  if (holdout) {
    for (const line of holdoutReport(perRule, coverage)) console.log(line);
    return;
  }
  console.log(`Answer sheet since ${since || 'the start'}${until ? `, before ${until}` : ''}: ${coverage.rows} curator decisions, `
    + `${coverage.withRecord} with a record, ${coverage.withPage} with a cached page`);
  console.log('  verdict    rows  with page');
  for (const v of VERDICTS) {
    const c = coverage.byVerdict[v];
    console.log(`  ${v.padEnd(9)}${String(c.rows).padStart(6)}${String(c.withPage).padStart(11)}`);
  }
  if (!rules.length) console.log('\nNo rules registered.');
  for (const [name, t] of Object.entries(perRule)) {
    console.log(`\n${name}: acted ${t.acted} (${t.flagged} flags), agreed ${t.agreed}, wrong ${t.wrong} (${t.wrongDate} wrong date changes), abstained ${t.abstained}`);
    for (const x of t.examples) console.log(`    ${x.name} (${x.city}) [${x.verdict}] ${x.did} — ${x.url}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
