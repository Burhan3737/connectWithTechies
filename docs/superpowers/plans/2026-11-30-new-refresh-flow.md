# New refresh flow — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the refresh pipeline with the approved design: one events file, a three-list tech check, hand-checked events refreshed every run, an AI tech pass with locked decisions, organiser tech marks earned from a tally, and a script-only report.

**Architecture:** `data/events.json` becomes the single source of every event (hand-checked ones flagged `hand_checked: true`); step 1 (`scripts/feeds/run.mjs`) writes script-collected events into it and refreshes hand-checked ones through the patch library; the AI tech pass is a prepare script → `tech-judge` agents (Sonnet) → apply script; organisers live in `data/feeds/organisers.json` (mark `tech: true` = followed and skips checks). The build, ledger and audit are removed.

**Tech Stack:** Node 22 ES modules, no new dependencies; tests in the existing `ok()` selftest style (`scripts/selftest.mjs`, `scripts/feeds/selftest.mjs`) plus vitest for `web/`.

**Spec:** `docs/superpowers/specs/2026-11-28-title-word-tiers-design.md` — read it in full first. Where it disagrees with itself, the later-dated decision wins.

## Global Constraints

- **Do not commit, push, or change git config.** Leave every change in the working tree on branch `feature/new-refresh-flow`; the orchestrator reviews and commits. Ignore every "Commit" habit from the sub-skill.
- **Do not touch `evals/`** — another agent is writing evaluations there in parallel. Do not touch `.agentTempWork/` except to read the reference matcher named in Task 1.
- Tests must make **no network requests**. Real network use is limited to Task 10's smoke run and Task 7's one-off endpoint check, at the existing 1.2 s per-host gap.
- No new npm dependencies. Node built-ins only in scripts.
- Field names, exactly: `hand_checked`, `needs_curator`, `page_seen`, `tech_decision`, `decided_title`, `decided_on`, `decision_reason`, `details_done`, `feed_organiser_id`, `feed_hosts`, `feed_calendar_description`, `feed_guest_count`. Organiser fields: `id`, `tech`, `url`, `judged: { tech, not_tech }`, `titles_seen`, `reason`.
- An event is **decided (locked)** iff `typeof tech_decision === 'boolean'`. The site ships an event iff `tech_decision === true`.
- Stand-in organiser ID form: `title:<feed_source>:<city>:<event title>`; stand-ins never earn a tech mark.
- Mark rule: an organiser earns `tech: true` when `judged.tech >= 3`. A "not tech" judgement neither counts toward 3 nor blocks.
- Luma description: fetched once per event, only when the event has no prior record with `details_done: true`; capped at 600 characters.
- Batches for the AI pass: shuffled with a seed, ~150 events each, never grouped by organiser.
- Decision files must not start with `confirm-`, `sources-` or `discover-`.
- Windows host: shell out to `curl` the way existing scripts do; paths via `node:path`.

## Review Focus

1. **Running step 1 twice in a row** must leave hand-checked events untouched, keep every lock, and create no duplicate events. → test in Task 8 (`two runs: second run changes nothing`).
2. **A source that fails mid-run** must keep its events and their locks (absence after a failed read is not a take-down). → test in Task 8 (`failed source keeps its events and locks`).
3. **A series** (`feed_id` `series:<hash>`) must keep its lock across runs even as its next session changes. → test in Task 8 (`series keeps its lock when its next date moves`).
4. **A fix that would make a hand-checked record invalid** (bad date, end before start, future `last_date`) must be refused, not half-applied. → test in Task 4 (`update producing an invalid record is refused`).
5. **An event with `tech_decision: false` or undecided** must never reach the shipped site file. → test in Task 11 (`slimDataset drops undecided and not-tech events`).

---

### Task 1: Word lists and the term matcher

**Files:**
- Create: `data/feeds/word-lists.json` (moved from `docs/relevance/word-lists.json` with `git mv`; update the path mentioned in `docs/relevance/word-lists-review.md` and the spec)
- Create: `scripts/feeds/lib/terms.mjs`
- Test: `scripts/feeds/selftest.mjs`

