# Big tech companies' own events

Researched 2026-12-02: AWS, Microsoft, GitHub, LinkedIn, Google, DeepMind, Meta, Apple,
Netflix, NVIDIA, Databricks, Snowflake, MongoDB, Datadog, Confluent, Cloudflare, Vercel,
Stripe, Salesforce, HashiCorp, Supabase, Twilio, OpenAI, Anthropic, xAI/SpaceXSI (Cursor),
Mistral, ElevenLabs, Perplexity, Hugging Face, Replit, Cohere, Scale AI, Shopify, Uber,
Lyft, DoorDash, Airbnb, Pinterest, Wealthsimple.

Every source was fetched live without a key or login, respecting robots.txt. Counts are a
snapshot of one day. Early December falls between the autumn world tours and the spring
flagships, so many listings are thin right now. Where a listing keeps its past events,
the last 12 months are counted too.

## The short answer

Most big tech events don't sit on the company's own website. They sit on **platforms we
already read**:
- the AI labs and the dev-tool companies run official **Luma** calendars;
- Stripe and Confluent use **Meetup Pro** networks;
- Snowflake's user groups are on **Bevy**.

So most of the gain is cheap: follow about 15 calendars and add one Bevy site. Only three
companies have their own feed that is worth a new reader: **AWS Builder Center**,
**Databricks** and **Microsoft**. The rest are annual flagship conferences, which curators
add by hand once; step 1 then keeps them current.

The biggest single gain is a **bug fix**, not a new source. Some Luma events show their
address only to people who register. Luma then sends no city at all
(`geo_address_info: {"mode":"obfuscated"}`), `scripts/feeds/adapters/luma.mjs:26` leaves
the event with no place, and `scripts/feeds/run.mjs:296` drops it as "no US/Canada
location". The 2026-11-30 run dropped 523 events this way. One example: Anthropic's
Claude Workshops calendar, which we already follow, had 18 US/CA events kept and **53
dropped**. Claude Community lost 14, SpaceXSI 3 and Codex Community 1. The city is almost
always in the title ("… - Austin", "Chicago | …").

## What we have today

- About 190 AWS-named events, 135 Google, 90 Microsoft, 80 OpenAI and 26 NVIDIA. Nearly
  all of them come from community groups on Meetup and Luma, not from the companies.
- **Already hand-checked:** re:Invent, AWS Summit Toronto, Cloud Next, Google I/O, Meta
  Connect, Apple WWDC, NVIDIA GTC (San Jose), Microsoft Build and Ignite, Data + AI Summit,
  Snowflake Summit, Dreamforce, Current, Stripe Sessions, Twilio SIGNAL, PyTorch
  Conference, MongoDB.local (Dallas, NYC, Toronto), IBM TechXchange, GitHub Universe and
  HashiConf.
- **Already followed:** the Luma calendars for Claude Workshops, Claude Community, Claude
  Builders Club, Codex Community, Hugging Face, Replit, Vercel, Supabase and MongoDB
  Events.
- None of the company calendars listed below is in `data/feeds/organisers.json` yet.
- Nothing records *which company* hosts an event, and the app has no company filter.

## Where each company's events live

Verdicts:
- **Follow:** add the calendar or group to a sources file; the existing readers do the rest.
- **Adapter:** a new reader is needed.
- **Hand-check:** a curator adds the annual flagship once.
- **No:** nothing usable.

