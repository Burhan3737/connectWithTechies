# Getting more of Luma's events

Researched 2026-11-21, prompted by a missed event: *YC Startups x ElevenLabs Hackathon*
(luma.com/4ho86pj0, Waterloo ON, 2026-11-22), which no feed run ever saw.

All numbers below are live measurements from that day. They are a snapshot, not a
guarantee.

**Status, 2026-12-26:** the category sweeps are built (`sweepCategories` in
`scripts/feeds/adapters/luma.mjs`, every run). The sitemap check is not. Two things below
were corrected by new measurements that day; see "Update, 2026-12-26" at the end.

## What we read today

`scripts/feeds/adapters/luma.mjs` reads two things:

1. **City listings:** `discover/get-paginated-events?latitude=&longitude=` around each
   discovery city in `data/feeds/registry.json`.
2. **Followed calendars:** their ICS feeds and `calendar/get-items`.

## The surfaces Luma has

These were found in the luma.com JS bundles (`/discover`, `/tech`). All are under
`api.lu.ma`, whose robots.txt disallows only `/insights/`.

| surface | call | sign-in | paging | finds the Waterloo hackathon? |
|---|---|---|---|---|
| city listing (current) | `discover/get-paginated-events?latitude=&longitude=` | no | cursor | no |
| place listing | `…?discover_place_api_id=discplace-…` | no | cursor | no |
| **category + map box** | `…?slug=tech&north=&south=&east=&west=` | no | cursor, **but capped per box** | no |
| keyword, near a point | `…?latitude=&longitude=&query=hackathon` | no | **50 results, no paging** | no |
| keyword, anywhere | `…?query=ElevenLabs` | no | 50 results, no paging | no |
| site search | `search/get-results?query=` | **yes** (401 without login) | — | no: 0 results for anything (tested signed in, 2026-12-02) |
| **sitemap** | `sitemap.luma.com/sitemap-0.xml`, `-1.xml` | no | 2 files | **yes** |

Luma's categories (from `/discover`), with upcoming event counts worldwide:

- **Relevant:** tech 2,999, ai 3,143, crypto 433.
- **Others:** arts 3,079, fitness 1,354, wellness 877, books 665, family 562, food 545,
  climate 505, running 482, games 459.

## Findings

**1. Categories are worth adding: cheap, and they find events we miss.**
- I swept tech, ai and crypto over one North America box, about 40 requests in total.
- They returned 927, 793 and 50 in-person events. Of those, **235 unique events were in
  nothing we have ever read**.
- 107 of the 235 are in cities we already sweep, so the city listings do not return
  everything near them.
- The other 128 are in cities we do not sweep, such as Saskatoon, Ithaca, Providence,
  Binghamton and Grand Rapids.
- Examples: Saskatoon DevTalks, Night Hack @ Cornell Commons, House of Kube @ re:Invent,
  Stripe developer meetup, Accelr8 demo night, tinker nights hardware hacking (Oakland).
- 185 of the 235 are on organiser calendars, which also feeds organiser discovery.

