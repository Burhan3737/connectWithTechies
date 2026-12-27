---
name: refresh-events
description: Run the event-data refresh cycle as orchestrator — step 1's script check (`npm run refresh`), curators on the hand-checked events it flagged plus discovery of new events, the patch step (`npm run apply`), the AI tech pass (`npm run tech:prepare`, one tech-judge agent per batch, `npm run tech:apply`), then the report (`npm run report`), and stop. Use when the user asks to refresh, re-verify or update the event data.
---

# Refreshing the event data

You are the **orchestrator**. You run the scripts, dispatch agents, read what comes back
and report. You do **not** do the research yourself, and you do not edit
`data/events.json`: every change reaches it through a script.

Three roles:

| role | what it does | where it lives |
|---|---|---|
| **orchestrator** (you) | runs the cycle, dispatches agents, applies their work through the scripts, reports | this skill |
| **curator** | settles the hand-checked events step 1 flagged; finds new events and organisers | `.claude/agents/curator.md` |
| **tech-judge** | judges one batch of script-collected events: would you meet tech people here? | `.claude/agents/tech-judge.md` |

## The cycle

```
npm run refresh              step 1, script check: collect, tech check, refresh every
  ↓                          hand-checked event; writes data/events.json
  ↓                          (npm run feeds:discover instead, when discovery is due)
read the run's health        failures, drops, what the tech check kept out
  ↓
dispatch curators            hand-checked events with needs_curator, plus discovery
  ↓                          briefs; they write fix files, never the events file
npm run apply                patch step: checks, applies and logs every new fix file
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

There is no audit stage: it was removed on 2026-11-30. What protects the data now is
built into the scripts: the patch step refuses invalid fixes and duplicates and requires
a reason; step 1 refuses to save if a hand-checked event changed without a logged fix;
the report's safety check fails on a broken shipped record. What nothing catches is a
curator misreading a page, so read removals and date changes yourself before applying.

---

## Step 1 — the script check

**Do not dispatch anyone before this.** Step 1 settles most of the work with no agent,
and paying one to read a page and conclude "nothing changed" is the most expensive way
to learn nothing.

```bash
npm run refresh              # node scripts/feeds/run.mjs
```

It does two things and writes `data/events.json`, `data/feeds/organisers.json`,
`data/feeds/last-run.json` and `data/feeds/run-history.json`:

- **Collects script-collected events**: the tech boards (MLH, Devpost, confs.tech,
  developers.events, Hack Club — kept with no check), Guild.host, Localist, Luma's city
  search around every city in `data/feeds/cities.json`, every followed calendar (an
  organiser marked `tech: true` in `data/feeds/organisers.json`), and Luma's tech, ai and
  crypto categories across the US and Canada for events those miss (`lumaCategories` in
  `last-run.json`: read, and not found elsewhere). Each event passes the
  basic checks (US/Canada, in person, valid upcoming date, a link) and the tech check
  (`scripts/feeds/lib/relevance.mjs`, the three word lists in
  `data/feeds/word-lists.json`); anything with no list word anywhere is kept as
  *undecided*, hidden until the AI tech pass decides it. A new kept Luma event's
  description is fetched once. Events from boards and marked organisers are decided tech
  on the spot, and so is an event whose **title** has a sure term (reason
  "sure term: …"): it skips the AI tech pass, and counts toward its organiser's tally
  like an AI tech judgement, so it can earn the mark (maintainer, 2026-12-01; test 3 of
  `docs/superpowers/reports/2026-11-30-accuracy-test.md`: on 100 sure-word events the AI
  pass fixed as many as it broke). A sure term found only in the description or other
  context does not count. A title change on a decided event removes its decision.
- **Refreshes every hand-checked event**: visits its page; a held date rolls over; a
  changed page with a new Event JSON-LD date is updated; a page that changed any other
  way, or could not be read, gets `needs_curator` set with the reason. Its fixes go
  through the patch step's code and are logged in `data/review/APPLIED.md` as
  `step1-refresh-<date>`.

Flags: `--dry-run` (writes nothing), `--city=Toronto[,Ottawa]` (only those cities'
searches and the followed calendars whose home is one of them, without Luma's
categories; for re-reading part of the map), `--no-details` (skip the Luma description fetches), `--handchecked-limit=N`
(refresh only the first N hand-checked events; 0 = none).

**If it exits 1 with "REFUSED TO SAVE"**, a hand-checked event changed or went missing
other than through a fix applied that run. Nothing was written. That is a bug to report
to the maintainer, not something to work around.

**Discovery is weekly, and the run tells you when it is due.** `npm run feeds:discover`
is step 1 plus Meetup and Eventbrite city searches and the Bevy chapter sites (GDG,
Startup Grind, CNCF…): ~45 minutes more, mostly Eventbrite's enforced pace, plus ~10–15
minutes for Bevy, whose robots.txt asks for 2 s between pages. When the health section
says discovery is overdue, run it **instead of** `npm run refresh`, not after it.

**Read the run's health before using its output.** The run ends with a `Health` section,
judged against `data/feeds/run-history.json` (tracked; every full run appends to it):
discovery overdue, a source down more than 30% on the last comparable run, and how many
sources failed. A drop with failures behind it is a partial read: re-run those cities
with `--city=` before publishing, never publish over it. A drop with nothing failed is
usually real (fewer events listed); say so in the report. `data/feeds/last-run.json`
lists `failedSources` and `warnings`.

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
- `unlocked` — decided events whose title changed; they are undecided again and go to
  this cycle's AI tech pass.
- `handchecked` — the refresh counts: confirmed, updated, rolled over, sent to a
  curator, unreadable, refused.

Organisers are only ever **marked tech** (followed, their events skip every check).
There is no other mark: an organiser whose events are not tech simply never earns one.
A mark comes from the tally (3 events judged tech, by the AI tech pass or by step 1 on a
sure title term) or from a curator's `sources-*.json` entry; it takes effect on the next
step 1 run.

## Step 2 — curators

### Hand-checked events step 1 flagged

They are the hand-checked events with a non-empty `needs_curator`. Write them to chunk
files of ~25 rows (git-ignored), for example:

```bash
node -e "
const fs=require('fs');
const ev=JSON.parse(fs.readFileSync('data/events.json','utf8')).events.filter(e=>e.hand_checked===true&&e.needs_curator);
const cols=['name','city','region','url','next_date','next_date_end','last_date','status','needs_curator'];
const pass=process.argv[1], size=25;
for(let i=0;i*size<ev.length;i++){
  const rows=ev.slice(i*size,(i+1)*size).map(e=>cols.map(c=>String(e[c]??'').replace(/[\t\n]/g,' ')).join('\t'));
  fs.writeFileSync('data/review/CHUNK-'+pass+'-c'+(i+1)+'.tsv',[cols.join('\t'),...rows].join('\n')+'\n');
}
console.log(ev.length+' flagged');" dec04
```

Dispatch one `curator` per chunk, in parallel. Tell each its chunk path and a distinct
pass name. The curator definition carries everything else: do not rewrite its brief
from memory, that is how hard-won detail gets lost.

### Discovery: what we do not have

Step 1 only finds what its sources list. Nothing in it finds an event no source carries:
Hack Canada 2027 was on no feed and in no record. Curators go looking with a
**discovery brief** instead of a chunk of flagged events.

```bash
npm run returning        # weekly: last year's events not yet back -> data/review/RETURNING.tsv
npm run discover:plan    # every cycle: the cities to search -> data/review/DISCOVER.tsv
```

`npm run returning` reads four history datasets over the network (about 5 minutes —
most of it Devpost's ended listing paged politely); run it once a week, not every cycle.
`discover:plan` is local and instant: it picks ~10 cities (never-searched cities from
`data/feeds/cities.json` first, then other never-searched ones, then those searched
longest ago) and lists the event types we hold no hand-checked event of there.

**Events and organisers people report** go in `data/review/REPORTED.tsv` (reported_on,
what, url, note, status, outcome) — whenever someone says "you missed this", add a row
then, not at the next cycle. Every cycle, hand the `open` rows to one curator as a
discovery brief. When its `discover-<pass>.json` comes back, set each row's `status` to
its verdict and `outcome` to the reason. A reason that names a gap in step 1 (a platform
we do not read, titles the tech check rejects) is worth reporting, not just closing.

Chunk `RETURNING.tsv` at ~25 rows and `DISCOVER.tsv` at ~5 cities, and dispatch one
`curator` per chunk in parallel with the others, each with its own distinct pass name.
Say plainly that it is a **discovery brief** and give the chunk path. Every row must come
back in `data/review/discover-<pass>.json`.

### Pass names

**Never give a pass a name starting with `confirm-`, `sources-`, `discover-` or
`tech-`.** Those prefixes already mean something in `data/review/`: the patch step skips
them by name, so a pass called `sources-x` would have its `sources-x-fixes.json`
silently never applied; `returning.mjs` and `discovery-plan.mjs` read every
`discover-*.json` as a discovery log; and `tech-*` files belong to the AI tech pass.

## Step 3 — the patch step

```bash
npm run apply -- --dry-run   # read the reasons before trusting them
npm run apply                # node scripts/apply-patches.mjs
node agent/tools/discovery-plan.mjs --record    # stamp the searched cities (tracked log)
```

It applies every fix file in `data/review/` **not yet applied** to `data/events.json`.
Each file is applied once and then named on a `- <file>: FILE …` line in
`data/review/APPLIED.md`; a correction goes in a new file, never an edit to an applied
one. Every op and every refusal is logged there with its reason. Ops act on hand-checked
events only: `add`, `update` (refused whole if the result would be invalid), `remove`
(needs a reason) and `resolve` (the curator looked and nothing needs changing). Any
applied `update`, `remove` or `resolve` clears the event's `needs_curator`.

Read removals and date changes yourself before applying. Curators have been right about
squatted domains and dead conferences, but a removal is the one operation that loses
data, and a misread date is the one mistake no script catches.

## Step 4 — the AI tech pass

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

## Step 5 — the report

```bash
npm run report               # node scripts/report.mjs [--since <git ref>]   (default HEAD)
npm test                     # feed parsers, patch step, tech pass, app unit tests
```

The report compares `data/events.json` with the last published version and writes
`data/review/CHANGES.md` (shown events added, removed by reason with every removed event
listed, re-dated, hand-checked and script-collected apart, held-back counts, and a "This
cycle" section with step 1's counts and source health, the hand-checked refresh, the
patch step and the AI tech pass) and upserts the row in
`data/review/refresh-history.json`. Then the **safety check**: it exits 1, listing them,
if any shipped record has no name, no http(s) link, no city, or a country other than the
United States or Canada. A hand-checked one is fixed through a curator's fix file and the
patch step; a script-collected one needs a step 1 fix or a `data/feeds/place-overrides.json`
entry (keyed by `feed_id`), which is the maintainer's call, so report it. Then run the
report again.

Then report to the person, plainly: step 1's health warnings and what you did about
each; what the curators changed, resolved and could not settle (the hand-checked events
still flagged); patch-step refusals; the AI tech pass's counts and the organisers it
marked; organisers marked by `sources-*.json`; dropped titles that look like real tech
events, and word-list changes you think are needed; and the before/after counts from the
top of `data/review/CHANGES.md`. `CHANGES.md` is the record; your summary only points at
what needs a person.

## Step 6 — publish, when asked

**A push to `main` is a deploy.** `.github/workflows/deploy.yml` runs the tests and
publishes `data/events.json` to GitHub Pages on every push, so committing the data and
pushing it is the whole release — there is no separate step, and no undo short of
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