| Company | Where its events are | Verdict | In-person US/CA (now / past 12 months) | Cities |
|---|---|---|---|---|
| AWS | Builder Center: `api.builder.aws.com` (open JSON) | **Adapter** | 38 public now; about 32 not in our data | San Francisco (Builder Loft) ×39, Arlington VA, Columbia SC |
| AWS | aws-experience.com SMB hub | Adapter, optional | about 12 real (75% are virtual; Las Vegas re:Invent side sessions) | Arlington, Chicago, NYC, Dallas, Seattle, Charlotte, Santa Monica |
| AWS | Summits and Community Days: `aws.amazon.com/api/dirs/items/search` | Hand-check | 2027 Summits not published yet | NYC, DC, Chicago, Atlanta… |
| Microsoft | `microsoft.com/msonecloudapi/events/cards` (open JSON, includes the AI Tour) | **Adapter** (see decision 2) | 20 now: 11 Microsoft's own, 9 third-party shows | Atlanta, NYC, Dallas, Seattle, Toronto, Calgary, Boston, Las Vegas |
| Microsoft | Reactor API | No (94% livestream; 2 in Redmond) | 2 / — | Redmond |
| Microsoft | Microsoft for Startups, Luma `cal-LbhQEQWxfjgGgvE` | Follow | 0 / 16 | NYC, Austin, Seattle, SF, Houston |
| GitHub | Luma: GitHub HQ Events `cal-6z3L0pAiEtqyMks`, GitHub Events `cal-utoXwsNZDswNkF5` | Follow | 0 / about 30 | mostly SF |
| LinkedIn | Meetup `stream-processing-meetup-linkedin` | Follow | 1 (hybrid) | Mountain View |
| Google | developers.google.com: GDG only, already on Bevy; Cloud event pages only via sitemaps, mostly invite-only roundtables | Hand-check | — | — |
| Google DeepMind | Luma `deepmind` (`cal-7Q5A70Bz5Idxopu`) | **Follow** | 3 / 55 | SF (29), NYC, Toronto, Stanford, Berkeley |
| NVIDIA | Luma `nvidia-events` (`cal-MJ28KU4lOJNFNHk`); corporate content-hub GraphQL is mostly third-party trade shows | **Follow**; hand-check GTC DC | 2 / about 60% of 3–4 a month | SF, Seattle, Austin, Chicago, DC, SLC, Raleigh, Toronto |
| Meta | meta.com and metacareers refuse scripts (400); dev events page is a 404 | Hand-check (Connect; LlamaCon if it returns) | — | Menlo Park |
| PyTorch (Meta-origin) | `pytorch.org/wp-json/tribe/events/v1/events`: The Events Calendar, **which `adapters/tribe.mjs` already reads** | Follow (one line) | 0 now, about 2 a year | San Jose, Bay Area |
| Apple | `developer.apple.com/services-public/event/developer/eventList` (open POST) | No for now (0 US/CA; sign-in to attend) | 0 / about 5–15 a year *(inferred)* | Cupertino, NYC |
| Netflix | no listing of its own | No | — | — |
| Databricks | `databricks.com/en-website-assets/page-data/events/page-data.json` (324 events, one request) | **Adapter** | 1 now / about 30–35 a year (World Tour, DevConnect, user groups) | NYC, LA, Atlanta, Chicago, Dallas, DC, Toronto, Boston, Montreal, Austin, Denver, Vancouver, Bellevue, SF, Seattle, Houston… |
| Databricks | Luma `cal-cD6hMAgggar1g4b` | Follow | low US yield | — |
| Snowflake | Bevy `usergroups.snowflake.com` (107 chapters, 35 US/CA) | **One line in Bevy `SITES`** | 8 | Vancouver, Menlo Park, Toronto, Alpharetta, Chicago ×2, Montreal, Nashville, Raleigh |
| Snowflake | Luma Snowflake Developers `cal-b8xWEDNexgAKEuM` | Follow | 1 (Community Day, SF, Jan 28) | SF |
| MongoDB | Luma MongoDB User Groups `cal-ug8mg4AxTiL53hR` | Follow | 7 upcoming | Seattle… |
| Datadog | Luma `cal-58UTRXnfpeEA6ii`; hub page has 1,248 records inline (city only in titles) | **Follow** now; hub adapter later | 3 (NYC, Dec) / about 30 a year | NYC, Toronto, Montreal, Vancouver, Seattle, Boston, Chicago, SF, DC… |
| Cloudflare | Luma `cal-BM6bfUtS2kt0waC` | Follow | 1 | Las Vegas |
| Twilio | Luma `cal-qAFx1M5bXZHeGeG` | Follow | 1 | NYC |
| Stripe | Meetup Pro: `stripe-san-francisco`, `stripe-chicago`, `stripe-austin` (stripe.events is walled) | Follow | 2 | Seattle, SF |
| Confluent | Meetup Pro (250 Kafka groups, all upcoming abroad); events.confluent.io returns 403 | No; groups arrive through Meetup discovery | 0 | — |
| Salesforce | World Tour pages (plain HTML; event sitemap is a 404); Trailblazer groups already on Bevy | Hand-check (World Tour NYC, TDX) | 2–3 | NYC, Atlanta, Philadelphia |
| HashiCorp / IBM | Vercel bot wall (429), HUG groups gone | No | 0 | — |
| Vercel, Supabase, Hugging Face, Replit | already followed | nothing to do | — | — |
| OpenAI | Luma OpenAI Build Week `cal-FhWvOxHV0AGL38z`; Codex Community already followed; Forum and Academy (Gradual) are mostly policy and small-business audiences | **Follow** Build Week; hand-check DevDay | 0 / 10 | SF… |
| Anthropic | Luma: Claude Workshops, Claude Community and Builders Club (all followed); `odewithanthropic` | Fix the hidden-address bug; follow `odewithanthropic` (optional) | 41 kept + about 67 dropped by the bug | SF, NYC, Miami, Seattle, Austin, Boston, Midwest and Louisiana towns |
| xAI / SpaceXSI (absorbed Cursor in Aug 2026) | Luma `spacexsi-community` (`cal-61Cv6COs4g9GKw7`) and `spacexsi` (`cal-iRJOAxy06J8zCJd`) | **Follow** both; hand-check Grokathon | 10 / ≥50 | Philadelphia, Toronto, Calgary, Detroit, Boston, Dallas, Vancouver, SF, Austin |
| Mistral | Luma `mistral.ai` (`cal-mmnYmrfNgxGdvQb`) | Follow | 1 / 7 | SF, NYC |
| ElevenLabs | Luma `elevenlabsio` (`cal-bwxXhCsVdVffTmW`) | Follow (some are creator mixers: see decision 3) | 2 / 34 | NYC, SF, Miami Beach |
| Perplexity | Luma `pplx` (`cal-Elai2Ek8XHUIRkm`); most events are on staff's personal calendars | Follow (cheap, low yield) | 0 / 3 | SF, Montreal |
| Shopify | Luma `shopifyengineering` (`cal-ZPCFxI1BBVfhy6n`) | Follow; hand-check DotDev | 0 / 1 | Toronto |
| Cohere | all 136 upcoming Cohere Labs events are online | No | 0 | — |
| Scale AI, DoorDash, Airbnb, Pinterest | conference booths only, or an empty events page | No | 0 | — |
| Lyft, Wealthsimple | one engineer's personal Luma calendar (Toronto Tech Week only) | No; already reached by the Toronto city search | 0 / 1 | Toronto |
| Uber | Meetup `uberevents` (SF), dormant since Aug 2025 | Follow, as a free watch only | 0 / 0 | SF |

