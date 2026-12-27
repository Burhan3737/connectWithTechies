# Sources

Every place connectWithTechies gets events from, how each one is read, and what it costs to
keep. For how they fit together, see [ARCHITECTURE.md](ARCHITECTURE.md). For sources we
looked at but do not use (yet), see [research/source-candidates.md](research/source-candidates.md).

## In use

### Hand-checked (researched by curators; `hand_checked: true` in `data/events.json`)

| Source | What | How it is kept current |
|---|---|---|
| Organisers' own websites | annual conferences, tech weeks, hackathons, meetup series — 1,223 events | step 1 visits each page on every run (`scripts/feeds/lib/handchecked.mjs`); curators handle what it can't settle (`needs_curator`) |

Curators' research also drew on community lists and search, but every hand-checked event
links to and was checked against the organiser's own page.

### Script-collected (read by step 1, `scripts/feeds/run.mjs`, on every run)

Every event below goes through step 1's tech check unless its source is a tech board
(MLH, Devpost, confs.tech, developers.events, Hack Club, and the tech-only Bevy sites) or
its organiser is marked tech in `data/feeds/organisers.json`. An event with no word from
the lists anywhere is kept undecided, and hidden until the AI tech pass judges it.

| Source | Adapter | Read via | Discovery | Organisers followed | Notes |
|---|---|---|---|---|---|
| **Luma** | `adapters/luma.mjs` | `api.lu.ma/discover/get-paginated-events?latitude=…&longitude=…` (every public event around a point, all pages) · the same call with `?slug=tech&north=…&south=…&east=…&west=…` (a category within a map area) · `api.lu.ma/calendar/get-items` (calendar) · `api.lu.ma/url` (slug → calendar) | **every run**: every city in `data/feeds/cities.json` (47), read to the end, then the **tech, ai and crypto categories** across the US and Canada in four map areas, for events the cities miss | the 153 marked tech | Undocumented endpoints. A category is Luma's label, not a vetting: its events go through the tech check, and one already read from a city or a followed calendar is skipped. The city search and the categories also carries each event's hosts, featured guests, host calendar description and guest count, saved as `feed_hosts`, `feed_calendar_description`, `feed_guest_count`; a new kept event's description is fetched once from `api.lu.ma/event/get?event_api_id=…` (at most 600 characters). The city listing (`discover_place_api_id`) is only Luma's featured picks (23 events for Toronto vs 378 by coordinates) and is not used. iCal feeds are *not* used for places: they hide the address until you register |
| **Meetup** | `adapters/meetup.mjs` | Apollo state embedded in `meetup.com/find/` and `meetup.com/<group>/events/` | weekly; Technology category + 14 topic searches per city (each returns only its first ~15 events, so breadth comes from many topics) | the 1,147 groups marked tech, whose own pages list all their events | Official GraphQL API needs OAuth + paid Pro |
| **Eventbrite** | `adapters/eventbrite.mjs` | `window.__SERVER_DATA__` on `/d/<city>/…` listings · Next.js data on `/o/<organiser-id>` | weekly; Science & Tech, every page (up to 15) + "hackathon", "startup", "tech-networking" searches per city | the 171 organisers marked tech | Search API retired. Throttles hard: 6 s between requests, backs off on 429 |
| **MLH** | `adapters/datasets.mjs` | Inertia page data on `mlh.com/seasons/<year>/events` | whole season | — | Student hackathons; tech by construction |
| **Devpost** | `adapters/datasets.mjs` | `devpost.com/api/hackathons?status[]=upcoming&challenge_type[]=in-person` | all pages | — | Public JSON. Location is free text, so many don't resolve to a city |
| **confs.tech** | `adapters/datasets.mjs` | GitHub contents API + raw JSON of `tech-conferences/conference-data` | this year + next | — | Open, community-reviewed dataset |
| **developers.events** | `adapters/datasets.mjs` | one JSON file, `developers.events/all-events.json` | all upcoming | — | MIT-licensed developer-conference agenda; ~146 US/Canada conferences |
| **Hack Club** | `adapters/datasets.mjs` | `hackathons.hackclub.com/api/events/upcoming` | all upcoming | — | High-school hackathons (MIT); MLH-associated ones skipped, MLH has them |
| **Guild.host** | `adapters/guild.mjs` | `guild.host/api/next/events/upcoming?first=5&after=<cursor>` (Relay connection, 5 a page, every page) | all upcoming | — | Community groups (civic tech, maker nights, dev meetups). Venue is coordinates only, so the place is the nearest city in `data/feeds/cities.json` within 40 km. Not tech by construction: goes through the tech check |
| **Localist** (university calendars) | `adapters/localist.mjs` | `<host>/api/2/events?days=90&pp=100&keyword=<k>` on Stanford, MIT, Harvard SEAS, UT Austin, Cornell; 5 keywords each (hackathon, startup, entrepreneurship, demo day, tech talk), every page | all upcoming within 90 days | — | One row per recurrence is collapsed to one event per id. In person and hybrid (`experience`; online dropped). Place from the venue's own address. Stanford yields nearly all of it (11 events in a live check, hybrid included); MIT 2; Harvard SEAS, UT Austin and Cornell none. Not tech by construction: goes through the tech check. Any host or keyword unreadable fails the whole source, so its events are kept, not taken down |
| **Bevy** (Google Developer Groups, Salesforce Trailblazer, Atlassian community, Startup Grind, CNCF, Snowflake user groups) | `adapters/bevy.mjs` | `<site>/sitemap.xml` → `sitemap-events-YYYY-MM.xml` (this month on) → the JSON-LD Event on each event page; `<site>/chapters/` (inline `localChapters`) gives each chapter's country. `/api/` and `/gql/` are robots-disallowed and not used | **weekly, with `--discover` only**; all upcoming | — | Sitemaps are global, so only pages of US/Canadian chapters are read (CNCF has no chapter page: all its few upcoming ones), and none whose slug date is past: 671 pages on oct22, 2 s apart (robots Crawl-delay), sites side by side, ~10–15 min; capped at 1000, over which it throws before reading. In person and hybrid (online dropped). `addressCountry` says "US" for venues anywhere, so the place comes from the address with the chapter's country as hint, checked against the start time's UTC offset (no US place on -03:00); with no country hint at all (CNCF) it must be a city the hand-checked events know, since Brazilian and Colombian state codes are US ones too (Florianópolis/SC), else it is left unplaced. GDG, Trailblazer, Atlassian and CNCF are tech by construction; Startup Grind goes through the tech check. Ranked last in de-duplication so a daily source's copy wins. A twin that first appears on a daily source between weekly runs can sit beside Bevy's carried copy until the next weekly run. Pages are cached trimmed to their JSON-LD. On a daily run it is not read, so its events are carried forward, neither taken down nor counted as failed. Any site unreadable fails the whole source |
| **AWS Builder Center** | `adapters/companies.mjs` | `api.builder.aws.com/sms/entities?eventCategory=EVENT`, paged by `nextToken` (the API its own page `builder.aws.com/connect/events` calls) | all upcoming | — | Builder Loft SF, AWS Skills Center, watch parties. Public, published, in-person or hybrid only; place from the structured address. Tech by construction |
| **Databricks** | `adapters/companies.mjs` | the Gatsby page data of databricks.com/events: `/en-website-assets/page-data/events/page-data.json` (one request, ~3 MB) | all upcoming | — | Data + AI World Tour, DevConnect, user groups, industry forums in North America; webinars, "Workshop" webinar pages and "Databricks at …" booths dropped. Times are placeholders, so the date is read as written. Tech by construction |
| **Microsoft** | `adapters/companies.mjs` | `POST www.microsoft.com/msonecloudapi/events/cards` (the endpoint its own events cards call), in person, North America | all upcoming | — | Only events on a microsoft.com page (Frontier/AI Tour stops, Cowork-a-thons, Transformation Days); the third-party shows it lists are dropped. Goes through the tech check |
| **The Events Calendar** (WordPress) | `adapters/tribe.mjs` | `<site>/wp-json/tribe/events/v1/events` | — | yes — per site | One adapter for every site on the plugin. Following: **bsides.org** (all BSides security cons) |
| **Any public `.ics`** | `adapters/ical.mjs` | the calendar file | — | yes — when proposed | Following: **GeekWire** Seattle tech calendar |

