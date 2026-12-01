#!/usr/bin/env node
/**
 * One-time move to the new refresh flow (docs/superpowers/specs/2026-11-28-title-word-tiers-design.md,
 * "One-time move", "Organiser tech marks", "The AI tech pass").
 *
 *   node scripts/migrate/2026-11-new-flow.mjs --dry-run   counts only, writes nothing
 *   node scripts/migrate/2026-11-new-flow.mjs             does the move
 *
 * It starts from the built data/events.json, which is already the merged,
 * de-duplicated set with this cycle's rollover applied, and:
 *
 *   - locks every event as decided tech ("kept before the new workflow") and
 *     marks it "details done", so neither the AI tech pass nor the Luma
 *     description fetch ever runs on what is already here;
 *   - flags every record without feed_source as hand_checked, with an empty
 *     needs_curator and page_seen (step 1's first refresh fills page_seen);
 *   - splits data/feeds/registry.json into data/feeds/organisers.json (whom to
 *     follow and the tech mark) and data/feeds/cities.json (where to search);
 *   - deletes data/raw/ and registry.json, which nothing reads any more.
 *
 * It refuses to run once data/feeds/organisers.json exists: the move is made once.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { today } from '../lib/today.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EVENTS = join(ROOT, 'data', 'events.json');
const RAW = join(ROOT, 'data', 'raw');
const REGISTRY = join(ROOT, 'data', 'feeds', 'registry.json');
const ORGANISERS = join(ROOT, 'data', 'feeds', 'organisers.json');
const CITIES = join(ROOT, 'data', 'feeds', 'cities.json');

/** Every event decided tech and locked; records without feed_source become hand-checked. */
export function migrateEvents(events, on) {
  return events.map((e) => {
    const { source_file, ...rest } = e;   // the raw file it came from, deleted by this move
    const out = { ...rest };
    if (!e.feed_source) Object.assign(out, { hand_checked: true, needs_curator: '', page_seen: '' });
    return Object.assign(out, {
      tech_decision: true, decided_title: e.name, decided_on: on,
      decision_reason: 'kept before the new workflow', details_done: true,
    });
  });
}

/**
 * registry.json's sources -> organisers.json. Only a plain tech mark survives;
 * bans, automatic "not tech" marks and judge_each flags go, and every entry
 * starts a fresh tally.
 */
export function migrateOrganisers(sources) {
  return sources.map((s) => {
    const { tech, judgeEvents, checked, ...rest } = s;
    const out = { ...rest };
    if (tech === true && !judgeEvents) { out.tech = true; out.reason = 'marked before the new workflow'; }
    out.judged = { tech: 0, not_tech: 0 };
    out.titles_seen = [];
    return out;
  });
}

const ORGANISERS_ABOUT = 'Every organiser step 1 knows. "tech": true means followed: its calendar is read every run ' +
  'and its events skip the tech checks. Every other entry is an organiser with a tally, not read. "judged" counts the ' +
  'AI tech pass decisions on its events; 3 judged tech earns the mark (scripts/tech-pass/apply.mjs). The list only grows.';
const CITIES_ABOUT = 'Where step 1 searches Luma, Meetup, Eventbrite and Guild.host for new events.';

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === join(process.argv[1]);
if (isMain) {
  const DRY = process.argv.includes('--dry-run');
  if (existsSync(ORGANISERS)) {
    console.error('data/feeds/organisers.json already exists: the move has been made. Nothing was written.');
    process.exit(1);
  }
  const on = today();
  const data = JSON.parse(readFileSync(EVENTS, 'utf8'));
  const registry = JSON.parse(readFileSync(REGISTRY, 'utf8'));
  const events = migrateEvents(data.events, on);
  const organisers = migrateOrganisers(registry.sources || []);
  const rawFiles = existsSync(RAW) ? readdirSync(RAW).filter((f) => f.endsWith('.json')) : [];

  console.log(`events:      ${events.length} (${events.filter((e) => e.hand_checked).length} hand-checked, ` +
    `${events.filter((e) => !e.hand_checked).length} script-collected), all decided tech`);
  console.log(`organisers:  ${organisers.length} (${organisers.filter((o) => o.tech === true).length} marked tech and followed)`);
  console.log(`cities:      ${(registry.discovery || []).length}`);
  console.log(`to delete:   data/raw/ (${rawFiles.length} files: ${rawFiles.join(', ')}), data/feeds/registry.json`);
  if (DRY) { console.log('\n--dry-run: nothing written.'); process.exit(0); }

  writeFileSync(EVENTS, JSON.stringify({ ...data, events }, null, 2) + '\n', 'utf8');
  // Every sources-*.json here is already reflected in registry.json: recorded as
  // read, so step 1 (which reads each file once) does not re-mark what a later
  // file banned under the old rules.
  const sourcesRead = readdirSync(join(ROOT, 'data', 'review')).filter((f) => /^sources-.*\.json$/.test(f)).sort();
  writeFileSync(ORGANISERS, JSON.stringify({ _about: ORGANISERS_ABOUT, sources_read: sourcesRead, organisers }, null, 2) + '\n', 'utf8');
  writeFileSync(CITIES, JSON.stringify({ _about: CITIES_ABOUT, cities: registry.discovery || [] }, null, 2) + '\n', 'utf8');
  for (const f of rawFiles) rmSync(join(RAW, f));
  rmSync(REGISTRY);
  // Every patch file already here has been replayed into the data this move
  // starts from. The patch step now applies a file once (scripts/apply-patches.mjs
  // skips a file APPLIED.md names), so these are recorded as applied: replayed
  // over a record step 1 has since rolled over, an old update would undo it.
  const REVIEW = join(ROOT, 'data', 'review');
  const APPLIED = join(REVIEW, 'APPLIED.md');
  const patchFiles = readdirSync(REVIEW).filter((f) => f.endsWith('.json') && !/^(confirm|sources|discover|tech)-/.test(f)).sort();
  const prior = existsSync(APPLIED) ? readFileSync(APPLIED, 'utf8') : '# Applied review patches\n';
  writeFileSync(APPLIED, `${prior}\n## ${on} (move to the new refresh flow)\n\n` +
    patchFiles.map((f) => `- ${f}: FILE applied before the new workflow`).join('\n') + '\n', 'utf8');
  console.log('\nWrote data/events.json, data/feeds/organisers.json, data/feeds/cities.json; deleted data/raw/ and registry.json;' +
    ` recorded ${patchFiles.length} patch files as applied in data/review/APPLIED.md.`);
}