**Event platforms, and why no vendor adapter.** RainFocus (re:Invent, AI Tour, GTC, Next,
TDX), Swoogo (Databricks, Twilio SIGNAL, OpenAI DevDay), Cvent (MongoDB, Datadog), Goldcast
(GitHub) and Splash (Stripe, Confluent; behind a DataDome 403) all hold registration for
*one* event at a time. None of them lists a company's events. So no platform-level adapter
is worth building. The companies' own JSON, and the platforms we already read, are the
routes that work.

## The plan

Five parts, cheapest and highest-yield first. Parts 1–3 need no new adapter.

### 1 · Fix: place Luma events whose address is hidden

In `luma.mjs`'s `toEvent`, when `geo_address_info` has no city, take the city from the
title:
- the two common forms are "… - Austin" and "Chicago | …";
- resolve the name with `knownCity` / `fromText`, so it has to be a city we already know;
- accept it only if the city's time zone matches the event's own `timezone`, so that
  "Paris | …" with `Europe/Paris` is never placed in Paris, Texas.

Record `venue: ""` and the place's source, so a guessed place is visible. This helps every
followed calendar, not just big tech. Test it against the 523 events dropped on
2026-11-30 (`data/feeds/last-run.json`), reporting placed, wrong and still unplaced.

**How big the problem is.** Measured on five saved calendars (Claude Workshops, Claude
Community, Codex Community, DeepMind, ElevenLabs), 2026-12-02. "Hidden" here means
`mode: "obfuscated"`.
- A hidden address does not always hide the city. Some hidden events still carry `city`,
  `region` and `country`, and those are placed today. Only the ones with nothing at all
  are lost.
- 101 in-person events had no city at all. Of those:
  - 39 are in a time zone outside North America (Munich, Tokyo, Medellín…). They are
    abroad, and dropping them is right.
  - 57 name a US/Canadian city in the title.
  - 5 don't, by the simple pattern. Two of those still name a city in another form
    ("… | Largo", "…: Los Angeles"). That leaves **3 with no city anywhere**, about 5% of
    the US/CA ones.

**When there is still no city.** Try each step in order, stopping at the first that gives
a place. A bare time zone is never a place.

