<div align="center">

# connectWithTechies

**A night map of the tech events across the United States and Canada.**<br>
Hackathons, conferences, tech weeks, CTFs, game jams, demo days, and tonight's founders' mixer
or AI builders' night: anywhere you might meet tech people.

[![Live site](https://img.shields.io/badge/live-burhan3737.github.io%2FconnectWithTechies-f5b041?style=for-the-badge)](https://burhan3737.github.io/connectWithTechies/)
[![Test and deploy](https://github.com/Burhan3737/connectWithTechies/actions/workflows/deploy.yml/badge.svg)](https://github.com/Burhan3737/connectWithTechies/actions/workflows/deploy.yml)

![React 19](https://img.shields.io/badge/React-19-20232a?logo=react)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Claude](https://img.shields.io/badge/judged%20by-Claude-d97757)

**[🗺️ Open the map](https://burhan3737.github.io/connectWithTechies/)** ·
**[▶️ Play with the workflow](https://burhan3737.github.io/connectWithTechies/how-it-works.html)** ·
**[📐 Architecture](docs/ARCHITECTURE.md)**

<img src="docs/readme/app-map.png" alt="The night map of North America, each city a light sized by its number of upcoming tech events" width="100%">

**20,476 events · 1,170 cities · 63 states, provinces and territories**<br>
<sub>1,231 hand-checked by curators · 19,245 from the live feed</sub>

</div>

Pick your city, see what is on, click straight through to the organiser's own page. Every
listing links to the organiser, not to a ticket reseller, and no date in the dataset was
written down without someone fetching the page it came from.

---

## 📸 A look around

<table>
  <tr>
    <td width="50%"><img src="docs/readme/app-city.png" alt="The map zoomed to Toronto, with a radius picker for 50, 150 or 400 km"></td>
    <td width="50%"><img src="docs/readme/app-list.png" alt="The list view for Toronto, grouped by month and week"></td>
  </tr>
  <tr>
    <td><b>Pick a city.</b> Click a light or search for a city, then widen it to 50, 150 or 400 km.</td>
    <td><b>List view.</b> Grouped by week, each event linking to the organiser's page.</td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/readme/app-calendar.png" alt="The calendar view of December in Toronto, with event counts per day"></td>
  </tr>
  <tr>
    <td colspan="2"><b>Calendar view.</b> A month at a time with every filter applied. Click a day to list all of its events, each with an add-to-calendar menu.</td>
  </tr>
</table>

Every filter is mirrored into the URL, so any view can be bookmarked or shared.

---

## 🤖 How an event earns its pin

Thousands of events are collected every day, and most are not tech. A free, instant
**script** reads the title first; anything it cannot settle goes to **Claude** for a closer
look. Claude is happy when an event passes a check and angry when it fails.

> **[▶️ Open the interactive version](https://burhan3737.github.io/connectWithTechies/how-it-works.html)**:
> nine cases, step through each one at your own pace (← → between steps, ↑ ↓ between cases).

| The title has… | The script | Claude | Result |
|---|---|---|---|
| a **sure** tech word ("hackathon", "ai agents") | ✅ keeps it | not needed | 📍 on the map |
| a **hint** word ("founders", "claude"), even with a non-tech word | ➡️ passes it on | decides | 📍 or 🗑️ |
| no word from any list | ➡️ passes it on | decides | 📍 or 🗑️ |
| only **non-tech** words ("yoga") | 🗑️ drops it | never sees it | 🗑️ dropped |

Events from tech-only boards (MLH, Devpost, confs.tech) and from trusted tech organisers skip
the word check entirely. Before any of this, every event must be in person, in the US or
Canada, upcoming, and linked.

### 1 · The script says no
Only a non-tech word, and no tech word at all. Dropped before Claude ever sees it, so it costs nothing.

<img src="docs/readme/flow-script-says-no.gif" alt="'Sunrise Yoga & Mimosas' is dropped by the script for the non-tech word 'yoga'" width="100%">

### 2 · The script says yes
A sure tech word settles it. No Claude check needed: straight to the map.

<img src="docs/readme/flow-script-says-yes.gif" alt="'Toronto AI Agents Hack Night' is kept by the script on its sure words and goes straight to the map" width="100%">

### 3 · Claude says no
The hint word *claude* gets it past the script, but it's a different Claude.

<img src="docs/readme/flow-claude-says-no.gif" alt="'Claude Monet: Impressionist Painting Night' is passed to Claude, who drops it" width="100%">

### 4 · Claude says yes
The same hint word, but this time the event really is about Claude.

<img src="docs/readme/flow-claude-says-yes.gif" alt="'Build with Claude: Toronto' is passed to Claude, who keeps it" width="100%">

<details>
<summary><b>Five more cases</b> (in the interactive version)</summary>

| | Case | What happens |
|---|---|---|
| 5 | **No keyword** | "Tuesday Social" matches no list, so Claude reads the organiser's blurb ("a community of AI builders") and keeps it. |
| 6 | **Fast lane** | A trusted tech organiser's "Founders Poker Night" skips every check. |
| 7 | **Fails the basics** | "Intro to LLMs: Live Webinar" is online, so it is dropped before its title is read. |
| 8 | **Seen again** | Claude already said no yesterday and the title hasn't changed, so the event is dropped again without a new check. |
| 9 | **Becomes trusted** | The third event Claude says yes to from one organiser makes that organiser trusted. Its events take the fast lane from then on. |

</details>

---

## 🚀 Run it

React 19 with the React Compiler, built by Vite 8, in TypeScript. Node 22+.

```bash
npm ci
npm run dev          # http://localhost:5173/connectWithTechies/ with hot reload
npm test             # feed parsers + app unit tests (Vitest)
npm run test:e2e     # builds, serves and tests the site in a real browser (Playwright)
npm run check:places # every city has a position on the map (data/places.json)
npm run build        # type-check and build to dist/
```

The app reads `data/events.json` at run time; the build ships a copy trimmed to the fields
the app uses, holding only the events decided tech (`tech_decision: true`). Deploying is
automatic: every push to `main` runs the type check, the unit tests and the end-to-end
suite, and only then publishes `dist/` to GitHub Pages (`.github/workflows/deploy.yml`). A
data refresh deploys the same way, commit and push, but skips the end-to-end suite. The interactive workflow page is
`web/public/how-it-works.html`, published with the site.

How the app is organised (Model, ViewModel, View) is in [docs/APP.md](docs/APP.md).

---

## 🔄 The data pipeline

```
npm run refresh       step 1: re-collect the script-collected events and run the tech check;
                      visit every hand-checked event's page (roll a held edition into
                      last_date, apply a new machine-readable date, and flag needs_curator
                      only when a script cannot read the change)
      ↓
npm run tech:prepare  the AI tech pass: tech-judge agents decide the undecided events
npm run tech:apply
npm run report        CHANGES.md, refresh-history.json, the safety check

and, only when the maintainer wants them:
/curate-events        curators settle the flagged events, then npm run apply (the patch step)
/discover-events      curators look for events no source carries, then npm run apply
```

```
data/events.json    every event, in one file (the file the app reads)
                    hand-checked events (hand_checked: true): found and confirmed by a
                      curator, kept across years, changed only through the patch step
                    script-collected events: written by step 1 on every run
data/feeds/         organisers.json (whom to follow), cities.json (where to search),
                    word-lists.json (the tech check's three lists)
data/review/        the contract surface: curators' fix files, AI tech-pass batches and
                    decisions, APPLIED.md, CHANGES.md
```

There is no build step merging files into `data/events.json`: each script that writes it
checks what it writes.

- **Step 1** (`npm run refresh`) checks every script-collected event as it comes in (in
  person, in the US or Canada, a valid upcoming date, a link, and the tech check) and
  de-duplicates it: across platforms, a weekly group's sessions into one series, and
  against the hand-checked events: a copy of one is never listed twice, though it can give
  an undated record its date or flag a conflicting one. Place names go through
  `scripts/lib/places.mjs`, so "New York City" and "New York" do not become two entries
  in the picker.
- **The patch step** (`npm run apply`) validates every curator's change against
  `data/SCHEMA.md` (an `add`, and the record an `update` would produce), refuses
  duplicates and unexplained removals, and logs every change with its reason in
  `data/review/APPLIED.md`. Step 1 applies its own fixes to hand-checked events through the
  same code, and refuses to save if a hand-checked event changed any other way.
- **The report** (`npm run report`) refuses a broken record before it ships: any shown
  event with no name, no http(s) link, no city, or a country other than the US or Canada
  fails it. A listing with a hole in it is worse than no listing.
- **The site** shows an event only once it is decided tech (`tech_decision: true`).

Agents are for **discovery and judgement**; scripts are for **maintenance**. An event is
researched by an agent once and maintained by script thereafter. It should only reach an
agent again if the script genuinely cannot settle it, and even then only when the
maintainer asks: curators cost far more than the rest of a cycle.

<details>
<summary><b>Every command</b></summary>

| command | what it does |
|---|---|
| `npm run refresh` | **step 1 of a cycle**: collect and check script-collected events, refresh every hand-checked event, write `data/events.json` |
| `npm run feeds` | the same as `npm run refresh` |
| `npm run apply` | the patch step: apply curators' fix files from `data/review/` (`-- --dry-run` to report only) |
| `npm run tech:prepare` | AI tech pass: write the batches of undecided script-collected events for the tech-judge agents |
| `npm run tech:apply` | AI tech pass: apply the agents' decisions, update organiser tallies and marks |
| `npm run report` | write `data/review/CHANGES.md` and `refresh-history.json`; fail on a broken shipped record |
| `npm run returning` | last year's events that have not come back → `data/review/RETURNING.tsv` |
| `npm run discover:plan` | the cities curators search for events we lack → `data/review/DISCOVER.tsv` |
| `npm run check:data` | data check: coverage, near-duplicates, field gaps, date sanity |
| `npm run check:places` | events in cities with no map position (fails above 3%) |
| `npm run check:links` | probe every event URL, report dead links and redirects |
| `npm run dev` | run the site locally with hot reload |
| `npm run build` | type-check and build the site to `dist/` |
| `npm run typecheck` | type-check only |
| `npm test` | unit tests: step 1's parsers and tech check, the patch step, the tech pass, and the app's model, view-model and components |
| `npm run test:feeds` | step 1's tests alone |
| `npm run test:e2e` | the end-to-end contract, in a real browser |

</details>

<details>
<summary><b>Repository layout</b></summary>

```
web/                the site: React app (Model / ViewModel / View). See docs/APP.md.
web/public/         static files published with the site, including how-it-works.html.
tests/e2e/          the end-to-end contract the site must keep.
scripts/            the deterministic pipeline. Owns data/. Maintainer-run.
scripts/feeds/      step 1: source adapters, the tech check, the hand-checked refresh, the runner.
scripts/tech-pass/  the AI tech pass: prepare the batches, apply the decisions.
agent/tools/        what agents call, and what replaces agents where possible.
agent/README.md     the division of labour, in full.
data/review/        the contract surface: flagged events and batches in, fixes and decisions out.
docs/readme/        the screenshots and recordings in this file.
```

</details>

---

## 📡 The live feed

The hand-checked events are annual fixtures; the script-collected ones are everything in
between: the hackathon a startup announced last week, the AI Collective's city launch, the
Tuesday founders' run. Step 1 collects them from several sources, none of which needs an
API key.

<details>
<summary><b>Every source, and how it is read</b></summary>

| source | how it is read | what it gives |
|---|---|---|
| **Luma** | the listing Luma's map uses, and calendar pages | every public event around each city, plus its tech, ai and crypto categories across the US and Canada, on every run, with places and time zones |
| **Meetup** | the structured data embedded in search and group pages | topic searches per city and followed groups read in full, every run |
| **Eventbrite** | server data on city listings and organiser pages | every run: every Science & Tech page per city + hackathon/startup/networking searches, and followed organisers |
| **MLH** | the season pages | every in-person student hackathon |
| **Devpost** | its public hackathon listing | in-person hackathons |
| **confs.tech** | the open conference dataset on GitHub | US and Canadian tech conferences |
| **developers.events** | one open JSON file (MIT) | developer conferences |
| **Hack Club** | public hackathon directory API | high-school hackathons |
| **Guild.host** | keyless JSON of upcoming community-group events | civic tech, maker nights, dev meetups |
| **Localist** | keyless JSON of university event calendars | campus hackathons, entrepreneurship talks |
| **Bevy** | event sitemaps and each event page's structured data, every run | Google Developer Groups, Salesforce and Atlassian user groups, Startup Grind, CNCF |
| **BSides & other WordPress event sites** | The Events Calendar REST API | security cons, community calendars |
| **GeekWire and any public .ics** | the calendar file | city tech calendars, small groups |

The official APIs were checked first and are closed to this use: Luma's public API only
lists calendars you manage, Eventbrite retired event search, and Meetup's GraphQL API needs
OAuth and a paid Pro plan. The Luma and Meetup endpoints used instead are undocumented, so
they are read gently (one request per host at a time, with pauses, and a six-hour cache)
and can change without notice.

</details>

**Follow once, maintain by script.** An organiser marked tech in
`data/feeds/organisers.json` is followed (1,474 today: 153 Luma calendars, 1,147 Meetup
groups, 171 Eventbrite organisers, BSides and GeekWire): every run re-reads its calendar in
full, so a new event from it appears without anyone searching for it. Once shown, an
event stays until 60 days after it is held, even if its source stops listing it. An organiser earns the mark when the AI tech pass has judged three of its events
tech, or when a curator who finds it lists its URL in `data/review/sources-<pass>.json`.
There is no other mark, and nothing removes one.

**The tech check.** Every event must be in person, in the US or Canada, upcoming, and
linked, and then pass the tech check (`scripts/feeds/lib/relevance.mjs`), whose bar is
deliberately low: *could you meet tech people here?* Events from tech boards (MLH, Devpost,
confs.tech…) and followed organisers are kept with no check. Everything else is judged on
its title against three word lists in `data/feeds/word-lists.json`: a *sure* term ("ai
agent", "hackathon") keeps it and decides it tech on the spot, with no AI check; *hint*
terms ("founders", "ai") keep it for the AI tech pass to decide, even next to a *non-tech*
term ("run club"), because a run club for founders is often a tech crowd; a non-tech term
with no tech term drops it. A title with no list word is
judged the same way on its description and host details; with nothing there either, it is
kept as undecided. Every kept event records why in `feed_relevance`, and
`data/feeds/last-run.json` counts and samples what was dropped and why.

**The AI tech pass.** Events from tech boards, followed organisers and titles with a sure
term are decided tech by step 1 and never reach it. Every other event step 1 kept (a hint
term, or no list word at all) is hidden until it is decided. Once per cycle, `tech-judge` agents (Sonnet) judge each such event on
its own fields (title, organiser, hosts, description) in shuffled batches, and a script
locks each decision (`tech_decision`) so it is not judged again, unless it was "not tech" and its title changes.
"Not tech" events stay in the file, locked and never shown.

**De-duplication.** One event on several platforms is kept once (MLH and confs.tech first,
then Luma, Meetup, Devpost, Eventbrite). A weekly group's fifty upcoming sessions become one
series record carrying the next date. A hand-checked event is never repeated or replaced by
a script-collected record. A feed's copy of it can still be news: it fills in the date of a
record that holds none, and a date that conflicts with the record's flags it for a curator
(`scripts/feeds/lib/curated.mjs`).

---

## ✅ Keeping it true

A verification is a snapshot, not a subscription. Left alone this dataset rots fast: in the
ten days after one build, **42 events passed their date**. So every refresh cycle re-checks
every hand-checked event, rather than relying on someone remembering. What the script cannot
settle stays flagged, and the report says how many are waiting.

Step 1 keeps a fingerprint of each hand-checked page (`page_seen`), so an unchanged page
costs nothing, and a page that still shows the known date is confirmed by script. A curator
answers a flagged event with a fix (`update`, `remove`, or `resolve` when nothing needs
changing) and the evidence goes in the fix's reason. Curators never edit
`data/events.json` directly: they write fix files to `data/review/`, which
`scripts/apply-patches.mjs` applies, so curators can work in parallel without clobbering
each other, and `data/review/APPLIED.md` records every correction with the reason it was
made.

The full procedure, including everything learned the hard way about reading these sites,
lives in the skills under `.claude/skills/` (`refresh-events`, `curate-events`,
`discover-events`) and the curator brief at `.claude/agents/curator.md`, so a pass does not
depend on anyone reconstructing it from memory. How the pieces fit: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

<details>
<summary><b>How the hand-checked dataset was built: four review cycles</b></summary>

Research was done by five parallel agents (Canada, US West, US East, US Central, and a
sweep by event *category* rather than geography), then put through four review cycles:

1. **Link repair and duplicate resolution**: dead URLs, chapter networks sharing one
   landing page, events recorded twice under different city names
2. **Coverage gap filling**: cities with no events, events the first pass dropped for
   want of a verifiable URL
3. **Date and location accuracy**: events re-verified against their own sites
4. **Final link sweep and completeness critique**: what formats and jurisdictions are
   still missing

Cycles 3 and 4 then ran a second round. Round one of the accuracy cycle had only covered
the 78 largest events by attendance, which left 401 dated upcoming events unverified,
including the ones happening soonest, where a wrong date costs someone a trip. Round two
verified 194 of those: **187 were already correct**, and the seven corrections included two
events dated *that same day*, one of which had the wrong start date and one of which had
quietly ceased to exist.

Round two of the completeness cycle went after the thinnest jurisdictions and event types,
and added the TransportationCamp unconference series the first round had missed entirely.

Coverage is complete for every US state and every Canadian province. Two jurisdictions are
genuinely empty: the **Northwest Territories** and **Nunavut**. That is not an oversight:
Pinnguaq, the Yellowknife Chamber and Eventbrite listings for both territories were all
checked, and what is there is national certification training resold into meeting rooms,
not local community events. Nothing was invented to fill the gap.

</details>

---

## 🏷️ What counts as an event here

Anything you physically go to, where you meet people and the subject is technology.

| | |
|---|---|
| `conference` | multi-day talks and hallway track |
| `hackathon` | build something in 24–48h |
| `tech-week` | a city-wide week of distributed community events |
| `startup-week` | founder and investor oriented city weeks |
| `summit` / `expo` | industry gatherings and trade shows |
| `meetup-series` | recurring local groups worth showing up to |
| `meetup` | a single gathering: a mixer, a builders' night, a talk (from the feed) |
| `ctf` | capture-the-flag security competitions |
| `game-jam` | time-boxed game building |
| `workshop` / `bootcamp` | hands-on teaching formats |
| `demo-day` | startups pitching, usually accelerator cohorts |
| `unconference` | attendee-built agendas: BarCamp, Open Space |
| `career-fair` | recruiting-oriented tech events |
| `festival` / `awards` | culture-and-tech crossovers, ceremonies |

## 🔍 Filters

- **Search**: name, description, city, venue, topics and audience
- **Cities**: multi-select typeahead; add as many as you like, chips show what is active,
  Backspace on an empty box removes the last one
- **When**: `Upcoming`, `Past`, or `All`
- **Kind** and **Country**: narrow by event type or by US/Canada
- **Company**: the events a company hosts itself (AWS, Microsoft, Google, NVIDIA, OpenAI,
  Salesforce…): its own calendars and flagship conferences, listed in
  `data/feeds/companies.json`. Community groups around a company are not filed under it
- **Province / state**: every province and state with events, grouped by country and
  narrowed to the chosen one; picking a province sets its country
- **Sort**: by date, city, or name
- **List / Calendar**: the calendar shows a month at a time with every filter except When
  (the calendar is its own time axis). Each day lists up to three events, hackathons and
  conferences first, with a count; click a day to list all of them below, each with its own
  add-to-calendar menu. Month and opened day are kept in the URL
- **+ Calendar**: on every event with a confirmed upcoming date, add it to Google Calendar,
  Outlook.com, Outlook / Microsoft 365, Yahoo, or download an `.ics` for Apple Calendar and
  anything else. Entries are all-day, carry the official link, and are built in the
  browser: nothing is sent anywhere until you pick a calendar

<details>
<summary><b>How "Upcoming" and "Past" are decided</b></summary>

Roughly 40% of these events are annual fixtures whose next edition has not been announced
yet. Dropping them from *Upcoming* would hide most of the calendar, so:

- **Upcoming** = a confirmed future date, **plus** annual events awaiting a date. The
  undated ones sort after the dated ones, in calendar order, grouped as
  *"Usually June: date not yet announced"*, and each row shows its usual month rather
  than a bare "TBA".
- **Past** = any edition that has actually been held. An annual event with a future date
  still appears here for the edition that already ran, showing the date it ran on.

</details>

## ⚠️ Caveats

- **Dates move.** Every listing carries the organiser's own link and that link is the
  source of truth. Confirm there before booking travel.
- **873 of 880 links resolve.** The seven that do not are captcha and rate-limit walls
  (Cloudflare, SiteGround proof-of-work, 10times) that a browser passes and a script
  cannot.
- Where a chapter network genuinely has no per-city page (some DevOpsDays and Nerd Nite
  chapters), the listing points at the network's main site.
- Attendance figures are approximate and only present where an organiser published one.
