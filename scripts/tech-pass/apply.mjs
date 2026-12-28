#!/usr/bin/env node
/**
 * AI tech pass, step 3 of 3: apply the tech-judge agents' decisions.
 *
 *   node scripts/tech-pass/apply.mjs [--date=YYYY-MM-DD] [--dry-run]
 *
 * For each round of the date not yet applied (lib.mjs roundsOf), reads every
 * data/review/tech-<date>[-r<k>]-b<n>.json with its batch file
 * tech-batch-<date>[-r<k>]-b<n>.json and applies them together (lib.mjs
 * applyDecisions): a decision is refused when its event is not in that batch,
 * is already decided, or is not true/false. Each applied decision locks the
 * event and counts toward its organiser's tally; three judged tech marks the
 * organiser (followed from the next step 1 run). Writes data/events.json,
 * data/feeds/organisers.json and data/review/tech-applied-<date>[-r<k>].json
 * per round (the counts the report step shows). The decision files stay as the record.
 *
 * Each round is applied once: a round with its tech-applied file is skipped, so
 * a second run changes nothing. A later round on the same date holds only events
 * still pending when it was prepared, and an event already decided is refused.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { today } from '../lib/today.mjs';
import { EVENTS_PATH, readEvents, writeEvents, assertUnchanged } from '../lib/events-file.mjs';
import { ORGANISERS_PATH, readOrganisersStamped, writeOrganisers } from '../feeds/lib/organisers.mjs';
import { applyDecisions, roundTag, roundsOf } from './lib.mjs';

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

const files = existsSync(REVIEW) ? readdirSync(REVIEW) : [];
const rounds = roundsOf(files, DATE);
const todo = rounds.filter((r) => !r.applied && r.decisions.length);
if (!todo.length) {
  const done = rounds.filter((r) => r.applied).map((r) => `tech-applied-${DATE}${roundTag(r.round)}.json`);
  console.log(done.length
    ? `The tech pass of ${DATE} is already applied (${done.join(', ')}); no round awaits applying. Nothing to do.`
    : `No decisions for ${DATE} in data/review/ (tech-${DATE}[-r<k>]-b<n>.json). Nothing to do.`);
  process.exit(0);
}

let { events, stamp: eventsStamp } = readEvents();
let { organisers, stamp: organisersStamp } = readOrganisersStamped();
const read = (f) => { try { return JSON.parse(readFileSync(join(REVIEW, f), 'utf8')); } catch (err) { return { error: err.message }; } };
const written = [];

for (const round of todo) {
  const tag = roundTag(round.round);
  const summary = { date: DATE, round: round.round, applied: 0, tech: 0, not_tech: 0, refused: [], marked: [], missing: [], unbatched: [] };
  console.log(`Round ${round.round} of ${DATE}`);
  for (const df of round.decisions) {
    const bf = df.replace(/^tech-/, 'tech-batch-');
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
  for (const bf of round.batches) {
    if (!round.decisions.includes(bf.replace(/^tech-batch-/, 'tech-'))) console.log(`${bf}: no decisions file — its events stay undecided (hidden)`);
  }
  console.log(`Applied ${summary.applied} (${summary.tech} tech, ${summary.not_tech} not tech) · refused ${summary.refused.length}` +
    ` · not decided ${summary.missing.length} · organisers marked ${summary.marked.length}`);
  summary.marked.forEach((id) => console.log(`  + ${id}`));
  written.push([`tech-applied-${DATE}${tag}.json`, summary]);
}

if (DRY) { console.log('\n--dry-run: nothing written.'); process.exit(0); }
// Both files are checked before either is written, so a refusal leaves both as they were.
assertUnchanged(EVENTS_PATH, eventsStamp);
assertUnchanged(ORGANISERS_PATH, organisersStamp);
writeEvents(events, EVENTS_PATH, { stamp: eventsStamp });
writeOrganisers(organisers, ORGANISERS_PATH, {}, { stamp: organisersStamp });
for (const [f, summary] of written) writeFileSync(join(REVIEW, f), JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log(`Wrote data/events.json, data/feeds/organisers.json, ${written.map(([f]) => `data/review/${f}`).join(', ')}`);
