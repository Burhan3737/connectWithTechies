# Event record schema

Every event lives in one file, `data/events.json` — the file the site loads:

```jsonc
{ "generated_on": "2026-11-30", "event_count": 19582, "city_count": 1146, "events": [ ... ] }
```

There are two kinds of event, told apart by `hand_checked` (below). Both use exactly these
fields, which are the ones a curator's `add` record carries and the only ones an `update`
may set:

```jsonc
{
  "name": "Collision Conference",            // official event name, no year suffix unless part of brand
  "type": "conference",                      // one of: conference | hackathon | workshop | tech-week | meetup-series | meetup (script-collected only) | summit | expo | festival | ctf | game-jam | startup-week | demo-day | unconference | career-fair | bootcamp | awards
  "topics": ["startups", "ai", "web3"],      // lowercase tags
  "city": "Toronto",                         // primary host city; "Various" only if truly multi-city
  "region": "Ontario",                       // state or province full name
  "country": "Canada",                       // "Canada" | "United States"
  "venue": "Enercare Centre",                // "" if unknown
  "cadence": "annual",                       // annual | biannual | quarterly | monthly | weekly | one-off | rolling
  "month": "June",                           // typical month(s), e.g. "June" or "May-June"; "Varies" if rolling
  "next_date": "2026-06-17",                 // ISO date of next confirmed edition, or "" if unconfirmed
  "next_date_end": "2026-06-19",             // ISO end date, or "" 
  "last_date": "2025-06-17",                 // ISO start date of most recent past edition, or ""
  "status": "upcoming",                      // upcoming | past | recurring-tbd | discontinued
  "attendance": "35000",                     // approximate, string; "" if unknown
  "cost": "paid",                            // free | paid | freemium | invite-only | varies
  "audience": "developers, founders, investors",
  "url": "https://collisionconf.com",        // ORIGINAL official event link (required, must be real)
  "description": "One or two sentences on what happens there and who it is for.",
  "source": "https://where.you.verified.it"  // page you confirmed details on
}
```

Rules:
- `url` must be the official event site, never a ticket aggregator, unless the event only exists on Meetup/Eventbrite/Luma.
- Do not invent dates. If a 2026 date is not published, set `next_date: ""` and `status: "recurring-tbd"`, and fill `last_date` from the most recent edition.
- Prefer breadth: many cities, many event types. Include small/local recurring series, not just megaconferences.
- No duplicates: an `add` for a name and city a hand-checked event already holds is refused.

`sort_date` and `id` are recomputed every time the file is written
(`scripts/lib/events-file.mjs`); nobody sets them.

## Decision fields (every event)

Whether the site shows an event is decided once and locked:

```jsonc
{
  "tech_decision": true,                     // true: shown; false: judged not tech, kept but never shown;
                                             // absent: undecided, not shown
  "decided_title": "Collision Conference",   // the title the decision was made on
  "decided_on": "2026-11-30",
  "decision_reason": "kept before the new workflow",
  "details_done": true,                      // a Luma event's description has been fetched; never fetched again
  "tallied": "tech"                          // counted toward its organiser by the AI tech pass or by step 1's
                                             // sure-term decision ("tech" or "not_tech"); kept through an
                                             // unlock, so it is counted once
}
```

- An event is **decided (locked)** when `tech_decision` is a boolean. **The site ships an
  event only when `tech_decision === true`** (`web/build/eventsData.ts`, `slimDataset`).
- Script-collected events from a tech board or a marked organiser are decided tech by
  step 1, and so are events whose **title** has a sure term (`decision_reason`
  "sure term: <terms>"): sure-word events skip the AI tech pass (maintainer, 2026-12-01;
  test 3 of `docs/superpowers/reports/2026-11-30-accuracy-test.md`). A sure term only in
  the description or other context does not count. These count toward the organiser's
  tally like an AI tech judgement (`tallied: "tech"`). The rest are decided by the AI tech
  pass (`scripts/tech-pass/apply.mjs`). A
  hand-checked event is decided tech when it is added. A new Luma event kept only as
  undecided whose fetched description shows it is not tech is locked `false` by step 1
  itself, so its description is never fetched again.
- An event that moves between a single listing and a series row (same source, organiser,
  city and title without dates or numbers) keeps its decision and is listed once.
- If the title of an event judged not tech changes, step 1 removes its decision (a shown
  event keeps its decision under any title; a series is
  compared without its dates and session numbers), and the next AI tech pass judges it
  again, unless the new title has a sure term, in which case step 1 decides it again at
  once. `tallied` is not removed with the decision: it is set when the event is counted
  toward its organiser's `judged` tally (by the AI tech pass or by step 1's sure-term
  decision), and on a re-judgement the count moves to the new verdict instead of a second
  one being added (`scripts/tech-pass/lib.mjs` `tallyDecisions`; carried through the
  unlock by `scripts/feeds/lib/merge.mjs`).
