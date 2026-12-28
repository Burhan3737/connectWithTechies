# How connectWithTechies stays up to date

A one-page map of where the events come from, how they are kept current, and who is
allowed to change what. For the detail behind any box, follow the file links. The design
behind it: [superpowers/specs/2026-11-28-title-word-tiers-design.md](superpowers/specs/2026-11-28-title-word-tiers-design.md).

## The big picture

```
                     ┌────────────────────── data/events.json ──────────────────────┐
 curators ──────────▶│  HAND-CHECKED (hand_checked: true)                            │
 (fix files, via     │  annual fixtures: conferences, tech weeks, hackathons,        │
  npm run apply)     │  meetup series — 1,223 events; kept across years              │
                     │                                                               │──▶ the app
 Luma, Meetup, ─────▶│  SCRIPT-COLLECTED (no hand_checked)                           │   (React site,
 Eventbrite, MLH,    │  one-off events + weekly/monthly series, rewritten by step 1  │    GitHub Pages)
 Devpost, confs.tech │  on every run                                                 │   ships only
 … (step 1)          │                                                               │   tech_decision: true
                     └───────────────────────────────────────────────────────────────┘
```

One file, two kinds of event. `data/events.json` is the file the site loads; there is no
build step merging other files into it. The site shows an event only when its
`tech_decision` is `true` (`web/build/eventsData.ts`, `slimDataset`), so an undecided or
"not tech" event can sit in the file without being published.

| | Hand-checked | Script-collected |
|---|---|---|
| What | recurring fixtures worth researching once | everything in between: tonight's mixer, next month's hackathon |
| Written by | the patch step (`scripts/apply-patches.mjs`), from curators' fix files; step 1's refresh through the same code | step 1 (`scripts/feeds/run.mjs`), never by hand |
| Checked by | step 1 visits its page every run; a curator, when the maintainer asks, for what step 1 cannot settle | re-reading its source on every run |
| Removed when | only a curator removes it, with a written reason | 60 days after it was held. Nothing else removes one the site shows (below) |
| Shown when | always decided tech when it is added | its source is a tech board or a marked organiser, or the AI tech pass judged it tech |
| Duplicate of the other kind | stays; the copy can give it a date or flag it (below) | the script's copy is dropped |

**The one rule behind both:** agents are for *discovery and judgement*; scripts are for
*maintenance*. Anything found once is kept current by a script, not by searching again.

## The cycle

```
1. step 1, script check          npm run refresh   (every source, every run)
     a. collect script-collected events, basic checks, tech check, de-duplicate,
        merge into data/events.json, keep the list current
     b. refresh every hand-checked event: rollover, date moves, needs_curator
        │
2. AI tech pass                  npm run tech:prepare → one tech-judge per batch →
        │                        npm run tech:apply   locks decisions, marks organisers
3. report                        npm run report   CHANGES.md, refresh-history.json,
        │                                         safety check
4. publish                       only when the maintainer asks

outside the cycle, only when the maintainer asks
   /curate-events                curators (AI) on hand-checked events with needs_curator
   /discover-events              curators (AI) look for events no source carries
        │                        → data/review/<pass>-fixes.json, sources-<pass>.json
   patch step                    npm run apply   checks, applies, logs in APPLIED.md
```

The orchestrator's procedures are the skills `refresh-events`, `curate-events` and
`discover-events` (`.claude/skills/`). Curators left the cycle because they were its
expensive part and most of what they read was unchanged; the report says how many events
are flagged and how long ago discovery ran, so neither is forgotten.

Sources are read side by side (`scripts/feeds/lib/parallel.mjs`), one request per host at
a time. Every script that writes `data/events.json` or `data/feeds/organisers.json`
refuses to save if the file changed since it read it, so two writers cannot silently undo
each other: run one at a time, and run a refused step again.

## Where the script-collected events come from

Full list, access details and candidates under review: [SOURCES.md](SOURCES.md).

