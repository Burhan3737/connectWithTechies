#!/usr/bin/env node
/**
 * Evaluation suite for the new refresh flow
 * (docs/superpowers/specs/2026-11-28-title-word-tiers-design.md,
 *  docs/superpowers/plans/2026-11-30-new-refresh-flow.md).
 *
 *   node evals/new-flow/run.mjs                 all offline cases (no network)
 *   node evals/new-flow/run.mjs --area=3        one area (1-7)
 *   node evals/new-flow/run.mjs --case=3.05     one case (comma-separated for several)
 *   node evals/new-flow/run.mjs --live          also the live step-1 smoke run (network)
 *   node evals/new-flow/run.mjs --keep          keep the sandboxes for inspection
 *
 * One line per case: PASS / FAIL / ERROR, the case id, the title, then expected vs actual.
 * A per-area summary follows. Exit code 1 on any FAIL or ERROR.
 */
import { configure, cleanup, short } from './lib/harness.mjs';
import area1 from './cases/1-tech-check.mjs';
import area2 from './cases/2-patch.mjs';
import area3 from './cases/3-merge.mjs';
import area4 from './cases/4-handchecked.mjs';
import area5 from './cases/5-tech-pass.mjs';
import area6 from './cases/6-report.mjs';
import area7 from './cases/7-migration.mjs';
import live from './cases/live.mjs';

const args = process.argv.slice(2);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const LIVE = args.includes('--live');
const onlyAreas = new Set((opt('area') || '').split(',').filter(Boolean));
const onlyCases = new Set((opt('case') || '').split(',').filter(Boolean));
configure({ keep: args.includes('--keep') });

const areas = [area1, area2, area3, area4, area5, area6, area7, ...(LIVE ? [live] : [])]
  .filter((a) => !onlyAreas.size || onlyAreas.has(a.area));

const DEFAULT_TIMEOUT = 60_000;
function withTimeout(p, ms, id) {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`timed out after ${ms / 1000}s`)), ms); })])
    .finally(() => clearTimeout(t));
}

const summary = [];
let bad = 0;
const t0 = Date.now();
console.log(`new-flow evals — ${LIVE ? 'offline + live' : 'offline only'}\n`);
for (const area of areas) {
  const cases = area.cases.filter((c) => !onlyCases.size || onlyCases.has(c.id));
  if (!cases.length) continue;
  console.log(`Area ${area.area}: ${area.name}`);
  const tally = { PASS: 0, FAIL: 0, ERROR: 0 };
  for (const c of cases) {
    let status, detail;
    try {
      const r = await withTimeout(Promise.resolve().then(() => c.run()), c.timeout || DEFAULT_TIMEOUT, c.id);
      status = r.pass ? 'PASS' : 'FAIL';
      detail = `expected: ${short(r.expected, 220)} | actual: ${short(r.actual, 260)}`;
    } catch (err) {
      status = 'ERROR';
      detail = err?.notImplemented ? err.message : `${err?.name || 'Error'}: ${short(String(err?.message || err), 300)}`;
    }
    tally[status]++;
    if (status !== 'PASS') bad++;
    console.log(`${status.padEnd(5)} ${c.id.padEnd(5)} ${c.title} — ${detail}`);
  }
  summary.push({ area: area.area, name: area.name, ...tally });
  console.log('');
}

console.log('Summary');
for (const s of summary) {
  console.log(`  Area ${s.area.padEnd(2)} ${s.name.padEnd(48)} ${String(s.PASS).padStart(3)} pass ${String(s.FAIL).padStart(3)} fail ${String(s.ERROR).padStart(3)} error`);
}
const tot = summary.reduce((a, s) => ({ PASS: a.PASS + s.PASS, FAIL: a.FAIL + s.FAIL, ERROR: a.ERROR + s.ERROR }), { PASS: 0, FAIL: 0, ERROR: 0 });
console.log(`  Total   ${tot.PASS} pass, ${tot.FAIL} fail, ${tot.ERROR} error in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
const where = cleanup();
if (args.includes('--keep') && where) console.log(`  Sandboxes kept in ${where}`);
process.exit(bad ? 1 : 0);