1. **Luma's own fields:** `geo_address_info.city` / `region` / `country`. This is today's
   behaviour.
2. **The title:** "… - Austin", "Chicago | …", "…: Los Angeles", "… | Largo". The name
   must resolve to a city with a region (`fromText`, `knownCity`), and the city's time zone
   must match the event's `timezone`.
3. **The description:** step 1 already fetches the first 600 characters of a new Luma
   event's description once (`lib/details.mjs`). Look for an address ("…, Pasadena, CA") or
   a known city, with the same time-zone check.
4. **The calendar's home city, opt-in only:** an organiser entry may carry `home` (a city)
   when a curator has confirmed that *every* event on that calendar is in that city, for
   example a "SpaceXSI for Toronto" chapter calendar. National calendars such as Claude
   Workshops never get one.
5. **Abroad, by time zone:** an event whose time zone is outside North America is
   dropped as "abroad", not as "no location". That keeps the unplaced count honest.
6. **Still nothing: not published, and named in the run report. No new file.**
   - Step 1 already drops it as "no US/Canada location".
   - The only change is to list these events (title, organiser, time zone, link) in
     `data/feeds/last-run.json`, which is rewritten every run, and to count them in
     Health. The cycle report then shows them.
   - Where it matters, the maintainer places one by hand with an entry in the existing
     `data/feeds/place-overrides.json` (keyed by `feed_id`, giving `city`, `region`,
     `country` and `reason`). Step 1 already applies that file before the location
     check on every run. Today it fixes wrong Devpost and developers.events places, and
     drops two online Claude workshops.

The anti-goal: an event pinned to the wrong city is worse than an event left out. So the
event is never placed at state level, never at the nearest big city, and never from the
time zone alone. The health section reports how many events were still unplaced and why.

### 2 · Follow the official calendars and groups

Write one curator-style sources file, `data/review/sources-dec02-bigtech.json`, with a
written reason for each entry (the format `run.mjs` already reads). Once applied, every
step 1 run reads each calendar in full: new events appear on their own, and cancelled
ones go away. The list:

- **Luma:** DeepMind, NVIDIA, Mistral, ElevenLabs, Perplexity, OpenAI Build Week,
  SpaceXSI Community, SpaceXSI, Microsoft for Startups, GitHub HQ Events, GitHub Events,
  MongoDB User Groups, Datadog, Cloudflare, Twilio, Databricks Community, Snowflake
  Developers, Shopify Engineering, and optionally `odewithanthropic`. That is 18–19
  calendars, about 20 more requests per run.
- **Meetup:** `stripe-san-francisco`, `stripe-chicago`, `stripe-austin`,
  `stream-processing-meetup-linkedin`, `uberevents`.
- **The Events Calendar:** `https://pytorch.org/wp-json/tribe/events/v1`.

Before adding each calendar, check it with `GET api.lu.ma/url?url=<slug>`: `kind` must be
`calendar` and `website` must be the company's. Many vanity slugs belong to someone else
(`snowflake` is Reducto's, `confluent` is the AI Collective's, `datadog` and `salesforce`
are personal).

### 3 · One line in the Bevy adapter

Add `{ host: 'usergroups.snowflake.com', name: 'Snowflake User Groups', chapters: true,
tech: true }` to `SITES` in `scripts/feeds/adapters/bevy.mjs`. It is read weekly with
`--discover`, like the other Bevy sites. Four Snowflake groups are also followed on Meetup
(Calgary, Toronto, Raleigh, Montreal). Cross-platform de-duplication already handles that,
with Meetup ranked ahead of Bevy.

### 4 · A company-hub adapter

Add `scripts/feeds/adapters/companies.mjs`: one adapter with one small reader per company,
in the style of `datasets.mjs`. It gets a new `feed_source: "company"`, its own line in
the de-duplication `RANK` and in the health check, and `feed_via: "company:<name>"`. Each
company counts as its own source in the health check, so one company's site changing
never takes the others' events down.