| Source | How it is read | Role |
|---|---|---|
| **Luma** | the listing Luma's map uses: every public event around each city, all pages; and its tech, ai and crypto categories across the US and Canada | every run; plus every followed Luma calendar |
| **Meetup** | structured data embedded in search and group pages | every run: city searches and followed groups |
| **Eventbrite** | server data on city listings (every Science & Tech page + hackathon/startup/networking searches) and organiser pages | every run: city searches and followed organisers |
| **MLH** | season pages | every in-person student hackathon |
| **Devpost** | public hackathon listing | in-person hackathons |
| **confs.tech** | open conference dataset on GitHub | US/Canada tech conferences |
| **developers.events** | one open JSON file (MIT) | developer conferences |
| **Hack Club** | public hackathon directory API | high-school hackathons |
| **Guild.host** | keyless JSON of upcoming community-group events | civic tech, maker nights, dev meetups |
| **Localist** | keyless JSON of university event calendars | campus hackathons, entrepreneurship talks |
| **Bevy** | event sitemaps → each event page's JSON-LD | every run: GDG, Salesforce/Atlassian user groups, Startup Grind, CNCF |
| **AWS Builder Center, Databricks, Microsoft** | each company's own event listing (JSON) | every run: Builder Loft and Skills Center events, Data + AI World Tour and DevConnect stops, Microsoft's own in-person events |
| **BSides & other WordPress event sites** | The Events Calendar REST API | security cons, community calendars |
| **GeekWire and any public .ics** | the calendar file | city tech calendars, small groups |

No API keys. The official APIs are closed to this use (Luma: own calendars only;
Eventbrite: search retired; Meetup: OAuth + paid plan). The Luma and Meetup endpoints used
instead are **undocumented and can break**. They are read politely: one request per host at a
time, with pauses and a 6-hour cache (`scripts/feeds/lib/http.mjs`).

## Step 1 (a): script-collected events

```
  city searches                               followed calendars + boards (every run)
  ─────────────                               ───────────────────────────────────────
  Luma, Meetup and Eventbrite in the          every organiser marked tech in
  62 cities of data/feeds/cities.json;        data/feeds/organisers.json, + MLH, Devpost,
  Luma's tech, ai and crypto categories       confs.tech, developers.events, Hack Club,
  across the US and Canada                    Guild.host, Localist, Bevy
        │                                              │
        └──────────────────────┬───────────────────────┘
                               ▼
                      BASIC CHECKS  in person · US/Canada · valid upcoming date · a link
                               ▼
                      TECH CHECK  (lib/relevance.mjs, word lists in data/feeds/word-lists.json)
            tech board → keep · organiser marked tech → keep
            title: sure term → keep · hint + non-tech → drop · hints only → keep
                   · non-tech only → drop
            no list word in the title → same rule on description, calendar
                   description and host names
            still nothing → keep as undecided
                               ▼
                      DE-DUPLICATE
            same event on two platforms → keep one
            a weekly group's 50 sessions → one series record
            already a hand-checked event → not listed again (it may date or flag it)
                               ▼
                      DESCRIPTIONS  each new kept Luma event's description, fetched once
                                    (an undecided one is judged again on it)
                               ▼
                      MERGE into data/events.json  (lib/merge.mjs)
```

- **The word lists** are three: *sure* (names a tech subject: always keeps), *hint*
  (might be tech) and *non-tech* (`scripts/feeds/lib/terms.mjs`: whole words, the
  longest phrase wins, so "ai" is a hint and "ai agent" is sure). The title decides when
  it can; the description and the host calendar's own description are read only when the
  title has no list word at all, so a passing "wine" in a long description cannot drop a
  tech event.
- **Undecided is not shown.** An event kept with no list word anywhere waits, hidden,
  for the AI tech pass.
- **Decisions are carried forward** by `feed_id` along with `feed_first_seen` and
  `details_done`, so an event is judged once. **A title change re-opens a "not tech"**: the
  event is undecided again and goes to the next AI tech pass; a shown event stays shown under its new title (a series is compared without
  its dates and session numbers, so "#41" becoming "#42" keeps it). Events from tech
  boards and marked organisers are decided tech here.
- **New events appear on their own**: once an organiser is followed, everything it
  announces is picked up on the next run.
- **A shown event stays** until 60 days after it is held (maintainer, 2026-12-27), even
  when its source stops listing it, a later read would turn it away, or its title changes:
  MLH delisted three hackathons that were still going ahead. The cost is that a cancelled,
  private or sold-out event stays listed until then. It goes early only when it is still
  shown as another copy, or when the maintainer drops it by hand
  (`data/feeds/place-overrides.json`). Each run counts what it let go, by reason
  (`removedShown` in `data/feeds/last-run.json`).
