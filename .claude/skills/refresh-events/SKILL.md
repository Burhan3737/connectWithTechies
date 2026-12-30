---
name: refresh-events
description: Run the event-data refresh cycle as orchestrator — step 1's script check (`npm run refresh`, every source), the AI tech pass (`npm run tech:prepare`, one tech-judge agent per batch, `npm run tech:apply`), then the report (`npm run report`), and stop. It dispatches no curators; settling flagged hand-checked events is /curate-events and looking for new ones is /discover-events. Use when the user asks to refresh, re-verify or update the event data.
---

# Refreshing the event data

You are the **orchestrator**. You run the scripts, dispatch agents, read what comes back
and report. You do **not** do the research yourself, and you do not edit
`data/events.json`: every change reaches it through a script.

Two roles:

| role | what it does | where it lives |
|---|---|---|
| **orchestrator** (you) | runs the cycle, dispatches the tech-judges, applies their work through the scripts, reports | this skill |
| **tech-judge** | judges one batch of script-collected events: would you meet tech people here? | `.claude/agents/tech-judge.md` |

Curators are not part of the cycle. They are the expensive part, and most of what they
looked at was unchanged, so the maintainer runs them when they are wanted: `/curate-events`
settles the hand-checked events step 1 flagged, `/discover-events` looks for events and
organisers no source carries.

## The cycle

```
npm run refresh              step 1, script check: collect from every source, tech check,
  ↓                          refresh every hand-checked event; writes data/events.json
read the run's health        failures, drops, what the tech check kept out
  ↓
npm run tech:prepare         AI tech pass: batches of undecided script-collected events
  ↓
dispatch tech-judges         one per batch, in parallel
  ↓
npm run tech:apply           locks each decision, updates organiser tallies and marks
  ↓
npm run report               CHANGES.md + refresh-history.json, then the safety check
  ↓
stop                         report; publish only when the maintainer asks
```

A scheduled run (`npm run schedules`) does step 1 itself, starts this skill after it, then runs
the report and tests again and handles publishing. If you rename a command or this skill, or add
a data file that must be published, update `scheduler/config.mjs` too.

**Never run two writers at once.** `npm run refresh`, `npm run apply` and
`npm run tech:apply` each rewrite whole files, so each refuses to save
(`… changed since it was read; nothing was written`, and step 1 exits 3) if
`data/events.json` or `data/feeds/organisers.json` changed after it read them. When that
happens, wait for the other writer to finish and run the refused step again. This includes
a `/curate-events` or `/discover-events` run applying its fixes in another session.

There is no audit stage: it was removed on 2026-11-30. What protects the data now is
built into the scripts: step 1 refuses to save if a hand-checked event changed without a
logged fix, and the report's safety check fails on a broken shipped record.

---

## Step 1 — the script check

If whoever started you says step 1 has already run, do not run it again: start at its
health, below.

```bash
npm run refresh              # node scripts/feeds/run.mjs
```

