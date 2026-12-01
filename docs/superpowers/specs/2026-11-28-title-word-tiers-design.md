# Title word tiers: sure, hint, non-tech

*Design, 2026-11-28. Status: **approved by the maintainer, 2026-11-30.** Where two
sections disagree, the later-dated decision wins. The cycle is: step 1 script check →
curators → patch step → AI tech pass → report → publish (see "Order of a cycle").*

## Why

The feed's gate (`scripts/feeds/lib/relevance.mjs`) decides whether a scraped event is a
tech event. Since 2026-11-28 any tech word in the title keeps the event, which is
inclusive but lets in titles like "Open Mic: Demo Night" and "Founders Yoga Morning".
The maintainer wants to stay inclusive while dropping titles that a second word shows
are plainly not tech, without dropping anything that names a tech subject outright.

## The rule (decided by the maintainer)

Every tech term is one of two kinds:

- **Sure**: names a tech subject outright. A title with one is kept, whatever else it says.
- **Hint**: might be tech. A title whose only tech terms are hints is kept, unless the
  title also has a **non-tech** term; then it is dropped.

Terms can be phrases, and the longest match wins: "ai" alone is a hint, "ai agent" is
sure. A phrase can only promote hint words to sure, never demote.

The judgement is on the title only.

## Terms

**First pass** = one run of the feed script (`scripts/feeds/run.mjs`): collect from every
source; basic checks (US/Canada, in person, valid date, upcoming, has a link); the tech
check on the title (below); de-duplication; and keeping the list current (taken down,
source failed, 60 days under Past). It writes the script-collected events into
`data/events.json`, leaving hand-checked events untouched (see "One file for all
events").
**Next pass** = the **AI tech pass** after the patch step (maintainer, 2026-11-30), which
decides the events step 1 kept, and whose judgements build the organiser tech marks.

## Decision order for one event (the tech check in the first pass)

**An organiser has one possible mark: tech.** There are no banned, "not tech" or
`judge_each` marks (maintainer, 2026-11-29). A tech board or tech organiser gets every
event in with no check; every other organiser's events go through the title rules.

1. *(removed: banned organisers. There are none.)*
2. From a tech-only board (MLH, Devpost, confs.tech…) or an organiser marked tech:
   **keep, no title check.**
3. Title has a sure term: **keep, decided tech by step 1; it skips the AI tech pass**
   (maintainer, 2026-12-01). Step 1 locks it like a board or marked-organiser decision
   (`tech_decision: true`, `decided_title`, `decided_on`, reason "sure term: <terms>");
   a title change re-opens it like any other decision (F1). It counts toward its
   organiser's tally exactly as an AI tech judgement does, and can earn the mark (see
   "Organiser tech marks"). Only the **title** counts: a sure term found only in the
   description or other context (see "More context per event") still goes to the AI pass. Evidence:
   test 3 of `docs/superpowers/reports/2026-11-30-accuracy-test.md`: on 100 sure-word
   events with full context, the AI pass made as many mistakes as it fixed (2 either
   way); sure words alone are about 97% right. (`scripts/feeds/lib/merge.mjs`.)