- **An event the site does not show** is let go when a source that was read in full stops
  listing it. An Eventbrite city search counts as read in full only when it served at least
  as many events as Eventbrite counts, and its keyword hits never vouch for anything.
- **Held events** stay under *Past* for 60 days, then drop off.
- **Every kept event records why** in `feed_relevance`. `data/feeds/last-run.json`
  counts how each event was kept or dropped, samples what was dropped and why, and is
  what to read when the tech check looks wrong.

## Step 1 (b): the hand-checked refresh

Hand-checked events are not re-collected the way script-collected ones are, so step 1
visits every one's page on every run (`scripts/feeds/lib/handchecked.mjs`) and compares
the page's readable text with what it saw last time (`page_seen`, a date and a SHA-1
fingerprint):

| What it finds | Result |
|---|---|
| date has passed | rollover: `last_date` = the held date, next dates cleared, `status` `recurring-tbd` (or `past` for a one-off or discontinued event) |
| page could not be read | `needs_curator: "page could not be read"` |
| page unchanged | nothing |
| page changed, known date still on it | confirmed |
| page changed, an Event JSON-LD gives a new date | date updated |
| page changed any other way | `needs_curator: "page changed: …"` |

A feed can also move a hand-checked record (`scripts/feeds/lib/curated.mjs`). Without
curators in every cycle, the feed's copy is often the first news of the next edition:

| The feed's copy | Result |
|---|---|
| strict match (same page, or same name without years in the same city), new date, record holds no upcoming date | the record takes the feed's date (`updated_from_feed`) |
| a date that conflicts with the record's, a loose match, a company feed matching on name only, or a one-off that is over or a discontinued event | `needs_curator: "a feed lists a possible new date: <start> at <url>"` (`feed_leads`) |