| Reader | Read via | In person | Place | Tech? | When read |
|---|---|---|---|---|---|
| `aws-builder` | `GET https://api.builder.aws.com/sms/entities?eventCategory=EVENT`, following `nextToken` (about 5 pages); event URL `builder.aws.com/connect/event/{eventId}` | the event's format field; private events dropped | structured address → `fromParts` | yes, by construction | every run |
| `databricks` | `GET https://www.databricks.com/en-website-assets/page-data/events/page-data.json` → `eventsData.eventsEN[]` (one 3 MB request) | keep In-Person Event, DevConnect, User Group Meetup and Industry Event; drop webinars and "Databricks at …" trade-show booths | `fieldCity` is free text and `fieldCountry` is often empty → `fromText`, then `knownCity`, with `fieldEventRegions` = North America as the country hint | yes | every run |
| `microsoft` | `POST https://www.microsoft.com/msonecloudapi/events/cards` with `{"locale":"en-us","top":"100","skip":"0","filters":"format:in-person,region:north-america","scenario":"Events"}` | filtered in the request | free-text location → `fromText` | **no**: 9 of 20 are third-party shows (Gartner, NRF), so they go through the tech check | every run |
| `datadog` (second wave) | the inline `filteredPages` array on `datadoghq.com/events-webinars/` (1,248 records) | type field | city only in the title → the same title-city code as part 1 | yes | weekly |
| `aws-experience` (optional) | `GET https://aws-experience.com/amer/smb/api/session` | 75% virtual; drop the re:Invent side sessions | free-text address; its city slug is sometimes wrong, so ignore the slug | yes | weekly |

Known data traps:
- Databricks start times are placeholders (one date has the year "0026"), so read the date
  in the event's own `timezone` and refuse years before this one.
- AWS-Experience has a "Test event".
- A reader that fails returns `ok: false`, never an empty list, so its events are carried
  forward rather than taken down (the existing rule).

Not built: Apple (no US/CA events right now, and attending needs a sign-in); Microsoft
Reactor (almost all livestreams); the NVIDIA content hub (third-party trade shows); Google
Cloud's sitemaps (pages of 1.8 MB, mostly invite-only sales roundtables); OpenAI
Forum/Academy (not a developer audience). Each is noted here in case that changes.

### 5 · Hand-checked flagships

One discovery brief for a curator pass. These events are annual, live on their own
microsites, and are not on any feed. A curator adds each one once through the patch step,
with `next_date: ""` and `status: "recurring-tbd"` where 2027 is not announced. From then
on step 1 visits each page every run, and flags it when the date appears.

Missing today:
- AWS Summits beyond Toronto (NYC, Washington DC, Chicago, Atlanta, Los Angeles…);
- NVIDIA GTC DC;
- Salesforce TDX (SF, Mar 10–11 2027) and World Tour NYC;
- Datadog DASH (NYC, Jun 15–16 2027);
- Cloudflare Connect;
- OpenAI DevDay;
- Shopify DotDev (Toronto, July);
- Vercel Ship (SF, May 2027) and Next.js Conf;
- the xAI Grokathon;
- Anthropic's Founder House / Code with Claude;
- Hugging Face Open Source AI Week (SF, October);
- Meta LlamaCon, if it returns.

The Microsoft AI Tour stops and the Databricks World Tour stops come through part 4 instead.

### 6 · Optional: a "Hosted by" company filter

Not needed for the events to appear, since they show up in their cities like everything
else. But it is the one place where "big tech events" could be visible as a group:

- a small registry, `data/feeds/companies.json`, maps each company to its organiser IDs,
  adapters and Bevy host (`"Google DeepMind": ["luma-cal:cal-7Q5A70Bz5Idxopu"]`, …);
- step 1 stamps a `company` field on matching events, and curators set it on hand-checked
  flagships;
- `company` is added to `KEEP` in `web/build/eventsData.ts`;
- the app gets a "Company" multi-select, built like the city picker and mirrored into
  the URL;
- the field is set only from the registry, never guessed from titles, so "AWS User Group
  Toronto" is not filed under Amazon.

## Placing events in cities

Each event goes in the city of its venue. This already works for nearly every source:

- **One record per stop, not "Multiple cities".** A world tour is a set of real
  in-person events, so "Microsoft AI Tour: Toronto" is a Toronto event and "Data + AI
  World Tour Chicago" is a Chicago event. "Multiple cities" stays reserved for
  distributed networks (Global Game Jam, Startup Weekend).
- **Order of trust for the place:**
  1. structured address parts → `fromParts`;
  2. free-text address → `fromText`;
  3. the city named in the title, checked against the event's time zone (part 1);
  4. otherwise unplaced and dropped.

  A bare city name with no region is accepted only when it is a city the hand-checked
  events already list (`knownCity`, the existing rule).