**Interfaces:**
- Produces: `loadLists(path?: string) -> { sure: string[], hint: string[], nontech: string[] }` (default path `data/feeds/word-lists.json`, cached); `classifyText(text: string, lists) -> { verdict: 'sure' | 'hint' | 'drop' | 'none', sure: string[], hint: string[], nontech: string[] }` where `verdict` is `sure` if any sure term, else `drop` if hint and non-tech terms, else `hint` if hint terms, else `drop` if only non-tech terms, else `none`.

- [ ] **Step 1: Write failing tests** in `scripts/feeds/selftest.mjs` under `console.log('\nTerm matcher')`, using the real lists:
  - `classifyText('AI Agent for Real Estate', L).verdict === 'sure'` and `.sure` includes `'ai agent'` (longest match wins over `ai`)
  - `classifyText('Founders Yoga Morning', L).verdict === 'drop'` with `hint` including `'founders'` and `nontech` including `'yoga'`
  - `classifyText('Yoga Founders Software Product Event', L).verdict === 'sure'`
  - `classifyText('AI Night', L).verdict === 'hint'`
  - `classifyText('Donation Yoga Class', L).verdict === 'drop'` with empty `hint`
  - `classifyText('Keychain Party', L).verdict === 'none'`
  - `classifyText('Claude Code Meetup', L).verdict === 'sure'`; `classifyText('Claude', L).verdict === 'hint'`
  - matching is whole-word: `classifyText('Said hello', L).hint` does not include `'ai'`
- [ ] **Step 2: Run** `node scripts/feeds/selftest.mjs` — expect the new checks to FAIL (module missing).
- [ ] **Step 3: Implement `scripts/feeds/lib/terms.mjs`.** Port the matcher from `.agentTempWork/wl2/engine2.mjs` and `.agentTempWork/wl2/lib.mjs` (reference only; it is gitignored): lower-case, whole-word, punctuation-split copy, longest span wins, **no false-friends step**. `loadLists` reads the JSON's `sure[].term`, `hint[].term`, `nontech[].term`.
- [ ] **Step 4: Run** `node scripts/feeds/selftest.mjs` — expect all checks PASS.

### Task 2: The new tech check in step 1

**Files:**
- Modify: `scripts/feeds/lib/relevance.mjs` (replace the whole judging model)
- Delete: `scripts/feeds/lib/bans.mjs` (withdrawn by the spec); remove its import, `banStep`, and `pendingBans` from `scripts/feeds/run.mjs`, and its selftest block "Organiser bans need the maintainer's approval" from `scripts/feeds/selftest.mjs`
- Test: `scripts/feeds/selftest.mjs` (replace the old "Relevance" block)

**Interfaces:**
- Consumes: `loadLists`, `classifyText` (Task 1)
- Produces: `judge(e, { sourceIsTech?: boolean, organiserIsTech?: boolean, lists }) -> { keep: boolean, undecided: boolean, by: 'board' | 'organiser' | 'title' | 'context' | 'none', reason: string }`. `e` has `title`, `description`, `calendarDescription`, `hosts` (string array). Remove `judgeOrganiser`, `STRONG`, `NEGATIVE`, `HARD_NEGATIVE`, `FALSE_FRIENDS` and the `platformTech` route.

Order (spec, "Decision order" + option 3a): board → keep (`by:'board'`); organiser marked tech → keep (`by:'organiser'`); title verdict `sure`/`hint` → keep, `drop` → drop (`by:'title'`); title `none` → the same `classifyText` on `description + ' ' + calendarDescription + ' ' + hosts.join(' ')` (`by:'context'`); still `none` → keep with `undecided: true` (`by:'none'`). `reason` names the terms, e.g. `"title: hint founders + non-tech yoga"`.

- [ ] **Step 1: Write failing tests** (`console.log('\nTech check')`):
  - board event with a non-tech title (`'Wine Tasting'`, `sourceIsTech: true`) → `keep && by === 'board'`
  - organiser-marked `'Founders Poker Night'` → `keep && by === 'organiser'`
  - `'Founders Poker Night'` unmarked → `!keep && by === 'title'`
  - `'Runtime by Modal'` with `calendarDescription: 'AI infrastructure that developers love'` → `keep && by === 'context' && !undecided`
  - `'Keychain Party'` with empty context → `keep && undecided && by === 'none'`
  - `'Keychain Party'` with `description: 'yoga and wine tasting'` → `!keep && by === 'context'`
  - a title verdict is never overridden by context: `'AI Night'` with `description: 'yoga yoga'` → `keep && by === 'title'`