A first visit only records the page. Step 1 never edits a hand-checked event directly:
its rollovers and date moves (a feed's included) are ordinary patch ops, applied through the patch step's code
and logged in `data/review/APPLIED.md` as `step1-refresh-<date>`. And it **refuses to
save** (exit 1, naming the event) if any hand-checked event changed or went missing other
than through an op applied that run.

## Organisers and the AI tech pass

`data/feeds/organisers.json` lists every organiser step 1 knows. An organiser has **one
possible mark: `tech: true`**, which means followed: its calendar is read on every run
and its events skip every tech check. Every other entry is an organiser with a tally,
not read. There is no "not tech" mark, and the list only grows: nothing removes a mark.

Marks come from two places:

1. **The AI tech pass.** After step 1, `npm run tech:prepare` writes every
   script-collected, undecided event whose organiser is not marked tech into shuffled
   batches of at most 150; one `tech-judge` agent (Sonnet,
   `.claude/agents/tech-judge.md`) judges each batch in parallel, each event on its own
   fields: *would you meet tech people here?* `npm run tech:apply` locks each decision
   (`tech_decision`, `decided_title`) and adds it to the organiser's tally
   (`judged: { tech, not_tech }`). **Three events judged tech earns the mark**, and the
   organiser is followed from the next run. Stand-in organiser IDs (`title:…`, for sites
   that name no organiser) never earn one; a "not tech" judgement neither counts nor
   blocks.
2. **A curator's `data/review/sources-<pass>.json` entry** for an organiser found by
   research. Step 1 marks it tech on its next run.

The 1,474 marks made before the 2026-11-30 move were kept as they are.

## What protects the data

- The patch step refuses invalid fixes (the record an update produces must pass
  validation), duplicate adds and removals with no reason, and logs every op and refusal.
- Step 1 refuses to save if a hand-checked event changed without a logged fix.
- The report's safety check (`npm run report`) exits 1 on any shipped record with no
  name, no http(s) link, no city, or a country other than the US or Canada.
- Not covered: a curator misreading a page (a wrong date or city). The audit stage that
  used to look for that was removed on 2026-11-30; [AUDIT-LOG.md](AUDIT-LOG.md) and
  `data/review/audit-log.json` stay as its history.

## Who may write what

| File | Written by | Never by |
|---|---|---|
| `data/events.json` | step 1 (`feeds/run.mjs`), the patch step (`apply-patches.mjs`), the AI tech pass (`tech-pass/apply.mjs`) | anyone by hand, any agent |
| `data/feeds/organisers.json` | step 1 (from `sources-*.json`), `tech-pass/apply.mjs` (tallies and marks) | agents directly |
| `data/feeds/cities.json`, `data/feeds/word-lists.json`, `data/feeds/companies.json` | by hand, by the maintainer | agents |
| `data/feeds/last-run.json` (local), `data/feeds/run-history.json` | step 1 | anyone else |
| `data/review/<pass>-fixes.json`, `sources-<pass>.json`, `discover-<pass>.json` | curator agents | — |
| `data/review/tech-batch-<date>[-r<k>]-b<n>.json` | `tech-pass/prepare.mjs` | agents |
| `data/review/tech-<date>[-r<k>]-b<n>.json` (decisions) | tech-judge agents | — |
| `data/review/tech-applied-<date>[-r<k>].json` | `tech-pass/apply.mjs` | anyone else |
| `data/review/APPLIED.md` (every applied op and refusal with its reason; a `FILE` line marks each fix file applied, so it is never applied twice) | `apply-patches.mjs` and step 1's refresh, append only | anyone by hand |
| `data/review/CHANGES.md`, `refresh-history.json` | `report.mjs` | anyone else |
| `data/review/RETURNING.tsv` (last year's events not back yet) | `feeds/returning.mjs` | agents |
| `data/review/DISCOVER.tsv` (the cities to search this cycle) | `discovery-plan.mjs` | agents |
| `data/review/discovery-log.json` (when each city was last searched) | `discovery-plan.mjs --record` | agents |
| `data/places.json` (city positions, one key per city, folded as the app does) | by hand; `check-places.mjs` lists what is missing | agents |

## Cheat sheet

| When | Run |
|---|---|
| Routine refresh | ask Claude to "refresh the events" (runs the `refresh-events` skill), or `npm run refresh` for step 1 alone |
| Settle flagged hand-checked events | `/curate-events` |
| Look for events no source carries | `/discover-events` |
| Re-read part of the map | `npm run refresh -- --city=Toronto,Ottawa` |
| In a discovery run, pick the cities curators search for events we lack | `npm run discover:plan` → `data/review/DISCOVER.tsv`; after applying, `node agent/tools/discovery-plan.mjs --record` |
| In a discovery run, list last year's events that have not come back | `npm run returning` → `data/review/RETURNING.tsv` for curators (slow on purpose: Devpost's ended listing is paged politely) |
| Follow a new organiser | add `{ "url": "https://luma.com/<cal>", "reason": "..." }` to `data/review/sources-<name>.json`; step 1 marks it tech on its next run |
| Apply curators' fixes | `npm run apply -- --dry-run`, then `npm run apply` |
| AI tech pass | `npm run tech:prepare` → one tech-judge per batch → `npm run tech:apply` |
| Check before shipping | `npm run report` · `npm test` · `npm run check:data` · `npm run check:places` |
| Publish | commit and push `main`; the workflow tests, builds and deploys to GitHub Pages |

## Code map

```
web/                         the site (React, MVVM) — see APP.md
web/build/eventsData.ts      the shipped copy of data/events.json: tech_decision: true only,
                             with each event's host company from data/feeds/companies.json
tests/e2e/                   the end-to-end contract the site must keep
scripts/feeds/run.mjs        step 1: collect, tech check, merge, hand-checked refresh
scripts/feeds/returning.mjs  past editions not back yet → RETURNING.tsv
scripts/feeds/adapters/      one file per source (luma, meetup, eventbrite, datasets, ical,
                             guild, localist, bevy, tribe)
scripts/feeds/lib/           http (polite + cached), geo (place + time zone), ical, relevance and
                             terms (the tech check), merge, handchecked, details (Luma
                             descriptions), organisers, history (takedowns), health, type
scripts/lib/events-file.mjs  read and write data/events.json
scripts/lib/patch.mjs        the patch ops and their checks
scripts/apply-patches.mjs    the patch step: applies curators' fix files
scripts/tech-pass/           the AI tech pass: prepare.mjs, apply.mjs
scripts/report.mjs           the report and the safety check
scripts/migrate/             the one-time move to this layout (run 2026-11-30)
agent/tools/                 what agents call: fetch-page, check-links, check-data,
                             check-places, discovery-plan, probe-extractors
.claude/agents/              curator and tech-judge definitions
.claude/skills/              the orchestrator's procedures: refresh-events, curate-events,
                             discover-events
```
