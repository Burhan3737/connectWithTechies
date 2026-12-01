#!/usr/bin/env node
/**
 * AI tech pass, step 1 of 3: write the batches the tech-judge agents read.
 *
 *   node scripts/tech-pass/prepare.mjs [--date=YYYY-MM-DD] [--seed=N] [--limit=N]
 *
 * Every script-collected event in data/events.json that is still undecided and
 * whose organiser is not marked tech (lib.mjs pending), shuffled with the seed
 * (default: taken from the date and round, so a re-run gives the same batches)
 * and cut into batches of at most 150, written to
 * data/review/tech-batch-<date>[-r<k>]-b<n>.json. Each row holds the event's own
 * fields only; the agents do not open pages.
 *
 * Then dispatch one tech-judge agent per batch file (.claude/agents/tech-judge.md);
 * each writes data/review/tech-<date>[-r<k>]-b<n>.json. Then scripts/tech-pass/apply.mjs.
 *
 * Rounds (lib.mjs roundsOf): the first prepare of a date is round 1 (no -r tag).
 * Once a round is applied, the next prepare that date starts round k+1 with the
 * events still pending. A round not yet judged is replaced; a round with
 * decisions but not applied is refused (apply it first).
 */
import { readdirSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { today } from '../lib/today.mjs';
import { readEvents } from '../lib/events-file.mjs';
import { readOrganisers } from '../feeds/lib/organisers.mjs';
import { pending, batches, seedOf, roundTag, roundsOf } from './lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REVIEW = join(ROOT, 'data', 'review');
const USAGE = 'usage: node scripts/tech-pass/prepare.mjs [--date=YYYY-MM-DD] [--seed=N] [--limit=N]';

const args = process.argv.slice(2);
if (args.includes('--help')) { console.log(USAGE); process.exit(0); }
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
const unknown = args.filter((a) => !/^--(date|seed|limit)=/.test(a));
if (unknown.length) { console.error(`Unknown option(s): ${unknown.join(' ')}\n${USAGE}`); process.exit(2); }
const DATE = opt('date') || today();
if (!/^\d{4}-\d{2}-\d{2}$/.test(DATE)) { console.error(`--date must be YYYY-MM-DD\n${USAGE}`); process.exit(2); }
const LIMIT = opt('limit') !== undefined ? Number(opt('limit')) : Infinity;

if (!existsSync(REVIEW)) mkdirSync(REVIEW, { recursive: true });
const last = roundsOf(readdirSync(REVIEW), DATE).at(-1);
if (last && !last.applied && last.decisions.length) {
  console.error(`Decisions already exist for ${DATE} round ${last.round} (${last.decisions.join(', ')}), not yet applied: not replacing its batches. Run scripts/tech-pass/apply.mjs --date=${DATE}.`);
  process.exit(1);
}
const ROUND = !last ? 1 : last.applied ? last.round + 1 : last.round;
const TAG = roundTag(ROUND);
const SEED = opt('seed') !== undefined ? Number(opt('seed')) : seedOf(DATE + TAG);
if (!Number.isFinite(SEED) || !(LIMIT >= 0)) { console.error(`--seed and --limit must be numbers\n${USAGE}`); process.exit(2); }
if (last && last.round === ROUND) for (const f of last.batches) rmSync(join(REVIEW, f));

const { events } = readEvents();
const organisers = readOrganisers();
const todo = pending(events, organisers);
// Shuffled first, so --limit takes a random sample, not the first events in the file.
const chosen = batches(todo, { size: Number.MAX_SAFE_INTEGER, seed: SEED })[0]?.slice(0, LIMIT) || [];
const cut = batches(chosen, { size: 150, seed: SEED });

const row = (e) => ({
  feed_id: e.feed_id, name: e.name, feed_organiser: e.feed_organiser || '',
  feed_calendar_description: e.feed_calendar_description || '', feed_hosts: e.feed_hosts || [],
  feed_guest_count: e.feed_guest_count ?? null, venue: e.venue || '', city: e.city, type: e.type || '',
  description: e.description || '',
});
cut.forEach((b, i) => writeFileSync(join(REVIEW, `tech-batch-${DATE}${TAG}-b${i + 1}.json`), JSON.stringify(b.map(row), null, 2) + '\n', 'utf8'));

console.log(`Pending: ${todo.length} undecided script-collected event(s) from organisers not marked tech`);
console.log(`Prepared round ${ROUND} of ${DATE}: ${chosen.length} event(s) in ${cut.length} batch(es) (seed ${SEED})${Number.isFinite(LIMIT) ? `, --limit=${LIMIT}` : ''}`);
cut.forEach((b, i) => console.log(`  data/review/tech-batch-${DATE}${TAG}-b${i + 1}.json  ${b.length} events -> tech-${DATE}${TAG}-b${i + 1}.json`));
if (cut.length) console.log(`\nDispatch one tech-judge agent per batch, then: node scripts/tech-pass/apply.mjs --date=${DATE}`);