Every run reads every source, including the Meetup and Eventbrite city searches and the
Bevy chapter sites (GDG, Startup Grind, CNCF…). Sources are read side by side, but it is
still a long run (Eventbrite's enforced pace alone is about 45 minutes), so run it in the
background and wait for it to finish.

It does two things and writes `data/events.json`, `data/feeds/organisers.json`,
`data/feeds/last-run.json` and `data/feeds/run-history.json`:

- **Collects script-collected events**: the tech boards (MLH, Devpost, confs.tech,
  developers.events, Hack Club — kept with no check), Guild.host, Localist, Bevy, the Luma,
  Meetup and Eventbrite city searches around every city in `data/feeds/cities.json`, every
  followed calendar (an organiser marked `tech: true` in `data/feeds/organisers.json`), and
  Luma's tech, ai and crypto categories across the US and Canada for events those miss
  (`lumaCategories` in `last-run.json`: read, and not found elsewhere). Each event passes
  the basic checks (US/Canada, in person, valid upcoming date, a link) and the tech check
  (`scripts/feeds/lib/relevance.mjs`, the three word lists in
  `data/feeds/word-lists.json`); anything with no list word anywhere is kept as
  *undecided*, hidden until the AI tech pass decides it. A new kept Luma event's
  description is fetched once. Events from boards and marked organisers are decided tech
  on the spot, and so is an event whose **title** has a sure term (reason
  "sure term: …"): it skips the AI tech pass, and counts toward its organiser's tally
  like an AI tech judgement, so it can earn the mark (maintainer, 2026-12-01; test 3 of
  `docs/superpowers/reports/2026-11-30-accuracy-test.md`: on 100 sure-word events the AI
  pass fixed as many as it broke). A sure term found only in the description or other
  context does not count. A title change on a "not tech" event removes its decision; a shown event keeps it.
- **Refreshes every hand-checked event**: visits its page; a held date rolls over; a
  changed page with a new Event JSON-LD date is updated; a page that changed any other
  way, or could not be read, gets `needs_curator` set with the reason. Its fixes go
  through the patch step's code and are logged in `data/review/APPLIED.md` as
  `step1-refresh-<date>`.

**A feed's copy of a hand-checked event** is never listed twice, but it can still move the
record (`scripts/feeds/lib/curated.mjs`). A strict match (the same page, or the same name
without its years in the same city) on a record that holds **no upcoming date** fills the
record with the feed's date, logged like step 1's other fixes. A date that conflicts with
one the record holds, a loose match, a name-only match from a company feed, or a one-off
that is over or a discontinued event changes nothing and flags the record
`a feed lists a possible new date: <start> at <url>` for a curator.

An event the site shows stays until 60 days after it is held, whatever its source lists; it
goes early only as a copy of one still shown, or dropped by hand in
`data/feeds/place-overrides.json`. The run prints `Shown events let go` with the reasons: any
reason but those three is a bug to report. An event **not** shown is let go when a source
that vouches for it was read in full without it. An Eventbrite city search vouches only when it served at least as many events as
Eventbrite counts, and its keyword hits never vouch.

Flags: `--dry-run` (writes nothing), `--city=Toronto[,Ottawa]` (only those cities'
searches and the followed calendars whose home is one of them, without Luma's
categories; for re-reading part of the map), `--no-details` (skip the Luma description fetches), `--handchecked-limit=N`
(refresh only the first N hand-checked events; 0 = none).

**If it exits 1 with "REFUSED TO SAVE"**, a hand-checked event changed or went missing
other than through a fix applied that run. Nothing was written. That is a bug to report
to the maintainer, not something to work around.

**Read the run's health before using its output.** The run ends with a `Health` section,
judged against `data/feeds/run-history.json` (tracked; every full run appends to it): a
source down more than 30% on the last comparable run, and how many sources failed. A drop
with failures behind it is a partial read: re-run those cities with `--city=` before
publishing, never publish over it. A drop with nothing failed is usually real (fewer
events listed); say so in the report. `data/feeds/last-run.json` lists `failedSources`
and `warnings`.

**Then look at what the tech check did**, from `data/feeds/last-run.json`:

- `counts` — how each event was kept or dropped (`board`, `organiser`, `title_sure`,
  `title_hint`, `title_mixed` (hint + non-tech, sent to the AI pass), `context`,
  `context_mixed`, `undecided`, `dropped_title`, `dropped_context`), and `decided_sure`:
  how many events step 1 itself decided tech this run on a sure title term (they skip
  the AI pass). `marked` lists organisers those decisions earned the mark.
- `samples.dropped` — a sample of what the check rejected, each with its reason
  ("hint founders + non-tech yoga"). Mostly right, but look for real tech events in it.
  Their organiser can be followed with a `data/review/sources-<pass>.json` entry; a word
  that is on the wrong list is the maintainer's call (`data/feeds/word-lists.json`,
  reviewed in `docs/relevance/word-lists-review.md`), so list it in your report.
- `unlocked` — "not tech" events whose title changed; they are undecided again and go to
  this cycle's AI tech pass.
- `handchecked` — the refresh counts: confirmed, updated, rolled over,
  `updated_from_feed`, flagged for a curator, `feed_leads`, unreadable, refused.

Organisers are only ever **marked tech** (followed, their events skip every check).
There is no other mark: an organiser whose events are not tech simply never earns one.
A mark comes from the tally (3 events judged tech, by the AI tech pass or by step 1 on a
sure title term) or from a curator's `sources-*.json` entry; it takes effect on the next
step 1 run.

## Step 2 — the AI tech pass

Every script-collected event that is still undecided and whose organiser is not marked
tech is judged once, by Sonnet, on its own fields. Events with a sure term in the title
are not among them: step 1 already decided them (see Step 1; evidence in test 3 of
`docs/superpowers/reports/2026-11-30-accuracy-test.md`).

```bash
npm run tech:prepare         # node scripts/tech-pass/prepare.mjs [--date=] [--seed=] [--limit=]
```