- [ ] **Step 2: Run** `node scripts/feeds/selftest.mjs` — new checks FAIL.
- [ ] **Step 3: Rewrite `judge`** in `scripts/feeds/lib/relevance.mjs` to the interface above; delete the old lists and `judgeOrganiser`.
- [ ] **Step 4: Run** `node scripts/feeds/selftest.mjs` — PASS (fix or delete old relevance checks that encoded the old model).

### Task 3: One-time migration to the new layout

**Files:**
- Create: `scripts/migrate/2026-11-new-flow.mjs`
- Test: `scripts/selftest.mjs` (sandboxed copy, like the existing apply-patches block)
- Data (produced by running it): `data/events.json` (transformed), `data/feeds/organisers.json`, `data/feeds/cities.json`; deleted: `data/raw/*.json`, `data/feeds/registry.json`

**Interfaces:**
- Produces: `migrateEvents(events, today) -> events`, `migrateOrganisers(registrySources) -> organisers[]`, exported for tests; CLI `node scripts/migrate/2026-11-new-flow.mjs [--dry-run]` that refuses to run if `data/feeds/organisers.json` exists.

Rules (spec, "One-time move", "Organiser tech marks", "AI tech pass"):
- Start from the current built `data/events.json` (it is already the merged, de-duplicated set; its rollover is the state to keep).
- Every event: `tech_decision: true`, `decided_title: name`, `decided_on: today`, `decision_reason: 'kept before the new workflow'`, `details_done: true`.
- Events without `feed_source`: `hand_checked: true`, `needs_curator: ''`, `page_seen: ''`.
- Organisers from `registry.json` `sources`: `tech: true` only where `tech === true && !judgeEvents` (reason `'marked before the new workflow'`); every other entry keeps its fields but has no `tech` key; all get `judged: { tech: 0, not_tech: 0 }`, `titles_seen: []`; drop `judgeEvents`, `checked`.
- `data/feeds/organisers.json` = `{ "_about": "...", "organisers": [...] }`; `data/feeds/cities.json` = `{ "_about": "...", "cities": registry.discovery }`.
- Then `git rm` the 10 files in `data/raw/` and `data/feeds/registry.json`.

- [ ] **Step 1: Write failing tests** (`console.log('\none-time migration')`): a hand-checked record gets `hand_checked === true` and `tech_decision === true`; a feed record gets `tech_decision === true` and no `hand_checked`; a registry entry `{tech:true}` → `tech === true`; `{tech:true, judgeEvents:true}` → no `tech`; `{tech:false, reason:'retired by x'}` → no `tech`; every organiser has `judged.tech === 0`.
- [ ] **Step 2: Run** `node scripts/selftest.mjs` — FAIL.
- [ ] **Step 3: Implement** the script.
- [ ] **Step 4: Run** `node scripts/selftest.mjs` — PASS.
- [ ] **Step 5: Run it for real:** `node scripts/migrate/2026-11-new-flow.mjs --dry-run`, read the counts (expect ~19,582 events, 1,223 hand-checked, ~1,473 organisers with `tech: true`, 47 cities), then run without `--dry-run`.

### Task 4: Events-file library and the patch step on `data/events.json`

**Files:**
- Create: `scripts/lib/events-file.mjs`, `scripts/lib/patch.mjs`
- Modify: `scripts/apply-patches.mjs` (becomes a thin CLI over `patch.mjs`), `scripts/lib/record.mjs` (no longer reads `data/raw/`)
- Test: `scripts/selftest.mjs` (rewrite the "apply-patches (sandboxed copy)" block)

