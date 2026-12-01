# Backlog

Things for the maintainer to look into. Newest at the top. Strike an item through, or
delete it, when it is done.

## Open

### Research the old organiser tech marks on makerspaces and libraries
*Added 2026-11-30*

The 1,474 organisers marked tech were carried over from the old script's loose test (one
tech word was enough), and a marked organiser's events skip every check. The accuracy test
(`docs/superpowers/reports/2026-11-30-accuracy-test.md`) found 5 of 30 sampled
marked-organiser events were not tech: makerspace craft classes (stick welding,
bladesmithing), a library's beginner classes, a consumer "buying and selling online"
class. To research before deciding: which kinds of marked organisers these are, how many
there are, and whether to remove their marks from `data/feeds/organisers.json`.

### Review the city list (where new events are searched for)
*Added 2026-11-30*

The 47 cities in `data/feeds/registry.json` (moving to `data/feeds/cities.json`) decide
where Luma, Meetup, Eventbrite and Guild.host are searched for new events; about 3 in 4
script-collected events arrive that way. To decide: which cities belong on the list and
the rule for adding one, who adds a city and when, and whether every city needs every
search (more cities means longer runs, mostly because Eventbrite is slow).

### ~~Review the 132 organiser bans made before approval was required~~
*Added 2026-11-27. Closed 2026-11-29 as moot: there will be no banned organisers at all
(see `docs/superpowers/specs/2026-11-28-title-word-tiers-design.md`).*

Every organiser ban (`"tech": false` in a `data/review/sources-*.json` file) turns away
all of that organiser's events for good. The first 132 were decided by agents during
refresh cycles (Oct 11 to Nov 21) and went live without anyone approving them one by one.
New bans now wait for approval (`scripts/feeds/lib/bans.mjs`); these existing ones are
still in force.

- Review sheet: [`docs/backlog/organiser-bans-review.md`](backlog/organiser-bans-review.md),
  grouped by the file that made each ban, with the reason and a link to the organiser.
- Mark each `keep` or `lift`. Lifting one means editing both its `sources-*.json` entry
  and its `data/feeds/registry.json` entry, because a later file cannot override a ban;
  Claude can do that from the marked sheet.
- Most look clear-cut from the reasons alone (a templated "Claude Code" session network,
  hobby clubs posting an AI-income seminar, a real-estate investors group). The ones
  worth a closer look are the bans based on a single judgement call, not a pattern.
