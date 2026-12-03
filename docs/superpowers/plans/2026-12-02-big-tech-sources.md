# Big tech company events: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring big tech companies' own in-person US/Canada events into `data/events.json`
through step 1, and stop dropping Luma events whose address is hidden.

**Architecture:**
- Followed calendars are added through a curator-style `sources-*.json` file. The
  existing readers do the rest.
- Snowflake joins the Bevy adapter as one line.
- A new `adapters/companies.mjs` reads three company JSON feeds (AWS Builder Center,
  Databricks, Microsoft) inside step 1's dataset loop. Each company is its own source,
  so it vouches for its own events and has its own count in Health.
- Luma's `toEvent` places a hidden-address event from the city in its title, checked
  against the event's time zone.

**Tech stack:** Node 22 ESM scripts. Offline tests in `scripts/feeds/selftest.mjs`. HTTP
through `scripts/feeds/lib/http.mjs` (curl, cache, per-host gap).

**Spec:** `docs/research/big-tech-company-events.md`. The maintainer's decisions of
2026-12-02:
- no company filter;
- Microsoft events are wanted;
- follow every applicable company calendar.

## Global constraints

- No keys and no logins. Respect robots.txt. Every request goes through `lib/http.mjs`.
- A failed read is never taken as "no events": a reader throws or returns `ok: false`.
- Never guess a place. A title city must resolve through `fromText`/`knownCity`, and its
  UTC offset must equal the event's own time zone's offset at the event's start.
- Script-collected records keep the schema in `data/SCHEMA.md`. New `feed_source` values
  are `awsbuilder`, `databricks` and `microsoft`.

## Review focus

1. **A title naming a foreign city that shares a US name** ("Paris | …", Europe/Paris).
   It must stay unplaced. Test in Task 1.
2. **A virtual Luma event with "Virtual" as the title tail.** It must stay online and be
   dropped. Test in Task 1 (`location_type` is not `offline` → online).
3. **A Databricks date in the year "0026", or a webinar typed "Workshop".** Drop both.
   Test in Task 3.
4. **A Microsoft card for a third-party show** (Gartner, NRF; their own data is wrong,
   e.g. "FabCon Atlanta" placed in San Francisco). Keep only cards whose `action.href`
   host ends in `microsoft.com`. Test in Task 3.
5. **An AWS Builder event that is PRIVATE, or VIRTUAL.** Drop both. Test in Task 3.

---

### Task 1: Place hidden-address Luma events from the title

**Files:** modify `scripts/feeds/adapters/luma.mjs` and `scripts/feeds/run.mjs` (gate and
report); test in `scripts/feeds/selftest.mjs`.

**Interfaces:** produces `titlePlace(title: string, tz: string, instant: string) -> place|null`
in `luma.mjs`, and `sameOffset(tzA, tzB, instant) -> boolean` in `lib/geo.mjs`.

- [ ] Write failing tests:
  - "Claude SMB Workshop with X - Austin" in America/Chicago → Austin, Texas.
  - "Chicago | Fable 5.2 Build Day" in America/Chicago → Chicago.
  - "Workshop with Being Ready: Los Angeles" in America/Los_Angeles → Los Angeles.
  - "Munich | Claude and Coffee" in Europe/Berlin → null.
  - "Paris | Meetup" in Europe/Paris → null.
  - "… - Vancouver" in America/Vancouver → Vancouver, British Columbia, not Vancouver WA.
  - A title with no city → null.
  - `toEvent` with `geo_address_info: {mode: 'obfuscated'}` takes the title place, and
    keeps a real `geo_address_info.city` when one is given.
- [ ] Implement:
  - Candidates are the text after the last " - ", the text before the first " | ", the
    text after the last " | ", and the text after the last ": ".
  - Try each candidate with `fromText`, then `knownCity` (Canada first when the time
    zone is a Canadian zone).
  - Accept a candidate only if `sameOffset(place.tz, tz, start_at)`.
- [ ] In `run.mjs`'s gate:
  - an event with no place whose time zone is set and is not a US/Canadian zone is
    dropped as `abroad`;
  - an event still unplaced goes to `report.unplaced` (title, feed, organiser, tz, url;
    at most 300) in `last-run.json`.
- [ ] Run `node scripts/feeds/selftest.mjs` → all pass.

### Task 2: POST support in the HTTP helper

**Files:** modify `scripts/feeds/lib/http.mjs`.

**Interfaces:** produces `postJSON(url, body: object, opts) -> {ok, status, data}`, cached
under the SHA-1 of url + body, and queued per host like `get`. It sends curl's own user
agent (Microsoft answers it; measured 2026-12-02).

- [ ] Implement by reusing the cache and the host queue.
- [ ] Covered by Task 3's live smoke test.

### Task 3: Company feeds adapter

**Files:** create `scripts/feeds/adapters/companies.mjs`; modify `scripts/feeds/run.mjs`
(dataset loop, `RANK`, `describe`); test in `scripts/feeds/selftest.mjs`.

