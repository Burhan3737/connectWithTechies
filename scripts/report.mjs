#!/usr/bin/env node
/**
 * The report step, the last of a refresh cycle (script only).
 *
 *   node scripts/report.mjs [--since <ref>]     (default: HEAD, the last publish)
 *
 * Compares data/events.json with `git show <ref>:data/events.json` and writes
 * data/review/CHANGES.md — added, removed (by reason, every one listed),
 * re-dated, hand-checked and script-collected apart, plus a "This cycle"
 * section: step 1's tech-check counts and source health, the hand-checked
 * refresh, what is left for the optional curator skills, the patch step's
 * fixes, and the AI tech pass — and upserts a row
 * in data/review/refresh-history.json.
 *
 * Then the safety check: it exits 1, listing them, if any shipped record
 * (tech_decision: true) has no name, no http(s) link, no city, or a country
 * other than the United States or Canada. Fix those before publishing.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { today as todayInDirectory } from './lib/today.mjs';
import { readEvents } from './lib/events-file.mjs';
import { diffEvents, changesMarkdown, historyRow, upsertHistory, delistings, safetyProblems, lastCuratorDiscovery } from './lib/changes.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REVIEW = join(ROOT, 'data', 'review');
const USAGE = 'usage: node scripts/report.mjs [--since <git ref>]   (default HEAD)';

const args = process.argv.slice(2);
if (args.includes('--help')) { console.log(USAGE); process.exit(0); }
let ref = 'HEAD';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--since' && args[i + 1]) ref = args[++i];
  else if (args[i].startsWith('--since=')) ref = args[i].slice(8);
  else { console.error(`Unknown option: ${args[i]}\n${USAGE}`); process.exit(2); }
}
const today = todayInDirectory();
if (!existsSync(REVIEW)) mkdirSync(REVIEW, { recursive: true });

const { events } = readEvents();
const readJson = (p, d = null) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return d; } };

let before = null, since = '', base = '', sinceDate = '';
try {
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  before = JSON.parse(git('show', `${ref}:data/events.json`)).events;
  // A commit names its date; a bare tree (any tree-ish works for git show) has none.
  try {
    [base, since, sinceDate] = git('log', '-1', '--format=%h%n%h (%ad)%n%ad', '--date=short', ref, '--', 'data/events.json').trim().split('\n');
  } catch { /* not a commit */ }
  if (!base) { base = git('rev-parse', '--short', ref).trim(); since = base; sinceDate = ''; }
} catch { /* not a git checkout, or no such ref: nothing to compare with */ }

/* ---- This cycle ----------------------------------------------------------- */

const cycle = [];
const run = readJson(join(ROOT, 'data', 'feeds', 'last-run.json'), {});
if (run.run_on) {
  const c = run.counts || {};
  cycle.push(`**Step 1** (${run.run_on}): ${run.totals?.candidates ?? '?'} collected, ` +
    `kept by sure terms ${c.title_sure ?? 0}, by hint terms ${c.title_hint ?? 0}, by hint + non-tech terms ${(c.title_mixed ?? 0) + (c.context_mixed ?? 0)}, by context ${c.context ?? 0}, ` +
    `from tech boards ${c.board ?? 0}, from marked organisers ${c.organiser ?? 0}, kept as undecided ${c.undecided ?? 0}; ` +
    `dropped by title ${c.dropped_title ?? 0}, by context ${c.dropped_context ?? 0}. ` +
    `Re-judged after a title change: ${(run.unlocked || []).length}. ` +
    // Sure-word titles skip the AI pass (maintainer, 2026-12-01): step 1 decides them and tallies their organisers.
    `Step 1 decided tech on a sure title term: ${c.decided_sure ?? 0} (skip the AI pass); organisers marked from these: ${(run.marked || []).length}.`);
  const h = run.handchecked;
  if (h) {
    cycle.push('', `**Hand-checked refresh:** ${h.visited} visited — ${h.unchanged} unchanged, ${h.confirmed} confirmed, ` +
      `${h.updated} updated by script, ${h.rolled_over} rolled over, ${h.updated_from_feed ?? 0} updated from a feed, ${h.to_curator} flagged for a curator, ` +
      `${h.feed_leads ?? 0} flagged with a feed's possible date, ${h.unreadable} unreadable, ${h.refused} fixes refused.`);
  }
  const health = [...(run.health || []), ...(run.failedSources || []).length ? [`${run.failedSources.length} source(s) failed (data/feeds/last-run.json)`] : []];
  if (health.length) cycle.push('', '**Source health:**', '', ...health.map((w) => `- ${w}`));
}
const needs = events.filter((e) => e.hand_checked === true && e.needs_curator);
// Curators are not part of the cycle, so the report is what reminds the maintainer of them.
const searched = lastCuratorDiscovery(REVIEW);
const ago = searched && Math.round((Date.parse(today) - Date.parse(searched)) / 86400000);
cycle.push('', `**Curators (optional):** ${needs.length} hand-checked event(s) flagged${needs.length ? ' — run /curate-events to settle them' : ''}. ` +
  `Curator discovery ${searched ? `last ran ${searched} (${ago} days ago)` : 'has not run yet'} — run /discover-events to look for new events.`);

