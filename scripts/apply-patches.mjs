#!/usr/bin/env node
/**
 * The patch step: applies curators' fix files to data/events.json.
 *
 * Curators never edit data/events.json directly — they write fix files to
 * data/review/*.json, which keeps parallel agents from clobbering each other
 * and leaves a record of what each cycle changed and why. The ops, and every
 * check on them, are in scripts/lib/patch.mjs; this is the command line over it.
 *
 * Every file is applied once. Once applied (even if some of its ops were
 * refused), data/review/APPLIED.md names it on a "FILE" line and later runs
 * skip it; a correction goes in a new file. Replaying old files every run, as
 * the patch step once did, would now undo step 1's rollovers, since there is
 * one file and the rollover is written into it. A skipped file holding an op
 * APPLIED.md does not log (a pass name used twice) is warned about.
 *
 * Not patch files, never applied: confirm-*, sources-* (organisers, read by
 * step 1), discover-* (discovery logs) and tech-* (the AI tech pass's
 * decisions and batches, applied by scripts/tech-pass/apply.mjs), and any JSON
 * that is not an array of ops.
 *
 *   node scripts/apply-patches.mjs            # apply every new data/review/*.json
 *   node scripts/apply-patches.mjs --dry-run  # report without writing
 */
import { readdirSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { today } from './lib/today.mjs';
import { orderPatchFiles } from './lib/patch-order.mjs';
import { applyOps, appliedLines, appendApplied } from './lib/patch.mjs';
import { readEvents, writeEvents } from './lib/events-file.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EVENTS = join(ROOT, 'data', 'events.json');
const REVIEW_DIR = join(ROOT, 'data', 'review');
const APPLIED_LOG = join(REVIEW_DIR, 'APPLIED.md');

/**
 * This script writes data/events.json, so it must never write by accident:
 * unknown flags are an error, and --help only prints this usage.
 */
const USAGE = `usage: node scripts/apply-patches.mjs [--dry-run]

  (no flags)   apply every fix file in data/review/ not yet applied, to data/events.json
  --dry-run    report what would change, write nothing
  --help       show this message

Curators must not run this without --dry-run. Applying is the orchestrator's
step, after it has read the fixes.`;

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) { console.log(USAGE); process.exit(0); }
const unknown = argv.filter((a) => a !== '--dry-run');
if (unknown.length) {
  console.error(`Unknown option(s): ${unknown.join(' ')}. Nothing was written.\n\n${USAGE}`);
  process.exit(2);
}
const dryRun = argv.includes('--dry-run');
const TODAY = today();

if (!existsSync(REVIEW_DIR)) mkdirSync(REVIEW_DIR, { recursive: true });

const log = existsSync(APPLIED_LOG) ? readFileSync(APPLIED_LOG, 'utf8') : '';
const done = new Set([...log.matchAll(/^- (\S+): FILE /gm)].map((m) => m[1]));
const NOT_PATCHES = new Set(['verified.json', 'AUDIT.json', 'PROPOSED-moves.json', 'discovery-log.json', 'refresh-history.json']);
const fixFiles = readdirSync(REVIEW_DIR).filter((f) => f.endsWith('.json')
  && !/^(confirm|sources|discover|tech)-/.test(f) && !NOT_PATCHES.has(f));

// An applied file is skipped by name. A later pass that reused the name would
// lose its fixes without a word, so say so when the file holds an op the log
// does not: neither its reason nor a refusal of it.
const entries = log.split(/\r?\n(?=- |## )/);
for (const f of fixFiles.filter((x) => done.has(x))) {
  const logged = entries.filter((l) => l.startsWith(`- ${f}: `)).join('\n');
  let ops;
  try { ops = JSON.parse(readFileSync(join(REVIEW_DIR, f), 'utf8')); } catch { ops = null; /* unreadable: warned below */ }
  if (ops && !Array.isArray(ops)) continue;   // a log or a report, never a patch
  const known = (op) => (op?.reason && logged.includes(String(op.reason).trim()))
    || logged.includes(`REFUSED ${op?.action || '?'} ${op?.match?.name ?? op?.record?.name ?? '?'} (${op?.match?.city ?? op?.record?.city ?? '?'})`);
  if (ops?.every(known)) continue;
  console.log(`WARNING: ${f} was skipped — a file of that name is already in data/review/APPLIED.md, but its contents differ from what was applied. `
    + 'If it is a newer pass, save it under an unused name and apply again.');
}

const patchFiles = orderPatchFiles(fixFiles.filter((f) => !done.has(f)), TODAY);
if (!patchFiles.length) { console.log('No new fix files in data/review/ — nothing to do.'); process.exit(0); }

let { events, stamp } = readEvents(EVENTS);
const lines = [];
const totals = { add: 0, update: 0, remove: 0, resolve: 0, refused: 0 };

for (const pf of patchFiles) {
  let ops;
  try { ops = JSON.parse(readFileSync(join(REVIEW_DIR, pf), 'utf8')); }
  catch (err) { console.log(`\n${pf} — not valid JSON (${err.message}), skipping`); continue; }
  if (!Array.isArray(ops)) { console.log(`\n${pf} — not an operation array, skipping`); continue; }
  console.log(`\n${pf} — ${ops.length} operation(s)`);
  const r = applyOps(events, ops, { file: pf, today: TODAY });
  events = r.events;
  for (const a of r.applied) {
    totals[a.action]++;
    console.log(`  ${a.action.toUpperCase().padEnd(7)}${a.name} — ${a.city}  ${a.reason}`);
    for (const c of a.changes) console.log(`           ${c}`);
  }
  for (const x of r.refused) {
    totals.refused++;
    console.log(`  REFUSED ${x.op?.match?.name ?? x.op?.record?.name ?? '?'} — ${x.op?.match?.city ?? x.op?.record?.city ?? '?'}  ${x.why}`);
  }
  lines.push(...appliedLines(r.applied, r.refused), `${pf}: FILE ${r.applied.length} applied, ${r.refused.length} refused`);
}

console.log(`\nAdded ${totals.add} · updated ${totals.update} · removed ${totals.remove} · resolved ${totals.resolve} · refused ${totals.refused}`);
if (dryRun) { console.log('\n--dry-run: nothing written.'); process.exit(0); }

writeEvents(events, EVENTS, { stamp });
appendApplied(APPLIED_LOG, lines, TODAY);
console.log(`wrote data/events.json (${events.length} events); appended ${lines.length} lines to data/review/APPLIED.md`);