**Interfaces:**
- produces `awsBuilder()`, `databricks()` and `microsoft()`, each `-> event[]`, throwing
  on a failed read;
- produces the pure functions `awsBuilderEvent(x)`, `databricksEvent(x)` and
  `microsoftEvent(card)`, each `-> event|null`.

What each reader reads:
- **AWS Builder Center:** `GET https://api.builder.aws.com/sms/entities?eventCategory=EVENT`,
  following `nextToken`, at most 15 pages.
  - Keep `privacy === 'PUBLIC'`, `status === 'PUBLISHED'` and `eventType` IN_PERSON or
    HYBRID.
  - Place comes from `location.addressDetails` → `fromParts`.
  - Dates are `startTime`/`endTime` in ms, read with `localDate(…, timezone)`.
  - URL: `https://builder.aws.com/connect/event/{eventId}`.
  - Organiser "AWS Builder Center"; tech by construction.
- **Databricks:** `GET https://www.databricks.com/en-website-assets/page-data/events/page-data.json`,
  reading `result.pageContext.globalContext.eventsData.eventsEN`.
  - Keep the types In-Person Event, DevConnect, User Group Meetup and Industry Event.
    Drop titles starting "Databricks at ".
  - Keep only North America region.
  - The date is the `YYYY-MM-DD` part of `startDate`/`endDate` as written, since the
    times are placeholders. Refuse a year before the current one.
  - Place comes from `fieldCity`: "D.C." becomes "DC", then `fromText`, then `knownCity`
    for the US and Canada, which must be unambiguous.
  - URL: `https://www.databricks.com` + `entityUrl.path`. Tech by construction.
- **Microsoft:** `POST https://www.microsoft.com/msonecloudapi/events/cards` with body
  `{"locale":"en-us","top":"100","skip":"0","filters":"format:in-person,region:north-america","scenario":"Events"}`,
  paging by `skip` while `hasMorePages` is true.
  - Keep cards whose `action.href` host ends in `microsoft.com`.
  - Place comes from `location` → `fromParts` ("New York City" is canonicalised by
    `places.mjs`).
  - Dates are `localDate(startDate, place.tz)`.
  - URL is `action.href`.
  - It goes through the tech check (`viaDataset`).

Steps:
- [ ] Write failing tests with one fixture record per reader taken from the live payloads,
  plus the Review Focus cases 3–5.
- [ ] Implement, and wire into `run.mjs`:
  - AWS and Databricks go in as `sourceIsTech`, and Microsoft as `viaDataset`;
  - `RANK` gets `awsbuilder: 3, databricks: 3, microsoft: 3`;
  - `describe` gets the labels "AWS Builder Center", "Databricks" and "Microsoft".
- [ ] Run `node scripts/feeds/selftest.mjs` → all pass.
- [ ] Docs: add the three sources to `docs/SOURCES.md`, the `docs/ARCHITECTURE.md` table
  and the `feed_source` list in `data/SCHEMA.md`.

### Task 4: Follow the company calendars, and Snowflake on Bevy

**Files:** create `data/review/sources-dec02-bigtech.json`; modify
`scripts/feeds/adapters/bevy.mjs` `SITES`.

- [ ] Luma entries (URL form, with a written reason each): `luma.com/deepmind`,
  `luma.com/nvidia-events`, `luma.com/mistral.ai`, `luma.com/elevenlabsio`,
  `luma.com/pplx`, `luma.com/spacexsi-community`, `luma.com/spacexsi`,
  `luma.com/MicrosoftforStartups`, `luma.com/GitHub-Events`, `luma.com/databricks`,
  `luma.com/shopifyengineering`, `luma.com/odewithanthropic`.
- [ ] Calendars without a slug, given by their feed URL: OpenAI Build Week
  `cal-FhWvOxHV0AGL38z`, GitHub Events `cal-utoXwsNZDswNkF5`, MongoDB User Groups
  `cal-ug8mg4AxTiL53hR`, Datadog `cal-58UTRXnfpeEA6ii`, Cloudflare `cal-BM6bfUtS2kt0waC`,
  Twilio `cal-qAFx1M5bXZHeGeG`, Snowflake Developers `cal-b8xWEDNexgAKEuM`.
- [ ] Meetup: `stripe-san-francisco`, `stripe-chicago`, `stripe-austin`,
  `stream-processing-meetup-linkedin`, `uberevents`.
- [ ] The Events Calendar: `https://pytorch.org/wp-json/tribe/events/v1`.
- [ ] Bevy: `{ host: 'usergroups.snowflake.com', name: 'Snowflake User Groups', chapters: true, tech: true }`.
- [ ] `npm test` → all pass.

### Task 5: Run the refresh cycle

- [ ] Run the `refresh-events` skill. Discovery is due if the last discovery run was
  2026-11-30 or earlier and Bevy is needed, so check what step 1 says.
- [ ] Confirm in Health and `last-run.json`:
  - the three company sources were read;
  - the new calendars resolved (`newOrganisers`);
  - the counts for `abroad` and `unplaced`.