**2. The category listing is capped per box, so it has to be tiled.** *(Corrected below: it is the
box's size, not a cap on the count.)*
- The whole North America box returned 928 tech events.
- Split into west and east halves, it returned 601 + 573 = **1,089 unique**: 163 that the
  whole box silently dropped.
- So sweep in tiles, and split any tile whose children return more than it does
  (quadtree). That is still only tens to low hundreds of requests per category.

**3. Keyword search is real but narrow.**
- `query=` works without signing in: "hackathon" near Waterloo returned 44 matching titles
  out of 50.
- It always stops at 50 results with no cursor, so it can only be a targeted probe
  (keyword × city), not a sweep.
- Site search (`search/get-results`) needs a signed-in account. On 2026-12-02 I tested it
  with the owner's session: it returned **0 events, 0 calendars and 0 discover entities**
  for every query, including "hackathon", "AI meetup" and the names of three events that
  only the sitemap lists. It is the ⌘K box and searches only the account's own events and
  calendars, so it is no discovery route. The session file was deleted after the test.

**4. Some events are on no discovery surface at all; only the sitemap has them.**
- The Waterloo hackathon is in none of the above, not even a worldwide keyword search for
  its sponsor. It sits on a personal calendar and Luma has not put it into discovery.
- It is in the sitemap. `sitemap-0.xml` lists 40,000 event URLs, and we had seen only
  4,805 of them.
- A 200-event sample of the unseen ones found 18 in-person US/Canada events, about 4–5 of
  them tech (e.g. JuliaCon in Vancouver, 43North × TechBuffalo).
- That suggests several hundred tech events reachable only this way.
- The sitemap gives URLs only. Each new event costs one lookup
  (`api.lu.ma/url?url=<slug>`, ~1 request/s).
- `sitemap-0.xml` holds exactly 40,000 URLs, which looks like a cap. Watch it.
- `sitemap-1.xml` (~25k URLs) is mostly calendar and vanity pages, a possible source of
  organisers.

## Recommendation

Do both, in this order:

1. **Category sweeps (tech, ai, crypto), tiled over North America, every run.**
   - About the cost of the city listings, with an immediate gain (235+ events today).
   - Results go through the existing gate.
   - New organiser calendars register as usual and show up in the discovery review.
   - Lowest effort: a new mode in `luma.mjs` beside `discover(city)`.
2. **Sitemap diff, in weekly discovery.** This is the only route to events like the
   Waterloo one.
   - Store the event IDs already seen and look up only new ones. Cap each run while the
     initial ~35k catch-up drains (about 10 h at 1 req/s, spread over runs).
   - Measure the daily number of new events before fixing the cap.

Keyword probes are optional. They could aim at gaps, such as `hackathon` around university
towns, but categories plus the sitemap cover what they would find.

Not recommended:
- Signed-in site search: it needs a personal login.
- Following individual hosts: Luma marks profile pages `block_robots`, and most hosts are
  students.

## Update, 2026-12-26

**Categories: no cap on the count, only one box that is too big.**
- One box over the US and Canada returned 852 tech events and missed 39, all in its far
  corners (Miami, Mexico City).
- Two halves, four quarters and single metro areas (Bay Area 238, New York 107) agreed
  with each other exactly: every event inside a box is returned. So four fixed boxes are
  enough, with no recursive splitting.
- Answers spill over a box's edges, so the same event comes back from two boxes.
- tech 891, ai 782, crypto 55: 1,711 different events, about 45 requests, not throttled at
  the feed's 1.2 s gap.

**Sitemap: smaller than it looked, but slower to read.**
- `sitemap-0.xml` still holds exactly 40,000 URLs, but only about the first 18,000 are
  events. The rest look like calendar and vanity pages: of our 2,533 events in the file,
  2,531 are in the first 18,000. About 15,400 of those are unseen.
- It seems to list upcoming events only: all 31 events in a 70-URL sample of the unseen
  were upcoming. 7 of the 31 were in person in the US or Canada, 1 or 2 of them tech.
- `api.lu.ma/url` answered HTTP 429 after 82 lookups at about one a second, so the
  10-hour catch-up estimate above does not hold. The pace Luma accepts is not known.
- About 5,100 unseen event URLs changed in the last 7 days: the upper limit of the weekly
  work, since some are edits rather than new events.
- If it is built: skip the catch-up (record today's URLs as seen, open only new ones), and
  first compare two snapshots a few days apart to count the truly new URLs.

**Sitemap, later the same day: a better design, but a low yield.**
- The event part of the file is in order of event date, soonest first. Events we already
  know act as date markers: an unknown URL's date was estimated exactly 93% of the time,
  within a day 98%. So a check can open only the next 14 days, with no saved snapshots.
- 13,573 event URLs were in nothing we read that day: 2,322 within 7 days and 4,319 within
  14. Once caught up, about 300 a day would need opening.
- Test: 100 random unseen URLs from the next 14 days, one every 3 s. No refusals, in 5
  minutes. Longer runs at that pace are untested.
- What the 100 were: 67 abroad or without a place, 23 online, 10 in person in the US or
  Canada. Of those 10, the tech check kept 1 (a health and AI talk), left 7 undecided (none
  looked tech from its title) and dropped 2.
- So roughly 1 tech event per 100 lookups. It is one small sample, for the weeks around New
  Year; repeat it in mid-January before deciding to build.
- If built: a block in step 1 after the category sweeps, soonest first, with a cap per run,
  a stop on HTTP 429, and a record of the URLs already opened. A separate daily job gains
  nothing while events only go live with a refresh.