// The patch step's log since the last publish: curators' fixes and step 1's own.
const applied = existsSync(join(REVIEW, 'APPLIED.md')) ? readFileSync(join(REVIEW, 'APPLIED.md'), 'utf8') : '';
const sections = applied.split(/^## /m).slice(1).filter((s) => /^\d{4}-\d{2}-\d{2}/.test(s) && (!sinceDate || s.slice(0, 10) >= sinceDate));
const lines = sections.flatMap((s) => s.split('\n').filter((l) => /^- \S+: [A-Z]+ /.test(l)));
const tallyOps = (ls) => ['ADD', 'UPDATE', 'REMOVE', 'RESOLVE', 'REFUSED'].map((a) => `${a.toLowerCase()} ${ls.filter((l) => new RegExp(`^- \\S+: ${a} `).test(l)).length}`).join(', ');
const step1 = lines.filter((l) => /^- step1-refresh-/.test(l));
const curators = lines.filter((l) => !/^- step1-refresh-/.test(l) && !/: FILE /.test(l));
cycle.push('', `**Patch step** (APPLIED.md since ${sinceDate || 'the start'}): curators' fixes ${tallyOps(curators)}; step 1's own ${tallyOps(step1)}.`);

const techFiles = existsSync(REVIEW) ? readdirSync(REVIEW).filter((f) => /^tech-applied-\d{4}-\d{2}-\d{2}(-r\d+)?\.json$/.test(f) && (!sinceDate || f.slice(13, 23) >= sinceDate)).sort((a, b) => a.slice(13, -5).localeCompare(b.slice(13, -5))) : [];
if (techFiles.length) {
  const t = techFiles.map((f) => readJson(join(REVIEW, f), {}));
  const sum = (k) => t.reduce((n, x) => n + (Array.isArray(x[k]) ? x[k].length : x[k] || 0), 0);
  cycle.push('', `**AI tech pass** (${techFiles.map((f) => f.slice(13, -5)).join(', ')}): ${sum('applied')} applied — ${sum('tech')} judged tech, ` +
    `${sum('not_tech')} judged not tech; ${sum('refused')} refused; ${sum('missing')} left undecided; ${sum('marked')} organiser(s) marked tech.`);
} else {
  cycle.push('', '**AI tech pass:** not applied since the last publish.');
}

/* ---- the comparison --------------------------------------------------------- */

const diff = before && diffEvents(before, events, { today });
writeFileSync(join(REVIEW, 'CHANGES.md'), changesMarkdown(diff, { since, today, cycle }), 'utf8');
if (diff) {
  const HISTORY = join(REVIEW, 'refresh-history.json');
  const rows = readJson(HISTORY, { refreshes: [] }).refreshes || [];
  writeFileSync(HISTORY, JSON.stringify({ refreshes: upsertHistory(rows, historyRow(diff, { base, today })) }, null, 1) + '\n', 'utf8');
  console.log(`Changes: ${diff.before} → ${diff.after} events shown; ${diff.added.length} added, ${diff.removed.length} removed, ` +
    `${diff.redated.length} re-dated since ${since}; held back ${diff.hidden.undecided} undecided, ${diff.hidden.not_tech} not tech`);
  const failed = new Set((run.failedSources || []).map((s) => String(s).split(/[:]/)[0]));
  for (const d of delistings(diff, before, failed)) {
    console.log(`  ! ${d.source}: ${d.removed} of ${d.held} no longer listed${d.failed ? ' (a source failed this run)' : ''}`);
  }
} else {
  console.log(`Changes: no data/events.json at ${ref} to compare with`);
}
console.log('Wrote data/review/CHANGES.md' + (diff ? ', data/review/refresh-history.json' : ''));

const problems = safetyProblems(events);
if (problems.length) {
  console.error(`\nSAFETY CHECK FAILED: ${problems.length} shipped record(s) would publish broken — fix them before publishing:`);
  problems.slice(0, 100).forEach((p) => console.error(`  ! ${p}`));
  if (problems.length > 100) console.error(`  ... and ${problems.length - 100} more`);
  process.exit(1);
}
console.log(`Safety check: ${events.filter((e) => e.tech_decision === true).length} shipped records, none broken.`);