It writes `data/review/tech-batch-<date>[-r<k>]-b<n>.json`: the events shuffled across
organisers (seeded from the date and round, so a re-run gives the same batches) into
batches of at most 150. Shuffling is deliberate: a run of one organiser's events anchors
the judgement of the next.

A date can have several **rounds** (a second refresh the same day, or one whose pass
crosses midnight). The first prepare of a date is round 1, with no `-r` tag; once a
round is applied, the next prepare that date starts round 2 (`-r2`) with only the events
still pending, and so on. Preparing again before a round is judged replaces that round's
batches; if a round has decisions but is not applied, prepare refuses: apply it first.
Pass the same `--date` to `tech:apply` as `tech:prepare` printed, even after midnight.

Dispatch **one `tech-judge` agent per batch file, in parallel**, giving each its batch
path. Each writes `data/review/tech-<date>[-r<k>]-b<n>.json` (the batch file's name with
`tech-batch-` replaced by `tech-`) with a decision for every event.
Before applying, check that every batch has its decisions file and re-dispatch any that
failed; a batch with no decisions stays undecided (hidden) and goes into the next
cycle's pass.

```bash
npm run tech:apply           # node scripts/tech-pass/apply.mjs [--date=] [--dry-run]
```

It applies each round of the date not yet applied, all of the round's decision files
together: refuses a decision for an event not in its batch or already decided; locks each event (`tech_decision`, `decided_title`,
`decided_on`, `decision_reason`); counts each decision toward the organiser's tally,
and marks an organiser tech at 3 judged tech (followed from the next run; stand-in
`title:` organiser IDs never earn a mark). It writes
`data/review/tech-applied-<date>[-r<k>].json`; each round is applied once (running it
again changes nothing), and an event is never decided twice. A "not tech" event stays
in the file, locked `false`, and is never shown. The site ships an event only when
`tech_decision` is `true`, so a pass that fails halfway publishes nothing undecided.

## Step 3 — the report

```bash
npm run report               # node scripts/report.mjs [--since <git ref>]   (default HEAD)
npm test                     # feed parsers, patch step, tech pass, app unit tests
```

The report compares `data/events.json` with the last published version and writes
`data/review/CHANGES.md` (shown events added, removed by reason with every removed event
listed, re-dated, hand-checked and script-collected apart, held-back counts, and a "This
cycle" section with step 1's counts and source health, the hand-checked refresh, what is
left for the curator skills, the patch step and the AI tech pass) and upserts the row in
`data/review/refresh-history.json`. Then the **safety check**: it exits 1, listing them,
if any shipped record has no name, no http(s) link, no city, or a country other than the
United States or Canada. A hand-checked one is fixed through a curator's fix file and the
patch step (`/curate-events`); a script-collected one needs a step 1 fix or a
`data/feeds/place-overrides.json` entry (keyed by `feed_id`), which is the maintainer's
call, so report it. Then run the report again.

Then report to the person, plainly: step 1's health warnings and what you did about
each; what step 1 changed on hand-checked events, including dates taken from a feed; the
AI tech pass's counts and the organisers it marked; organisers marked by
`sources-*.json`; dropped titles that look like real tech events, and word-list changes
you think are needed; and the before/after counts from the top of
`data/review/CHANGES.md`. `CHANGES.md` is the record; your summary only points at what
needs a person.

**End with the curator reminder.** Repeat the report's `Curators (optional)` line. If it
shows flagged events, say `/curate-events` settles them; and say how long ago discovery
last ran, with `/discover-events` to look for new events. Do not start either yourself:
they cost far more than the cycle and are the maintainer's call.

## Step 4 — publish, when asked

**A push to `main` is a deploy.** `.github/workflows/deploy.yml` runs the type check and
the unit tests (the browser tests only when code changed too) and publishes
`data/events.json` to GitHub Pages on every push, so committing the data and pushing it is
the whole release — there is no separate step, and no undo short of
another push. So:

- Do not commit or push as the end of a cycle. Report, and wait for the person to ask.
- Before committing, check what is staged — `git status --short` — and that nothing
  secret or local is in it (`.env`, tokens, `data/.cache/`, logs). `data/feeds/last-run.json`
  is local and ignored; `data/events.json`, `data/feeds/organisers.json`,
  `data/feeds/run-history.json`, `data/review/APPLIED.md`, `data/review/CHANGES.md` and
  `data/review/refresh-history.json` are tracked and belong in the commit. Run
  `npm run report` last before committing, so the report describes the data being
  published.
- Commit as the configured git user, with no assistant attribution, then push and follow
  the run to the end: it is not published until both jobs (tests, publish) have passed.
