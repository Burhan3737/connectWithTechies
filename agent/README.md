# agent/

Everything the agent side of the project touches. Kept apart from `scripts/` because
the two have different owners and different rights.

```
scripts/          the deterministic pipeline. Owns data/. Only the maintainer runs it.
agent/tools/      what agents call, and what replaces agents where possible.
data/review/      the contract surface: flagged events and batches in, fix files and decisions out.
```

## The division of labour

**Agents are for discovery and judgement.** Finding events nobody has listed, working out
where an event actually lives on the web, deciding whether a page that disagrees with a
record is right or stale, and deciding whether a script-collected event is a tech event.

**Scripts are for maintenance.** Once an event is tagged with a URL, keeping its date
honest is a scrape, not a reasoning task. Paying an agent to read a page and conclude
"nothing changed" is the most expensive possible way to learn nothing — in one 22-row
agent pass, 21 rows came back confirmed-unchanged.

So the rule is: **an event gets researched by an agent once, and maintained by script
thereafter.** An agent should only see it again if the script cannot settle it. Step 1
(`npm run refresh`) visits every hand-checked event's page on every run and settles it
itself — unchanged page, known date still there, a new date in the page's Event JSON-LD,
a held date rolled over — and sets `needs_curator` on the event only when the page
changed in a way it cannot read, or could not be read at all.

The same rule runs one level up for organisers: step 1 reads every followed organiser's
calendar (an organiser marked `tech: true` in `data/feeds/organisers.json`) and picks up
each event it announces, with no agent involved.

A feed's copy of a hand-checked event is news too: where the record holds no upcoming
date, step 1 takes the feed's; where the two conflict or the match is loose, it flags the
record for a curator (`scripts/feeds/lib/curated.mjs`).

## Tools

| tool | what it does |
|---|---|
| `tools/fetch-page.mjs` | read a page as a browser would, and pull the date evidence out of it |
| `tools/check-links.mjs` | probe every event URL, report dead links and redirects |
| `tools/check-data.mjs` | dataset check: coverage, near-duplicates, field gaps, date sanity |
| `tools/check-places.mjs` | events in cities with no map position in `data/places.json` |
| `tools/probe-extractors.mjs` | diagnostic: how much of the dataset is machine-readable |
| `tools/discovery-plan.mjs` | picks the cities to search for events we do not have (`npm run discover:plan` -> `DISCOVER.tsv`, from `data/feeds/cities.json`); `--record` marks searched ones |

The ones that read the dataset read `data/events.json`, and where the kind of event
matters they tell the two apart by `hand_checked: true` (see `data/SCHEMA.md`).

### Why the judgement calls still need an agent

Buffalo Game Space runs two things: an in-person "Game Development Meeting" and an
online-only "Virtual game developer hangout". On one particular day only the virtual one
was on. A script taking the earliest date on the page would have sent someone across town
for a Zoom call. That distinction needs reading comprehension, which is exactly what the
curators are for.

## Running a pass

The full procedure lives in the `refresh-events` skill
(`.claude/skills/refresh-events/SKILL.md`). It uses no curators. Short version:

```bash
npm run refresh        # step 1: every source, tech check, refresh every hand-checked event
npm run tech:prepare         # AI tech pass: batches of undecided script-collected events
                             # -> one tech-judge agent per batch, in parallel
npm run tech:apply           # lock the decisions, update organiser tallies and marks
npm run report               # CHANGES.md, refresh-history.json, safety check
npm test
```

Curators run only when the maintainer asks: the `curate-events` skill (the hand-checked
events with `needs_curator` set) and the `discover-events` skill (events no source
carries). Both then apply what comes back:

```bash
npm run apply -- --dry-run   # read the reasons before trusting them
npm run apply                # the patch step
npm run report
```

## What an agent may write

**Curators** write only in `data/review/`:

- `<pass>-fixes.json` — patch ops on hand-checked events: `add`, `update`, `remove`, and
  `resolve` (looked, nothing needs changing). The evidence for each verdict goes in the
  op's `reason`. An event the curator could not settle gets no op, so its
  `needs_curator` stays set for the next curator run.
- `discover-<pass>.json` — the verdict on every row of a discovery brief.
- `sources-<pass>.json` — optional: organisers worth following (a Luma calendar, a Meetup
  group, an Eventbrite organiser, or any public `.ics` feed).
  `[{ "url": "https://luma.com/genai-sf", "reason": "..." }]`. The next step 1 run marks
  each one tech, so its calendar is read on every run from then on and its events skip
  the tech check. There is no other mark: `"tech": false` entries are ignored with a
  warning. Each file is read once.

**Tech-judge agents** (`.claude/agents/tech-judge.md`) read one
`data/review/tech-batch-<date>-b<n>.json` and write `data/review/tech-<date>-b<n>.json`
with a decision for every event in it. Nothing else.

No agent edits `data/events.json` or `data/feeds/`. `scripts/apply-patches.mjs` applies
the fix files (each file once, every op and refusal logged with its reason in
`data/review/APPLIED.md`), and `scripts/tech-pass/apply.mjs` applies the tech decisions.

## Discovery

Step 1 only finds what its sources list. Two lists point curators at what we do not
have, each worked as a **discovery brief** (see the curator definition):

- `npm run returning` -> `data/review/RETURNING.tsv`: last year's events that have not come
  back into the data.
- `npm run discover:plan` -> `data/review/DISCOVER.tsv`: the cities to search (never-searched
  cities from `data/feeds/cities.json` first, then the longest since searched), with the
  event types we hold no hand-checked event of there.

Curators answer in `data/review/discover-<pass>.json` and emit `add` ops, which the patch
step writes into `data/events.json` as hand-checked events. After applying,
`node agent/tools/discovery-plan.mjs --record` stamps the cities in the tracked
`data/review/discovery-log.json`, so the next plan moves on.

## Script-collected events, and where agents fit in

Most of `data/events.json` is script-collected — tonight's founders' mixer, next month's
hackathon — written by step 1 (`scripts/feeds/run.mjs`) from Luma, Meetup, Eventbrite,
MLH, Devpost, confs.tech and the rest, and rewritten from its source on every run. Curators
never patch them; the patch step refuses an op that matches one.

Agents touch them in one place only: the **AI tech pass**. An event that step 1 kept but
could not decide is hidden until a `tech-judge` agent has judged it, once, on its own
fields. Three events judged tech earns their organiser a tech mark, and from then on its
calendar is followed and its events skip every check.

So when a curator finds a **single event**, it belongs in a hand-checked `add` only if it
is a recurring fixture. When it finds an **organiser** that keeps putting on events — a
university club, an accelerator, a company's community calendar — that goes in
`sources-<pass>.json`, and the script keeps up with every event they announce after.
That is "research once, maintain by script" applied to organisers instead of events.