4. Title has hint terms and a non-tech term: **keep, and leave it to the AI tech pass**
   (revised by the maintainer, 2026-11-30; it was "drop"). Counted as `title_mixed`; the
   reason names both terms. An accuracy test found 9 real tech-community socials (a
   founders' run club, a chess night run by an AI company) dropped by the old rule, and an
   organiser that only runs socials could then never reach the AI pass or earn a mark.
   The same applies to the context (`context_mixed`). See
   `docs/superpowers/reports/2026-11-30-accuracy-test.md`.
5. Title has hint terms only: **keep**.
6. Title has no tech term and a non-tech term: **drop**. Accepted limit (maintainer,
   2026-11-30): a tech community's social with only a non-tech term ("Corgi Run Club
   NYC", "Climbing @ Benchmark") is dropped here and never reaches the AI pass; it gets
   in once its organiser earns a tech mark from its other events (step 2).
7. Title has no term from any list: **keep** (undecided). There is no label on the
   record; the next pass finds these by running the same title check. (Maintainer,
   2026-11-29.)

Removed (maintainer, 2026-11-29): the old **description check** (two tech words in the
event description) is removed. *Revised 2026-11-30:* the description is used again, but
only for undecided titles and with the three lists (see "More context per event"). The **platform's own tech tag** (Eventbrite "High Tech", Meetup "Technology")
is removed as a route too, because step 7 already keeps anything it would have rescued.
That one is my call.

**Size of step 7:** in the last run's sample of dropped titles, 78% have no list word.
That is roughly 2,900 extra events per run, mostly not tech. **The next pass must exist
before a feed built with this rule is published.**

**This pass does not decide organisers** (maintainer, 2026-11-29). The script's
automatic organiser test (`judgeOrganiser`: one tech word in the name, description or
website, or a track record of tech titles) is removed. The script no longer marks any
organiser tech, or not tech, on its own. Deciding organisers belongs to the next pass,
which is meant to correct itself over time (design to follow). This pass is the first
pass for **events** only.

What that leaves in this pass:
- **The one-time script that creates `data/feeds/organisers.json`** from
  `registry.json`'s `sources` keeps **`tech: true` on all 1,483 organisers marked today**,
  with their tally at 0 and the reason "marked before the new workflow" (maintainer,
  2026-11-30). Their calendars carry on being read without a gap (marked tech =
  followed), and their events keep skipping the checks. They are kept as they are, with
  no review (see "Organiser tech marks").
- The other marks go: the 132 bans, the 835 automatic "not tech" marks, and the 10
  `judge_each` flags. Those entries are carried over with no mark and a tally of 0, so
  their events go through the normal checks, and they can earn a mark like anyone else.
  Because only marked organisers are followed, the 10 `judge_each` organisers' calendars
  stop being read; their events then reach us only through the city searches (my call,
  following the one-mark rule; the alternative is to mark them tech).
- Banned organisers' events come back through the title rules, and some will pass: for
  example, the templated session network banned on 2026-10-11 uses a sure term in its
  titles. Accepted as is (maintainer, 2026-11-29: "if they come they come"). There is no
  special handling for such networks; the only organiser mark is tech.
- **Today's ban-approval change is withdrawn:** `scripts/feeds/lib/bans.mjs`, the
  `pendingBans` report, and the "never approve a ban" text in the refresh skill, the
  agent README and ARCHITECTURE.md. The backlog item to review the 132 bans
  (`docs/BACKLOG.md`, `docs/backlog/organiser-bans-review.md`) is closed as moot.
- **Not affected:** the 12 hand-dropped single events in `data/feeds/place-overrides.json`.
  They are corrections of fact (postponed, actually online, a duplicate of a curated
  record), not tech judgements.
- Organisers the script meets for the first time get no mark; their events go through
  steps 3–7. The script stops registering new organisers to follow on its own. Following
  is decided by the next pass, or by an approved `sources-*.json` entry.
- Luma organisers are no longer judged on the fly, so their events go through steps 3–7
  unless their organiser is already marked.

## More context per event, and the description in the tech check (maintainer, 2026-11-30)

This reverses two earlier decisions ("the title decides"; "remove the description check")
in a limited way: the description now helps only where the title cannot decide.

- **Free context from Luma's city search.** Luma's city search
  (`api.lu.ma/discover/get-paginated-events`) already returns, with every event, its
  hosts, featured guests, the host calendar's short description and the number going.
  Step 1 discards them today and now saves them on the event. Step 1 re-reads the city
  search every run, so every Luma event still listed gets them on the next run, with no
  extra requests. Luma events that reach us only through a followed calendar
  (`calendar/get-items`) do not carry these per event (seen in the cached responses); the
  calendar's own description is already in the organiser list.
- **Description fetched once, for new Luma events only.** The city search has no event
  description (2% of Luma events have a real one). For each Luma event **first seen from
  now on**, step 1 fetches its description once, through the endpoint Luma's own event
  pages use (to be confirmed when built), at the usual 1.2-second gap. It is capped at
  about 600 characters and carried forward on later runs, never fetched again.
- **No backfill.** A one-time script marks every event already in `data/events.json` as
  "details done", so the fetch never runs for them (avoiding a first run of about 3
  hours). "Details done" is a separate mark from the AI pass's tech decision.
- **Tech check, option 3a.** The title is judged first, exactly as before. **Only when the
  title has no term from any list** (undecided) is the same rule (sure → keep; hints only
  → keep; hint + non-tech → drop; non-tech only → drop) applied to the description and the
  other context (calendar description, hosts). If that has no term either, the event is
  kept as undecided. Option 3b (title and description judged as one text) was rejected:
  in a long description, a passing "wine" could drop a tech event, or a passing "AI" could
  keep a non-tech one.
- **Exception: a description that says "not tech" is saved locked, not dropped**
  (accepted deviation, maintainer, 2026-11-30). Dropped events are otherwise not saved.
  But a new Luma event whose title has no list term and whose fetched description shows
  it is not tech is saved in `data/events.json` as `tech_decision: false`, locked (the
  reason "step 1, on its fetched description: …"), and never shipped, like the AI pass's
  "not tech" events (C1). Dropped, it would be new again on every run (it is still listed
  on Luma) and its description fetched again every run, at 1.2 seconds a request; saved,
  its lock and `details_done` stop both. A title change unlocks it like any other
  decision (F1). Evidence: a random 25 of the 130 events saved this way in the
  2026-11-30 San Francisco + New York run were all clearly not tech.
  (`scripts/feeds/lib/details.mjs` `lockNotTech`, `scripts/feeds/run.mjs`.)

## The AI tech pass, after step 3 (maintainer, 2026-11-30; details being decided)

One AI pass over `data/events.json` after the patch step. It judges **script-collected
events whose organiser is not marked tech** (tech boards and tech organisers are already
kept), whether step 1 kept them on its terms or as undecided, and **locks** each decision
so the event is not judged again on a later run. **Events with a sure term in the title
are not in its scope** (maintainer, 2026-12-01): step 1 decides them itself (decision
order, step 3; evidence in test 3 of
`docs/superpowers/reports/2026-11-30-accuracy-test.md`). It judges hint-only, mixed,
context-decided and undecided titles.

- **Only new events.** The one-time script (the same one that marks "details done") marks
  every script-collected event already in `data/events.json` as decided, tech, locked,
  with the reason "kept before the new workflow". The pass only ever sees events first
  seen from then on.
- **First run of the new workflow** is larger, about 3,000–4,000 events: the events the old
  check dropped on every run (about 2,900 titles with no tech word, plus the formerly
  banned organisers' events) are still listed on the sites, the new step 1 keeps them, and
  they are new to `data/events.json`. Later runs: about 500–1,000.
- **What it reads:** the event's own fields only (title, organiser, calendar description,
  hosts, number going, venue, description where fetched). It does not open pages.
- **B1: mixed batches** (maintainer, 2026-11-30). Events are shuffled across organisers and
  sources into batches of about 150, and each event is judged on its own fields. Grouping
  by organiser was rejected because it biases the agent: a run of one organiser's events
  anchors the judgement of the next one.
- **The event's decision is `tech_decision`** (maintainer, 2026-11-30), not `tech`, so it
  cannot be confused with the organiser mark: `tech_decision` on an event in
  `data/events.json` answers "should this event be shown?"; `tech` on an organiser in
  `data/feeds/organisers.json` answers "do its events skip the checks?". The one-time
  script writes `tech_decision: true` on existing events; the AI pass writes `true` or
  `false` on new ones, with `decided_title`.
- **C1: a "not tech" event stays in `data/events.json`** as `tech_decision: false`, locked
  (maintainer, 2026-11-30). It is still listed on its site, so step 1 finds it every run;
  the lock, carried forward by event ID, stops it being judged again. **The site shows an
  event only if it is decided tech**: from a tech board or an organiser marked tech,
  hand-checked, or judged tech by this pass. Undecided events stay hidden, so a pass that
  fails halfway publishes nothing undecided (my call).
- **D2: Sonnet** judges the events (maintainer, 2026-11-30).
- **E1: agents write decisions; a script applies them** (maintainer, 2026-11-30). One
  decisions file per batch (for example `data/review/tech-<date>-b<n>.json`: event ID,
  `tech_decision`, one-line reason), because parallel agents writing one file would overwrite
  each other. One script applies all of a run's files together, refusing any event that
  was not in that batch or is already locked. The files stay as the record. A date can
  have more than one round (a second refresh the same day, or one crossing midnight):
  round 1 keeps the plain names, a later round adds `-r<k>`
  (`tech-batch-<date>-r2-b<n>.json`, `tech-<date>-r2-b<n>.json`,
  `tech-applied-<date>-r2.json`) and holds only the events still pending. Each round is
  applied once, and a locked event is refused, so no event is decided twice.
- **F1: re-judged only if the title changes** (maintainer, 2026-11-30). The decision
  stores the title it was made on (`decided_title`). Step 1 already rewrites every
  script-collected event from its site each run, matched by ID, and carries the decision
  and lock forward. It compares today's title with `decided_title`: the same title keeps
  the lock; a different title has its lock removed by the script (no AI), so the event is
  undecided again, hidden from the site, and judged by the AI pass later in the same run.

## Organiser tech marks (maintainer, 2026-11-30)

A tech mark on an organiser (`tech: true` in `data/feeds/organisers.json`) means all its
events are kept with no checks: neither step 1's title check nor the AI pass. It is what
keeps a tech community's socials ("Founders Poker" by a tech organiser), which the title
check would otherwise drop.

- **A running tally on each organiser** in `data/feeds/organisers.json`, for example
  `"judged": { "tech": 2, "not_tech": 0 }, "titles_seen": [...]`. Each time the AI pass's
  decision on an event is applied, a script adds 1 to that event's organiser (matched by
  `feed_organiser_id`). Step 1's sure-term decisions (decision order, step 3) count the
  same way, as judged tech, with the same code (`scripts/tech-pass/lib.mjs`
  `tallyDecisions`), and step 1 writes the tallies and any mark they earn to
  `data/feeds/organisers.json` (maintainer, 2026-12-01). Each event counts once, because
  it is locked after its decision.
  An event re-judged after a title change (F1) would count a second time, so the pass
  also writes `tallied: "tech"` or `"not_tech"` on the event, and step 1 carries it
  through the unlock: a re-judged event moves its count to the new verdict instead of
  adding one (`scripts/tech-pass/lib.mjs`, `scripts/feeds/lib/merge.mjs`).
  The tally never goes down when events expire from `data/events.json` (about 60 days after
  they happen). Counting only the events currently in the file was rejected: the count
  could fall, and only 296 of 3,744 unmarked organisers have 5 or more events in the file
  at once.
