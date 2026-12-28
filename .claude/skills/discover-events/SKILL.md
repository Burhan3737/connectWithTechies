---
name: discover-events
description: Look for events and organisers no source carries — last year's events not yet back, cities searched longest ago, and what people reported missing — with curator agents, then the patch step (`npm run apply`) and the report. Use when the maintainer asks to look for new events (or for missing ones, or to work through reported ones). It is not part of a refresh, and does not settle flagged events (that is /curate-events).
---

# Looking for events we do not have

You are the **orchestrator**. You run the list scripts, dispatch `curator` agents
(`.claude/agents/curator.md`), apply their fixes through the patch step and report. You do
**not** do the research yourself, and you do not edit `data/events.json`: every change
reaches it through a script.

Step 1 only finds what its sources list. Nothing in it finds an event no source carries:
Hack Canada 2027 was on no feed and in no record. Curators go looking with a
**discovery brief** instead of a chunk of flagged events.

**Never run two writers at once.** `npm run apply` refuses to save if `data/events.json`
changed since it read it, so do not apply while a refresh, a tech pass or a
`/curate-events` apply is writing. If it refuses, wait and run it again.

## The lists

```bash
npm run returning        # last year's events not yet back -> data/review/RETURNING.tsv
npm run discover:plan    # the cities to search -> data/review/DISCOVER.tsv
```

`npm run returning` reads four history datasets over the network (about 5 minutes —
most of it Devpost's ended listing paged politely); skip it if `RETURNING.tsv` was
written in the last week, since the history hardly moves in that time.
`discover:plan` is local and instant: it picks ~10 cities (never-searched cities from
`data/feeds/cities.json` first, then other never-searched ones, then those searched
longest ago) and lists the event types we hold no hand-checked event of there.

**Events and organisers people report** go in `data/review/REPORTED.tsv` (reported_on,
what, url, note, status, outcome) — whenever someone says "you missed this", add a row
then, not at the next discovery run. Every time, hand the `open` rows to one curator as a
discovery brief. When its `discover-<pass>.json` comes back, set each row's `status` to
its verdict and `outcome` to the reason. A reason that names a gap in step 1 (a platform
we do not read, titles the tech check rejects) is worth reporting, not just closing.

## The pass name

Each run takes its own name, `<mon><dd>-disc<k>` (today's month and day, then 1, 2, …:
`dec04-disc1`). Before dispatching, pick the lowest `k` for which no
`data/review/<name>-*-fixes.json` or `data/review/discover-<name>-*.json` exists and the
name does not appear in `data/review/APPLIED.md`:

```bash
ls data/review/dec04-disc1-*-fixes.json data/review/discover-dec04-disc1-*.json; grep -c "dec04-disc1-" data/review/APPLIED.md
```

If either finds anything, try `disc2`, and so on. The patch step skips a file whose name it
has already applied, so a reused name loses that curator's work.

## The curators

Chunk `RETURNING.tsv` at ~25 rows and `DISCOVER.tsv` at ~5 cities, and dispatch one
`curator` per chunk in parallel, each with its own pass name: the run's name plus the
chunk (`dec04-disc1-r1` for returning, `-d1` for cities, `-rep` for reported).
Say plainly that it is a **discovery brief** and give the chunk path. Every row must come
back in `data/review/discover-<pass>.json`. The curator definition carries everything
else: do not rewrite its brief from memory, that is how hard-won detail gets lost.

## Pass names

**Never give a pass a name starting with `confirm-`, `sources-`, `discover-` or
`tech-`.** Those prefixes already mean something in `data/review/`: the patch step skips
them by name, so a pass called `sources-x` would have its `sources-x-fixes.json`
silently never applied; `returning.mjs` and `discovery-plan.mjs` read every
`discover-*.json` as a discovery log; and `tech-*` files belong to the AI tech pass.

## The patch step

```bash
npm run apply -- --dry-run   # read the reasons before trusting them
npm run apply                # node scripts/apply-patches.mjs
node agent/tools/discovery-plan.mjs --record    # stamp the searched cities (tracked log)
```

It applies every fix file in `data/review/` **not yet applied** to `data/events.json`.
Each file is applied once and then named on a `- <file>: FILE …` line in
`data/review/APPLIED.md`; a correction goes in a new file, never an edit to an applied
one. Every op and every refusal is logged there with its reason. Ops act on hand-checked
events only; what a discovery pass finds arrives as `add` ops.

Read what is being added before applying. A new event is not checked again by anyone:
step 1 only records its page on its next run, and a misread date is the one mistake no
script catches.

## The report

```bash
npm run report               # CHANGES.md + refresh-history.json, then the safety check
```

Then tell the person, plainly: events added; organisers proposed in `sources-*.json`
(followed from the next refresh); what was rejected or could not be settled; patch-step
refusals; gaps in step 1 the searches exposed; and anything the safety check listed.
Publishing is as in `refresh-events`: only when asked, never as the end of this.