- **Suburbs stay suburbs.** Builder Loft → San Francisco, Meta Connect → Menlo Park, an
  AWS office in Arlington → Arlington. The app's 50/150/400 km radius picker already shows
  them from the nearby big city. New city names go through `scripts/lib/places.mjs`
  aliases, and `npm run check:places` catches any that lack a map position.
- **No new discovery cities are needed.** Followed calendars and company feeds are read
  in full wherever their events are; `data/feeds/cities.json` only matters for city
  searches.

## How the refresh cycle picks them up every time

Nothing new runs outside the existing cycle:

| What | Read by | How often | New events | Cancelled or moved events |
|---|---|---|---|---|
| Followed Luma calendars, Meetup groups, PyTorch | step 1 (`npm run refresh`), via the existing followed-organiser loop | every run | appear on the next run, with no tech check (the organiser is marked tech) | removed after a complete read that no longer lists them |
| Snowflake on Bevy | step 1 with `--discover` | weekly | next weekly run | carried forward on daily runs; removed after a complete weekly read |
| AWS Builder, Databricks, Microsoft | step 1, new `companies.mjs` | every run (1–6 requests each) | next run; Microsoft's go to the AI tech pass if their titles aren't sure tech | removed after a complete read; a failed read keeps them |
| Datadog, AWS-Experience | step 1 with `--discover` | weekly | next weekly run | the same |
| Flagships | hand-checked; step 1 visits each page | every run | a curator adds them once, from this brief | step 1 rolls over a held edition, applies a new machine-readable date, or flags `needs_curator` |
| New company calendars later | the AI tech pass's existing three-strikes rule, or a curator's `sources-*.json` entry | — | a company calendar met in a city search earns the mark like any organiser | — |

The health check (`lib/health.mjs`) gets per-company counts, so a hub that changes shape
(an expected risk with undocumented JSON) is named in the run report instead of failing
silently.

**Expected yield:**
- part 1 recovers about 70 company-hosted events now, plus some of the other ~450 dropped
  for want of a place;
- parts 2–3 add about 35 upcoming events now, rising to a few hundred a year as the spring
  season opens;
- part 4 adds about 32 AWS events now, 30–35 Databricks events a year and about 11
  Microsoft events now;
- part 5 adds about 15 flagships.

## Decisions (maintainer, 2026-12-02) and what was built

1. **No company filter at first (part 6 dropped), then built on 2026-12-03.** Company
   events appear in their cities like every other event, and a Company dropdown narrows
   the board to one company's events. As built: `data/feeds/companies.json` lists each
   company's own calendars and adapters (`sources`) and its hand-checked flagships
   (`events`); `web/build/eventsData.ts` stamps `company` on the shipped data rather than
   step 1 on `data/events.json`, because step 1 refuses to save a hand-checked record
   changed outside a fix, and so a registry edit ships without a refresh. A single-select
   dropdown like Kind, not a multi-select like the city picker. Community groups (GDGs,
   AWS Community Days, user groups) and Bevy chapters are not filed under a company.
2. **Microsoft is in.** Its events API answers curl's own user agent (measured on
   2026-12-02), so no browser disguise is needed. Only events on a microsoft.com page are
   kept.
3. **Every applicable calendar is followed** (`data/review/sources-dec02-bigtech.json`),
   ElevenLabs and Perplexity included.
4. **Built:**
   - part 1: the title city, the abroad drop, and the unplaced list in `last-run.json`;
   - parts 2 and 3;
   - part 4 for AWS Builder Center, Databricks and Microsoft.
5. **Not built:**
   - Datadog and AWS-Experience (the second wave of part 4).
   - Part 1's description and calendar-home fallbacks. On the sample, the title rule
     placed every event it could correctly. What stays unplaced are small towns (Lake
     Oswego, Escondido, Traverse City) that no index of ours knows, and reading a city
     out of free prose risks wrong pins.
   - Part 5's flagships, which are a curator brief for the refresh cycle.

## Risks

- **Luma rate limits.** The research hit a 429 from `api.lu.ma/calendar/get-items` after
  heavy probing from four agents at once. Step 1's pace (one request per host, with
  pauses, and a cache) has not hit this, and 20 more calendars is a small addition. Watch
  the first run's Luma count in Health.
- **Undocumented company JSON** (AWS Builder, Databricks, Microsoft) can change without
  notice. They fail loudly and carry their events forward; the health check names them.
- **Cursor → SpaceXSI.** City calendars were renamed after the acquisition. Follow the
  community calendar, which cross-lists them *(inferred from one example)*.