**Interfaces:**
- Produces (`events-file.mjs`): `EVENTS_PATH`; `readEvents(path = EVENTS_PATH) -> { meta, events }`; `writeEvents(events, path = EVENTS_PATH)` (sort by city then date desc, recompute `generated_on`, `event_count`, `city_count`, `sort_date`); `isHandChecked(e)`; `isDecided(e)`; `shownOnSite(e)` (`tech_decision === true`); `keyOf(e)` (normalised name + city, for hand-checked identity).
- Produces (`patch.mjs`): `applyOps(events, ops, { file, today }) -> { events, applied: Op[], refused: { op, why }[] }`. Ops act on hand-checked events only. Actions: `add` (validated by `validateRecord`; sets `hand_checked`, `tech_decision: true`, `decided_title`, `decided_on`, `decision_reason: 'added by curator'`, `details_done: true`, `needs_curator: ''`, `page_seen: ''`; refuses a name+city already held), `update` (the **resulting** record must pass `validateRecord`, else refused whole), `remove` (requires a non-empty `reason`), and **`resolve`** (new: clears `needs_curator`, requires `reason`; used when a curator confirms nothing needs changing). Any applied `update`/`remove`/`resolve` clears `needs_curator`.
- CLI: `node scripts/apply-patches.mjs [--dry-run]` reads `data/review/*.json` except `confirm-*`, `sources-*`, `discover-*`, `tech-*`, applies to `data/events.json`, appends each applied op with its reason to `data/review/APPLIED.md`.

- [ ] **Step 1: Write failing tests:** add creates a hand-checked, decided record; add for an existing name+city is refused; **`update producing an invalid record is refused`** (set `next_date_end` before `next_date` → refused, record unchanged); remove without reason refused; resolve clears `needs_curator`; an op matching a script-collected event is refused; `writeEvents` then `readEvents` round-trips with correct `event_count`.
- [ ] **Step 2: Run** `node scripts/selftest.mjs` — FAIL.
- [ ] **Step 3: Implement** both libraries and the CLI.
- [ ] **Step 4: Run** `node scripts/selftest.mjs` — PASS.

### Task 5: Organisers and cities in step 1; no automatic organiser judging

**Files:**
- Modify: `scripts/feeds/run.mjs` (sections 2 and 2b, 3, 4), `scripts/feeds/adapters/guild.mjs` (reads `cities.json`), `agent/tools/discovery-plan.mjs` (reads `cities.json`)
- Create: `scripts/feeds/lib/organisers.mjs`
- Test: `scripts/feeds/selftest.mjs`

**Interfaces:**
- Produces: `readOrganisers() -> organiser[]`, `writeOrganisers(list)`, `readCities() -> city[]`, `followed(list) -> organiser[]` (entries with `tech === true`), `calendarUrlFor(id) -> string | null` (`luma-cal:<id>` → `https://api.lu.ma/ics/get?entity=calendar&id=<id>` as stored today, `meetup:<g>` → `https://www.meetup.com/<g>/events/ical/`, `eventbrite:<n>` → `https://www.eventbrite.com/o/<n>`; `title:…` → `null`).
- Step 1 reads only `followed(...)` calendars. `sources-*.json` entries with a URL and no `tech: false` add or mark an organiser `tech: true` (reason `proposed in <file>`); `tech: false` entries are ignored with a warning in `last-run.json`. Remove: `judgeOrganiser` use, Eventbrite profile probing, auto-registration, `newOrganisers` registration, retired-organiser logic, `judgeEvents`, `place-overrides` stays.

- [ ] **Step 1: Write failing tests:** `followed` returns only `tech === true`; `calendarUrlFor` for each prefix incl. `title:` → `null`.
- [ ] **Step 2: Run** `node scripts/feeds/selftest.mjs` — FAIL.
- [ ] **Step 3: Implement** and rewire `run.mjs`; `node --check scripts/feeds/run.mjs`.
- [ ] **Step 4: Run** `node scripts/feeds/selftest.mjs` — PASS.

### Task 6: Luma context, organiser ID and the new judge inside step 1

**Files:**
- Modify: `scripts/feeds/adapters/luma.mjs` (`toEvent`), `scripts/feeds/run.mjs` (gate, output record, report counts)
- Test: `scripts/feeds/selftest.mjs` (Luma adapter block)