- **The rule: 3 events judged tech earns the mark.** The script runs every cycle after the
  AI pass's decisions are applied, and in step 1 after its sure-term decisions, and records the reason (for example "auto: 3 judged
  tech, 2026-12-04"). Stand-in `title:…` IDs never earn a mark.
- **Tally starts at 0** (option B, my reading of the maintainer's choice). Events already
  in the file were kept by the old check, not judged by the AI pass, so they do not count.
- **Existing marks: kept as they are, no safety net** (option 1, maintainer: "keep it
  simple"). The 1,483 marks the old script made stay; their events never reach the AI pass,
  so a wrong one is not caught automatically. A sampling safety net (judge 1 in 10 of a
  marked organiser's new events; 2 "not tech" removes the mark) was considered and left
  out for now.
- *Assumed, to confirm:* a "not tech" judgement neither counts toward the 3 nor blocks the
  mark.
- **Marked tech = followed** (maintainer, 2026-11-30), as today. An organiser with
  `tech: true` in `data/feeds/organisers.json` has its calendar read by step 1 (1.1) on
  every run, and its events skip the checks. There is no separate list of followed
  calendars: **the followed calendars are the entries with `tech: true`**. Every other
  entry is an organiser with a tally, not read. Each entry holds its mark, its calendar
  address and its tally:

  ```json
  { "id": "meetup:sf-python", "tech": true,
    "url": "https://www.meetup.com/sf-python/events/ical/",
    "judged": { "tech": 3, "not_tech": 0 },
    "reason": "auto: 3 judged tech, 2026-12-10" }
  ```

  The calendar address is worked out from the organiser ID when the mark is given:
  `luma-cal:<id>` → that Luma calendar's event list; `meetup:<group>` → that group's
  events; `eventbrite:<number>` → that organiser's page. An organiser with no `home` also
  gets one then, from the city, region and country of the event whose decision earned
  the mark, so step 1's `--city=` runs (which read only followed calendars homed in those
  cities) read it too. Marks are given at the end of a
  run, so following starts on the next run. Following finds the organiser's events
  outside the 47 cities (36% of today's followed-calendar events), picks up Meetup and
  Eventbrite events every run instead of weekly, and catches cancellations from a complete
  read.
- **How organisers are found and added:** (1) automatically: the city searches surface
  events from new organisers every run, each carrying its organiser ID; the AI pass's tech
  judgements and step 1's sure-term decisions build the tally; 3 earns the mark and the follow. (2) Discovery curators
  write a `sources-*.json` entry for an organiser found by web research, which gives the
  mark directly (my assumption, to confirm). (3) Events people report (`REPORTED.tsv`),
  looked into by a curator.
- **The list only grows** (maintainer, 2026-11-30). Nothing removes a mark or stops a
  follow: no bans, no automatic "not tech", no safety net, and no clean-up of calendars
  that have gone quiet.
- Luma personal calendars (one person's own events, "Personal") can earn a mark and be
  followed like any organiser. Today the script deliberately never follows them; noted,
  not decided.

## Organiser list and city list: two files (maintainer, 2026-11-29)

`data/feeds/registry.json` holds two unrelated lists: `sources` (2,450 organisers: whom to
follow, and the tech mark) and `discovery` (47 cities: where to search). They are split
into `data/feeds/organisers.json` and `data/feeds/cities.json`. Everything that reads
`registry.json` moves to the matching file. Code: `scripts/feeds/run.mjs`,
`scripts/feeds/adapters/guild.mjs`, `scripts/build-data.mjs`, `scripts/lib/changes.mjs`,
`agent/tools/discovery-plan.mjs`, `agent/tools/audit-run.mjs`. Docs and briefs:
`README.md`, `docs/ARCHITECTURE.md`, `docs/SOURCES.md`, the refresh-events skill. Dated
research notes keep the old name.

## Organiser ID on every event (maintainer, 2026-11-29)

Tech marks are stored by organiser ID, but events found by city search kept only the
organiser's name (8,381 events), and names repeat (1,861 events have the Luma organiser
"Personal"). So step 1 now writes a new field, `feed_organiser_id`, on every feed event.

- **When:** every run, as step 1 writes its events. The ID already arrives with the event in
  1.1 and is used in memory for the 1.3 tech check; it was simply not saved.
- **Form:** the same as the organiser list's `id`: `luma-cal:…`, `meetup:<group>`,
  `eventbrite:<number>`, a followed calendar's id.
- **No ID from the site** (the tech boards, Guild.host, Localist, Bevy, and Eventbrite's
  backup route): use a stand-in built from the event title,
  `title:<source>:<city>:<event title>`. The `title:` prefix marks it as a stand-in; the
  source and city stop generic titles ("Happy Hour") on different sites or in different
  cities from sharing an ID; the same series gives the same ID every run. Prefix, source
  and city are my call; the maintainer chose "the title".
- **Used by:** the next pass, to group an organiser's events and to write a tech mark
  against that ID into `organisers.json`; and step 1.3 on every later run, to look the
  ID up.

## One file for all events; hand-checked events refreshed every cycle (maintainer, 2026-11-29)

This replaces the separate hand-checked files, the build's merge, and the ledger's queue.

### Every event is checked where it comes in

- **Script-collected events:** step 1 is responsible for everything: valid records,
  clean place names, and no duplicates (including against hand-checked events). Today
  the build re-merges 143 feed pairs (same name, city and date) that step 1 kept apart;
  step 1's decision stands.
- **Hand-checked events** enter and change only through the patch step
  (`scripts/apply-patches.mjs`). New events ("add") are already fully checked there and
  duplicates are refused. **Changes ("update") are checked the same way**; today they are
  not.

### Step 1 also refreshes every hand-checked event, every run

*(Maintainer, 2026-11-29: part of step 1, not a separate step.)* Hand-checked events are
not re-collected the way script-collected ones are, so today they are re-checked only
when due (the ledger's queue). Instead, in every run of step 1, the script visits
**every** hand-checked event's page (today `agent/tools/verify-dates.mjs` visits only the
361 with an upcoming date), compares the page's readable text with what it saw last
cycle, and acts:

| What it finds | Who | Result |
|---|---|---|
| page unchanged | — | nothing new; done |
| page changed, known date still on it | script | confirmed |
| page changed, a new date in machine-readable form (an Event's JSON-LD) | script | date updated |
| page changed in any other way | **curator (AI)**, this cycle | `needs_curator` set with the reason |
| date has passed | script | rollover |
| page could not be read | curator, or retried next cycle | `needs_curator` set |

Step 1 does not edit a hand-checked event directly: its changes (confirmations aside) are
ordinary `update` fixes, applied **within step 1 using the patch step's code**, so they
get the same checks and are logged in `APPLIED.md` like every other change (my call, to
keep the patch step the single entrance). **Rollover** is one of them (option A,
maintainer): `last_date` = the held date; `next_date` and `next_date_end` cleared;
`status` = `recurring-tbd`, or `past` for a one-off or discontinued event. Fix files must
not start with `confirm-`, `sources-` or `discover-`.

How many pages change between cycles has not been measured; some sites change trivially
every day (rotating banners, footer dates), which would send pages to a curator for
nothing. To be measured after the change (maintainer, 2026-11-29).

### One file for all events

All events live in one file, `data/events.json`, the file the site loads. *My call* on
the name: one file means no copy step. The 9 hand-checked files and `data/raw/feed.json`
go. Hand-checked events carry three extra fields:

```jsonc
"hand_checked": true,            // found and confirmed by a curator; kept across years
"needs_curator": "",             // set by step 1 with a reason; "" when nothing is needed
"page_seen": "2026-11-29 <fingerprint of the page's readable text>"   // to spot changes
```

The rules that separate files used to guarantee now go by the flag:

| | Script-collected (no `hand_checked`) | Hand-checked (`hand_checked: true`) |
|---|---|---|
| Removed when not found? | yes, if its source was read in full | **never**; only a curator removes it, with a written reason (its page stays up between editions and 70% have no announced date, so absence proves nothing) |
| Who changes it | step 1, every run | step 1's refresh and curators, **only through the patch step** (step 1 uses its code) |
| Duplicate of the other kind | the script's copy is dropped | always wins |

**Protection:** step 1 now writes the file that holds hand-checked events, so it
**refuses to save** if any hand-checked event went missing or changed without a fix in
the patch step's log. The flag rules get their own tests.

### What goes

- **The build's merge.** There is one file. The build is reduced to two small jobs at the
  end of the cycle: the change reports (`CHANGES.md`, `refresh-history.json`, comparing
  with the last published version), and a **safety check that refuses to publish** a
  broken record (no name, no link, no city, a country other than the US or Canada)
  rather than fixing or dropping it quietly (my call).
- **The ledger's queue**: the 7 due-rules, `TO-VERIFY.tsv`, the 60-per-cycle limit, and
  the dispatch snapshot. Every hand-checked event is looked at every cycle, so nothing is
  scheduled. Curators get the events with `needs_curator` set. `verified.json` and the
  `confirm-*.json` files are replaced by `page_seen` and `needs_curator` on the record;
  the evidence for a curator's verdict goes in its fix's reason.
- **Proposed moves** (`PROPOSED-moves.json`): a machine-readable new date is applied
  through the patch step; anything less certain goes to a curator.

### Everything reads the one file (maintainer, 2026-11-30)

After the move, the 9 hand-checked files and `data/raw/feed.json` no longer exist. Every
script and every agent brief reads `data/events.json` only, and tells the two kinds of
event apart by **`hand_checked: true`**. Today they do it by the absence of
`feed_source`, or by which file a record is in. Nothing may read the old files, the
ledger (`verified.json`, `TO-VERIFY.tsv`), the dispatch snapshot (`DISPATCHED.tsv`) or
`confirm-*.json` files.

**The audit** (`agent/tools/audit-run.mjs`, `agent/tools/audit-log.mjs`,
`.claude/agents/auditor.md`) is removed (see "Order of a cycle"), so it needs no update.

**Everything else that must change the same way** (found by search, 2026-11-30):
- *Tells the kinds apart by `feed_source`:* `agent/tools/check-data.mjs`,
  `check-links.mjs`, `discovery-plan.mjs`, `probe-extractors.mjs`, `verify-dates.mjs`;
  `scripts/feeds/run.mjs`, `scripts/feeds/returning.mjs`, `scripts/feeds/lib/geo.mjs`,
  `scripts/lib/changes.mjs`; `.claude/agents/curator.md`. `feed_source` stays on
  script-collected events as "which site it came from"; it just stops meaning "not
  hand-checked".
- *Reads `data/raw/` or a hand-checked file by name:* `scripts/apply-patches.mjs` (writes
  to `data/events.json` instead), `scripts/lib/record.mjs`, `scripts/feeds/run.mjs`,
  `scripts/feeds/returning.mjs`; `agent/README.md`, `.claude/agents/curator.md`,
  `.claude/skills/refresh-events/SKILL.md`.
- *Reads the ledger, dispatch snapshot or confirm files:* `agent/tools/verify-dates.mjs`
  (becomes step 1's hand-checked refresh), `scripts/apply-patches.mjs`;
  `.claude/agents/auditor.md`, `.claude/agents/curator.md`, the refresh skill,
  `agent/README.md`.
- *Removed outright:* `scripts/build-data.mjs` (merge; its change reports and safety check
  move to the report step), `scripts/ledger.mjs`, `agent/tools/snapshot-dispatch.mjs`,
  and the audit tools.
- The site (`web/src`) does not use `feed_source` and needs no change.

### One-time move

The 9 hand-checked files and `feed.json` are combined into `data/events.json`: the 84
duplicate hand-checked records merged, every hand-checked record marked
`hand_checked: true`, and anything that fails the entry check fixed.

### Order of a cycle

1. **Step 1, script check** (script): (a) collect and check script-collected events;
   (b) refresh every hand-checked event, applying its own fixes through the patch step's
   code and setting `needs_curator` where a curator is needed.
2. **Curators** (AI) on events with `needs_curator`, plus discovery of new events. They
   write fixes; they never edit the file.
3. **Patch step** (script): checks, applies and logs the curators' fixes.
3b. **AI tech pass** (Sonnet, then a script applies its decisions): judges new
   script-collected events from organisers not marked tech, and locks each decision (see
   "The AI tech pass"). This is the next pass for events (maintainer, 2026-11-30).
4. **Report** (script only; maintainer, 2026-11-30): a script compares `data/events.json`
   with the last published version and writes `data/review/CHANGES.md` (added, removed by
   reason with every removed event listed, re-dated, hand-checked and script-collected
   apart) and a row in `data/review/refresh-history.json`. It runs the safety check that
   refuses to publish a broken record. The AI orchestrator's written summary is removed.
   *My call:* `CHANGES.md` also gets the cycle's counts that the summary used to carry:
   step 1 (collected; kept by sure or hint terms; dropped; kept as undecided), the
   hand-checked refresh (confirmed, updated by script, rolled over, sent to curators), the
   curators (fixes applied, refused) and the AI tech pass (judged tech, judged not tech,
   re-judged after a title change), plus the run's source health warnings.
5. **Publish**, when the maintainer asks.

**The audit is removed** (maintainer, 2026-11-30). The new step 1 is proven instead by
test runs on real data, corrected and re-run until the workflow is settled. What remains
as protection: the patch step refuses invalid fixes and duplicate events and requires a
reason for every change; step 1 refuses to save if a hand-checked event changed without a
logged fix; the report's safety check refuses to publish a broken record. Not covered: a
curator misreading a page (a wrong date or city), about one per cycle recently. Retired
with it: `agent/tools/audit-run.mjs`, `agent/tools/audit-log.mjs`,
`.claude/agents/auditor.md`, the fix stage and the scoped re-check. `docs/AUDIT-LOG.md`
and `data/review/audit-log.json` stay as history.

Organiser tech marks: see "Organiser tech marks".


## Open decisions


- **Page-change measurement:** how many hand-checked pages change between cycles, after
  the change is built.

## Closed without change

- **The city list** (47 cities: where Luma, Meetup, Eventbrite and Guild.host are searched
  for new events): a separate task, not part of this design (maintainer, 2026-11-30). The
  list moves to `data/feeds/cities.json` unchanged.

- **Hand-checked events that are also listed on Luma or Meetup** (48 today): no special
  handling, neither moving them to the script-collected side nor linking them to their
  listing (maintainer, 2026-11-30). The new step 1 already sends a hand-checked event to a
  curator only when its own page changes in a way the script cannot read, so these cost
  no more than any other hand-checked event.

## Decided on the lists (maintainer, 2026-11-28)

- A sure word always keeps, including kids' and seniors' events ("Coding Club for
  Teens") and faith plus tech ("Christian Software Engineers").
- Tech people doing a non-tech activity (founder poker, founders basketball, run clubs):
  kept when a tech organiser posts them (step 2); from unknown organisers, the word rules
  apply.
- Industry-plus-tech events the draft wrongly drops ("Claude Build Day | Mental Health &
  Wellness", "Wellness Tech Startup", "Sports Tech", "Hacker's Movie Night") are list
  mistakes: fix them by making the right phrases sure (*build day*, *hacker*,
  *tech talk*, *<industry> tech*).
- Wellness, spa, meditation and spirituality events that only borrow a tech word: drop.
- **Three lists, no fourth.** The old "false friends" step (phrases deleted before
  matching) goes. A word that also appears in a misleading phrase is a hint, never sure;
  the misleading phrase goes on the non-tech list only if seeing it really means "not
  tech", and otherwise needs no entry.
- Non-tech criterion: a term which, seen in a title, means the event is not a tech event
  (its subject or audience is outside tech). Meeting formats and industries that pair with
  tech ("AI for X") are not non-tech.
- **Lists v2 accepted as the agent wrote them** (maintainer, 2026-11-29: "better to keep
  more"). Industries that pair with tech (real estate, wellness, beauty, dating) are not
  non-tech; open mic and comedy are not non-tech; "coding" is a hint.
- Individual term placements (companies, tools, startup vocabulary) are decided by an
  agent from the general criteria, and reviewed by the maintainer as principles. Lists:
  `data/feeds/word-lists.json` (moved from `docs/relevance/`, 2026-11-30); review: `docs/relevance/word-lists-review.md`.

## Approaches considered

1. **Three word lists plus phrases, one function.** Chosen. Every decision carries a
   plain reason ("dropped: hint 'founders' + non-tech 'yoga'"), and the lists are easy
   to read and edit.
2. **A points system**, where each word has a score and the total decides. More
   flexible, but it's hard to see why a title was dropped. The maintainer's
   "AI + agent = sure" case is covered by phrases without needing scores.
3. **An AI model for unclear titles.** Handles odd cases, but costs money every run and
   can give different answers on different runs. Not now.

## How the lists get made

A fresh agent drafts the sure, hint, non-tech and false-friend lists from the titles we
actually hold. The draft goes in `docs/relevance/word-lists-draft.md`, with counts,
example titles, an "undecided" section, and a simulation over the current feed. The
maintainer reviews and edits the draft. Only the approved lists go into the code.

## Checking it is right before it goes live

- Tests cover each step of the decision order, including phrase-beats-word and
  longest-match.
- The new function runs over the titles we hold and is compared with the current gate. The maintainer sees exactly which titles would be dropped (all of
  them, or a sample if there are too many to read) before the feed is re-run.
- The run's dropped sample in `last-run.json` keeps carrying the reason, so later
  mistakes can be spotted.

## Not in scope

- The city list (a separate task; see "Closed without change").
- Events about tech but not for tech people ("Cyber Security For Seniors"), beyond what
  the non-tech list and the AI tech pass catch.
