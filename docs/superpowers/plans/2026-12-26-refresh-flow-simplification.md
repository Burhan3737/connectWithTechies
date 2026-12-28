# Refresh Flow Simplification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the regular refresh what the maintainer wants it to be: fetch every source on every run, run the word-list check and the AI tech pass, and publish. Curators become optional skills that run on demand. Close the fetch gaps found on 2026-12-26, then teach step 1 to keep hand-checked events current without an agent.

**Architecture:** Step 1 (`scripts/feeds/run.mjs`) stops having a weekly mode. It reads its sources side by side, and every writer of `data/events.json` and `data/feeds/organisers.json` refuses to save over a file that changed since it was read. Curator work moves out of the `refresh-events` skill into two skills, `curate-events` and `discover-events`. Phase 2 adds rules to `scripts/feeds/lib/handchecked.mjs`. Each rule is measured against an answer sheet built from past curator decisions, and turned on only if it scores well.

**Tech Stack:** Node 22 ESM scripts. Offline checks are plain-`ok()` scripts (`scripts/feeds/selftest.mjs`, `scripts/selftest.mjs`). The web app uses vitest. `npm test` runs all three.

**Spec:** this conversation's decisions (2026-12-26), summarised in "Decisions" below.

## Decisions (the spec)

1. Every run reads every source, including Meetup and Eventbrite city searches and Bevy. There is no weekly mode, no "discovery overdue" warning and no `feeds:discover` script.
2. The `refresh-events` skill does: `npm run refresh`, read health, `tech:prepare`, tech-judges, `tech:apply`, `npm run report`, stop. No curators, no `npm run apply`.
3. Curators become optional skills that the maintainer runs: `/curate-events` (flagged hand-checked events) and `/discover-events` (returning, discover-plan and REPORTED). Both end with `npm run apply`.
4. The report says how many hand-checked events are flagged and how long ago curator discovery last ran, and names the two skills.
5. A feed copy of a hand-checked event no longer throws away a newer date. On a strict match (same page, or the same name once years are removed, in the same city), the feed's date is written into the hand-checked record as a logged step 1 change. On a loose match where the dates disagree, the feed event is kept and the hand-checked record is flagged.
6. No writer saves over a file that changed since it read it. This covers `data/events.json` (step 1, patch step, tech apply) and `data/feeds/organisers.json` (step 1, tech apply).
7. A complete Eventbrite category read vouches for its city, as Luma's does. Keyword-search hits and JSON-LD fallback pages never vouch.
8. Sources are read side by side, so a run costs about as long as its slowest source rather than the sum of all of them.
9. An upcoming script-collected event that no source vouches for (no `feed_via`) is dropped once it hasn't been seen for 14 days.
10. Later items, also done in this plan: Luma's hidden-address events are placed in the searched city; Meetup's category search is split by week; followed Meetup groups reading 0 events are investigated; more cities are added.
11. Phase 2: step 1 fixes hand-checked events itself (next year's URL, dates in page text, status words, ticket links). Every rule is measured against the answer sheet before it is turned on.
12. `scheduler/` belongs to another session and is not touched. Nothing is committed or pushed.

## Global Constraints

- Do not edit anything under `scheduler/`. Its owner will update it after this work.
- Do not commit, push or stage. The maintainer commits.
- Scratch files go in `.agentTempWork/2026-12-26-refresh-flow/` only, and are deleted at the end.
- `npm test` must pass after every task. The baseline (2026-12-26) is 162 script checks plus 193 vitest tests, all passing.
- Offline tests read no network and no `data/` files (fixtures only). Live probes are separate, one-off, and polite: they go through `scripts/feeds/lib/http.mjs` `get()`, which already paces requests per host.
- `data/events.json` changes only through the scripts. No task edits it by hand.
- Comments and docs follow the house style: plain sentences, explaining why rather than what.

## Review Focus

1. **A crash or a refusal mid-save must leave the old file intact.** The write guard checks before writing. If the file changed, it throws and writes nothing, and step 1 exits non-zero with a clear message. (Tested in Task 1.)
2. **A strict match must never move a hand-checked date into the past or onto an edition that has already been held.** The feed date must be on or after today, and must be later than the record's `last_date`. (Tested in Task 4.)
3. **A partial or degraded Eventbrite page must never take events down.** (Tested in Task 5: a JSON-LD fallback page, a failed later page, and keyword pages.)
4. **A `--city` run must not age out other cities' unvouched events.** The 14-day rule only uses `feed_last_seen`, which a `--city` run does not touch for other cities. (Tested in Task 6.)
5. **Running sources side by side must not change which copy of a duplicate wins.** Results are taken in the original order. (Tested in Task 3.)

---

## Part A: the simple main run

### Task 1: The write guard

**Files:**
- Modify: `scripts/lib/events-file.mjs`, `scripts/feeds/lib/organisers.mjs`, `scripts/feeds/run.mjs:81-82,653-655`, `scripts/apply-patches.mjs` (its read and its `writeEvents` at :96), `scripts/tech-pass/apply.mjs` (its reads and its writes at :92-93)
- Test: `scripts/selftest.mjs` (new section "Write guard")

**Interfaces:**
- Produces: `fileStamp(path) -> string` (sha1 of the file's bytes, or `''` if the file is missing) in `scripts/lib/events-file.mjs`.
- Produces: `readEvents(path)` now returns `{ meta, events, stamp }`.
- Produces: `writeEvents(events, path, { on, stamp })`. When `stamp` is given and `fileStamp(path) !== stamp`, it throws an `Error` with `code === 'FILE_CHANGED'` and the message `"<path> changed since it was read; nothing was written. Run this step again."`, and writes nothing.
- Produces: `readOrganisersStamped(path) -> { organisers, stamp }`, and `writeOrganisers(list, path, extra, { stamp })` with the same rule, in `scripts/feeds/lib/organisers.mjs`.
- Every writer (step 1, `apply-patches.mjs`, `tech-pass/apply.mjs`) passes the stamp it read. Step 1 checks **both** stamps before writing **either** file, so a refusal writes neither. It catches `FILE_CHANGED`, prints the message and exits 3.

- [ ] Step 1: Write failing tests in a temp dir: `fileStamp` changes when the bytes change; `writeEvents` with a matching stamp writes; with a stale stamp it throws `FILE_CHANGED` and the file's bytes are unchanged; `writeEvents` with no stamp still writes (backward compatible); the same three for `writeOrganisers`.
- [ ] Step 2: Run `node scripts/selftest.mjs`. Expected: the new checks FAIL (`fileStamp` is not exported).
- [ ] Step 3: Implement. Hash with `createHash('sha1')` over `readFileSync(path)`.
- [ ] Step 4: Wire all three writers. In `run.mjs`, before `writeEvents(events)`, compare both stamps first.
- [ ] Step 5: Run `npm test`. Expected: all pass.

### Task 2: Every run reads every source

**Files:**
- Modify: `scripts/feeds/lib/args.mjs`, `scripts/feeds/lib/health.mjs`, `scripts/feeds/run.mjs` (the `DISCOVER` uses at :75, :85, :116, :120, :149), `scripts/feeds/lib/history.mjs:12-14` (comment), `package.json` (remove `feeds:discover`), `scripts/report.mjs:61`
- Test: `scripts/feeds/selftest.mjs` sections "Run health" (:737-757), "Bevy" carry-forward (:587-591) and "Step 1 flags" (:1054+)

**Interfaces:**
- `parseRunArgs` drops `discover` from its output. `--discover` is still accepted, as a no-op that sets `out.notice = '--discover is no longer needed: every run reads every source'` (printed by `run.mjs`). That way an old caller gets told, rather than failing.
- `runEntry(report)` always records `discover: true`. The field now means "read every source", which keeps the like-for-like comparison against the last weekly run working on the first new run.
- `health(history, entry)` loses the overdue warnings, and `DISCOVER_EVERY_DAYS` is removed. It compares against the last entry with `discover === true` only. Old daily entries (`discover: false`) are never compared with.
- `RUN_USAGE` drops `--discover`.

- [ ] Step 1: Update the tests first. Remove the three overdue checks. Add: "no overdue warning, whatever the history"; "a new run is compared with the last weekly run, not with a later daily one" (history `[weekly(discover:true, meetup 9000), daily(discover:false, meetup 3300)]`, entry meetup 8900: no "fell"); "`--discover` is accepted with a notice"; "`runEntry` records discover true". Rewrite the Bevy carry-forward test: Bevy is now in `seenSources` every run, so an event missing from a full Bevy read is taken down.
- [ ] Step 2: Run `node scripts/feeds/selftest.mjs`. Expected: the new checks FAIL.
- [ ] Step 3: Implement. In `run.mjs`, the dataset list always includes Bevy and the city sources are always `luma, meetup, eventbrite`. `report.discover` is dropped from `last-run.json`. `report.mjs:61` drops ", with --discover".
- [ ] Step 4: Run `npm test`. Expected: pass. Then `grep -rn "feeds:discover\|--discover" scripts package.json` must show only the args notice and its test.

### Task 3: Read sources side by side

**Files:**
- Create: `scripts/feeds/lib/parallel.mjs`
- Modify: `scripts/feeds/run.mjs` (the datasets loop at about :118-146, the city loop at :148-172, the followed-calendar loop at :265-290)
- Test: `scripts/feeds/selftest.mjs` (new section "Parallel reads")

**Interfaces:**
- Produces: `mapInOrder(items, limit, fn) -> Promise<results[]>`. It runs `fn(item, index)` with at most `limit` in flight, and returns the results **in input order**. A rejected `fn` becomes `{ error }` in its slot and never rejects the whole call.
- In `run.mjs`: fetching happens through `mapInOrder`, and every `take(...)`, `seenSources.add(...)` and `report.failedSources.push(...)` then runs in a plain loop over the ordered results. So candidate order, and with it which duplicate wins, is exactly what it was. The three city sources run side by side (each source walks its cities in order). Datasets run side by side. Followed calendars use a limit of 8; per-host pacing in `http.mjs` keeps each host polite.

- [ ] Step 1: Write failing tests. Results come back in input order even when later items finish first (use timers); at most `limit` run at once (track a counter); a throwing item yields `{ error }` and the others still resolve.
- [ ] Step 2: Run. Expected: FAIL (module missing).
- [ ] Step 3: Implement `mapInOrder` and restructure the three loops into fetch-then-take.
- [ ] Step 4: Run `npm test`. Expected: pass.
- [ ] Step 5: Live check (Task 17 repeats it fully): `npm run refresh -- --dry-run --city=Toronto --handchecked-limit=0 --no-details`. Expected: completes, prints per-source counts, "nothing written".

### Task 4: A feed's newer date reaches the hand-checked record

**Files:**
- Create: `scripts/feeds/lib/curated.mjs` (the dedup-against-hand-checked block moves here from `run.mjs:377-405`)
- Modify: `scripts/feeds/run.mjs` (use it; apply its ops in the same `applyOps` call as the refresh ops, **after** them)
- Test: `scripts/feeds/selftest.mjs` (new section "Feed copies of hand-checked events")

**Interfaces:**
- Produces: `matchCurated(feedEvents, curated, { organiserById, today }) -> { fresh, absorbed, ops, flags }`
  - `fresh`: the feed events that stay, as before, plus loose matches whose dates disagree.
  - `absorbed`: a count (it feeds `report.dropped['already curated']`).
  - `ops`: patch `update` ops `{ action:'update', match:{name,city,region}, reason, set:{ next_date, next_date_end, status:'upcoming' } }`. The reason is `step 1: <feed> lists this event on <start> at <url>`.
  - `flags`: `Map<keyOf(record), string>`, each `"a feed lists a possible new date: <start> at <url>"`.
- Strict match: the normalised URL is equal, **or** the same city and the names are equal once years, edition numbers and case are removed. On a strict match where the feed's `start_date` differs from `next_date`, is ≥ `today` and is > `last_date`, emit an op and absorb the feed event. A strict match with an equal date is absorbed with no op.
- Loose match (today's `nests()` rule) with an equal date, or with an undated record, is absorbed as now **only if** the record has a date. Otherwise the feed event stays in `fresh` and the record gets a flag.
- In `run.mjs`, flags are merged into `notes` (the existing `needs_curator` bookkeeping) without overwriting a refresh note. The ops go into the refresh `applyOps` call after the refresh ops, so a rollover runs first, and they are counted in `hc.updated_from_feed`.

- [ ] Step 1: Write failing tests for: same URL with a new future date gives an op and absorbs; same name in the same city ("Hack Canada 2028" vs record "Hack Canada") on an undated record gives an op; same date gives no op and absorbs; a feed date in the past or ≤ `last_date` gives no op and absorbs (Review Focus 2); a loose match ("AI Summit Happy Hour" vs "AI Summit") on an undated record keeps the feed event and flags the record; a loose match with an equal date absorbs. Also: an op applied through `applyOps` after a rollover op on the same record yields `next_date` = the feed date and keeps the rolled `last_date`.
- [ ] Step 2: Run. Expected: FAIL.
- [ ] Step 3: Implement. Reuse `words`/`nests` from `run.mjs`: move them into `curated.mjs` and export them.
- [ ] Step 4: Run `npm test`. Expected: pass, including the existing `checkHandChecked` checks (the ops are in `refreshApplied`, so the save guard allows them).

### Task 5: Complete Eventbrite reads take cancelled events down

**Files:**
- Modify: `scripts/feeds/adapters/eventbrite.mjs` (`readListing`, `discover`), `scripts/feeds/run.mjs` (city loop: `take(unvouched, {})`)
- Test: `scripts/feeds/selftest.mjs` section "Eventbrite"

**Interfaces:**
- `readListing(url)` adds `paged: boolean`: true only when `__SERVER_DATA__` carried pagination. The JSON-LD fallback returns `paged: false`.
- `discover(city)` returns `{ events, unvouched, organisers, complete }`. `events` holds the category listing; `unvouched` holds the keyword-search hits. `complete` is true only when every category page read was `paged`, none failed, and the last one said no more pages.
- `run.mjs` takes `events` with `viaArea` when `complete` (as it does for Luma), and `unvouched` with no flags.
- `readListing` is exported, and the fetch is injectable for tests (`discover(city, read = readListing)`).

- [ ] Step 1: Write failing tests with a fake `read`: complete when pages 1..2 are paged and page 2 has `more:false`; not complete when page 2 is a JSON-LD fallback; not complete when page 2 fails; keyword hits land in `unvouched`, never in `events`.
- [ ] Step 2: Run. Expected: FAIL.
- [ ] Step 3: Implement.
- [ ] Step 4: Run `npm test`. Expected: pass.

### Task 6: Unvouched events expire after 14 days unseen

**Files:**
- Modify: `scripts/feeds/lib/merge.mjs` (carry-forward branch at about :158-162, header comment)
- Test: `scripts/feeds/selftest.mjs` section "Step 1 writes data/events.json (mergeRun)"

**Interfaces:**
- Produces: `export const UNSEEN_DAYS = 14` in `merge.mjs`.
- Rule: a previous upcoming script record, not in this run, with no `feed_via`, whose `feed_last_seen` is more than `UNSEEN_DAYS` before `today`, is dropped (not carried). A record with no `feed_last_seen` is kept, for safety. Records with `feed_via` are unchanged: `takenDown` still decides.

- [ ] Step 1: Write failing tests: unvouched, last seen 15 days ago, gets dropped; last seen 14 days ago is kept; `feed_via` set and last seen 30 days ago, with its source not read, is kept; no `feed_last_seen` is kept.
- [ ] Step 2: Run. Expected: FAIL on the first.
- [ ] Step 3: Implement.
- [ ] Step 4: Run `npm test`. Expected: pass.

### Task 7: Skills, report reminders, docs

**Files:**
- Modify: `.claude/skills/refresh-events/SKILL.md` (rewrite to decision 2), `.claude/agents/curator.md:3` and `:96` (say it is dispatched by the `curate-events` or `discover-events` skill; drop "the next refresh runs right away"), `scripts/report.mjs:76-77`
- Create: `.claude/skills/curate-events/SKILL.md`, `.claude/skills/discover-events/SKILL.md`
- Modify docs: `README.md` (the refresh sections, about lines 191 and 243-252), `docs/ARCHITECTURE.md`, `agent/README.md`
- Test: `scripts/selftest.mjs` (report section) if the reminder logic is a function; otherwise run `npm run report` and read the output

**Interfaces:**
- Produces: `lastCuratorDiscovery(reviewDir) -> 'YYYY-MM-DD' | ''` in `scripts/lib/changes.mjs`. It returns the latest `date` across `data/review/discover-*.json`.
- The report's "This cycle" section prints: `**Curators (optional):** N hand-checked event(s) flagged — run /curate-events to settle them. Curator discovery last ran YYYY-MM-DD (D days ago) — run /discover-events to look for new events.`
- `curate-events` carries over, word for word where it still applies: the chunking snippet, "do not rewrite the curator brief", the pass-name prefix rule, "read removals and date changes yourself", `npm run apply -- --dry-run` then `npm run apply`, and the report. It ends with `npm run report`.
- `discover-events` carries over: `npm run returning`, `npm run discover:plan`, the REPORTED.tsv handling and closing rows, the chunk sizes, the pass-name rule, `npm run apply`, `node agent/tools/discovery-plan.mjs --record`, and `npm run report`.
- `refresh-events` keeps step 1 (without discovery), health, the tech pass, the report and publish-when-asked. It ends by pointing at the two optional skills when the report shows flags.

- [ ] Step 1: Write a failing test for `lastCuratorDiscovery` in a temp dir (two files dated 2026-12-03 and 2026-12-20 give `2026-12-20`; no files give `''`).
- [ ] Step 2: Run. Expected: FAIL.
- [ ] Step 3: Implement it and the report line, then write the three skills and the doc edits.
- [ ] Step 4: Run `npm test` and `npm run report`. Expected: pass, and CHANGES.md shows the new line. (`npm run report` rewrites `data/review/CHANGES.md` and `refresh-history.json`. Restore both with `git checkout -- data/review/CHANGES.md data/review/refresh-history.json` afterwards if they were clean before.)

---

## Part B: coverage

### Task 8: Luma hidden-address events placed in the searched city

**Files:** Modify `scripts/feeds/adapters/luma.mjs` (`toEvent`, `discover`). Test: `scripts/feeds/selftest.mjs` "Luma".

**Interfaces:** `toEvent(x, cal, { searchCity } = {})`. When there is no city, `location_type === 'offline'`, the title gives no place, and `sameOffset(searchCity.tz, ev.timezone, ev.start_at)` holds, then `place = fromParts(searchCity)` with `placedBy: 'search city'`. `discover(city)` passes its city. The category sweep and calendar reads pass nothing, so their behaviour is unchanged.

- [ ] Write failing tests: hidden address in Toronto's zone, from the Toronto search, is placed in Toronto; hidden address in a different zone stays unplaced; an online event stays online; a calendar read (no `searchCity`) stays unplaced.
- [ ] Run (FAIL), implement, run `npm test` (PASS).

### Task 9: Meetup category search split by week

**Files:** Modify `scripts/feeds/adapters/meetup.mjs`. Probe: `.agentTempWork/2026-12-26-refresh-flow/meetup-weeks.mjs` (deleted at the end). Test: `scripts/feeds/selftest.mjs` "Meetup".

- [ ] Step 1 (probe, live): for Toronto, fetch the category search with Meetup's date filter (try `customStartDate`/`customEndDate` ISO params, then `dateRange=next-week`) for 4 consecutive weeks. Record the distinct event IDs per slice, and how many are new compared with the unsliced search. **Go/no-go:** go if the filter is honoured (slices return different, in-range dates) and adds ≥ 20% more events. Otherwise record the finding in this plan under "Outcomes" and skip to Task 10.
- [ ] Step 2: Write failing tests for `weekSlices(today, n) -> [{ start, end }]` (8 Monday-to-Sunday weeks starting with today's week) and for the slice URL builder.
- [ ] Step 3: Implement. Only `categoryId=546` is sliced, into 8 weeks; the keyword queries stay unsliced. That's about 7.5 extra minutes per run at Meetup's pace.
- [ ] Step 4: Run `npm test` (PASS). Then live: `npm run refresh -- --dry-run --city=Toronto --handchecked-limit=0 --no-details`; the Meetup count should rise by about the probe's gain.

### Task 10: Followed Meetup groups reading 0 events

- [ ] Step 1 (probe, live): pick 20 followed Meetup groups with `last_count === 0` from `data/feeds/organisers.json`. For each, fetch `<page>events/?type=upcoming` through `get()` and record: status, whether Apollo data is present, the number of Event nodes, how many belong to the group, and whether the page shows "no upcoming events". Write the table to the scratch folder.
- [ ] Step 2: If most are genuinely empty, record it under "Outcomes" and stop. If `readGroup` is misreading (events present but filtered out, or the data is elsewhere), write a failing fixture test reproducing it, fix `readGroup`, and run `npm test`.

### Task 11: More cities

**Files:** Modify `data/feeds/cities.json`.

- [ ] Step 1: List the US and Canadian metros above 1 M people that aren't in `cities.json` (compare against its `city` values). Take the top 15 by population.
- [ ] Step 2: For each, fill `city, region, country, lat, lng, luma_place, eventbrite, meetup, coords_from`, following the existing entries' formats exactly.
- [ ] Step 3: Verify each new city live with `npm run refresh -- --dry-run --city=<City> --handchecked-limit=0 --no-details`. Every source must read without "FAILED". Fix the slug of any that fails.
- [ ] Step 4: Run `npm test` (PASS; selftests don't read cities.json, so this is a sanity check).

---

## Part C (Phase 2): step 1 keeps hand-checked events current

### Task 12: The answer sheet

**Files:** Create `scripts/feeds/handchecked-eval.mjs`, add `"eval:handchecked"` to `package.json`. Test: `scripts/feeds/selftest.mjs` "Answer sheet".

**Interfaces:**
- `answerSheet(appliedMd, { since }) -> [{ name, city, verdict: 'resolve'|'redate'|'move'|'clear'|'remove'|'fix', set, reason, pass }]`. It parses curator lines (pass names not starting with `step1-`) from `data/review/APPLIED.md` on or after `since`.
- `cachedPage(url) -> string | null` reads `data/.cache/<sha1(url)>.txt` (the same key as `http.mjs` `cachePath`).
- `evaluate(rules, sheet, events, pages) -> { perRule: { acted, agreed, wrong, examples[] }, coverage }`. A rule is `(record, body, today, ctx) -> { op?, flag? } | null`.
- The CLI prints, for each rule: acted, agreed, and wrong with up to 5 examples.
- The answer sheet only uses decisions whose page is still in the cache. The cache keeps each URL's last fetch, so the Dec 20 cycle (step 1 and curators read the same pages that day) is the main set.

- [ ] Write failing tests for `answerSheet` on a fixture APPLIED.md (one RESOLVE, one UPDATE `next_date "" -> "2027-04-21"`, one REMOVE, one step1 line that is ignored) and for `evaluate` with a toy rule.
- [ ] Run (FAIL), implement, run `npm test` (PASS). Run `npm run eval:handchecked` with no rules and record the coverage (how many decisions have a cached page) under "Outcomes".

**Ship bar for Tasks 13-16:** a rule is turned on in `refreshOne` only if, on the answer sheet, it acts on at least 5 decisions, at least 95% of its actions agree with the curator, and it makes **no** wrong date change. Otherwise it stays in the code behind `RULES_ON` set to false, and its numbers go under "Outcomes".

### Task 13: Next year's URL

**Files:** Modify `scripts/feeds/lib/handchecked.mjs` (new exported `nextEditionUrls(url, lastYear) -> string[]`). Test: "Hand-checked refresh".

- [ ] Write failing tests: `f2fevents.com/event/anc26/` with 2026 gives `.../anc27/`; `/2026/` gives `/2027/`; `-2026-kansas-city` gives `-2027-kansas-city`; a URL with no year gives `[]`.
- [ ] Implement. In `run.mjs`'s refresh worker, for a record that is TBD or just rolled over, try each candidate URL. On a 200 whose text names the event (its name minus year), run the date reader (Task 14) and JSON-LD on it. A found date gives an op that sets `next_date`, `next_date_end`, `url`, `source` and status `upcoming`.
- [ ] Measure with `npm run eval:handchecked`, then apply the ship bar.

### Task 14: Dates in page text

**Files:** Modify `scripts/lib/date-match.mjs` (new `textDates(body, today) -> [{ start, end, at }]`, and `nearName(body, name, at, window = 300) -> boolean`). Test: `scripts/selftest.mjs` "date-match".

- [ ] Write failing tests: "April 21st, 2027", "June 10 - 11, 2027", "June 10th-11th, 2027", "Mar 3–5 2027" and "2027-09-13" are all read; a ticket-sales line ("Early bird ends Sep 10, 2026") is not taken as the event date when the event name and another date sit closer together; past dates are ignored.
- [ ] Implement. The rule: on a changed page for a TBD or rolled-over record, take the earliest future date near the event's name. Accept it only if it falls 6 to 18 months after `last_date` for `annual` cadence (or any future date for other cadences, still near the name).
- [ ] Measure, then apply the ship bar.

### Task 15: Status words and a vanished name

**Files:** Modify `scripts/feeds/lib/handchecked.mjs`. Test: "Hand-checked refresh".

- [ ] Write failing tests: a page that says "has been postponed" or "cancelled" near the name, for an upcoming record, gives an op clearing `next_date`/`next_date_end` with status `recurring-tbd` (the site shows TBD rather than a wrong date) and reason `step 1: page says postponed`; "online only" or "virtual only" near the name sets the flag `page says online only`; a changed page that no longer contains the event's name (minus year) sets the flag `page no longer names the event`.
- [ ] Implement, measure, then apply the ship bar.

### Task 16: Ticket links on the page

**Files:** Modify `scripts/feeds/lib/handchecked.mjs` and the refresh worker in `run.mjs`. Test: "Hand-checked refresh".

**Interfaces:** `ticketLinks(html) -> string[]`, which returns the `ti.to`, `eventbrite.*/e/`, `luma.com/`/`lu.ma/` and `meetup.com/*/events/` links on the page (deduplicated, at most 3).

- [ ] Write failing tests for `ticketLinks` on a fixture page.
- [ ] Implement. For a TBD or rolled-over record, or a changed page with no readable date, fetch up to 3 ticket links. Their JSON-LD Event whose name matches gives the date (as in Task 14's accept window), and the venue fills only when the record's venue is empty.
- [ ] Measure, then apply the ship bar.

---

### Task 17: Whole-run verification

- [ ] `npm test`: all pass.
- [ ] `npm run refresh -- --dry-run --no-details` (full, live, in the background; expect about 1-2 h). It completes; the health section has no overdue warning; per-source counts are near the last discover run (luma ~5,100, meetup ≥ 8,400, eventbrite ~5,600, bevy ~150); there's no REFUSED TO SAVE; the hand-checked counts include `updated_from_feed`. Record the totals and wall time under "Outcomes".
- [ ] Write guard live check: start `npm run refresh -- --city=Toronto --handchecked-limit=0 --no-details` (a real run), and while it reads, touch `data/events.json` with a no-op rewrite by a script. It must exit 3 with the FILE_CHANGED message and leave the file as touched. Restore with `git checkout -- data/events.json data/feeds/organisers.json` if anything changed.
- [ ] `git status --short`: only the planned files changed; nothing under `scheduler/`; `data/events.json` unchanged.
- [ ] Write the note for the scheduler session (what changed: no `feeds:discover`, no curators or apply in the skill, a longer run, a bigger first tech pass) under "Outcomes".
- [ ] Delete `.agentTempWork/2026-12-26-refresh-flow/`.

## Outcomes

(Filled in during execution: probe results, eval numbers per rule, full-run totals, the scheduler note.)

- **Task 9 (Meetup by week): no-go.** Toronto probe: week slices are honoured, and the category search rose from 6 to 8 distinct events. Across all 15 queries, though, distinct events rose only from 46 to 50 (+4, about 9%), for about 376 extra requests (about 7.5 min) per run. Reverted. An untested idea: an in-person filter on the search URL might surface more.
- **Task 10 (followed Meetup groups at 0):** mostly genuinely empty. 18 of 20 sampled had no upcoming events; across the cached zero-count pages, 630 of 784 were empty and 46 were online-only. Two real misreads were fixed in `meetup.mjs`: renamed or differently-cased groups (the urlname now comes from the page's own `groupByUrlname` and is compared case-insensitively), and HYBRID events, now kept when they have a physical venue. That's +56 events on cached pages. Left as is: 49 venue-less in-person events, 37 deleted groups that read as ok with 0 events, and 3 case-twin organiser entries in `organisers.json`.
- **Task 12 (answer sheet):** `npm run eval:handchecked -- --since=2026-12-10` covers 1,165 curator decisions, 1,157 with a record and 1,009 with a cached page. Rows / with page: resolve 990/845, redate 99/95, move 4/4, clear 2/2, fix 66/63, remove 4/0. 242 of the cached pages are under 500 characters. Limit: the cache keeps only the last fetch, so Dec 10–16 decisions are scored against the Dec 20–21 page. Removed events can't be scored.
- **Task 14 (dates in page text): off.** Against the Dec 10 answer sheet the rule acted 72 times, agreed 30 (42%) and made 42 wrong date changes, with 937 abstentions. It was measured once and not tuned. The wrong dates came from other dates near the event name: CFP deadlines, news datelines, sister events. `textDates` / `nearName` stay in `scripts/lib/date-match.mjs`, and the rule stays behind `RULES_ON.pageTextDate = false`.
- **Task 13 (next year's URL): off.** A one-off warm-up fetched 54 candidate URLs for the Dec 10 answer sheet; 16 returned 200. Measured against the answer sheet, the structured-date variant acted 1 time, agreed 0 and was wrong 1. The page-text variant acted 6 times, agreed 5 and was wrong once, with a wrong date: a redirect to the site's home listing, which named the event. Both stay behind `RULES_ON` and are off, and run.mjs fetches no candidate pages while they are. Before either is turned on: require the final URL to keep the edition token (`get()` does not expose redirects today), and match the event name in JSON-LD.
- **Task 15 (status words, vanished name): all off.** Against the Dec 10 answer sheet:

  | Rule | Acted | Agreed | Wrong | Why off |
  |---|---|---|---|---|
  | `pagePostponed` | 0 | 0 | 0 | No evidence: the sheet's 2 clears both abstained |
  | `onlineOnly` | 9 | 1 | 8 | Low agreement |
  | `nameGone` | 222 | 37 (17%) | 185 | Low agreement; curators mostly left these events unchanged |

  No rule made a wrong date change. Undecoded HTML entities were checked and do not explain `nameGone`'s low score.
- **Task 16 (ticket links): off.** A one-off warm-up used 297 requests. Of the 213 organiser pages it tried, 42 had ticket links, which led to 81 ticket pages read, 38 of them with a JSON-LD Event. Against the Dec 10 answer sheet, `ticketPage` acted 5 times, agreed 3 and was wrong twice, both wrong date changes ([un]prompted, SeattleJS). It filled 0 venues. Coverage is partial: 188 organiser pages were not reached before the cap. `trimPage` now keeps a page's ticket links in the cache, and the page fingerprint is unchanged. The eval's `#ticket-links` cache entries came from the deleted warm-up script, so these numbers can't be reproduced until pages are re-cached with links. Before turning it on: exclude organiser, calendar and listing links, and let a link that confirms the held date win.
- **Note for the scheduler session.** These changes affect `scheduler/`:
  - `npm run feeds:discover` is kept as an alias for a normal step 1 run. `--discover` is now a no-op that only prints a notice, because every run reads every source. The weekly "discover" job can become the normal refresh.
  - The refresh skill (`.claude/skills/refresh-events/SKILL.md`) runs step 1, the tech pass and the report, then stops. It runs no curators and no apply step.
  - Curators are optional and run by hand: `/curate-events` settles flagged hand-checked events, and `/discover-events` looks for new ones and includes the old `npm run returning` work.
  - Runs take longer: 62 cities, with Meetup, Eventbrite and Bevy on every run.
  - The first tech pass after this change is bigger, about 2,520 events, so the tech-judge time limit may need raising.
  - The report's hand-checked counters gained `updated_from_feed` and `feed_leads`.
  - If the data files change while a step runs, it writes nothing. Step 1 exits with code 3 and prints "changed since it was read; nothing was written". The patch step and `tech:apply` stop with that same message but a normal error exit. Treat either as "run the step again".
- **Task 6 (14-day unseen rule): removed by the maintainer's decision.** The searches don't return every event every day: Meetup caps each search, and Eventbrite keyword results shift. So "not listed for 14 days" doesn't prove an event was cancelled. Unvouched upcoming events are kept until their date passes, then kept under Past for 60 days. Proven cancellations are still removed through vouching sources read in full, including Eventbrite city searches read in full (Task 5).

---

### Task 18: Fix the Phase 2 rules, then test them on unseen decisions (added 2026-12-26)

The maintainer asked for the rules' mistakes (Outcomes, Tasks 13–16) to be fixed, then re-tested on decisions they have never been measured against, so the fixes aren't fitted to the examples already seen.

**Two sets:**
- **Seen (dev) set:** curator decisions on or after 2026-12-10. This is what Tasks 13–16 measured, and its mistakes are known.
- **Unseen (held-out) set:** curator decisions before 2026-12-10 (from Aug 26). No rule has been measured on these. The cache only holds the latest fetch of each page, so the set is limited to rows where the page should still show the same edition: the curator's resulting `next_date` (or, for a resolve, the record's held date) is after today.
- The held-out set is locked. While fixing, nobody looks at its rows. `npm run eval:handchecked -- --holdout` prints only the totals per rule (acted, agreed, wrong, wrong dates), no examples. It is run once, at the end.

**Fixes (each a failing test first):**
1. A page-text or JSON-LD date must sit near the event's name and its city, with no other city name closer. Covers sister events, regional editions and listing pages.
2. Dates labelled as deadlines (CFP, call for papers, registration, early bird, submissions, "closes"/"deadline" on either side) are skipped, as are page header "today" dates and article datelines.
3. A next-edition URL whose final address (after redirects) drops the edition token is rejected. `get()` exposes the final URL.
4. A page saying "tentative", "TBA" or "to be announced" near the date gives a flag instead of a date.
5. The ticket-link rule skips recurring groups (cadence other than annual), takes event links only (not organiser, calendar or listing pages), and lets a link that confirms the held date win.
6. `nameGone` measures length without the ticket-link block, and `onlineOnly` is left as is (no clear mistake pattern).

**Ship bar:** the same as before (at least 5 actions, at least 95% agreement, no wrong date changes), and it must hold on **both** sets. A rule that passes the seen set but fails the held-out set stays off. Every measurement goes under Outcomes.

**Task 18 outcome: the rules are better, and all of them stay off.** Each cell is acted / agreed / wrong (wrong date changes).

| Rule | Seen set, before | Seen set, after | Held-out set | Why off |
|---|---|---|---|---|
| `pageTextDate` | 72/30/42 (42) | 54/28/26 (25) | 45/39/6 (6) | wrong dates on both sets |
| `nextEditionUrl` | 1/0/1 (1) | 0/0/0 (0) | 0/0/0 (0) | never acts |
| `nextEditionUrlText` | 6/5/1 (1) | 5/5/0 (0) | 1/1/0 (0) | under 5 actions held out |
| `ticketPage` | 5/3/2 (2) | 2/2/0 (0) | 4/4/0 (0) | under 5 actions on both |
| `pagePostponed` | 0/0/0 | 0/0/0 | 0/0/0 | no evidence |
| `onlineOnly` | 9/1/8 | 6/0/6 (0) | 0/0/0 | never right |
| `nameGone` | 222/37/185 | 222/37/185 (0) | 29/27/2 (0) | 17% on the seen set |

- **How far to trust the held-out set.** It is only partly unseen: 185 of its 383 rows (48%) are for a page that is also in the seen set. It also can't contain the seen set's commonest mistake, a date written where the curator left none, so its scores are optimistic. "Measured once" is the implementer's statement; nothing recorded proves it.
- **Wrong dates caused by the test, not the rule.** 19 of `pageTextDate`'s 26 wrong rows come from pages that changed after the curator's decision. Leaving them out still gives only 28 of 35 (80%).
- **Before any date rule is switched on:** re-test on decisions made after 2026-12-26; make `nearCity` (`scripts/lib/date-match.mjs`) fast on long listing pages, since it took 5.5 s on an 800-date test page; and close the two gaps in `keepsEdition` (`scripts/feeds/lib/handchecked.mjs`), a short edition token followed by a query, and a year that appears only in a redirect's query.

**Task 17: full dry runs on the finished code (2026-12-26 and 27).** Both exited 0 and wrote nothing.

- The first took about 30 minutes with 1,446 requests and 4,073 pages from that day's cache. The second read almost everything from the cache. A run with nothing cached has not been timed and will take longer.
- All 62 cities were read on Luma, Meetup and Eventbrite, and 1,744 of 1,748 followed calendars.
- Output: 33,583 events (31,554 before), 32,250 of them script-collected: 10,330 from the run and 21,921 carried forward. 2,520 are undecided and wait for the tech pass. All 1,333 hand-checked events are kept, with 0 refused changes, 12 dates filled from feeds and 9 leads raised.
- 5 sources failed: `https://luma.com/bcai` (from `sources-dec10-r1.json`, retried every run because it can't be resolved), Eventbrite organisers 121651686308, 121619433105 and 121652276410, and `junction.unc.edu/events`. Step 1 now prints these names.
- Tests: 600 feed checks, 224 script checks, 193 vitest.
- Write guard, live: a real Toronto run while `data/events.json` changed under it exited 3 with "changed since it was read; nothing was written", and left that file, `organisers.json`, `run-history.json` and `APPLIED.md` alone. The data files were then restored byte for byte.