**Interfaces:**
- Consumes: `judge` (Task 2), `followed` (Task 5)
- Produces on every feed record: `feed_organiser_id` (the site's organiser ID as today's `orgIdOf`, else the stand-in `title:<feed_source>:<city>:<name>`); on Luma records from the city search: `feed_hosts` (host and featured-guest names), `feed_calendar_description` (`calendar.description_short`), `feed_guest_count` (`guest_count`). `last-run.json` gains `counts: { board, organiser, title_sure, title_hint, context, undecided, dropped_title, dropped_context }` and `samples.dropped` keeps the reason.

- [ ] **Step 1: Write failing tests:** a fixture city-search entry with `hosts`, `featured_guests`, `guest_count`, `calendar.description_short` yields those three fields; a record with no organiser ID gets the stand-in form.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.

### Task 7: Description fetch for new Luma events

**Files:**
- Create: `scripts/feeds/lib/details.mjs`
- Modify: `scripts/feeds/run.mjs` (call it for Luma records with no prior `details_done`), flag `--no-details`
- Test: `scripts/feeds/selftest.mjs`

**Interfaces:**
- Produces: `needsDetails(record, previous) -> boolean` (Luma, and no previous record with `details_done: true`); `parseDescription(body) -> string` (≤ 600 chars, whitespace-collapsed); `fetchDetails(record) -> Promise<{ description: string } | null>` via `getJSON`/`get` from `scripts/feeds/lib/http.mjs` (per-host gap applies).

- [ ] **Step 1: Confirm the endpoint once (network, by hand):** try the per-event endpoint Luma's own event page uses (for example `https://api.lu.ma/event/get?api_id=<evt-…>`) for one cached event; if it does not return a description, fall back to the event page's `<meta property="og:description">`/JSON-LD `description`. Record which works in a comment at the top of `details.mjs`.
- [ ] **Step 2: Write failing tests** with fixture bodies (no network): `parseDescription` caps at 600 and collapses whitespace; `needsDetails` is false when the previous record has `details_done: true`, true for a new Luma record, false for Meetup.
- [ ] **Step 3: Run** — FAIL. **Step 4: Implement.** **Step 5: Run** — PASS.

### Task 8: Step 1 writes into `data/events.json` with locks carried forward

**Files:**
- Create: `scripts/feeds/lib/merge.mjs`
- Modify: `scripts/feeds/run.mjs` (section 7–8: no `feed.json`; write `data/events.json` via `writeEvents`)
- Test: `scripts/feeds/selftest.mjs`

**Interfaces:**
- Consumes: `readEvents`, `writeEvents`, `isHandChecked`, `keyOf` (Task 4)
- Produces: `mergeRun(previousEvents, runRecords, { seenSources, today }) -> { events, unlocked: string[], protectionErrors: string[] }`:
  - hand-checked events pass through unchanged;
  - script records replace previous script records; carried forward by `feed_id`: `feed_first_seen`, `tech_decision`, `decided_title`, `decided_on`, `decision_reason`, `details_done`, fetched `description`;
  - **title change unlocks**: if `decided_title !== name`, drop `tech_decision`, `decided_*`, `decision_reason` and list the ID in `unlocked`;
  - board / organiser-marked records get `tech_decision: true`, `decision_reason: 'tech board'` or `'organiser marked tech'`, `decided_title: name`;
  - previous script records not seen this run: kept if their source failed or was not read; removed if taken down (existing `takenDown`); past events kept 60 days (existing rule);
  - a script record that duplicates a hand-checked event is dropped (existing curated-match logic, keyed by `hand_checked`).
- **Protection:** `run.mjs` refuses to write (exit 1, message names the event) if the hand-checked set differs from before except through ops applied this run (Task 9) — compare by `keyOf` and by every schema field except `needs_curator`, `page_seen`.

- [ ] **Step 1: Write failing tests:** **`two runs: second run changes nothing`** (merge the same run records twice → identical events); **`failed source keeps its events and locks`**; **`series keeps its lock when its next date moves`**; title change → `unlocked` contains the ID and the record has no `tech_decision`; marked-organiser record gets `tech_decision: true`; hand-checked records are byte-identical after merge; protection reports a hand-checked record changed outside an op.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** and wire into `run.mjs`. **Step 4: Run** — PASS.