Also followed through the Luma adapter, added from the source research: **ETHGlobal** and
**AGI House** calendars.

**Cities (47):** `data/feeds/cities.json`, each with its Luma place id, Eventbrite path,
Meetup location and coordinates. These are where Luma, Meetup, Eventbrite and Guild.host
are searched.

**Organisers:** `data/feeds/organisers.json`. An organiser marked `tech: true` is followed:
its calendar is read on every step 1 run and its events skip the tech check (1,474 today:
153 Luma calendars, 1,147 Meetup groups, 171 Eventbrite organisers, BSides and two
`.ics` calendars). Every other entry is an organiser met in a city search, with a tally
of the AI tech pass's decisions on its events (`judged: { tech, not_tech }`) and not read.
A mark is earned two ways: three events judged tech by the AI tech pass (the calendar
address is worked out from the organiser ID), or a curator's entry in
`data/review/sources-<pass>.json` (Luma, Meetup, Eventbrite organiser, WordPress or `.ics`
URLs). There is no other mark and nothing removes one: a `"tech": false` entry is ignored
with a warning. Step 1 no longer finds or follows organisers on its own.

### Past editions (read weekly; `scripts/feeds/returning.mjs`)

Step 1 reads only what is upcoming, so an annual event that announces its next edition only
on its own site is never found by it (Hack Canada 2027: on no feed; its Devpost page was the
ended 2026 edition, in Waterloo). `npm run returning` reads the same datasets' **history** —
MLH's last two seasons, Devpost's ended listing (`status[]=ended&order_by=deadline`, paged
until a whole page is older than the window, at most 300 pages), developers.events and
confs.tech for last year and this one — and keeps US/Canada editions that started in the last
18 months. An edition with no resolvable city is kept only if its title or location names the
US, Canada, a state or province, or a city the hand-checked events know.