- The one-time move of 2026-11-30 (`scripts/migrate/2026-11-new-flow.mjs`) marked all
  19,582 events then held `tech_decision: true` ("kept before the new workflow") and
  `details_done: true`.

## Hand-checked events

Found and confirmed by a curator; kept across years; never removed by a script. They
change only through the patch step (`scripts/apply-patches.mjs`, ops in
`scripts/lib/patch.mjs`), which validates every `add` and every `update`'s resulting
record against the schema above (`scripts/lib/record.mjs`) and logs each change in
`data/review/APPLIED.md`. Step 1's refresh applies its rollovers and date moves through
the same code. Nobody edits them by hand. Extra fields:

```jsonc
{
  "hand_checked": true,
  "needs_curator": "",                       // why a curator should look, set by step 1
                                             // ("page could not be read", "page changed: …",
                                             // "a feed lists a possible new date: … at …");
                                             // "" when nothing is needed. Cleared by an applied
                                             // update, remove or resolve
  "page_seen": "2026-11-30 3f786850e387550fdab836ed7e6dc881de23001b"
                                             // set by step 1: the date and a SHA-1 of the page's
                                             // readable text, to spot changes; "" before the first visit
}
```

## Script-collected events

Written by step 1 (`scripts/feeds/run.mjs`) on every run, never by hand or by an agent
(the patch step refuses an op that matches one). They have no `hand_checked` field,
`cadence: "one-off"` unless they are a series, and also:

```jsonc
{
  "type": "meetup",                    // also allowed here: a single gathering
  "feed_source": "luma",               // which site it came from: luma | meetup | eventbrite | mlh | devpost
                                       //   | confstech | devevents | hackclub | guild | localist | bevy | tribe | ical
                                       //   | awsbuilder | databricks | microsoft (companies' own listings)
  "feed_id": "luma:evt-abc123",        // the source's own id — stable across runs; "series:<hash>" for a series
  "feed_via": "luma-cal:cal-xyz",      // the followed calendar, city listing or dataset that vouches for it;
                                       //   "" if none
  "feed_organiser": "The AI Collective",
  "feed_organiser_id": "luma-cal:cal-xyz",
                                       // luma-cal:<id> | meetup:<group> | eventbrite:<number> | a followed
                                       //   calendar's id; when the site names no organiser, the stand-in
                                       //   title:<source>:<city>:<event title> (never earns a tech mark)
  "feed_relevance": "title: sure ai agent",   // the tech check's reason for keeping it
  "feed_first_seen": "2026-09-27",
  "feed_last_seen": "2026-11-30",
  "feed_dates": ["2026-12-02", "2026-12-09"], // a series only: its next sessions (up to 12)

  // Luma city-search and category events only:
  "feed_hosts": ["Jane Doe", "Acme AI"],      // host and featured-guest names
  "feed_calendar_description": "AI infrastructure that developers love",
  "feed_guest_count": 120
}
```

`feed_source` says where an event came from; it no longer means "not hand-checked" —
tools tell the two kinds apart by `hand_checked`. A script-collected event that duplicates
a hand-checked one is never listed beside it. Its date can still reach the hand-checked
record (`scripts/feeds/lib/curated.mjs`): it fills one that holds no upcoming date, and
otherwise, where it differs or the match is loose, flags it in `needs_curator`.

## Organisers and cities

Not events, but step 1 reads them on every run:

- `data/feeds/organisers.json` — `{ _about, sources_read: [...], organisers: [...] }`.
  Each organiser has `id` (the same form as `feed_organiser_id`), `url` (its calendar
  address), `name`, `platform`, `page`, `home` (`{ city, region, country }` or null; step
  1's `--city=` runs read only followed calendars homed in those cities; an organiser the
  tally marks gets it from the event that earned the mark), `judged: { tech, not_tech }`
  (the AI tech pass's decisions on its events, and step 1's sure-term decisions, each
  event counted once — see `tallied`; step 1 writes these tallies too),
  `titles_seen` (the latest 20), `reason`, and
  optionally `tech: true` — the only mark: followed, its calendar read every run and its
  events skipping every tech check. `sources_read` names the `data/review/sources-*.json`
  files already read, so each is read once.
- `data/feeds/cities.json` — `{ _about, cities: [...] }`: the 62 cities where Luma,
  Meetup, Eventbrite and Guild.host are searched.
- `data/feeds/companies.json` — `{ _about, companies: [{ name, sources?, events? }] }`:
  who hosts an event, for the app's Company filter. A script-collected event is filed
  under a company when its `feed_via` (or `feed_organiser_id`) is one of the company's
  `sources`; a hand-checked one when its `id` is in `events`. Never guessed from titles.
  Not written into `data/events.json`: `web/build/eventsData.ts` stamps `company` on the
  shipped copy, so an edit here ships with the next deploy. Kept by hand; a test checks
  every listed id and source exists.