### Task 9: Hand-checked refresh inside step 1

**Files:**
- Create: `scripts/feeds/lib/handchecked.mjs`
- Modify: `scripts/feeds/run.mjs` (after collection, before writing; flag `--handchecked-limit=N`, `0` skips)
- Delete: `agent/tools/verify-dates.mjs` (its job moves here); keep `scripts/lib/date-match.mjs`
- Test: `scripts/feeds/selftest.mjs`

**Interfaces:**
- Consumes: `judgePage`, `stripHtml`, `jsonLdEvents` (`scripts/lib/date-match.mjs`), `applyOps` (Task 4)
- Produces: `refreshOne(e, body, today) -> { op: Op | null, needs_curator: string, page_seen: string }`; `fingerprint(body) -> string` (sha1 of `stripHtml(body)`, prefixed with today's date as in the spec).

Rules (spec table): date passed → rollover `update` op (`last_date` = held date, `next_date`/`next_date_end` cleared, `status` `recurring-tbd`, or `past` if `cadence === 'one-off'` or `status === 'discontinued'`), regardless of the page; page empty/blocked (`judgePage` `unreadable`) → `needs_curator: 'page could not be read'`; fingerprint unchanged → nothing; changed and known date found → confirmed (no op); changed and an Event JSON-LD date differs → `update` op with the new dates; changed otherwise → `needs_curator: 'page changed: <short note>'`. Ops go through `applyOps` with `file: 'step1-refresh-<date>'` and are logged to `APPLIED.md`; `needs_curator` and `page_seen` are written directly (bookkeeping).

- [ ] **Step 1: Write failing tests** with fixture HTML: unchanged fingerprint → no op, no flag; rollover when `next_date` < today; JSON-LD new date → update op; changed page without date → `needs_curator` set; stub body → `needs_curator: 'page could not be read'`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** and wire in. **Step 4: Run** — PASS.

### Task 10: AI tech pass and organiser marks

**Files:**
- Create: `scripts/tech-pass/prepare.mjs`, `scripts/tech-pass/apply.mjs`, `scripts/tech-pass/lib.mjs`, `.claude/agents/tech-judge.md`
- Test: `scripts/selftest.mjs`

**Interfaces:**
- Produces (`lib.mjs`): `pending(events, organisers) -> event[]` (script-collected, not hand-checked, undecided, organiser not `tech: true`); `batches(events, { size = 150, seed }) -> event[][]` (seeded shuffle); `applyDecisions(events, organisers, decisions, batchIds, { today }) -> { events, organisers, applied, refused, marked: string[] }`.
- `prepare.mjs [--date=YYYY-MM-DD] [--seed=N] [--limit=N]` writes `data/review/tech-batch-<date>-b<n>.json` (`[{ feed_id, name, feed_organiser, feed_calendar_description, feed_hosts, feed_guest_count, venue, city, type, description }]`).
- `tech-judge` agent (frontmatter `model: sonnet`, tools Read/Write only): reads one batch file, judges **each event on its own** by "would you meet tech people here?", writes `data/review/tech-<date>-b<n>.json` = `[{ feed_id, tech_decision: boolean, reason }]` covering every event in the batch.
- `apply.mjs --date=YYYY-MM-DD` reads all `tech-<date>-b*.json` with their batch files; refuses a decision whose `feed_id` is not in that batch or is already decided; sets `tech_decision`, `decided_title = name`, `decided_on`, `decision_reason`; for each applied decision adds 1 to the organiser's `judged.tech` or `judged.not_tech` (creating the organiser entry if missing, `titles_seen` capped at 20) and marks `tech: true`, `url: calendarUrlFor(id)`, `reason: 'auto: <n> judged tech, <date>'` when `judged.tech >= 3` and the ID is not a stand-in.

- [ ] **Step 1: Write failing tests:** `pending` excludes hand-checked, decided and marked-organiser events; `batches` never exceeds 150 and two runs with one seed are equal; a third tech decision marks the organiser with a URL; a stand-in organiser at 3 is not marked; a not-tech decision increments `not_tech` and does not block a later mark; a decision for an event outside its batch is refused.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** scripts and the agent brief. **Step 4: Run** — PASS.

### Task 11: Report step, site filter, and removals

**Files:**
- Create: `scripts/report.mjs`
- Modify: `scripts/lib/changes.mjs` (hand-checked by flag, not `feed_source`), `web/build/eventsData.ts` (`slimDataset` keeps only `tech_decision === true`), `package.json` scripts, `scripts/selftest.mjs`, `agent/tools/check-data.mjs`, `check-links.mjs`, `check-places.mjs`, `probe-extractors.mjs`, `scripts/feeds/returning.mjs`, `scripts/feeds/lib/geo.mjs` (read `data/events.json` and `hand_checked`, not `data/raw/` or `feed_source`)
- Delete: `scripts/build-data.mjs`, `scripts/ledger.mjs`, `agent/tools/snapshot-dispatch.mjs`, `agent/tools/audit-run.mjs`, `agent/tools/audit-log.mjs`, `.claude/agents/auditor.md`
- Test: `scripts/selftest.mjs`; a vitest test beside existing `web/` tests for `slimDataset`

**Interfaces:**
- `report.mjs [--since <ref>]` compares `data/events.json` with `git show <ref>:data/events.json` (default `HEAD`), writes `data/review/CHANGES.md` (existing table plus a "This cycle" section with `last-run.json` `counts`, refresh counts, patch counts, tech-pass applied/refused/marked) and upserts `data/review/refresh-history.json`; **exits 1** listing any shipped (`tech_decision === true`) record with no name, no http(s) link, no city, or a country other than `United States`/`Canada`.
- `package.json`: `"refresh": "node scripts/feeds/run.mjs"`, `"apply": "node scripts/apply-patches.mjs"`, `"tech:prepare"`, `"tech:apply"`, `"report": "node scripts/report.mjs"`; remove `build:data`, `ledger`, `stale`, `verify:dates`, `audit`, `dispatch:snapshot`; `"feeds"`/`"feeds:discover"` no longer call the build.

- [ ] **Step 1: Write failing tests:** **`slimDataset drops undecided and not-tech events`** (input with `true`, `false`, missing → only the `true` one ships, `event_count === 1`); report safety check fails on a shipped record with country `Mexico` and passes when that record is `tech_decision: false`.
- [ ] **Step 2: Run** `npm test` — FAIL. **Step 3: Implement**, delete the retired files, update every caller found by `grep -rn "build-data\|ledger.mjs\|verify-dates\|audit-run\|audit-log\|snapshot-dispatch\|registry.json\|data/raw\|feed.json" scripts agent .claude package.json`. **Step 4: Run** `npm test` and `npm run typecheck` — PASS.

### Task 12: Agent briefs and docs, then a smoke run

**Files:**
- Modify: `.claude/skills/refresh-events/SKILL.md` (rewrite to the new cycle: `npm run refresh` → curators on `needs_curator` + discovery → `npm run apply` → `npm run tech:prepare` → dispatch one `tech-judge` per batch in parallel → `npm run tech:apply` → `npm run report` → publish only when asked), `.claude/agents/curator.md` (input = events with `needs_curator`; write fixes incl. `resolve`; no `confirm-*.json`; reads `data/events.json`), `agent/README.md`, `docs/ARCHITECTURE.md`, `docs/SOURCES.md`, `data/SCHEMA.md` (new fields), `README.md`

- [ ] **Step 1:** Rewrite the briefs and docs; remove all ban, ledger, audit, build and `registry.json` references (`grep` as in Task 11).
- [ ] **Step 2: Run** `npm test` and `npm run typecheck` — PASS.
- [ ] **Step 3: Smoke run (network, small):** `node scripts/feeds/run.mjs --city=Toronto --no-details --handchecked-limit=5 --dry-run`, then without `--dry-run`; then `node scripts/tech-pass/prepare.mjs --limit=20`; read the output counts. Do **not** dispatch `tech-judge` agents. Report the counts in your final message.
- [ ] **Step 4:** Leave everything uncommitted. Final message: what was built per task, test results with output, the smoke-run counts, and anything you could not do.