It drops every one we already have: an event in `data/events.json` with the same core name
(years, edition numbers and season words removed: "Cal Hacks 13.0" → "cal hacks"), in any
city — events move — or the same own website (platform hosts like devpost.com, mlh.com, Luma,
Eventbrite, Meetup and GitHub never count). A script-collected event counts only while it is
upcoming: step 1 keeps last year's edition for 60 days under the very same name and link. It also
drops what a curator has settled in a discovery log, `data/review/discover-<pass>.json`
(`returning[]` entries with verdict `added`, `exists` or `rejected`; `unresolved` keeps
the candidate, sorted after the untried ones).

What is left goes to `data/review/RETURNING.tsv` (regenerated, git-ignored), placed events
first, ordered by when their month comes round again (a year after the last edition, so an
overdue one comes first and one held last week comes last). It is a to-look-up list for
curators; nothing in it is published, and no date read from it is ever used. Known gaps: MLH
editions the adapter cannot place are skipped, and a Devpost page that fails mid-crawl ends
the crawl early — the per-source edition counts in the summary show a short read.

## Candidates (researched 2026-10-03; full notes in research/source-candidates.md)

56 platforms were checked by fetching them without a key. The ones worth acting on:

| Source | Value | Access | Status |
|---|---|---|---|
| **Cerebral Valley** | ~550 upcoming US/Canada AI events, ~240 of them on Partiful (our blind spot) | public JSON API on `api.cerebralvalley.ai` | **needs a decision**: main site's robots.txt disallows `/api/`; ask them first |
| **More Bevy sites** (Tableau, UiPath, Figma Friends user groups; Snowflake added 2026-12-02) | dozens of vendor user-group events | same adapter: one line in `SITES` once their `/chapters/` page is confirmed | add case by case (Figma is design: its site would not be tech by construction) |
| **Public Google Calendars** (hackerspaces, small groups) | long tail | `.ics` — works today via a `sources-*.json` entry | add case by case |
| **AI Tinkerers** | 264 city chapters | — | no — its `agents.md` forbids bulk scraping |
| **10times, Splash, tech-week.com, 1 Million Cups, Noisebridge** | — | 403 / 429 / client-rendered / anti-bot | no |
| **Partiful, Facebook, LinkedIn, X, Reddit, Discord** | large | login or client-rendered | no — not scriptable |

Event kinds the research surfaced that fit "meet tech people" and are thin in our data:
vendor user groups, Kubernetes/AWS Community Days and DevFests, tech-week satellite events,
model-launch hackathons, civic-tech hack nights, demo nights, cofounder-matching nights,
founder breakfasts and pitch mornings, Global Game Jam sites, and student career
conventions with attached hackathons (SASE, NSBE, SHPE).

## Official APIs, and why we don't use them

| Platform | Official API | Why not |
|---|---|---|
| Luma | `public-api.luma.com` | needs an API key and only lists calendars *you* manage |
| Eventbrite | `eventbriteapi.com/v3` | event search was removed in 2020; only your own org's events remain |
| Meetup | GraphQL (`api.meetup.com/gql`) | OAuth plus a paid Meetup Pro plan |

## Ground rules for any source

- **No keys, no logins.** If a source needs either, it is a "later" with a note on cost.
- **Polite.** One request per host at a time, pauses between, 6-hour cache, back off on 429/503
  (`lib/http.mjs`).
- **Fail loudly.** A failed read is reported, never taken as "no events", and never used to
  take an event down.
- **Undocumented means fragile.** Luma, Meetup and Eventbrite pages can change without notice;
  every run ends with a `Health` section (`lib/health.mjs`) comparing per-source counts with the last comparable run in `data/feeds/run-history.json`: a source down more than 30%, discovery more than a week old, and failed sources are all named. `data/feeds/last-run.json` has the detail.
