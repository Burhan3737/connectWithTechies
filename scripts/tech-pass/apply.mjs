#!/usr/bin/env node
/**
 * AI tech pass, step 3 of 3: apply the tech-judge agents' decisions.
 *
 *   node scripts/tech-pass/apply.mjs [--date=YYYY-MM-DD] [--dry-run]
 *
 * Reads every data/review/tech-<date>-b<n>.json with its batch file
 * tech-batch-<date>-b<n>.json and applies them together (lib.mjs
 * applyDecisions): a decision is refused when its event is not in that batch,
 * is already decided, or is not true/false. Each applied decision locks the
 * event and counts toward its organiser's tally; three judged tech marks the
 * organiser (followed from the next step 1 run). Writes data/events.json,
 * data/feeds/organisers.json and data/review/tech-applied-<date>.json (the
 * counts the report step shows). The decision files stay as the record.
 *
 * A date is applied once: a second run finds tech-applied-<date>.json and stops.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { today } from '../lib/today.mjs';
import { readEvents, writeEvents } from '../lib/events-file.mjs';
import { readOrganisers, writeOrganisers } from '../feeds/lib/organisers.mjs';
import { applyDecisions } from './lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REVIEW = join(ROOT, 'data', 'review');
const USAGE = 'usage: node scripts/tech-pass/apply.mjs [--date=YYYY-MM-DD] [--dry-run]';

const args = process.argv.slice(2);
if (args.includes('--help')) { console.log(USAGE); process.exit(0); }
const unknown = args.filter((a) => a !== '--dry-run' && !/^--date=/.test(a));
if (unknown.length) { console.error(`Unknown option(s): ${unknown.join(' ')}\n${USAGE}`); process.exit(2); }
const DRY = args.includes('--dry-run');
const DATE = args.find((a) => a.startsWith('--date='))?.split('=')[1] || today();
if (!/^\d{4}-\d{2}-\d{2}$/.test(DATE)) { console.error(`--date must be YYYY-MM-DD\n${USAGE}`); process.exit(2); }

const SUMMARY = join(REVIEW, `tech-applied-${DATE}.json`);
if (existsSync(SUMMARY)) { console.log(`The tech pass of ${DATE} is already applied (${SUMMARY}). Nothing to do.`); process.exit(0); }

const files = existsSync(REVIEW) ? readdirSync(REVIEW) : [];
const num = (f) => Number(f.match(/-b(\d+)\.json$/)?.[1]);
const batchFiles = files.filter((f) => new RegExp(`^tech-batch-${DATE}-b\\d+\\.json$`).test(f)).sort((a, b) => num(a) - num(b));
const decisionFiles = files.filter((f) => new RegExp(`^tech-${DATE}-b\\d+\\.json$`).test(f)).sort((a, b) => num(a) - num(b));
if (!decisionFiles.length) { console.log(`No decisions for ${DATE} in data/review/ (tech-${DATE}-b<n>.json). Nothing to do.`); process.exit(0); }

let { events } = readEvents();
let organisers = readOrganisers();
const summary = { date: DATE, applied: 0, tech: 0, not_tech: 0, refused: [], marked: [], missing: [], unbatched: [] };
const read = (f) => { try { return JSON.parse(readFileSync(join(REVIEW, f), 'utf8')); } catch (err) { return { error: err.message }; } };

for (const df of decisionFiles) {
  const bf = `tech-batch-${DATE}-b${num(df)}.json`;
  const batch = read(bf), decisions = read(df);
  if (!Array.isArray(batch)) { summary.unbatched.push(df); console.log(`${df}: no batch file ${bf} — every decision refused`); continue; }
  if (!Array.isArray(decisions)) { summary.refused.push({ file: df, why: `not a decision array (${decisions.error || 'object'})` }); console.log(`${df}: not a decision array`); continue; }
  const ids = new Set(batch.map((e) => e.feed_id));
  const r = applyDecisions(events, organisers, decisions, ids, { today: DATE });
  events = r.events;
  organisers = r.organisers;
  const decidedIds = new Set(r.applied.map((a) => a.feed_id));
  const missing = batch.filter((e) => !decidedIds.has(e.feed_id) && !decisions.some((d) => d?.feed_id === e.feed_id));
  summary.applied += r.applied.length;
  summary.tech += r.applied.filter((a) => a.tech_decision).length;
  summary.not_tech += r.applied.filter((a) => !a.tech_decision).length;
  summary.refused.push(...r.refused.map((x) => ({ file: df, ...x })));
  summary.marked.push(...r.marked);
  summary.missing.push(...missing.map((e) => e.feed_id));
  console.log(`${df}: ${r.applied.length} applied (${r.applied.filter((a) => a.tech_decision).length} tech), ` +
    `${r.refused.length} refused, ${missing.length} not decided, ${r.marked.length} organiser(s) marked`);
  for (const x of r.refused) console.log(`  REFUSED ${x.feed_id}: ${x.why}`);
}
for (const bf of batchFiles) {
  if (!decisionFiles.includes(`tech-${DATE}-b${num(bf)}.json`)) console.log(`${bf}: no decisions file — its events stay undecided (hidden)`);
}

console.log(`\nApplied ${summary.applied} (${summary.tech} tech, ${summary.not_tech} not tech) · refused ${summary.refused.length}` +
  ` · not decided ${summary.missing.length} · organisers marked ${summary.marked.length}`);
summary.marked.forEach((id) => console.log(`  + ${id}`));
if (DRY) { console.log('\n--dry-run: nothing written.'); process.exit(0); }
writeEvents(events);
writeOrganisers(organisers);
writeFileSync(SUMMARY, JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log(`Wrote data/events.json, data/feeds/organisers.json, data/review/tech-applied-${DATE}.json`);
