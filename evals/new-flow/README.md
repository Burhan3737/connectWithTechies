# New refresh flow: evaluation suite

A small, fast check that the new refresh flow does what the design says. It tests only
the public interfaces named in the plan, with tiny fixtures, and needs no network.

- Design: `docs/superpowers/specs/2026-11-28-title-word-tiers-design.md`
- Plan: `docs/superpowers/plans/2026-11-30-new-refresh-flow.md` (each task's **Interfaces** block)

## Running it

```sh
node evals/new-flow/run.mjs                # all offline cases (about 75, a few seconds)
node evals/new-flow/run.mjs --area=3       # one area (1-7); comma-separated for several
node evals/new-flow/run.mjs --case=3.05    # one case; comma-separated for several
node evals/new-flow/run.mjs --live         # also the live step-1 smoke run (network, a few minutes)
node evals/new-flow/run.mjs --keep         # keep the sandboxes for inspection
```

Node 22 and git are needed. Nothing else is installed.

Each case prints one line: `PASS`, `FAIL` or `ERROR`, the case id, the title, then
`expected: … | actual: …`. A summary per area follows. The exit code is 1 if any case
fails or errors.

- `ERROR … not implemented: <name>` means the function, module or CLI the plan names
  does not exist (yet). The rest of the suite still runs.
- Any other `ERROR` is a crash inside the code under test, or an import that failed,
  with its message.

### Isolation

- **Library functions** are imported from a *copy* of `scripts/`, `agent/` and
  `web/build/` (the "lib box"). Its `data/` holds only the eval fixtures and a copy of the
  real word lists. A library that falls back to a default path under `data/` can only
  reach the copy.
- **CLIs** (`apply-patches.mjs`, `tech-pass/prepare.mjs` and `apply.mjs`, `report.mjs`,
  the migration) each run in their own sandbox. The sandbox mirrors the repo layout:
  copied code, a `data/` built from fixtures, and its own `git init`, so a script's
  `git show` or `git rm` cannot reach the real checkout. `TODAY=2026-12-04` is set, the
  same pattern `scripts/selftest.mjs` uses.
- Sandboxes are created under `.agentTempWork/evals/sandboxes/` (gitignored) and
  deleted at the end of the run. Use `--keep` to keep them. `EVAL_SANDBOX_DIR`
  overrides the location.
- `slimDataset` is TypeScript (`web/build/eventsData.ts`). It is called in a child
  `node --experimental-strip-types`.
- `EVAL_CODE_ROOT=<dir>` copies the code under test from another tree with the same
  layout instead of the repo. It exists only to check the suite against a reference
  implementation. Leave it unset for a real evaluation.

### Fixtures (`fixtures/`)

| File | What it is |
|---|---|
| `word-lists.json` | A tiny list in the real file's shape: 5 sure, 6 hint, 6 non-tech terms, including the phrases `rust lang` and `ai agent` |
| `events.json` | A post-migration `data/events.json` with 10 events. Hand-checked: Northwind DevConf, Lakeshore Rust Meetup (`needs_curator` set), Harbour Hack Night. Script-collected: S1 decided true, S2 pending (unmarked organiser at 2 tech judgements), S3 pending with a stand-in ID, S4 decided false, S5 a series, S6 an MLH board event, S7 from an organiser marked tech |
| `organisers.json` | 5 organisers: 2 marked tech, 3 with tallies (one at `tech: 2`) |
| `last-run.json` | A minimal step-1 run report, for the report step |
| `premigration/events.json`, `premigration/registry.json` | The old layout: 2 curated and 2 feed events, plus 5 registry sources (tech, judge-each, banned, automatic not-tech, tech with `checked`) and 2 cities |
| `pages/*.html` | Organiser pages for Northwind DevConf (stored date 2027-06-09): `page-a` shows the date; `page-a-script` changes only markup; `page-a-edited` changes the text but keeps the date; `page-moved` has an Event JSON-LD dated 2027-09-15; `page-changed` has no date; `page-changed-script` is `page-changed` with markup-only edits; `page-stub` is a 64-byte captcha stub |

## What each area checks

The sources below cite the spec ("spec") and plan ("plan") section headings.

### Area 1: term matcher and tech check (plan Tasks 1 and 2)

`loadLists` / `classifyText` from `scripts/feeds/lib/terms.mjs`, `judge` from `scripts/feeds/lib/relevance.mjs`. All cases use the fixture lists, except 1.09.

| Case | Checks | Source |
|---|---|---|
| 1.01 | `loadLists(path)` returns the three term arrays as strings | plan Task 1 Interfaces |
| 1.02 | sure + non-tech ("Hackathon for Teens") → `sure` | spec "The rule"; "Decided on the lists" |
| 1.03 | hint + non-tech → `drop`, naming both | spec "Decision order" step 4 |
| 1.04 | hints only → `hint` | spec step 5 |
| 1.05 | non-tech only → `drop`, empty hint list | spec step 6 |
| 1.06 | no term → `none` | spec step 7 |
| 1.07 | longest match: "rust lang" (sure) consumes the hint "rust" | spec "The rule" (phrases, longest match) |
| 1.08 | whole-word ("ai" not inside "Maintaining"; "yoga" not inside "Postyoga"), case-blind, hyphen and punctuation split | plan Task 1 Step 3 |
| 1.09 | real lists: "AI Office Hours" → hint, "AI Agent Office Hours" → sure | spec "The rule" |
| 1.10 | tech board keeps a non-tech title, `by: 'board'` | spec step 2 |
| 1.11 | a marked organiser keeps "Startup Founders Poker Night" (`by: 'organiser'`). Unmarked, it drops by title, and the reason names both terms | spec steps 2 and 4 |
| 1.12 | a title verdict is never overridden by context, in either direction | spec "More context per event" (option 3a) |
| 1.13 | undecided title: a sure calendar description or host name keeps it, `by: 'context'` | same |
| 1.14 | undecided title: non-tech context, or hint + non-tech context, drops it, `by: 'context'` | same |
| 1.15 | nothing anywhere → keep, `undecided`, `by: 'none'`. Also passes when the context fields are absent | spec step 7 |

### Area 2: patch step on `data/events.json` (plan Task 4)

`applyOps` from `scripts/lib/patch.mjs`, `readEvents` / `writeEvents` from `scripts/lib/events-file.mjs`, and the `scripts/apply-patches.mjs` CLI.

| Case | Checks | Source |
|---|---|---|
| 2.01 | `add` creates a hand-checked, decided record with every bookkeeping field | plan Task 4 |
| 2.02 | `add` for a name+city already held is refused, both exact and case-variant | spec "Every event is checked where it comes in" |
| 2.03 | a valid `update` is applied and clears `needs_curator` | plan Task 4 |
| 2.04 | an `update` that makes the end date fall before the start is refused whole, leaving the record byte-identical | plan Review Focus 4 |
| 2.05 | an `update` that sets a future `last_date` is refused | plan Review Focus 4 |
| 2.06 | `remove` without a reason is refused. With one, the record goes | spec flag-rules table |
| 2.07 | `resolve` without a reason is refused. With one, it clears `needs_curator` and changes nothing else | plan Task 4 (`resolve`) |
| 2.08 | `update` or `remove` on a script-collected event is refused | plan Task 4; spec flag-rules table |
| 2.09 | `writeEvents` then `readEvents` round-trips: counts, `sort_date` and `generated_on` recomputed, records otherwise equal (`id` may be derived) | plan Task 4 |
| 2.10 | the CLI applies a fixes file and logs its reason to `APPLIED.md`. It ignores `confirm-`, `sources-`, `discover-` and `tech-` files | plan Task 4 CLI; spec rollover paragraph |

### Area 3: step-1 merge and locks (plan Task 8)

`mergeRun(previous, runRecords, { seenSources, today, organisers })` from `scripts/feeds/lib/merge.mjs`. Run records are built the way step 1 builds them: no decision fields, and `feed_first_seen` / `feed_last_seen` set to today.

| Case | Checks | Source |
|---|---|---|
| 3.01 | two merges in a row: the second is identical, keeps every earlier decision, unlocks nothing, raises no protection errors, has no duplicate `feed_id` | plan Review Focus 1 |
| 3.02 | `tech_decision`, `decided_*`, `details_done`, `feed_first_seen` and a fetched description are carried forward by `feed_id` | plan Task 8; spec "Description fetched once" |
| 3.03 | when a source fails (not in `seenSources`), its events and their locks stay | plan Review Focus 2 |
| 3.04 | when a source is read in full and an upcoming event is missing from it, the event is taken down. This is the counterpart of 3.03 | spec "First pass" (taken down) |
| 3.05 | a title change removes the decision and lists the ID in `unlocked` | spec F1 |
| 3.06 | a series from an unmarked organiser keeps its own decision when its next date moves | plan Review Focus 3 |
| 3.07 | a new board event gets `tech_decision: true`, reason "tech board" | plan Task 8; spec C1 |
| 3.08 | a new event from a marked organiser gets `tech_decision: true`, reason "organiser marked tech" | plan Task 8 |
| 3.09 | hand-checked records come out byte-identical, even when no source was read | spec "One file for all events" |
| 3.10 | a script copy of a hand-checked event (same name, city, date, link) is dropped | spec flag-rules table |
| 3.11 | protection: a run record that claims to be a hand-checked event with other dates never changes it silently (see Assumptions) | spec "Protection"; plan Task 8 |
| 3.12 | a past script event not seen this run is kept at 33 days and gone at 75 | spec "First pass" (60 days under Past) |
| 3.13 | a new event with a sure term in its title (`feed_relevance` "title: sure hackathon") is decided tech by the merge (reason "sure term: hackathon", `tallied: 'tech'`), is not `pending`, and counts toward its organiser: Steel City Builders reaches 3 judged tech and is marked, with its iCal URL and a Pittsburgh home | maintainer 2026-12-01 (sure-word events skip the AI pass); accuracy report test 3 |
| 3.14 | a sure term only in the context ("context: sure blockchain, web3") does not decide: the event stays undecided and `pending`, and the organiser's tally is unchanged | maintainer 2026-12-01 (only the title counts) |
| 3.15 | a title change re-opens a sure-term decision: a hint-only new title leaves it undecided and unlocked with `tallied` kept; a new title that still has a sure term is decided again at once. Either way the organiser's count stays 3 | spec F1; "Organiser tech marks" (`tallied`) |

### Area 4: hand-checked refresh (plan Task 9)

`refreshOne(e, body, today)` and `fingerprint(body)` from `scripts/feeds/lib/handchecked.mjs`, plus `applyOps` for 4.09.

| Case | Checks | Source |
|---|---|---|
| 4.01 | a dateless page unchanged since an earlier day (older date prefix): no op, no curator | spec refresh table, "page unchanged" |
| 4.02 | markup-only changes (scripts, styles, attributes) give the same fingerprint, so nothing happens | spec "compares the page's readable text" |
| 4.03 | the text changed but the stored date is still on the page: confirmed, no op, `page_seen` = today + new hash | spec table, "known date still on it" |
| 4.04 | an Event JSON-LD with a new date produces an `update` op setting `next_date` and `next_date_end` | spec table, "machine-readable" |
| 4.05 | any other change: `needs_curator` "page changed: …", no op | spec table, "any other way" |
| 4.06 | a stub or empty body: `needs_curator` "page could not be read" | spec table, "could not be read" |
| 4.07 | an annual event whose date passed rolls over (`last_date` = held date, next dates cleared, `recurring-tbd`), even when the page is unreadable | spec "Rollover" option A; plan "regardless of the page" |
| 4.08 | a one-off event, or a discontinued one, rolls over to `past` | spec "Rollover" |
| 4.09 | the rollover op goes through `applyOps` and is accepted (the result is a valid record) | spec "applied within step 1 using the patch step's code" |

### Area 5: AI tech pass and organiser marks (plan Task 10)

`pending`, `batches`, `applyDecisions` from `scripts/tech-pass/lib.mjs`, and the `prepare.mjs` / `apply.mjs` CLIs. No agent is dispatched: each case writes the decision files itself.

| Case | Checks | Source |
|---|---|---|
| 5.01 | `pending` returns script-collected, undecided events whose organiser is not marked. It skips hand-checked events (even one with no decision), decided events (true or false) and the marked organiser's event | spec "The AI tech pass" |
| 5.02 | 400 events from 4 organisers: every event appears exactly once, in 3 batches of at most 150 | spec B1 |
| 5.03 | the same seed gives the same batches. Every batch mixes at least 3 of the 4 organisers, and the input order is not kept | spec B1 (grouping by organiser rejected) |
| 5.04 | an applied decision sets `tech_decision`, `decided_title` = name, `decided_on`, `decision_reason` | spec "The event's decision is tech_decision"; E1 |
| 5.05 | a decision for an event outside its batch, or for an event already decided, is refused, and no tally changes | spec E1 |
| 5.06 | tallies count `tech` and `not_tech`, `titles_seen` grows, and a missing organiser entry is created | spec "A running tally" |
| 5.07 | the third tech judgement, spread across two applications, marks the organiser: `tech: true`, meetup iCal URL, reason "auto: 3 judged tech, 2026-12-04" | spec "3 events judged tech earns the mark" |
| 5.08 | the URL given with the mark: a Luma calendar gets the ICS URL, Eventbrite the organiser page | spec "calendar address is worked out from the organiser ID" |
| 5.09 | a stand-in `title:` organiser at 3 tech judgements is never marked | spec "Stand-in title:… IDs never earn a mark" |
| 5.10 | a not-tech judgement neither counts toward the 3 nor blocks the mark: `{2,0}` → `{2,1}` unmarked → `{3,1}` marked | spec "Organiser tech marks" (assumed, to confirm) |
| 5.11 | the CLIs end to end: `prepare` writes `tech-batch-<date>-b1.json` holding exactly the 2 pending events. After a decision file is written, `apply` sets both decisions and marks Steel City Builders (2 + 1) with its iCal URL. The decision file stays | plan Task 10; spec E1 |

### Area 6: report and site (plan Task 11)

`slimDataset` from `web/build/eventsData.ts`, and the `scripts/report.mjs` CLI. The baseline is the fixture events file stored as a git tree in the sandbox and passed with `--since <tree>`, so no commit or git identity is needed.

| Case | Checks | Source |
|---|---|---|
| 6.01 | `slimDataset` ships only `tech_decision === true`: not `false`, not missing, not the string `"true"`. `event_count` matches | plan Review Focus 5; spec C1 |
| 6.02 | a clean dataset: exit 0, `CHANGES.md` lists the new event, `refresh-history.json` is written | spec "Order of a cycle" step 4 |
| 6.03 | a shipped record in Mexico: non-zero exit, naming the event | spec "safety check that refuses to publish" |
| 6.04 | broken records that are not shipped (decided false, or undecided) do not fail the report | plan Task 11 test; spec C1 |
| 6.05 | a shipped record with no http(s) link, or with no city: non-zero exit, naming it | spec "safety check" |

### Area 7: one-time migration (plan Task 3)

`migrateEvents`, `migrateOrganisers` and the CLI in `scripts/migrate/2026-11-new-flow.mjs`, run on the `premigration/` fixtures.

| Case | Checks | Source |
|---|---|---|
| 7.01 | a curated record gets `hand_checked`, empty `needs_curator` and `page_seen`, a decision (true, "kept before the new workflow") and `details_done` | spec "One-time move", "Only new events", "No backfill" |
| 7.02 | a feed record is decided and `details_done`, but not flagged hand-checked | plan Task 3 rules |
| 7.03 | every event is decided tech, the count is unchanged, and the hand-checked set is exactly the curated records | spec "Only new events" |
| 7.04 | organisers marked tech keep the mark with tally `{0,0}`, `titles_seen` `[]`, reason "marked before the new workflow" and their URL. `checked` is dropped | spec "What that leaves in this pass" |
| 7.05 | a judge-each organiser loses `tech` and `judgeEvents` | same ("the 10 judge_each flags") |
| 7.06 | a banned organiser and an automatic not-tech organiser are carried over with no `tech` key | same ("the 132 bans, the 835 automatic not tech marks") |
| 7.07 | the CLI refuses (non-zero exit, nothing written) when `organisers.json` already exists | plan Task 3 CLI |
| 7.08 | `--dry-run` writes nothing: no `organisers.json` or `cities.json`, and the inputs are unchanged | plan Task 3 CLI |

### Live (only with `--live`)

| Case | Checks | Source |
|---|---|---|
| L.01 | on a sandbox copy of the real `data/` (without the HTTP cache): `node scripts/feeds/run.mjs --city=Toronto --no-details --handchecked-limit=5 --dry-run` exits 0 and leaves `events.json`, `organisers.json` and `cities.json` byte-identical. The real date is used, not the suite's. The last count lines are printed | plan Task 12 Step 3 |

## Assumptions where the plan's interface is open

- **Op shape** (Tasks 4 and 9): ops use the existing patch format,
  `{ match: { name, city }, action, reason, set }` and `{ action: 'add', reason, record }`.
  `refreshOne`'s op is read from `op.set`.
- **`seenSources`** (Task 8): a Set of `feed_via` values read in full this run, the same
  contract as today's `takenDown`. The suite passes a Set that also answers `includes`.
  `organisers` is passed as an extra option. Since 2026-12-01 it is used: the merge counts
  its sure-term decisions toward it and returns `{ organisers, decidedSure, marked }` too.
- **Board / marked-organiser signal for `mergeRun`** (3.07, 3.08): the signature carries no
  judge result. The run record says why it was kept in `feed_relevance`: `'tech board'` or
  `'organiser marked tech'`, which are the plan's own `decision_reason` strings. The record
  also carries a board `feed_source` / `feed_via` (`mlh`), or the marked organiser's
  `feed_organiser_id`.
- **Protection** (3.11): `mergeRun`'s public inputs offer no clean way to make a
  hand-checked event change, so the case tests the invariant. Either `protectionErrors`
  names the event, or exactly one hand-checked copy remains, byte-identical. The refusal to
  write (exit 1 in `run.mjs`) is not reachable offline, because `run.mjs` reads the network.
- **`fingerprint(body)`** takes no date, but the spec stores `"<date> <hash>"`. The cases
  build an "earlier" fingerprint by swapping the date prefix and compare only the hash part.
  4.03 expects the new `page_seen` to start with today's date.
- **`batchIds`** (Task 10): a Set of `feed_id`s, which also answers `includes`. The
  organiser list comes back as an array (or `{ organisers }`).
- **Batch count**: "about 150" is read as "at most 150, `ceil(n/150)` batches".
- **`readEvents`** returns `{ meta, events }`, with `event_count` and `city_count` in `meta`.
  `writeEvents` may add a derived `id`.
- **The report's baseline** is passed as `--since <git tree hash>`. A tree-ish works for
  `git show <ref>:data/events.json`, but a report that also runs `git log <ref>` would fail
  on a tree. If 6.02–6.05 error that way, the cause is the baseline, not the safety check.
- **Migration**: `migrateEvents` takes the events array. Organisers that lose their mark keep
  their other fields and their old `reason`. The plan says only that the `tech` key goes.

## Not covered

- Tasks 5–7 (organiser and city files in step 1, Luma context, the description fetch):
  the user did not ask for them, apart from the `--no-details` flag the live run uses.
- The tech-judge agent's own judgement. That is an AI call, so no case exercises it.
