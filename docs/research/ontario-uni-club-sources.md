# Ontario university CS / AI / ML club sources — proposal for confirmation

Researched 2026-11-13. Six agents covered the 23 public universities (counting UofT's 3 campuses separately),
about 220 clubs in all. Every URL in tiers A and B was fetched again on 2026-11-13 and answered 200.
Nothing has been added to the registry yet.

**What "scriptable" means here:** the refresh cycle can read it with no login and no key, and
robots.txt allows it. Most student clubs post only on Instagram or Discord, or on a
Luma calendar that belongs to one member personally. None of those can be followed, so most clubs have no source.

## The short version

| Tier | What | Count | Work needed |
|---|---|---|---|
| **A** | Luma / Meetup / Eventbrite / Tribe sources: the existing adapters read them | 18 | one line each in a `sources-*.json` |
| **B** | Campus-wide `.ics` feeds (CampusGroups, Google Calendar, a UW site) | 5 | `ical` kind already reads them; Guelph and York need a **club filter** (new, small) |
| **C** | Public JSON or RSS that needs a new small adapter | 6 | one adapter each, or skip |
| — | Already covered, nothing to do | — | GDG on Campus chapters come in through the Bevy adapter; hackathons come from MLH/Devpost |

**GDG on Campus is already covered.** Several agents proposed a GDG adapter. It isn't needed.
`gdg.community.dev` is a Bevy site, and `adapters/bevy.mjs` already reads it through the
robots-allowed sitemaps. `data/raw/feed.json` already has GDG on Campus events from McMaster, uOttawa,
TMU, York, Seneca and Conestoga. The JSON API the agents found is robots-disallowed, so the Bevy route is the right one.

---

## Tier A: add now (existing adapters)

| # | University | Source | URL | Activity | Notes |
|---|---|---|---|---|---|
| A1 | UofT | **UTMIST** (ML student society) | `https://api.lu.ma/ics/get?entity=calendar&id=cal-4vO4AEArtvCKLLy` | 20 events, Aug 2025 to Nov 12 2026 | Best UofT source. Co-hosts with CSSU and IEEE UofT, so it partly covers those too |
| A2 | UofT | **U of T Entrepreneurship** | `https://luma.com/ute` | 21 events, next Dec 2 2026 | University startup office, not a club |
| A3 | UofT | UofT Blueprint | `https://luma.com/uoftblueprint` | ~1/yr (last Apr 2026) | Low volume |
| A4 | UofT (UTSC) | GDG on Campus UTSC (Luma) | `https://api.lu.ma/ics/get?entity=calendar&id=cal-Ecly6ynOwKQCZDy` | 1 event | Low value: Bevy already has its main events. **Recommend skip** |
| A5 | UofT | UofT AI (Eventbrite) | `https://www.eventbrite.com/o/uoft-ai-120785740826` | none upcoming | Runs ConferenceX every January (Jan 24 2026) |
| A6 | UofT | Meraki UofT | `https://luma.com/merakiuoft` | weekly | Co-working nights, borderline tech. **Your call** |
| A7 | Waterloo | **Velocity** (UW incubator) | `https://api.lu.ma/ics/get?entity=calendar&id=cal-4QCKqWDQb6j61Jn` | active | No short URL |
| A8 | Waterloo | **Waterloo Venture Group** | `https://luma.com/waterlooventuregroup` | active through Oct 2026 | |
| A9 | Western | **OpenAI Student Collective @ Western** | `https://luma.com/openai-collective-western` | weekly; Nov 21, Nov 24, Dec 2 | Best find in the London group |
| A10 | Western | Western Developers Society | `https://luma.com/westerndevssociety` | 2 events 2026 | Slug really has the double "s" |
| A11 | Western | Figma @ Western | `https://luma.com/figmaatwestern` | 2 events Oct–Nov 2026 | Design rather than code, but co-hosts with WDS and Western Founders Network |
| A12 | McMaster | OpenAI Student Collective @ McMaster | `https://luma.com/openai-collective-mcmaster` | 1 event (Oct 29 2026) | New |
| A13 | uOttawa | **CEGSC-IEEE** (computer engineering) | `https://luma.com/cegsc` | 7 events through Nov 12 2026 | Workshops and a computer engineering conference |
| A14 | Ottawa | IEEE Ottawa Section | `https://r7.ieee.org/ottawa/wp-json/tribe/events/v1/events` (`tribe-rest`) | 5 upcoming | Not a club; covers student-branch events. Returns 403 to a bare user-agent and 200 to a browser one (`lib/http.mjs` sends a browser UA) |
| A15 | Algoma (Brampton) | **CivicTechBrampton** | `https://luma.com/CivicTechBramptonEvents` | Nov 26, Dec 3 | Meets at Algoma Brampton. Exact slug matters: `/civictechbrampton` is a 404 |
| A16 | Lakehead | AWS Student Builder Group, Lakehead | `https://www.meetup.com/aws-sbg-at-lakehead-university-thunder-bay-campus/` | active 2026, none upcoming | Same pattern as the AWS SBG groups already followed |
| A17 | Sudbury | GDG Sudbury | `https://www.meetup.com/meetup-group-mzedsopa/` | MLH Hack Day Nov 21, DevFest Nov 28 | City group, not a club; DevFest has been held at Laurentian |
| A18 | Toronto | Makers Lounge | `https://luma.com/makerslounge` | 28 events, next Nov 17 | Community calendar that co-hosts with TMU BYTE |

Dropped after re-check: **uOttawa ACM-W** (Tribe API answers, but 0 events since May 2025).

## Tier B: campus-wide calendar feeds (`ical` kind)

| # | University | Feed | Size | Notes |
|---|---|---|---|---|
| B1 | **Guelph** (GryphLife → CampusGroups) | `https://uoguelph.campusgroups.com/ical/uoguelph/ical_uoguelph.ics` | 2,930 events, 3.7 MB | **One feed for every Guelph club.** Each event has `club_acronym:`. Tech clubs seen: SOCIS, GDGOC, AIBA, AIUOG, AIA, BTG, GAMEDEV, IEEE, plus the cyber and robotics clubs. **Needs a club-acronym allow-list**, otherwise residence and athletics events flood the relevance gate |
| B2 | **York** (YU Connect → CampusGroups) | `https://yuconnect.yorku.ca/ical/yorku/ical_yorku.ics` | 148 events, Aug 2026 to Mar 2027 | Same platform, same filter (`ORGANIZER;CN`): GDG York, Computing Students Hub, AI Ignite. **Locations are hidden** ("sign in to download the location"), so events would only be placeable at campus level |
| B3 | Waterloo | UW Women in CS: `https://uwaterloo.ca/women-in-computer-science/events/ical` | small | Nov 2026 events including a mini-hackathon |
| B4 | Waterloo | UW CS Club: `https://csclub.uwaterloo.ca/events.ics` | 440 KB | Works, but nothing posted since May 2026. **Low priority** |
| B5 | UofT | UTMIST Google Calendar (public `.ics`) | 38 events | Last event Mar 2026; many are internal deadlines. **Recommend skip**: A1 is better |

The CampusGroups pattern `/ical/<school>/ical_<school>.ics` probably works at other schools on that platform too.

## Tier C: needs a new adapter (decide per source)

| # | University | Source | Why it's worth it / not |
|---|---|---|---|
| C1 | **Carleton** | `https://events.carleton.ca/wp-json/wp/v2/cu_event` (~1,234 events, structured dates and addresses, keyword search, robots allows) | Strongest in Ottawa. One adapter, keyword-filtered like Localist. CS-only subset at `carleton.ca/scs/wp-json/wp/v2/cu_event` |
| C2 | Carleton | Carleton CS Society RSS `https://ccss.carleton.ca/events/index.xml` | Very active (~12 events this fall), but the date is only in each item's URL |
| C3 | UofT | `https://sop.utoronto.ca/wp-json/tribe/events/v1/events`: the Tribe adapter already reads it | Only ~15 of 115 events are tech (mostly AI Career & Innovation Association). Needs an organiser filter, or the relevance gate does the work. Could go in Tier A if you accept the noise |
| C4 | Waterloo | UW Data Science Club `https://www.uwdatascience.ca/api/events` | Custom JSON, Oct–Nov 2026 events |
| C5 | Ontario Tech | OTU CS Club `https://www.otucsclub.dev/api/events` | Custom JSON, 9 events Sep–Nov 2026; runs HackHive (Jan 29–31 2027) |
| C6 | Brock | BrockCSC `https://brockcsc.ca/api/events` | Custom JSON, 111 events; Brock's only substantive tech club |

C4–C6 are each one club's own JSON, so three small adapters (or one "simple JSON" adapter with a mapping per site).

Not recommended: Queen's COMPSA page (HTML scrape, mostly social), Trent Central JSON (mostly non-tech),
York's events.yorku.ca RSS (institutional), Nipissing NUMCSS on Showpass (0 events).

---

## Per university

| University | Sources proposed | Club platform: readable? | Clubs that post only on Instagram / Discord |
|---|---|---|---|
| **UofT St. George** | A1, A2, A3, A5, A6, C3 | SOP: yes (Tribe) | CSSU, UofT AI (except Eventbrite), SDSS, CSSA, Hack Club |
| **UTM** | (C3) | SOP | MCSS (runs DeerHacks) |
| **UTSC** | A4 | SOP | CSEC, AMACSS (Hack the Valley) |
| **Waterloo** | A7, A8, B3, B4, C4 | WUSA portal: login only. Wat2Do aggregator: robots-disallowed | cyber, game dev, competitive programming; WAT.ai |
| **Laurier** | none new (AWS SBG and GDG already covered) | Students' Union listing: links to Instagram only; Wix calendar, no feed | Laurier Computing Society, LWiCS, UX Laurier, Analytics, Fintech, Startup Laurier, BTMSA. HawkHacks: no 2026 edition confirmed |
| **Guelph** | B1 | CampusGroups: **yes**, public `.ics` | — (B1 covers them) |
| **TMU** | A18 | ExploreTMU (Engage): robots disallow `/api/` | WiCS, algorithms club, data science association; CSCU's JSON stops at Mar 2026 |
| **York** | B2 | YU Connect (CampusGroups): **yes**, `.ics` | cyber, game dev, robotics, blockchain |
| **Ontario Tech** | C5 | OTSU: no feed | ACM-W, game dev, NETSOC, BITSOC |
| **McMaster** | A12 | Rubric (hellorubric.com): client-rendered, no public endpoint confirmed | McMaster AI Society (MacHacks), CS Society, Cyber Society. DeltaHacks via MLH |
| **Western** | A9, A10, A11 | Rubric: same | Western AI, Western Founders Network, Cyber, Women in Tech. Hack Western via MLH |
| **Brock** | C6 | ExperienceBU (Engage): API robots-disallowed; RSS allowed but university-wide | — |
| **Windsor** | none (GDG Windsor already followed) | UWSA: static list | CS Society, UWin Cybersec, AI and competitive-programming clubs. University iCal feeds are empty |
| **uOttawa** | A13, A14 | UOSU: no feed | cyber club, CSSA. uOttaHack via MLH |
| **Carleton** | C1, C2 | CUSA: stale since Feb 2025 | Carleton AI Society, CU Blueprint, cyber. cuHacking / Hack the Hill via MLH |
| **Queen's** | none | AMS feed: 0 tech events, 600 s crawl delay | QMIND (CUCAI), QUANTT, COMPSA clubs. QHacks via MLH |
| **Trent** | none | Trent Central JSON: non-tech | Trent CS club |
| **OCAD U** | none | — | creative-coding groups have no feed |
| **Lakehead** | A16 | ClubsDen (Engage): API works but robots-disallowed | Women in CS, ARIA (both quiet since 2025) |
| **Laurentian** | A17 (city group) | — | CS Club (Instagram/WhatsApp), SnoBots |
| **Nipissing** | none | Showpass: 0 events | NUMCSS |
| **Algoma** | A15 | — | ALCOMS (co-runs ThunderHacks) |
| **Hearst, UOF, RMC** | none | — | no tech clubs found |

## Decisions for you

1. **Tier A:** add all of it? Recommended: A1–A3, A5, A7–A18; skip A4; your call on A6 (Meraki).
2. **Tier B:** OK to add the Guelph and York CampusGroups feeds with a club allow-list? That needs a small
   filter option on the `ical` source (e.g. `"only_organisers": [...]`). Add B3; B4 and B5 are optional.
3. **Tier C:** build the Carleton adapter (C1)? The single-club JSON adapters (C4–C6)? Accept UofT SOP (C3) with filtering?
