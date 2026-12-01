# Tech-word lists v2: review

*2026-11-28. Revises `word-lists-draft.md`. The lists themselves are in `data/feeds/word-lists.json` (moved from `docs/relevance/` on 2026-11-30, when they were wired into step 1 through `scripts/feeds/lib/terms.mjs`). The scripts behind every number are in `.agentTempWork/wl2/`: `lists.mjs` holds the lists, `engine2.mjs` is the matcher (no false-friends step), `sim.mjs` runs the simulation and `gen.mjs` writes the JSON.*

**The rule these lists feed (unchanged).** A title with a SURE term is kept. A title whose only tech terms are HINTs is kept, unless it also has a NON-TECH term, in which case it is dropped. A title with no tech term is not judged here. The longest matching phrase wins over the shorter terms inside it, across all three lists. There is no false-friends list.

| List | v2 terms | Previous draft | Change |
|---|---:|---:|---|
| SURE | 983 | 332 | 38 moved out to HINT; 8 moved in (4 from HINT, 4 from NON-TECH); 681 new: tools, communities, "\<domain\> tech" and "ai + X" phrases |
| HINT | 341 | 129 | 38 in from SURE; 5 moved out (4 to SURE, 1 to NON-TECH); 1 removed; 180 new: mostly names that double as everyday words |
| NON-TECH | 521 | 338 | 76 removed or narrowed (formats, industries, name collisions); 4 moved out to SURE (the kids' coding brands); 1 moved in from HINT; 262 new: hobby, audience, get-rich and course phrases |

47 terms changed list and 77 were removed (section 2).

**Evidence used.** All counts come from three sources. (1) The 18,523 titles in `data/raw/feed.json`. (2) A corpus of 32,977 titles that I extracted from the raw platform pages in `data/.cache/`: Luma, Eventbrite and Meetup listings plus calendar feeds. 22,526 of those titles are not in the feed, and they mix tech and non-tech events. This is where most of the non-tech counter-examples come from, because the feed holds only what the old gate kept. (3) The organiser names and descriptions in `registry.json`, the curated titles in `events.json`, and the dropped samples in `last-run.json`. Web sources were used for vocabulary only: Meetup's topic taxonomy (meetup.com/topics), the Stack Overflow 2025 survey technology list, 2026 AI-coding-tool roundups and accelerator lists.

---

## 1. Decision principles

**How the SURE test was applied.** The test asks whether a realistic non-tech title using the term plausibly occurs. I counted a title as plausible only when general event platforms or campus calendars really carry that kind of event. A non-tech sense that exists only in a dictionary did not count. I took the evidence from our corpus, from banned organisers, or from a concrete and recurring event type: the Florida Python Challenge, American Welding Society chapters, LL.M. info sessions, Habitat for Humanity build days. Where such a title is plausible, the term is a HINT even if every feed title that uses it is tech. Frequency in our data does not overrule the test. This is the change with the biggest effect, because it turns several of the most common tech words into hints: `python`, `aws`, `coding`, `programming`, `developer(s)`, `llm`, `api`. In each case the phrases that pin the tech meaning are SURE (`python developers`, `aws summit`, `vibe coding`, `programming languages`, `software developer`, `large language models`, `rest api`). A hint still keeps a title. The only cost is that a hint-only title with a NON-TECH word is now dropped. "Python for Kids" is the typical case.

**NEW — a minimum bar for HINT.** A hint must commonly appear in tech titles. Some tech names mostly appear in our corpus with their everyday meaning, and these are left off every list:
- `bash`: most of its 31 hint-only uses are parties ("End of Year Bash", "The Big Boo Bash").
- `chef`, `unity`, `apple`, `spark`, `helm`, `containers`, `neon`, `discord`, `arm`: mostly everyday uses.
- `satellite`: in our titles it is mostly "satellite site".
- `zoom` and `silicon`: these name the venue or the place, not the subject.
- YouTube, Instagram, TikTok, LinkedIn, Facebook, Canva, Airbnb: social-media marketing and consumer classes.

Without this bar, a hint would keep "End-of-Year Swagsgiving Bash" and "Make Kimchi with a Michelin Chef".

**Event formats.** A format that only tech runs is SURE: hackathon, hack night, CTF, code retreat, code review, bug bash, Papers We Love. A format that tech uses but does not own is a HINT: demo day, pitch night, coworking, build night, lightning talks, unconference. Formats that tech borrowed and other fields now use are HINTs too: `game jam` (board-game jams are in our corpus), `build-a-thon`, `build day` (Habitat build days), `designathon`, `ideathon`. Meeting formats are never NON-TECH.

**Disciplines and practices.** A multi-word discipline name is SURE: software engineering, computer science, machine learning, data engineering, platform engineering, quantum computing. A single word that names a field but also has everyday uses is a HINT: `data`, `cloud`, `hardware`, `infrastructure`, `automation`, `quantum`, `security`. `security` is new as a hint. In our titles it is mostly cyber, and `social security`, `financial security` and `security guard` are NON-TECH.

**Technical roles.** A role phrase that exists only in tech is SURE: software engineer, data scientist, devrel, CTO, CISO, sysadmin, founding engineer, IT professionals. Bare `developer(s)`, `dev`, `engineer(s)`, `coders`, `hacker(s)`, `builders`, `makers` and `technologist` are HINTs under condition A. Each appears inside common non-tech phrases: real-estate developers, biz dev, civil engineers, medical coders, travel hackers, home builders, radiologic technologists. Product management is a HINT because the role exists outside software, for example in insurance and consumer goods.

**Languages, frameworks and tools.** A coined name is SURE: `typescript`, `kubernetes`, `pytorch`, `postgres`, `terraform`. A name that is also an everyday word, a person's name, an animal, a place or another field's acronym is a HINT, with the pinning phrases SURE. Examples:
- `python` (snake, Monty Python), `java`, `ruby`, `rust`, `swift`, `react`, `rails`, `django`, `kafka`, `flutter`, `elixir`, `c#`.
- `aws`: the American Welding Society. Two of our banned organisers are AWS welding sections.
- `gcp` (Good Clinical Practice), `api` (Asian and Pacific Islander), `dbt` (a therapy), `pcb` (a pollutant).

**AI and ML.** `ai` stays a HINT, as you decided, and so do its synonyms (`artificial intelligence`, `a.i.`, `ia`). A model, product or framework with a coined name is SURE: OpenAI, Anthropic, DeepSeek, LangChain, Claude Code, vLLM, Grok, Midjourney. Consumer assistants and products named with everyday words or first names are HINTs: ChatGPT, Claude, Gemini, Copilot, Cursor, Lovable, Devin, Manus, Perplexity, Llama, Codex. "ai + X" phrases are SURE when X narrows the phrase to building AI: `ai agents`, `ai engineering`, `ai startup(s)`, `ai founders`, `ai safety`, `ai infrastructure`, `ai research`, `ai builders`, `ai-native`. They stay HINTs when X is policy, ethics, governance or business use (`ai ethics`, `ai governance`, `responsible ai`). `llm` is a HINT because LL.M. is a law degree, while `llms` and `large language models` are SURE. `inference`, `neural`, `deep learning`, `rag`, `fine-tuning` and `model training` are also HINTs: each has a plausible non-tech use in philosophy talks, neuroscience seminars, teacher development, quilting or fashion modelling.

**Tech companies.** A company with a coined name is SURE: Nvidia, Databricks, Twilio, Supabase, Okta, CrowdStrike. A company whose name is an everyday word, a first name or a consumer brand is a HINT: Google, Microsoft, Amazon, Meta, Oracle, Stripe, Notion, Modal, Sequoia, Tesla, Uber. A company name that is also a venue name is a HINT for that reason alone. `salesforce` moved from SURE to HINT because of Salesforce Tower, Salesforce Park and the transit centre; `oracle` is a HINT partly because of Oracle Park. Phrases such as `salesforce admins` and `amazon web services` stay SURE.

**Startup ecosystem — NEW combination principle.** Founder, startup, investor and funding vocabulary is a HINT on its own, because consumer-goods founders, local businesses and real-estate investors use it too. Examples: `founders`, `startup`, `vc`, `angel investors`, `pre-seed`, `series a`, `demo day`, `pitch night`, `accelerator`, `incubator`, `startup weekend`. It becomes SURE only in a phrase that adds the tech meaning: `ai startup`, `ai founders`, `tech founders`, `tech startup(s)`, `technical founders`, `hardware startups`. Accelerators and investors with coined names are SURE: Y Combinator, Techstars, a16z, Kleiner Perkins, MassChallenge. Their abbreviations or everyday names are HINTs: `yc` is also a yacht-club abbreviation, and `antler`, `sequoia` and `lightspeed` are everyday words.

**Communities, user groups and conference brands.** These are SURE: GDG, DevFest, PyCon, KubeCon, BSides, OWASP, WordCamp, the AI Collective, AI Tinkerers, NeurIPS, ISACA, IEEE. There are two newer applications of this principle:
- **NEW:** "\<people\> in tech" phrases are SURE because they say the people work in tech: `women in tech`, `moms in tech`, `black in tech`, `christians in tech`, `veterans in tech`. This is why a title with `moms in tech` stays in, while a bare audience word such as `kids` can drop it.
- Coding-education brands for children (`girls who code`, `black boys code`, `black kids code`, `code ninjas`) moved from NON-TECH to SURE. They name a technical community, and under your rule a SURE term keeps the event even when the audience is young.

**Security, hardware, data, design, crypto, XR, games, space and health.** The same split applies in each field: the discipline names and coined product names are SURE, and the everyday or consumer words are HINTs.

| Field | SURE | HINT |
|---|---|---|
| Security | cybersecurity, appsec, pentesting, threat modelling | `cyber`, `capture the flag` (the outdoor game), `hacker` |
| Hardware | robotics, firmware, FPGA, Arduino | `robot`, `electronics`, `drone`; maker tools (`3d printing`, `cnc`, `laser cutter`), because makerspace classes are mostly craft |
| Design | UX, UI design, interaction design, design systems | `product design`, `design thinking`, `service design` |
| Crypto | building words: web3, Ethereum, smart contracts, zero knowledge | asset words: `bitcoin`, `crypto`, `defi`, `nft`, which templated investing courses use |
| Games | building games: `game dev`, `game engine`, `unreal engine`, `video game developers` | `game development`, `game jam` (board games too) |
| Space and life sciences | `space tech`, `healthtech`, `digital health`, `neurotech`, `bioinformatics` | `aerospace`, `biotech`, `medtech` (adjacent fields) |

Playing games (video games, esports) is not on any list.

**NEW — "\<domain\> tech" phrases.** These are SURE when "tech" can only mean technology: `sports tech`, `wellness tech`, `real estate tech`, `legal tech`, `hr tech`, `defense tech`, `climate tech`, `age tech`. When "tech" means a technician, the phrase is NON-TECH: `nail tech`, `vet tech`, `pharmacy tech`, `surgical tech`, `hvac tech`. These trades almost never appear in titles about applying technology to them (none in our data). Where both readings are plausible, the phrase is a HINT: `beauty tech` (MYAVANA's "Certified Beauty Tech" is a technician).

**NON-TECH subjects — NEW refinement: content-bearing formats.** A NON-TECH subject is an activity whose content cannot be tech: sport and exercise, outdoor activities, non-digital games, crafts, worship, wellness practices, tastings, dancing, music performance. Other formats carry whatever subject the title gives them, so they are not NON-TECH: talks, panels, film screenings, movie nights, book clubs, open mics, comedy shows, trivia, parties, happy hours, potlucks, pub crawls. Paid courses are formats too (`certification`, `certified`, `1-day`, `training course`). Their non-tech subjects are listed instead: `pmp`, `cbap`, `six sigma`, `phlebotomy`, `forklift`, `medical coding`. This is why `open mic`, `comedy`, `movie night`, `film screening`, `book club`, `day party` and the course-format words left the NON-TECH list. Each of them dropped genuinely tech titles: "Open Mic Night: AI + Data on AWS", "Tech Comedy Night", "Movie Night: The AI Doc", "Bitcoin Book Club", "Stripe Day Party @ re:Invent" and "AWS Certification Study Group"-type titles.

**NON-TECH and industries.** An industry that commonly pairs with tech in "tech for X" titles is never NON-TECH by its bare name: real estate, wellness, beauty, fitness, dating, mortgage, cannabis, healthcare, law, music, film. Only the parts of it that are a non-tech activity are listed: `real estate investing`, `rental property`, `wellness retreat`, `spa day`, `makeup class`, `speed dates`.

**NON-TECH audiences.** An audience is NON-TECH when it is defined by life stage or personal circumstance: children, teens, parents as parents, older adults and singles. Consumers getting help with their own devices also count: `computer basics`, `tech help`, `digital literacy`. Professions are not listed; see Undecided 1. As the spec decided, tech-crowd socials whose activity is non-tech are dropped when they reach these rules, for example founder poker, founders basketball and run clubs. They are kept whenever a known tech organiser posts them.

**Get-rich schemes, MLM and religion.** Property investing, trading for income, MLM, passive-income and "on autopilot" schemes are NON-TECH subjects. Religion and esoteric practices are NON-TECH subjects. `church` and `faith` were narrowed because of place names (Falls Church, Church St.) and idioms ("leap of faith").

**Where the criteria disagree with the spec's examples.** The spec proposed making `build day`, `hacker` and `tech talk` SURE. All three fail the test:
- `build day`: Habitat for Humanity build days.
- `hacker`: Hacker-Pschorr beer dinners, golf slang, and the travel hackers in our corpus.
- `tech talk`: library and trade-show "Tech Talk" classes, such as "Senior Planet Tech Talk" and "Tech Talk, Building Digital Skills".

All the titles the spec cited are still kept, because the NON-TECH words that dropped them have changed:

| Spec title | Now | Why |
|---|---|---|
| "Claude Build Day \| Mental Health & Wellness" | kept on hints | `wellness` is an industry, not NON-TECH |
| "Wellness Tech Startup" | kept | `wellness tech` and `tech startup` are SURE |
| "Run Club - Chicago Sports Tech" | kept | `sports tech` is SURE |
| "Hacker's Movie Night" | kept on a hint | `movie night` is a content-bearing format |

**Organiser names and descriptions.** I ran the lists over the 2,450 registry organisers (name and description). Of the organisers tagged as tech:
- SURE: 549
- HINT only: 679
- no tech term: 245
- would drop: 10

All 10 drops are intended: the Founders Running Club calendars, "New York Tech Karaoke", "NYC Tech Toastmasters", two Christian tech groups, "Kids Next Code" and a resort wellness calendar. The banned AWS welding sections are caught by the new NON-TECH phrase `aws section`.

---

## 2. What changed from the previous draft

### Moved between lists (47)

| Term | Was | Now | Reason |
|---|---|---|---|
| `build-a-thon` | SURE | HINT | Habitat-style build-a-thons |
| `game jam` | SURE | HINT | board and tabletop game jams ("Tabletop and Board Game Jam" is in our feed); `global game jam` is SURE |
| `colm` | SURE | HINT | a first name (author events) |
| `developer` | SURE | HINT | condition A: real-estate, business and board-game developers; `software developer`, `developer conference`… are SURE |
| `developers` | SURE | HINT | as `developer` |
| `dev` | SURE | HINT | condition A: "biz dev"; `web dev`, `devs`, `devday` are SURE |
| `coders` | SURE | HINT | condition A: medical coders |
| `game developer` | SURE | HINT | condition A: "Board Game Developer Night" (in our data) |
| `game developers` | SURE | HINT | as `game developer`; `video game developers` is SURE |
| `game development` | SURE | HINT | as `game developer` |
| `product manager` | SURE | HINT | a role that exists outside software (insurance, consumer goods) |
| `product managers` | SURE | HINT | as `product manager` |
| `product management` | SURE | HINT | as `product manager` |
| `product meetup` | SURE | HINT | a format; "product" is broad |
| `coding` | SURE | HINT | condition A: medical coding; `vibe coding`, `learn to code`, `coding bootcamp`… are SURE |
| `programming` | SURE | HINT | condition A: youth/public/campus "programming", programming boards; `programming languages`, `pair programming`… are SURE |
| `front-end` | SURE | HINT | front-end loaders (equipment classes); `frontend` stays SURE |
| `deep learning` | SURE | HINT | also an education framework (New Pedagogies for Deep Learning) |
| `neural` | SURE | HINT | neuroscience seminars ("neural circuits"); `neural networks` is SURE |
| `llm` | SURE | HINT | the LL.M. law degree; `llms`, `large language models` are SURE |
| `inference` | SURE | HINT | philosophy and statistics; `llm inference`, `ai inference` are SURE |
| `model training` | SURE | HINT | fashion-model training |
| `fine-tuning` | SURE | HINT | everyday ("fine-tuning your pitch") |
| `rag` | SURE | HINT | rag quilts and rugs; `retrieval augmented generation`, `graphrag` are SURE |
| `codex` | SURE | HINT | manuscripts; the CODEX book-arts fair; `openai codex`, `codex cli` are SURE |
| `capture the flag` | SURE | HINT | the outdoor game; `ctf` stays SURE |
| `acm` | SURE | HINT | the Academy of Country Music (awards watch parties) |
| `python` | SURE | HINT | the snake (Florida Python Challenge, ball pythons) and Monty Python; `pycon`, `python developers`… are SURE |
| `c#` | SURE | HINT | the musical key in concert titles |
| `haskell` | SURE | HINT | Haskell, NJ (a demo event in our corpus) and a surname |
| `aws` | SURE | HINT | the American Welding Society: two of our banned organisers are AWS welding sections; `aws summit`, `aws user group`, `amazon web services`… are SURE |
| `azure` | SURE | HINT | a colour and venue name; `microsoft azure`, `azure ai` are SURE |
| `gcp` | SURE | HINT | Good Clinical Practice training |
| `api` | SURE | HINT | Asian and Pacific Islander heritage events; `apis`, `rest api` are SURE |
| `gerrit` | SURE | HINT | a first name |
| `pcb` | SURE | HINT | polychlorinated biphenyls (environmental hearings); `pcb design` is SURE |
| `product design` | SURE | HINT | industrial and furniture product design |
| `yc` | SURE | HINT | yacht-club abbreviation (e.g. "Corinthian YC"); `y combinator` is SURE |
| `digital literacy` | HINT | NONTECH | names a novice audience (library computer classes), so it says the event is not for tech people |
| `it professionals` | HINT | SURE | the phrase is unambiguous; "IT" can only be matched inside such phrases |
| `it leaders` | HINT | SURE | as `it professionals` |
| `it security` | HINT | SURE | as `it professionals` |
| `defense tech` | HINT | SURE | a "<domain> tech" sector phrase; "tech" cannot mean technician here |
| `code ninjas` | NONTECH | SURE | names a coding-education brand: unambiguously tech |
| `black boys code` | NONTECH | SURE | as `code ninjas` |
| `black kids code` | NONTECH | SURE | as `code ninjas` |
| `girls who code` | NONTECH | SURE | as `code ninjas` |

### Removed (77)

None of these is on any v2 list. Where a narrower phrase replaced a removed term, the reason names it.

| Term | Was | Reason |
|---|---|---|
| `satellite` | HINT | HINT bar: 5 of its 7 feed titles are "satellite site" (a brain-ageing conference) or an art show; `satellites` stays |
| `church` | NONTECH | place names: Falls Church VA, Church St.; replaced by `churches`, `church service`, `church planting`, `baptist` |
| `faith` | NONTECH | idioms ("leap of faith", "good faith"); replaced by `faith-based`, `faith driven` |
| `book club` | NONTECH | a format whose content can be tech ("Bitcoin Book Club", "Service Design Book Club"); `romantasy` stays |
| `paint & sip` | NONTECH | could never match (the matcher drops "&"); now `paint sip`, `sip paint` |
| `jewelry` | NONTECH | an industry word (NYC Jewelry Week tech talks); narrowed to `jewelry making`, `jewelry workshop`, `jewelry class` |
| `lettering` | NONTECH | narrowed to `hand lettering` |
| `floral` | NONTECH | narrowed to `floral design`, `floral arranging`, `floral arrangement`, `floral workshop` |
| `craft night` | NONTECH | dropped "Indie App Craft Night: Build, Learn, and Share" |
| `art show` | NONTECH | content-bearing format (AI art shows); art pairs with tech |
| `art exhibition` | NONTECH | content-bearing format (AI art exhibitions) |
| `artist talk` | NONTECH | content-bearing format |
| `lego` | NONTECH | FIRST LEGO League robotics; LEGO Serious Play workshops; toy hobby is ambiguous |
| `scavenger hunt` | NONTECH | a format ("AI scavenger hunt") |
| `meditation retreat` | NONTECH | redundant: `meditation` covers it |
| `fitness` | NONTECH | an industry that pairs with tech (fitness tech, fitness apps) |
| `speed dating` | NONTECH | used for founder-investor matching ("Investor Speed Dating", 3 feed titles); singles events are caught by `singles`, `speed dates`, `slow dating` |
| `dating` | NONTECH | an industry that pairs with tech (dating apps; "AI Dating Hackathon") |
| `matchmaking` | NONTECH | a startup format (founder and investor matchmaking) |
| `speed friending` | NONTECH | a meeting format |
| `open mic` | NONTECH | a format used for tech talks and pitches (4 of 6 hint titles are tech) — see Undecided |
| `dj set` | NONTECH | an accessory to a mixer, not its subject |
| `comedy` | NONTECH | a performance whose content can be tech ("Tech Comedy Night") — see Undecided |
| `comedy show` | NONTECH | as `comedy` |
| `stand-up comedy` | NONTECH | as `comedy` |
| `standup comedy` | NONTECH | as `comedy` |
| `film screening` | NONTECH | content-bearing format ("AI Film Screening Premiere") |
| `movie night` | NONTECH | content-bearing format ("Movie Night: The AI Doc") |
| `movie screening` | NONTECH | content-bearing format |
| `film premiere` | NONTECH | content-bearing format |
| `premiere night` | NONTECH | content-bearing format ("built on KERNEL: premiere night") |
| `premiere` | NONTECH | content-bearing format; also Adobe Premiere Pro |
| `live music` | NONTECH | an accessory to a mixer ("Tech Talk, Networking & Live Music") |
| `bar crawl` | NONTECH | a meeting format (drinks) |
| `pub crawl` | NONTECH | a meeting format (drinks) |
| `brunch party` | NONTECH | a meeting format |
| `day party` | NONTECH | a meeting format ("Stripe Day Party @ re:Invent") |
| `cookie swap` | NONTECH | an accessory to a mixer |
| `cookie exchange` | NONTECH | an accessory ("Annual Cookie Exchange and Tech Mixer") |
| `food truck` | NONTECH | a venue or accessory |
| `school's out` | NONTECH | could never match (the matcher splits the apostrophe); camp phrases cover it |
| `grades` | NONTECH | too broad; narrowed to `grades 3`…`grades 6` |
| `ages` | NONTECH | too broad ("through the ages"); narrowed to `ages 5`…`ages 12` |
| `boys code` | NONTECH | now inside the SURE `black boys code` |
| `moms` | NONTECH | does not mean non-tech ("Moms Who AI" is a community of working mothers learning AI); `mommy and me`, `parenting` stay |
| `senior technology` | NONTECH | would hit "Senior Technology Leaders"; `for seniors`, `seniors`, `senior class` stay |
| `pickleball tryouts` | NONTECH | redundant: `pickleball` and `tryouts` |
| `real estate` | NONTECH | an industry that pairs with tech (proptech, "AI in Real Estate"); investing phrases stay |
| `realtor` | NONTECH | a profession: domain, not audience — see Undecided |
| `realtors` | NONTECH | as `realtor` |
| `realty` | NONTECH | as `realtor` |
| `mortgage` | NONTECH | an industry that pairs with tech ("How Sign'D AI Is Transforming Mortgage Execution") |
| `traders` | NONTECH | also algorithmic traders; `day trading`, `options trading`, `stock trading`, `forex` stay |
| `on autopilot` | NONTECH | dropped "AI on Autopilot: A Hands-On Automation Course"; narrowed to `store on autopilot`, `business on autopilot`, `income on autopilot` |
| `cannabis` | NONTECH | an industry |
| `1 day` | NONTECH | a course format, not a subject |
| `1-day` | NONTECH | a course format |
| `2 day` | NONTECH | a course format |
| `2-day` | NONTECH | a course format |
| `3 day` | NONTECH | a course format |
| `3-day` | NONTECH | a course format |
| `skills training` | NONTECH | a course format |
| `training course` | NONTECH | a course format |
| `certification training` | NONTECH | a course format |
| `certification` | NONTECH | a course format ("AWS Certification Study Group" would drop); the non-tech subjects (`pmp`, `cbap`, `six sigma`…) stay |
| `certifications` | NONTECH | as `certification` |
| `certified` | NONTECH | as `certification` |
| `certificate` | NONTECH | as `certification` |
| `negotiation` | NONTECH | dropped an academic AI talk; narrowed to `negotiation skills` |
| `course in` | NONTECH | a course format |
| `wellness` | NONTECH | an industry ("Wellness Tech Startup"); narrowed to `wellness retreat`, `wellness day`, `day of wellness`, `wellness fair` |
| `healing` | NONTECH | also "self-healing systems"; narrowed to `sound healing`, `energy healing`, `healing circle`, `crystal healing` |
| `menopause` | NONTECH | femtech domain |
| `nutrition` | NONTECH | a domain |
| `beauty` | NONTECH | an industry (beauty tech) |
| `cleanup` | NONTECH | also the verb ("How AI Can Clean Up the Scientific Record"); narrowed to `beach cleanup`, `park cleanup`, … |
| `volunteering` | NONTECH | balanced: tech volunteering exists; inclusive by default |

`cfo` stays off every list; the draft had already removed it from STRONG.

### Added, by category

| List | Category | New terms |
|---|---|---:|
| SURE | event formats only tech runs | 22 |
| SURE | conference and community brands | 112 |
| SURE | technical roles | 59 |
| SURE | disciplines and practices | 69 |
| SURE | languages | 14 |
| SURE | frameworks and libraries | 33 |
| SURE | platforms, infrastructure and tooling | 78 |
| SURE | data and databases | 41 |
| SURE | ai and ml: concepts and practice | 59 |
| SURE | ai and ml: models, products and agent frameworks | 42 |
| SURE | tech companies and investors | 37 |
| SURE | security | 18 |
| SURE | hardware, embedded and robotics | 25 |
| SURE | design and product (software) | 5 |
| SURE | crypto and web3 (building) | 18 |
| SURE | xr and spatial | 5 |
| SURE | tech sectors (<domain> tech) | 44 |
| HINT | ai, bare and consumer-facing | 24 |
| HINT | everyday-word languages, frameworks and tools | 34 |
| HINT | loose tech words | 20 |
| HINT | crowds and roles not necessarily tech | 6 |
| HINT | startup and investor vocabulary | 15 |
| HINT | event formats common in tech | 11 |
| HINT | companies whose name is an everyday word or a consumer brand | 43 |
| HINT | crypto as an asset | 8 |
| HINT | adjacent fields | 13 |
| HINT | maker tools | 6 |
| NONTECH | religion and spirituality | 14 |
| NONTECH | esoteric and self-help | 31 |
| NONTECH | wellness and body practices | 15 |
| NONTECH | fitness, sport and outdoors | 18 |
| NONTECH | arts, crafts and hobbies | 32 |
| NONTECH | music, performance and nightlife | 16 |
| NONTECH | games (non-digital) | 5 |
| NONTECH | food and drink as the subject | 8 |
| NONTECH | dating and singles | 7 |
| NONTECH | children, teens and parenting (audience) | 31 |
| NONTECH | older adults and consumer tech help (audience) | 10 |
| NONTECH | weddings and life events | 5 |
| NONTECH | real estate investing, get-rich schemes and MLM | 17 |
| NONTECH | non-tech professional courses | 27 |
| NONTECH | campus admissions | 2 |
| NONTECH | pets and animals | 10 |
| NONTECH | civic and household | 11 |
| NONTECH | language and culture | 2 |
| NONTECH | art world | 1 |

---

## 3. How the false-friends list was absorbed

Under condition A, every word that a former false friend protected is now a HINT, or was already one. Under condition B, a phrase goes on NON-TECH only when seeing it means the event is not tech. A harmless phrase gets no entry, so its leftover hint keeps the title. The "Now" column shows what a typical title does under v2.

| # | Former false friend | Where it went | Now |
|---:|---|---|---|
| 1 | business / real estate / property / land / personal / self / leadership / community / economic + developer(s), development | Nothing. Business development is harmless (often startup people). The real-estate forms are a profession; see Undecided 1. "development" alone is not a term. | "FREE Monthly Northstar Business Developers Meeting" is kept on the hint `developers` |
| 2 | inner engineering | NON-TECH `inner engineering` (a meditation course) | "Inner Engineering Cincinnati": no tech term left |
| 3 | RE / housing / residential / commercial / small / multifamily developers | Nothing (profession; Undecided 1) | "Miami RE/Developers Dinner" and "Small Developers of Sacramento" are kept on `developers` |
| 4 | board / tabletop / card game developers, designers | No new entry: `board game` was already NON-TECH, and `card game(s)` was added | "Board Game Developer Night" is dropped (`game developer` + `board game`) |
| 5 | biz dev | Nothing (harmless) | "Biz Dev Happy Hour" is kept on `dev` |
| 6 | real estate / insurance / travel / free / secret / change / talent / leasing / booking / sports / literary / listing / buyer's agents | Nothing. The human agents are professions (Undecided 1); secret, free and change agents are harmless. | "Secret Agent(ic) Unicorns: AWS GameDay" is kept |
| 7 | decision / policy / film / … / money / deal / change makers | NON-TECH `cheese makers`, `wine makers`, `candle makers` (making things that are not tech). The rest are harmless. | "AI Symposium for Nonprofit Decision Makers" is kept |
| 8 | home / wealth / confidence / relationship / body / muscle builders | NON-TECH `wealth builders` (get-rich), `body builders`, `muscle builders` (fitness). Home builders are a profession; confidence and relationship builders are harmless. | "BNI Wealth Builders Happy Hour": no tech term left |
| 9 | founders' day, founders brewing | NON-TECH `founders day` (an anniversary). Founders Brewing is a harmless venue. | "Founders Day Gala": no tech term left |
| 10 | nail / vet / pharmacy / surgical / lab / hvac / auto / dental / ultrasound / radiology / beauty tech(s) | NON-TECH `nail tech(s)`, `vet tech(s)`, `pharmacy tech(s)`, `surgical tech`, `dental tech`, `hvac tech`, `ultrasound tech`, `radiology tech` (technician trades). `beauty tech` is a HINT (ambiguous). Lab tech and auto tech: nothing. | "Nail Tech Social Hour": no tech term left |
| 11 | Georgia / Virginia / Texas / … Tech (universities) | Nothing: a university of technology is harmless | "Georgia Tech ME 2110 Design Competition" is kept; "Georgia Tech Pickleball Tryouts" is dropped by `pickleball` |
| 12 | dress / zip / building / tax / promo / … codes, code of conduct, Da Vinci Code, code switching | NON-TECH `building code(s)`, `fire code`, `health code` (regulation is the subject). The rest are harmless. | "dress code" and "promo code" leave the `code` hint |
| 13 | medical coding, billing and coding, colour coding | NON-TECH `medical coding`, `medical billing`. Colour coding: nothing. | "Medical Billing and Coding Info Session" is dropped |
| 14 | youth / summer / public / … programming; programming board / committee / interest | NON-TECH `youth programming`, `family programming`, `programming board`, `programming interest meeting`, `neuro-linguistic programming`. The rest are harmless. | "St. Olaf @ TCO Stadium: A Programming Board Trip": no tech term left |
| 15 | Monty / ball python(s) | NON-TECH `monty python`, `ball python(s)` | both leave the event with no tech term |
| 16 | Taylor / chimney swift(s) | NON-TECH `taylor swift`, `chimney swift(s)` | "Chimney Swift Watch": no tech term left |
| 17 | ruby tuesday / slippers / anniversary / jubilee | Nothing (harmless) | "Ruby Tuesday Fundraiser" is kept on `ruby` |
| 18 | life / health / bio / travel / money / kitchen / home hacks; holiday hacks | NON-TECH `life hack(s)`, `health hacks`, `kitchen hacks`, `home hacks`, `money hacks`, `travel hacking`, `travel hackers`. Bio and holiday hacks: nothing. | "Formulas and Life Hacks for the Everyday Admin": no tech term left |
| 19 | Cyber Monday | Nothing (harmless; e-commerce sits next to tech) | "Black Friday Cyber Monday - Wrap Party" is kept on `cyber` |
| 20 | cloud 9 / cloud nine | Nothing (harmless) | "Full Moon Hike to Cloud 9 Ruins" is dropped by `hike` |
| 21 | satellite location / site / campus / office / event / clinic | Nothing needed: `satellite` itself left the lists (HINT bar) | "Carterville satellite site - Brain Aging Conference": no tech term |
| 22 | hardware store | NON-TECH `hardware store` | no tech term left |
| 23 | Ai Weiwei | NON-TECH `ai weiwei` | no tech term left |
| 24 | ", IA" (Iowa) | Nothing (harmless) | "Des Moines, IA Holiday Market" is kept on `ia`; see Known limits |
| 25 | rails to trails | NON-TECH `rails to trails` | no tech term left |

---

## 4. Undecided

**1. Should a non-tech profession named as the audience make a title NON-TECH?** Examples are "AI for Realtors", "AI for Real Estate Developers & Builders", "Real Estate Agents Networking Mixer", "AI Prompt Lab for Small Business Owners" and "Claude Teachers Workshop". The criteria pull both ways. The NON-TECH definition covers "an audience that is not people working in or building tech", which argues for listing them. But it also says an industry that pairs with tech is not NON-TECH, and "AI for realtors" applies tech to the property industry. Hint-only titles that would be affected, across the feed and the corpus: `realtor(s)` 9, `real estate agent` 2, `real estate developers` 1, `small business owners` 7, `educators` 3, `physicians` 3, `doctors` 2, `lawyers` 2.
- **For listing them:** you would meet realtors and teachers at these events, not tech people. The phrases also replace the old false friends cleanly: "Miami RE/Developers Dinner" and "Real Estate Agents Networking Mixer" would no longer be kept on a stray hint.
- **Against:** "Physician-Engineer: Building AI That Doctors Actually Use" and "Startup Physicians Meetup" are tech events. The list of professions is open-ended, and the tie-break says to choose nothing.

I left them off. The only exception is technician trades named "X tech" (section 1), because there "tech" never means technology.

**2. Should open mics and comedy shows be NON-TECH?** You named "Open Mic: Demo Night" as a title to drop.
- **For:** an open mic is usually music or poetry, and a comedy show is entertainment.
- **Against:** 5 of the 6 hint-only open-mic titles we hold are talks, pitches or demos: "Open Mic Night: AI + Data on AWS", "Ruby Open Mic", "UGLY TALK: Founders Open Mic", "Open Mic: Demo Night with Deepgram", "Listen Open Mic: AI and the Future of Research". Most of the 9 comedy titles are tech-community nights ("Tech Comedy Night", "Artificially Unintelligent: NYC Tech Comedy Show", "AI Startup Comedy Night").

By the content-bearing-format principle I left both off. So "Open Mic: Demo Night with Deepgram" is now kept on the hint `demo night`. If you want it dropped, add `open mic` back; it will also drop the other four. The same question applies more weakly to `movie night` and `film screening`.

**3. `youth`.** It drops 12 feed events. Most are children's programmes, such as "Youth Tech Lab: Build. Create. Compete." and "Youth Engineering Solutions … PreK–8". But in Canadian usage "youth" often means ages 15–29. "Get job-ready with NPower Canada and TalentED's AI Bootcamp for Youth" is tech career training for young adults, and it is dropped.
- **Keep:** it catches the children's programmes, and young adults are usually written as "young professionals".
- **Narrow:** use phrases such as `youth program`, `kids and youth` and `youth ages`.

I kept it.

---

## 5. Simulation

The v2 lists (no false-friends step) applied to every title in `feed.json` (titles only). "Decided" means `feed_relevance` is neither `registered tech organiser` nor `tech-only source`: these are the 7,479 events the word rules actually decide. The previous draft's verdicts come from its own matcher, *with* its false-friends step.

| Verdict | All events: new | All events: previous draft | Decided events: new | Decided events: previous draft |
|---|---:|---:|---:|---:|
| sure-keep | 4756 (25.7%) | 4072 | 1795 (24.0%) | 1443 |
| hint-keep | 9008 (48.6%) | 9014 | 4535 (60.6%) | 4665 |
| drop | 269 (1.5%) | 476 | 115 (1.5%) | 228 |
| out | 4490 (24.2%) | 4961 | 1034 (13.8%) | 1143 |
| **total** | 18523 | 18523 | 7479 | 7479 |

| Verdict | Distinct titles, all | Distinct titles, decided |
|---|---:|---:|
| sure-keep | 4067 | 1579 |
| hint-keep | 7450 | 3791 |
| drop | 217 | 97 |
| out | 3931 | 859 |

In the decided events, `ai` 1449, `tech` 526, `startup` 342, `founders` 325, `entrepreneurs` 298, `startups` 173, `founder` 168, `investors` 168, `engineering` 133, `tech networking` 120, `technology` 102, `entrepreneur` 101, `investor` 93, `coworking` 83, `biotech` 70, `demo day` 66, `data` 57, `agent` 55, `builders` 51, `pitch night` 50, `vc` 50, `code` 49, `agents` 42, `bitcoin` 41, `cyber` 39 are the hints carrying most of the hint-only keeps. The NON-TECH terms that drop most (all events) are `hike` 18, `poker` 16, `basketball` 14, `youth` 12, `running club` 11, `run club` 10, `kids` 9, `cbap` 9, `catholic` 9, `seniors` 8, `craft time` 8, `pickleball` 7, `golf` 7, `campus tour` 6, `recycling` 4, `hiking` 4, `grades 5` 4, `mahjong` 4, `bingo` 4, `woodworking` 4.

### Changes against the previous draft

1535 distinct titles (1923 events, 802 of them decided) change verdict.

| Previous draft → new | Distinct titles |
|---|---:|
| hint-keep -> sure-keep | 566 |
| sure-keep -> hint-keep | 324 |
| out -> hint-keep | 272 |
| out -> sure-keep | 190 |
| drop -> hint-keep | 79 |
| drop -> sure-keep | 64 |
| drop -> out | 18 |
| sure-keep -> drop | 7 |
| out -> drop | 6 |
| hint-keep -> drop | 6 |
| hint-keep -> out | 3 |

The large moves explained:
- **hint-keep → sure-keep (566):** new SURE phrases such as `ai collective`, `tech startups`, `supabase` and `tech week`, which no longer depend on hints.
- **sure-keep → hint-keep (324):** words that became hints under condition A, such as `aws`, `coding`, `python`, `developers` and `dev`. These titles are still kept.
- **out → hint-keep or sure-keep (462):** new vocabulary.
- **drop → kept (143):** NON-TECH terms that were removed as formats or industries, and the kids'-coding brands that are now SURE.
- **kept → drop (13):** seven titles lost their SURE word under condition A, including "Coding Club for Teens", "Kinder Coders", "Game Development Trial Class (Grades 5–8)", "AI Dev Kids Day", "Tabletop and Board Game Jam" and "YC NYC Founder Poker Night". Six hint-only titles meet a new NON-TECH phrase: "Board Game Designers' Coworking Meetup", "Joy and Quantum Manifestation", "AI, SPAM and Medicare Fraud", "Energy Efficiency Life Hacks", "Algorithmic Sovereignty: Jazz as Source Code…".

### Seeded sample of 30 changed titles

Seed **20261128**, drawn with mulberry32 from the changed distinct titles sorted alphabetically (`sim.mjs`).

| # | Title | Previous | New | Terms found (new lists) |
|---:|---|---|---|---|
| 1 | Wearables Wednesday | out | hint-keep | hint: wearables |
| 2 | AWS Reach Back Event @ University of Calgary | sure-keep | hint-keep | hint: aws |
| 3 | Create 'n Chill: Vibecoding Co-Work | out | sure-keep | sure: vibecoding; hint: co-work |
| 4 | AI Meetup Peachtree Corners (w/ The AI Collective) | hint-keep | sure-keep | sure: ai collective; hint: ai |
| 5 | Tech Startup Networking Venice - Series A / Venture Capital Networking Event | hint-keep | sure-keep | sure: tech startup; hint: series a, venture capital |
| 6 | Grok Bot - Executive Dinner - ATX | out | sure-keep | sure: grok |
| 7 | Formation to Funding: Best Practices when Starting and Scaling a Spacetech Startup | hint-keep | sure-keep | sure: spacetech; hint: startup |
| 8 | Python/AI Lightning Talks | sure-keep | hint-keep | hint: python, ai, lightning talks |
| 9 | EnergyTech Symposium 2027: Energy Tech Conference & Expo, Calgary | hint-keep | sure-keep | sure: energytech, energy tech, tech conference |
| 10 | Black Gov Tech \| Winter & Holiday Gala : The Innovators Ball! | hint-keep | sure-keep | sure: gov tech |
| 11 | Klinikum+/ Intro to Digital Health (For Physicians) | out | sure-keep | sure: digital health |
| 12 | C.O.D.E. @ Pennovation Works — Innovation Hub Build Day | out | hint-keep | hint: build day |
| 13 | AI Wrote the Application. AI Read It. Who Decided? .: AWS Crystal City, VA :. | sure-keep | hint-keep | hint: ai, aws |
| 14 | AI for Sales: Build a Prospect Research Agent (No Coding) | sure-keep | hint-keep | hint: ai, agent, coding |
| 15 | AMA Speakers Session - AWS Cloud Club Event | sure-keep | hint-keep | hint: aws, cloud |
| 16 | OG CODE Coding! | sure-keep | hint-keep | hint: code, coding |
| 17 | Conférence /dev/mtl 2026 | sure-keep | hint-keep | hint: dev |
| 18 | CiNPA - Security SIG | out | hint-keep | hint: security |
| 19 | Learn to Code with TechElevate | hint-keep | sure-keep | sure: learn to code |
| 20 | In-Person Game Development Meetup | sure-keep | hint-keep | hint: game development |
| 21 | LA Tech Startups, Investors, Innovators Networking with Elevator Pitch | hint-keep | sure-keep | sure: tech startups; hint: investors |
| 22 | Vancouver dbt Meetup, Oct 2026 | out | hint-keep | hint: dbt |
| 23 | UXR Coffee & Coworking ☕ | hint-keep | sure-keep | sure: uxr; hint: coworking |
| 24 | Austin Networking & Pitch Event: Wellness, Health, Beauty, Fitness | out | hint-keep | hint: pitch event |
| 25 | Executive Connect at Tesla | out | hint-keep | hint: tesla |
| 26 | Black Kids Code(Girls) Calgary - Precision in Motion | drop | sure-keep | sure: black kids code |
| 27 | [VS Code Documentary (watch party) \| Columbus] #17 | hint-keep | sure-keep | sure: vs code |
| 28 | Self-Driving Demo Night w/ PostHog | hint-keep | sure-keep | sure: self-driving; hint: demo night |
| 29 | AI Wrote the Code. Should You Ship It? .: AWS Crystal City, VA :. | sure-keep | hint-keep | hint: ai, code, ship it, aws |
| 30 | Speedrun the Product Community: A Product Management Speed-Networking Event | sure-keep | hint-keep | hint: product management |

### Titles in the last run's `samples.dropped` that would now be kept (17 of 300)

| Title | New verdict | Terms | Last run's reason |
|---|---|---|---|
| Learn to Solder! | hint-keep | hint: solder | no tech signal |
| Product Marketing Holiday Mixer @Verkada 🥂 | hint-keep | hint: product marketing | no tech signal |
| Open Mic: Demo Night with Deepgram | hint-keep | hint: demo night | off-topic title: open mic |
| Computational Social Science SF Happy Hour | sure-keep | sure: computational social science | no tech signal |
| Grace Gong x HubSpot x Brex Dinner [Venture with Grace CEO Club] | sure-keep | sure: brex | no tech signal |
| Payment Geeks Mixer | hint-keep | hint: geeks | no tech signal |
| RL & Data Meetup #2 | hint-keep | hint: rl, data | no tech signal |
| Femtech & Digital Health Innovation - A Public Health Review of Femtech | sure-keep | sure: femtech, digital health | no tech signal |
| Social Innovation Launchpad: Pre-Accelerator Workshop | hint-keep | hint: accelerator | no tech signal |
| Marketing Mentorship at Salesforce Tower | hint-keep | hint: salesforce | no tech signal |
| Stream Processing Meetup | sure-keep | sure: stream processing | no tech signal |
| Low-Key Data Happy Hour - San Francisco | hint-keep | hint: data | no tech signal |
| SRM Co-working & Happy Hour at Reflective (AGU 2026) | hint-keep | hint: co-working | no tech signal |
| Environmental Data Resilience Gathering | hint-keep | hint: data | no tech signal |
| Extra Marshmallows: AgTech Alchemy's Musical Christmas Extravaganza | sure-keep | sure: agtech | no tech signal |
| Devin Community Meetup | hint-keep | hint: devin | no tech signal |
| Edge Cases by AGI, Inc. #005 with Shuo Yang @ UC Berkeley: FreeToken | hint-keep | hint: agi | no tech signal |

The other 283 have no tech term, or are still dropped.

### Genuinely tech titles the new lists drop

I read all 217 dropped distinct titles (Appendix A). I judge three of them genuinely tech for adults:
- **"Cogent x Rillet | Tech Talk & Candle Making"**: a vendor tech talk with a craft add-on, dropped by `candle making`.
- **"Wearable Technology: Sewing with Electronics"**: an e-textiles class, dropped by `sewing`.
- **"Get job-ready with NPower Canada and TalentED's AI Bootcamp for Youth"**: dropped by `youth` (Undecided 3).

Two other groups are dropped by design rather than by mistake:
- **Tech subjects with a child audience:** "Coding Club for Teens", "Kinder Coders: Unplugged Coding & Storytime", "Homeschool: Explore, Create, Code!", "3D Printing for Kids", "Game Development Trial Class (Grades 5–8)", "AI Dev Kids Day". The audience rule drops them because condition A made their tech word a hint. A SURE brand, such as Black Boys Code, still keeps its events.
- **Tech-crowd socials whose activity is non-tech** (the bulk of the drops): founder poker, founders basketball, hikes, run clubs, pickleball, Catholic Founders, Tech Toastmasters. The spec decided these drop when they come from unknown organisers.

---

## 6. Known limits

- **Glued names never match.** HackUMass, BSidesRDU, Grokathon and TechFest are single tokens. Only the glued forms that are listed match (`hackathon`, `devfest`, `cppcon`, `techweek`). A prefix or suffix rule (`…hacks`, `bsides…`, `…athon`, `…con`) would catch more; a word list cannot.
- **Hashtags keep their `#`.** `#sftechweek` matches only that literal hashtag. Stripping `#` in `words()` would be cleaner, but it would also affect `c#`.
- **Accented letters are deleted, not folded.** "cybersécurité" becomes "cybers curit", and "Rosé" becomes "ros" (one reason `ros` was dropped as a hint). Folding accents before matching would fix this and would let French terms (`cybersécurité`, `intelligence artificielle`) work properly.
- **Some punctuation becomes a space or disappears.** An apostrophe becomes a space ("Hacker's" → "hacker s"), and "&" disappears. So "Hackers & Founders" is listed as `hackers founders`, and "paint & sip" as `paint sip`. The draft's `paint & sip` and `school's out` could never match.
- **Case is lost.** "IT" and "it", "Go" and "go", "SAP" and "sap" look the same. "IT" is matched only inside phrases (`it professionals`).
- **Place, venue and personal names.** Santa Clara (so no `santa`), Falls Church, Salesforce Tower, Oracle Park, Haskell NJ, ", IA" (Iowa) and first names (Claude, Devin, Christian) collide with list words. These are handled by placing such words in HINT, or by leaving them out. A word list cannot recognise a place.
- **Non-English titles.** Only `ia` and `intelligence artificielle` are covered.
- **Partly overlapping phrases.** Phrases that overlap without one containing the other both count ("Moms in Tech Meetup" finds both `moms in tech` and `tech meetup`). Longest-match only removes a phrase that sits inside another.
- **No negation or context.** "No VCs allowed" still finds `vcs`. The title alone cannot tell an "AI for Realtors" seminar from a proptech meetup.

---

## Appendix A — every title the new lists drop

Distinct titles in `feed.json` with hint terms and a NON-TECH term. "Events (decided)" gives total events, with the decided ones in brackets.

| Title | Events (decided) | Terms |
|---|---:|---|
| 🎳 Bowling Night for AI Enthusiasts \| Toronto Founders Club | 1 (1) | hint: ai, founders; non-tech: bowling |
| 3D Printing 101 Ages 8-21 | 1 (1) | hint: 3d printing; non-tech: ages 8 |
| 3d Printing for Kids | 1 (1) | hint: 3d printing; non-tech: kids |
| 5K RUN WITH INNGEST x FOUNDERS RUNNING CLUB | 1 (0) | hint: founders; non-tech: 5k run, running club |
| 8x Founder Poker Night | 2 (0) | hint: founder; non-tech: poker |
| AI Dev Kids Day | 1 (0) | hint: ai, dev; non-tech: kids |
| AI Literacy in Any Subject: Teaching Students How AI Works (Grades 3-5) | 1 (1) | hint: ai; non-tech: grades 3 |
| AI Operator Run Club | 1 (1) | hint: ai; non-tech: run club |
| AI Spring Hike | 1 (0) | hint: ai; non-tech: hike |
| AI, Money & Mindset Workshop Series for Teens \| Ages 12-15 | 1 (1) | hint: ai; non-tech: for teens, ages 12 |
| AI, SPAM and Medicare Fraud | 1 (1) | hint: ai; non-tech: medicare |
| Algo Trading: Use AI to Automate Your Stock Trading Strategies | 1 (1) | hint: ai; non-tech: stock trading |
| Algorithmic Sovereignty: Jazz as Source Code Cultural Innovation Summit | 1 (1) | hint: code; non-tech: jazz |
| AMAZING SUNSET, CITY LIGHTS & FULL MOON HIKE TO CLOUD 9 RUINS "SOCIAL EVENT" | 1 (1) | hint: cloud; non-tech: full moon, hike |
| Android Smart Phone Class | 3 (3) | hint: android; non-tech: smart phone class |
| Antler & Friends Tennis Session 🎾 | 1 (0) | hint: antler; non-tech: tennis |
| App Week Padel: Founders Racket Club × RevenueCat × Paddle × BlueThrone | 1 (1) | hint: app, founders; non-tech: padel |
| Ask a Tech: Black History Google Images | 1 (1) | hint: google; non-tech: ask a tech |
| BASICS: CNC Embroidery | 1 (0) | hint: cnc; non-tech: embroidery |
| BC Cancer Foundation x Microsoft 5K Walk/Run & Happy Hour 🍻 | 1 (1) | hint: microsoft; non-tech: 5k walk |
| Bingo, B*tch, and Beyond \| Kelly Tutors x SURF Incubator | 1 (0) | hint: incubator; non-tech: bingo |
| Board Game Designers' Coworking Meetup - San Francisco | 2 (2) | hint: coworking; non-tech: board game |
| Bowling Night for Founders | 1 (1) | hint: founders; non-tech: bowling |
| Bridge of Purpose: Youth Entrepreneur Program (Ages 8–18) | 1 (1) | hint: entrepreneur; non-tech: youth, ages 8 |
| Business Analytics Certification (CBAP) Training in Chicago, IL | 1 (1) | hint: analytics; non-tech: cbap |
| Business Analytics Certification (CBAP) Training in Duncanville, TX | 1 (1) | hint: analytics; non-tech: cbap |
| Business Analytics Certification (CBAP) Training in Houston, TX | 1 (1) | hint: analytics; non-tech: cbap |
| Business Analytics Certification (CBAP) Training in Miami, FL | 1 (1) | hint: analytics; non-tech: cbap |
| Business Analytics Certification (CBAP) Training in Nashville, TN | 1 (1) | hint: analytics; non-tech: cbap |
| Business Analytics Certification (CBAP) Training in Phoenix, AZ | 1 (1) | hint: analytics; non-tech: cbap |
| Business Analytics Certification (CBAP) Training in Pittsburgh, PA | 1 (1) | hint: analytics; non-tech: cbap |
| Business Analytics Weekend (CBAP) Training in Durham, OR | 1 (1) | hint: analytics; non-tech: cbap |
| Business Analytics Weekend (CBAP) Training in Playa del Rey, CA | 1 (1) | hint: analytics; non-tech: cbap |
| BYOC Youth Tech Summit - Oct 16 and Oct 17 | 1 (1) | hint: tech; non-tech: youth |
| Cancelling the Trauma Template in AI-Generated Kids Media & All Media \| SURF Incubator x Kelly Tutors | 1 (0) | hint: ai, incubator; non-tech: kids |
| Catholic Founders Dinner + Comedy Night \| Washington, D.C. | 1 (0) | hint: founders; non-tech: catholic |
| Catholic Founders Dinner \| Kansas City | 1 (0) | hint: founders; non-tech: catholic |
| Catholic Founders Meetup \| Charlotte, NC | 2 (0) | hint: founders; non-tech: catholic |
| Catholic Founders Meetup \| D.C. | 1 (0) | hint: founders; non-tech: catholic |
| Catholic Founders Meetup \| Gather & Give: A Thanksgiving Brunch \| New York City | 1 (0) | hint: founders; non-tech: catholic |
| Catholic Founders Meetup \| Nashville \| The Spiritual Life of a Catholic Entrepreneur | 1 (0) | hint: founders, entrepreneur; non-tech: catholic, spiritual |
| Celebrating National STEM Day: Kids STEM Lab! | 1 (1) | hint: stem; non-tech: kids |
| Claude on Cacao: Clear Intention, Better AI | 1 (0) | hint: claude, ai; non-tech: cacao |
| CNC - Intro to Woodcarving | 3 (0) | hint: cnc; non-tech: woodcarving |
| CNC Embroidery Basics | 2 (0) | hint: cnc; non-tech: embroidery |
| Coding Club for Teens | 2 (2) | hint: coding; non-tech: for teens |
| Coding for Good - Day Camp | 1 (0) | hint: coding; non-tech: day camp |
| Cogent x Rillet \| Tech Talk & Candle Making | 1 (0) | hint: tech talk; non-tech: candle making, candle-making |
| Columbia in Tech SF Annual Hike | 1 (0) | hint: tech; non-tech: hike |
| Columbus Catholic Founders Meetup - All Saints' Day | 1 (0) | hint: founders; non-tech: catholic |
| Consumer App Poker Night | 1 (0) | hint: app; non-tech: poker |
| Cross-Border Founders Hike | 2 (0) | hint: founders; non-tech: hike |
| Crypto Clubhouse: Bingo Night + Prizes + Giveaways Tues. 6-9pm at Goat Bar | 1 (0) | hint: crypto; non-tech: bingo |
| Crypto Clubhouse: Holiday Party + Bingo + Prizes + Giveaways 6-9pm Goat Bar | 1 (0) | hint: crypto; non-tech: bingo |
| Crypto Clubhouse: Privacy on Tap + Bingo + Prizes + Giveaways 6-9pm Goat Bar | 1 (0) | hint: crypto; non-tech: bingo |
| Dream It, Prompt It, Pin It: 2027 AI Vision Board Workshop | 1 (0) | hint: ai; non-tech: vision board |
| Early Operators, Engineers, & Founders in NYC: Halloween Candy Bags for the Kids | 1 (0) | hint: engineers, founders; non-tech: kids |
| Electronics Recycling | 1 (1) | hint: electronics; non-tech: recycling |
| Energy Efficiency Life Hacks — SMART CHOICES & ENERGY EFFICIENCY AUTOMATION | 1 (1) | hint: automation; non-tech: life hacks |
| Entrepreneurs Hiking | 2 (0) | hint: entrepreneurs; non-tech: hiking |
| Fall 2026 High River, "Tech Talk", Building Digital Skills | 1 (1) | hint: tech talk; non-tech: digital skills |
| Female Founders Hike at Lands End | 1 (0) | hint: founders; non-tech: hike |
| Founder & Creator Golf Day | 1 (1) | hint: founder; non-tech: golf |
| Founder Pickleball | 1 (1) | hint: founder; non-tech: pickleball |
| Founder Poker Montreal #18 | 1 (0) | hint: founder; non-tech: poker |
| Founder Poker Montreal #19 | 1 (0) | hint: founder; non-tech: poker |
| Founder Poker Night 5 \| With Slash and Pump | 1 (1) | hint: founder; non-tech: poker |
| Founders & Funders Football Hang | 2 (0) | hint: founders; non-tech: football |
| Founders After Hours: Mahjong Night 🀄 (Seed–Series A+) \| AI Valley × Antom | 1 (0) | hint: founders, ai; non-tech: mahjong |
| Founders Basketball Boston (December 2026) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Basketball Boston (November 2026) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Basketball Boston (October 2026) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Basketball Indianapolis (November 2026) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Basketball Indianapolis (October 2026) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Basketball Los Angeles (December 2026) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Basketball Los Angeles (November 2026) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Basketball New York City (November 2026) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Basketball New York City (October 2026) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Basketball Philadelphia (January 2027) | 1 (0) | hint: founders; non-tech: basketball |
| Founders Club NY: Poker Night | 1 (0) | hint: founders; non-tech: poker |
| Founders Golf Club NYC Kickoff | 1 (1) | hint: founders; non-tech: golf |
| Founders Golf Club Simulator Social | 1 (1) | hint: founders; non-tech: golf |
| Founders Hike PDX | 2 (2) | hint: founders; non-tech: hike |
| Founders Running Club | 1 (0) | hint: founders; non-tech: running club |
| Founders Running Club :: Boston | 1 (0) | hint: founders; non-tech: running club |
| Founders Running Club :: Easy 5-10km Run + Talks | 1 (0) | hint: founders; non-tech: running club |
| Founders Running Club :: LA | 1 (0) | hint: founders; non-tech: running club |
| Founders Running Club :: Miami | 1 (0) | hint: founders; non-tech: running club |
| Founders Running Club :: New York 🇺🇸 | 1 (0) | hint: founders; non-tech: running club |
| Founders Running Club :: Toronto | 1 (0) | hint: founders; non-tech: running club |
| Founders Running Club :: Vancouver | 1 (0) | hint: founders; non-tech: running club |
| Founders Running Club x Inngest: Morning 5K, Coffee & Swag! | 1 (0) | hint: founders; non-tech: running club |
| Founders Running Club: SF | 1 (0) | hint: founders; non-tech: running club |
| Founders, Funders & Friends: A Friday Morning Hike in Redwood City (off 280) | 1 (0) | hint: founders; non-tech: hike |
| Free Electronics Recycling Day at Because Science! | 2 (2) | hint: electronics; non-tech: recycling |
| FREE Tech Class - Tech Made Simple | 1 (1) | hint: tech; non-tech: tech made simple |
| FREE TECH CLASS - Tech Made Simple | 1 (1) | hint: tech; non-tech: tech made simple |
| FREE. Makerspace Craft Time! Free! Hosted by Craft Wizard Tod! | 8 (0) | hint: makerspace; non-tech: craft time |
| Fridge Fire! Sauna Happy Hour (founders) | 1 (0) | hint: founders; non-tech: sauna |
| Game Development Trial Class: Build Your First Game (Grades 5–8) | 3 (0) | hint: game development; non-tech: grades 5 |
| Georgia Tech Pickleball Tryouts 🏓 | 1 (1) | hint: tech; non-tech: pickleball, tryouts |
| Get job-ready with NPower Canada and TalentED's AI Bootcamp for Youth | 1 (1) | hint: ai; non-tech: youth |
| Girl Scout Engineering Day Pitt SWE Fall 2026 | 1 (1) | hint: engineering; non-tech: girl scout |
| GrowthX Golf at Oracle Park | 1 (0) | hint: oracle; non-tech: golf |
| GTM VIP Bowling Night | 1 (0) | hint: gtm; non-tech: bowling |
| Hack AI × Rho x Geek Ventures: Casino Night | 1 (0) | hint: hack, ai; non-tech: casino night |
| Hike with Romanians in Tech - Coastal Trail and Coastal Fire Road Loop | 1 (0) | hint: tech; non-tech: hike |
| HOLIDAY FRIENDSGIVING AMAZING SUNSET, CITY LIGHTS & FULL MOON HIKE CLOUD 9 RUINS | 1 (1) | hint: cloud; non-tech: full moon, hike |
| Holiday Youth and Teen Tech & STEAM Festival | 1 (0) | hint: tech; non-tech: youth, teen |
| Homeschool: Explore, Create, Code! | 1 (1) | hint: code; non-tech: homeschool |
| Household Electronics Collection Event - October 2026 | 1 (1) | hint: electronics; non-tech: collection event |
| Intro to CNC Sign Making with Kreig M. | 3 (0) | hint: cnc; non-tech: sign making |
| Intro to CNC Woodworking — Design & Carve Your First Project (Los Angeles) | 2 (0) | hint: cnc; non-tech: woodworking |
| Intro to Woodworking at the Collab MakerSpace | 1 (0) | hint: makerspace; non-tech: woodworking |
| JAVA JOG 5K • 222 FIT | 1 (1) | hint: java; non-tech: jog |
| Jointer, Planer, Table Saw Basics & Certification @ Ace Makerspace | 3 (0) | hint: makerspace; non-tech: table saw |
| Joy and Quantum Manifestation | 1 (1) | hint: quantum; non-tech: manifestation |
| Kids and screen time: how should we model and teach technology usage? | 1 (1) | hint: technology; non-tech: kids |
| Kinder Coders: Unplugged Coding & Storytime | 3 (3) | hint: coders, coding; non-tech: storytime |
| Kirkland Faith Driven Entrepreneur Gathering | 1 (1) | hint: entrepreneur; non-tech: faith driven, faith-driven |
| Los Angeles: Shortlist Social Hike (Tech, Marketing, Creators) | 1 (0) | hint: tech; non-tech: hike |
| Mahjong Invitational for NYC Engineers | 1 (1) | hint: engineers; non-tech: mahjong |
| Mahjong Night for Builders and Operators | 1 (1) | hint: builders; non-tech: mahjong |
| Makerspace Build: Agar Art (Kids!) | 1 (0) | hint: makerspace; non-tech: kids |
| Makerspace Build: Agar Art (Teens and Adults!) | 1 (0) | hint: makerspace; non-tech: teens |
| Makerspace Build: Build a Radiation Shield! (Ages 8 - 12) | 1 (0) | hint: makerspace; non-tech: ages 8 |
| Makerspace Build: Candy Bags (Ages 5 - 8) | 1 (0) | hint: makerspace; non-tech: ages 5 |
| Makerspace Build: Candy Bags (Ages 9 - 12) | 1 (0) | hint: makerspace; non-tech: ages 9 |
| Makerspace Build: Glass Slivering (Teens and Adults) | 1 (0) | hint: makerspace; non-tech: teens |
| Matcha Mahjong Mixer: For VCs x Founders | 1 (1) | hint: vcs, founders; non-tech: mahjong |
| Meow + Legion: Private Founder Poker Night | 1 (1) | hint: founder; non-tech: poker |
| Meow + Tempo: Private Founder Poker | 1 (1) | hint: founder; non-tech: poker |
| Miami \| Claude Build Day For Kids | 1 (0) | hint: claude, build day; non-tech: kids |
| Michigan Engineering North Campus Tour | 3 (2) | hint: engineering; non-tech: campus tour |
| Michigan Engineering North Campus Tour (Full - Waitlist Only) | 3 (2) | hint: engineering; non-tech: campus tour |
| Money20/20 Week: Crypto & Golf with Tangem | 1 (1) | hint: crypto; non-tech: golf |
| Montclair Cafe Walk ✦ Java Love Coffee Roasting Co. | 1 (0) | hint: java; non-tech: coffee roasting |
| Morning CoWork + Fall Foliage 🍁 Hike | 1 (0) | hint: cowork; non-tech: hike |
| MouseCat Presents: YC NYC Founder Poker Night | 1 (1) | hint: yc, founder; non-tech: poker |
| Net Gains: A Founder Pickleball Social | 1 (0) | hint: founder; non-tech: pickleball |
| New England Cyber Golf Post-Conference Happy Hour | 1 (0) | hint: cyber; non-tech: golf |
| New York: Shortlist Run Club (Tech, Marketing, Creators) | 1 (0) | hint: tech; non-tech: run club |
| NY SMART I-Corridor Tech Tailgate | 1 (1) | hint: tech; non-tech: tailgate |
| NYC Free Flow Sauna Class for Founders & Leaders | 1 (0) | hint: founders; non-tech: sauna |
| NYC Startup Casino Night🗽🎲 | 1 (0) | hint: startup; non-tech: casino night |
| NYC Tech Poker @ SPC ($1/$1) | 1 (1) | hint: tech; non-tech: poker |
| NYC Tech Toastmasters December 2026 \| `1st Meeting *One Drink Minimum* | 1 (0) | hint: tech; non-tech: toastmasters |
| OffScript: A Night of Improv for Founders & Teams | 2 (2) | hint: founders; non-tech: improv |
| Operators Club: AI, Knowledge & Golf | 1 (1) | hint: ai; non-tech: golf |
| Parent + Kid AI Business Pitch Workshop - Thursday Session | 1 (1) | hint: ai; non-tech: kid |
| Parent + Kid AI Business Pitch Workshop + Presentation \| Kelly Tutors x Sound Startups x SURF Incubator - Tuesday Edition | 1 (1) | hint: ai, startups, incubator; non-tech: kid |
| Parent + Teen Intro to Woodworking. Build Together at the Collab MakerSpace | 1 (0) | hint: makerspace; non-tech: teen, woodworking |
| Parenting in the Age of AI: The First AI Conversation with Our Kids | 1 (1) | hint: ai; non-tech: parenting, kids |
| Pickleball Happy Hour \| Dallas Founders Club | 1 (1) | hint: founders; non-tech: pickleball |
| Pitch & Run LA: Run Club for Founders, Investors, and Tech | 2 (0) | hint: founders, investors, tech; non-tech: run club |
| Poker Night for B2B Founders | 1 (0) | hint: founders; non-tech: poker |
| Proof Of Chi vol. 4 - Meditation for Founders and Operators | 1 (0) | hint: founders; non-tech: meditation |
| Quantum Meditation & Sound Journey | 1 (1) | hint: quantum; non-tech: meditation |
| Rally: Visa Pathways & Pickleball for Immigrant Founders (Seed–Series A+) | 1 (0) | hint: founders; non-tech: pickleball |
| Rethinking College Admissions and Future Pathways in the Age of AI @Stanford Campus | 1 (1) | hint: ai; non-tech: admissions |
| RFS Founder Poker Tournament (founder) | 1 (0) | hint: founder; non-tech: poker |
| RTAI Youth Program: AI Education & Ethics Panel Discussion and Project Showoff | 1 (0) | hint: ai; non-tech: youth |
| Run Your Day, Grow Your Business: Time Management & AI Strategies for Realtors | 1 (1) | hint: ai; non-tech: time management |
| Safe AI for Seniors (SAiS 2026) | 1 (1) | hint: ai; non-tech: for seniors |
| Salman's Founders Poker Night at VClub | 1 (1) | hint: founders; non-tech: poker |
| San Francisco Investor Meetup: Short-Term Rental Investing & Tax Strategies | 1 (1) | hint: investor; non-tech: short-term rental, short term rental |
| Sauna with the VIM Sauna & Connect Founders | 1 (1) | hint: vim, founders; non-tech: sauna |
| Scrappy Founders Play Pickleball (Seed to Series A) | 2 (0) | hint: founders, series a; non-tech: pickleball |
| Scrappy Founders Play Soccer | 3 (0) | hint: founders; non-tech: soccer |
| Senior Planet Tech Talk | 2 (2) | hint: tech talk; non-tech: senior planet |
| Seniors - AI and Online Safety | 1 (1) | hint: ai; non-tech: seniors |
| Seniors Connect - Lunch and Learn, Technology Made Easy | 1 (1) | hint: technology; non-tech: seniors |
| Sewing 101 Bootcamp @ Ace Makerspace | 1 (0) | hint: makerspace; non-tech: sewing |
| SF Biotech Run Club - CHRISSY FIELD -> MARINA [out & back in both directions] | 1 (1) | hint: biotech; non-tech: run club |
| Ship 'n Run: a run club for founders & builders | 4 (0) | hint: founders, builders; non-tech: run club |
| Side Quests: Founders Padel Night in Mississauga (GTA) | 1 (0) | hint: founders; non-tech: padel |
| Sisters Female Founders Hike | 1 (0) | hint: founders; non-tech: hike |
| Spirituality x AI: Volume 1 | 1 (1) | hint: ai; non-tech: spirituality |
| Startup Hiking at Link Falls at Bull Creek | 2 (0) | hint: startup; non-tech: hiking |
| STEM for Girls! Grades 5 to 8. Discover Your Future | 1 (1) | hint: stem; non-tech: grades 5 |
| Stones & Markers: A Christian Men's Leadership & AI Workshop | 1 (1) | hint: ai; non-tech: christian |
| Tabletop and Board Game Jam | 1 (0) | hint: game jam; non-tech: board game |
| Tap Into Tech with Seniors | 5 (5) | hint: tech; non-tech: seniors |
| Tech + Trails: December 2026 Hike by Salehpour Legal | 1 (1) | hint: tech; non-tech: hike |
| Tech + Trails: November 2026 Hike by Salehpour Legal | 1 (1) | hint: tech; non-tech: hike |
| Tech Basketball Run - Forum Ventures x MLVC | 1 (0) | hint: tech; non-tech: basketball |
| Tech Basketball Run #52 | 1 (0) | hint: tech; non-tech: basketball |
| Tech Basketball Run 51 | 1 (0) | hint: tech; non-tech: basketball |
| Tech Basketball Run 53 | 1 (0) | hint: tech; non-tech: basketball |
| Tech Cafe & Computer Assistance | 1 (1) | hint: tech; non-tech: computer assistance |
| Tech For Seniors | 2 (2) | hint: tech; non-tech: for seniors |
| Tech or Treat: Tech Recycling, Sidewalk Sales & Live Music | 1 (0) | hint: tech; non-tech: recycling |
| Tech Poker, October Edition | 1 (0) | hint: tech; non-tech: poker |
| Tech Shabbat \| BK - Tech Tribe x Jewish Latin Center | 1 (0) | hint: tech; non-tech: shabbat |
| Tech Shabbat \| NY | 1 (0) | hint: tech; non-tech: shabbat |
| Tech Tailgate \| Tulane vs. USTA | 1 (0) | hint: tech; non-tech: tailgate |
| Technology to Help Seniors Stay Independent | 1 (1) | hint: technology; non-tech: seniors |
| The Builder Series: Run Club | 1 (0) | hint: builder; non-tech: run club |
| The Founder Lab Table Tennis Open: Finals Night | 1 (0) | hint: founder; non-tech: tennis |
| The Founder Lab Table Tennis Open: Group Stage | 1 (0) | hint: founder; non-tech: tennis |
| The Human Edge: A Founders' Cacao Salon | 1 (1) | hint: founders; non-tech: cacao |
| The LA Grind: LA Startup Community Hike | 1 (0) | hint: startup; non-tech: hike |
| Tote Bag Sewing Workshop @ Ace Makerspace | 1 (0) | hint: makerspace; non-tech: sewing |
| Using Technology Safely: Computer Basics | 1 (1) | hint: technology; non-tech: computer basics |
| Valid.co poker night #3 - consumer app & ecom! | 1 (0) | hint: app; non-tech: poker |
| Vancouver Entrepreneurs Toastmasters Club (in-person meeting) | 1 (1) | hint: entrepreneurs; non-tech: toastmasters |
| Wearable Technology: Sewing with Electronics | 1 (1) | hint: technology, electronics; non-tech: sewing |
| Wood Lathe Basics and Certification @ Ace Makerspace | 3 (0) | hint: makerspace; non-tech: wood lathe |
| Workout & Coffee for Catholic Founders + Business Owners \| Nashville | 1 (0) | hint: founders; non-tech: workout, catholic |
| Wrench in the Machine: Youth Tech Organizing | 1 (1) | hint: tech; non-tech: youth |
| Yale-Princeton Tailgate for Founders & Funders | 1 (1) | hint: founders; non-tech: tailgate |
| YOUNG FOUNDERS HIKE 🗺️🌍 | 1 (0) | hint: founders; non-tech: hike |
| Youth AI Forum 2026: What Should We Believe? | 1 (0) | hint: ai; non-tech: youth |
| Youth Engineering Solutions Progressions: A PreK–8 Workshop Series | 2 (2) | hint: engineering; non-tech: youth |
| Youth Safety & AI | 1 (0) | hint: ai; non-tech: youth |
| Youth Tech Lab: Build. Create. Compete. - HUMANBULB | 1 (0) | hint: tech; non-tech: youth |
| Youth, AI, & Mental Wellbeing - The Link Kit Launch | 1 (1) | hint: ai; non-tech: youth |

---

## Appendix B — full term tables

"Feed events" counts the events in `feed.json` whose title contains the term after longest-match. For SURE and HINT, "Decided events" counts only the decided events. For NON-TECH, "Drops" counts the events the term drops. "Status" compares with the previous draft: `kept`, `new`, or `from <list>`.

### SURE


#### event formats only tech runs (36)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `hackathon` | 276 | 108 | kept | a format that exists only in tech |
| `hackathons` | 1 | 1 | kept | a format that exists only in tech |
| `hack-a-thon` | 1 | 0 | kept | a format that exists only in tech |
| `hack day` | 8 | 2 | kept | a format that exists only in tech |
| `hack days` | 0 | 0 | new | a format that exists only in tech |
| `hack week` | 1 | 0 | new | a format that exists only in tech |
| `hack night` | 48 | 4 | kept | a format that exists only in tech |
| `hack nights` | 4 | 2 | new | a format that exists only in tech |
| `hacknight` | 9 | 1 | kept | a format that exists only in tech |
| `hackfest` | 2 | 1 | new | a format that exists only in tech |
| `hacktoberfest` | 11 | 1 | kept | a format that exists only in tech |
| `global game jam` | 2 | 1 | new | a format that exists only in tech |
| `buildathon` | 15 | 3 | kept | a format that exists only in tech |
| `codeathon` | 0 | 0 | kept | a format that exists only in tech |
| `code-a-thon` | 0 | 0 | new | a format that exists only in tech |
| `codefest` | 1 | 0 | new | a format that exists only in tech |
| `datathon` | 2 | 0 | kept | a format that exists only in tech |
| `code jam` | 2 | 2 | kept | a format that exists only in tech |
| `ctf` | 12 | 7 | kept | a format that exists only in tech |
| `code retreat` | 0 | 0 | new | a format that exists only in tech |
| `coderetreat` | 1 | 0 | new | a format that exists only in tech |
| `code kata` | 0 | 0 | new | a format that exists only in tech |
| `code katas` | 0 | 0 | new | a format that exists only in tech |
| `coding dojo` | 0 | 0 | new | a format that exists only in tech |
| `live coding` | 0 | 0 | new | a format that exists only in tech |
| `mob programming` | 7 | 0 | new | a format that exists only in tech |
| `pair programming` | 0 | 0 | new | a format that exists only in tech |
| `code review` | 1 | 1 | new | a format that exists only in tech |
| `bug bash` | 1 | 0 | new | a format that exists only in tech |
| `advent of code` | 0 | 0 | new | a format that exists only in tech |
| `barcamp` | 0 | 0 | new | a format that exists only in tech |
| `papers we love` | 1 | 1 | new | a format that exists only in tech |
| `devfest` | 47 | 2 | kept | a format that exists only in tech |
| `dev fest` | 1 | 0 | kept | a format that exists only in tech |
| `devcon` | 0 | 0 | new | a format that exists only in tech |
| `devday` | 10 | 0 | new | a format that exists only in tech |

#### conference and community brands (154)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `ieee` | 14 | 6 | new | a conference, community or user-group brand that exists only in tech |
| `vmug` | 1 | 1 | new | a conference, community or user-group brand that exists only in tech |
| `rhug` | 9 | 9 | new | a conference, community or user-group brand that exists only in tech |
| `afrotech` | 12 | 9 | new | a conference, community or user-group brand that exists only in tech |
| `igda` | 13 | 3 | new | a conference, community or user-group brand that exists only in tech |
| `dvclub` | 5 | 5 | new | a conference, community or user-group brand that exists only in tech |
| `gdg` | 40 | 3 | kept | a conference, community or user-group brand that exists only in tech |
| `google developer` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `google developers` | 1 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `google developer group` | 3 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `google developer groups` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `developer group` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `developer groups` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `mlh` | 6 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `devpost` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `hack club` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `kubecon` | 20 | 2 | kept | a conference, community or user-group brand that exists only in tech |
| `cloudnativecon` | 3 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `pycon` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `pydata` | 2 | 1 | kept | a conference, community or user-group brand that exists only in tech |
| `pyladies` | 4 | 1 | kept | a conference, community or user-group brand that exists only in tech |
| `pyconf` | 1 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `r-ladies` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `rstats` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `scipy` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `juliacon` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `djangocon` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `rubyconf` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `railsconf` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `elixirconf` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `gophercon` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `rustconf` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `kotlinconf` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `droidcon` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `cppcon` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `jsconf` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `nodeconf` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `react summit` | 1 | 1 | new | a conference, community or user-group brand that exists only in tech |
| `react conf` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `ng-conf` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `devoxx` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `qcon` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `strange loop` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `all things open` | 1 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `fosdem` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `oscon` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `linuxfest` | 2 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `devopsdays` | 3 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `hashiconf` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `wordcamp` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `drupalcamp` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `sqlsaturday` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `sql saturday` | 1 | 1 | new | a conference, community or user-group brand that exists only in tech |
| `code camp` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `codecamp` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `defcon` | 4 | 3 | new | a conference, community or user-group brand that exists only in tech |
| `def con` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `blackhat` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `rsac` | 1 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `rsa conference` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `bsides` | 10 | 1 | kept | a conference, community or user-group brand that exists only in tech |
| `owasp` | 14 | 6 | kept | a conference, community or user-group brand that exists only in tech |
| `shmoocon` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `hacker halted` | 2 | 2 | new | a conference, community or user-group brand that exists only in tech |
| `threatmodcon` | 1 | 1 | kept | a conference, community or user-group brand that exists only in tech |
| `neurips` | 8 | 4 | kept | a conference, community or user-group brand that exists only in tech |
| `icml` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `iclr` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `cvpr` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `iccv` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `eccv` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `emnlp` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `naacl` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `aaai` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `kdd` | 1 | 1 | new | a conference, community or user-group brand that exists only in tech |
| `sigmod` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `siggraph` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `uist` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `corl` | 17 | 8 | kept | a conference, community or user-group brand that exists only in tech |
| `icra` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `iros` | 4 | 3 | new | a conference, community or user-group brand that exists only in tech |
| `usenix` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `osdi` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `sosp` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `nsdi` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `wwdc` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `dreamforce` | 4 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `saastr` | 1 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `web summit` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `techcrunch` | 7 | 3 | kept | a conference, community or user-group brand that exists only in tech |
| `techcrunch disrupt` | 9 | 3 | new | a conference, community or user-group brand that exists only in tech |
| `productcon` | 0 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `producttank` | 4 | 1 | kept | a conference, community or user-group brand that exists only in tech |
| `mind the product` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `product school` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `game developers conference` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `aws summit` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `aws community day` | 3 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `aws user group` | 7 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `aws re invent` | 32 | 10 | new | AWS re:Invent (the colon splits it) |
| `microsoft reactor` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `data council` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `ai tinkerers` | 8 | 5 | kept | a conference, community or user-group brand that exists only in tech |
| `ai collective` | 74 | 4 | new | a conference, community or user-group brand that exists only in tech |
| `genai collective` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `hackerx` | 21 | 21 | kept | a conference, community or user-group brand that exists only in tech |
| `hacker dojo` | 2 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `hacker house` | 1 | 1 | new | a conference, community or user-group brand that exists only in tech |
| `hacker houses` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `hacker news` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `indie hackers` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `indie hacker` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `hackers and founders` | 1 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `hackers founders` | 0 | 0 | new | "Hackers & Founders" (the ampersand is dropped before matching) |
| `product hunt` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `stack overflow` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `cocoaheads` | 4 | 3 | kept | a conference, community or user-group brand that exists only in tech |
| `nscoder` | 2 | 2 | kept | a conference, community or user-group brand that exists only in tech |
| `nscoders` | 1 | 1 | kept | a conference, community or user-group brand that exists only in tech |
| `mac admins` | 3 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `macadmins` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `women who code` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `girls who code` | 5 | 5 | from NON-TECH | a coding-education community; sure even though its audience is young |
| `black girls code` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `black boys code` | 40 | 24 | from NON-TECH | a conference, community or user-group brand that exists only in tech |
| `black kids code` | 15 | 0 | from NON-TECH | a conference, community or user-group brand that exists only in tech |
| `code ninjas` | 2 | 2 | from NON-TECH | a conference, community or user-group brand that exists only in tech |
| `techqueria` | 1 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `dev color` | 3 | 2 | new | /dev/color, the engineers' community |
| `code for america` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `linux user group` | 1 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `python user group` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `women in tech` | 121 | 64 | kept | a conference, community or user-group brand that exists only in tech |
| `christians in tech` | 2 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `moms in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `mothers in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `parents in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `latinas in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `latinx in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `black in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `blacks in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `queer in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `lgbtq in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `lgbtq+ in tech` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `veterans in tech` | 1 | 1 | new | a conference, community or user-group brand that exists only in tech |
| `tech week` | 115 | 25 | kept | a conference, community or user-group brand that exists only in tech |
| `techweek` | 9 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `ai week` | 63 | 16 | kept | a conference, community or user-group brand that exists only in tech |
| `#sftechweek` | 41 | 3 | kept | a conference, community or user-group brand that exists only in tech |
| `#latechweek` | 13 | 3 | kept | a conference, community or user-group brand that exists only in tech |
| `#nytechweek` | 0 | 0 | new | a conference, community or user-group brand that exists only in tech |
| `#aiweekny` | 8 | 4 | kept | a conference, community or user-group brand that exists only in tech |
| `#seattleaiweek` | 4 | 0 | kept | a conference, community or user-group brand that exists only in tech |
| `#productcon` | 2 | 0 | kept | a conference, community or user-group brand that exists only in tech |

#### technical roles (89)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `software engineer` | 0 | 0 | kept | a job title that exists only in tech |
| `software engineers` | 1 | 0 | kept | a job title that exists only in tech |
| `software developer` | 5 | 2 | kept | a job title that exists only in tech |
| `software developers` | 1 | 0 | kept | a job title that exists only in tech |
| `software architect` | 0 | 0 | new | a job title that exists only in tech |
| `software architects` | 0 | 0 | new | a job title that exists only in tech |
| `web developer` | 0 | 0 | new | a job title that exists only in tech |
| `web developers` | 0 | 0 | new | a job title that exists only in tech |
| `app developer` | 3 | 0 | new | a job title that exists only in tech |
| `app developers` | 0 | 0 | new | a job title that exists only in tech |
| `ios developer` | 0 | 0 | new | a job title that exists only in tech |
| `ios developers` | 0 | 0 | new | a job title that exists only in tech |
| `android developer` | 0 | 0 | new | a job title that exists only in tech |
| `android developers` | 0 | 0 | new | a job title that exists only in tech |
| `mobile developer` | 0 | 0 | new | a job title that exists only in tech |
| `mobile developers` | 0 | 0 | new | a job title that exists only in tech |
| `python developers` | 0 | 0 | new | a job title that exists only in tech |
| `javascript developers` | 0 | 0 | new | a job title that exists only in tech |
| `java developers` | 0 | 0 | new | a job title that exists only in tech |
| `video game developers` | 0 | 0 | new | a job title that exists only in tech |
| `ai engineer` | 11 | 4 | kept | a job title that exists only in tech |
| `ai engineers` | 3 | 1 | kept | a job title that exists only in tech |
| `ml engineer` | 0 | 0 | kept | a job title that exists only in tech |
| `ml engineers` | 0 | 0 | kept | a job title that exists only in tech |
| `machine learning engineers` | 0 | 0 | new | a job title that exists only in tech |
| `data engineer` | 1 | 1 | kept | a job title that exists only in tech |
| `data engineers` | 3 | 1 | kept | a job title that exists only in tech |
| `data scientist` | 0 | 0 | kept | a job title that exists only in tech |
| `data scientists` | 0 | 0 | kept | a job title that exists only in tech |
| `data analyst` | 1 | 1 | new | a job title that exists only in tech |
| `data analysts` | 0 | 0 | new | a job title that exists only in tech |
| `platform engineer` | 0 | 0 | new | a job title that exists only in tech |
| `platform engineers` | 0 | 0 | new | a job title that exists only in tech |
| `security engineer` | 1 | 0 | new | a job title that exists only in tech |
| `security engineers` | 2 | 0 | new | a job title that exists only in tech |
| `founding engineer` | 0 | 0 | new | a job title that exists only in tech |
| `founding engineers` | 0 | 0 | new | a job title that exists only in tech |
| `forward deployed engineer` | 0 | 0 | new | a job title that exists only in tech |
| `forward deployed engineers` | 1 | 1 | new | a job title that exists only in tech |
| `solutions architect` | 0 | 0 | new | a job title that exists only in tech |
| `solutions architects` | 0 | 0 | new | a job title that exists only in tech |
| `cloud architect` | 0 | 0 | new | a job title that exists only in tech |
| `cloud architects` | 0 | 0 | new | a job title that exists only in tech |
| `devops engineer` | 0 | 0 | new | a job title that exists only in tech |
| `devops engineers` | 0 | 0 | new | a job title that exists only in tech |
| `sdet` | 0 | 0 | new | a job title that exists only in tech |
| `devrel` | 1 | 0 | kept | a job title that exists only in tech |
| `developer relations` | 0 | 0 | new | a job title that exists only in tech |
| `developer advocate` | 0 | 0 | new | a job title that exists only in tech |
| `developer advocates` | 0 | 0 | new | a job title that exists only in tech |
| `developer experience` | 0 | 0 | new | a job title that exists only in tech |
| `developer productivity` | 0 | 0 | new | a job title that exists only in tech |
| `developer tools` | 1 | 1 | kept | a job title that exists only in tech |
| `developer conference` | 3 | 2 | new | a job title that exists only in tech |
| `developer meetup` | 18 | 0 | new | a job title that exists only in tech |
| `developers meetup` | 8 | 4 | new | a job title that exists only in tech |
| `developer community` | 0 | 0 | new | a job title that exists only in tech |
| `developer day` | 1 | 0 | new | a job title that exists only in tech |
| `developer summit` | 1 | 0 | new | a job title that exists only in tech |
| `cto` | 24 | 10 | kept | a job title that exists only in tech |
| `ctos` | 3 | 2 | kept | a job title that exists only in tech |
| `ciso` | 35 | 11 | kept | a job title that exists only in tech |
| `cisos` | 4 | 4 | kept | a job title that exists only in tech |
| `sysadmin` | 0 | 0 | kept | a job title that exists only in tech |
| `sysadmins` | 0 | 0 | kept | a job title that exists only in tech |
| `programmer` | 0 | 0 | kept | a job title that exists only in tech |
| `programmers` | 1 | 1 | kept | a job title that exists only in tech |
| `devs` | 25 | 9 | kept | a job title that exists only in tech |
| `techies` | 9 | 2 | kept | a job title that exists only in tech |
| `creative technologist` | 1 | 0 | new | a job title that exists only in tech |
| `creative technologists` | 0 | 0 | new | a job title that exists only in tech |
| `technical founder` | 0 | 0 | kept | a job title that exists only in tech |
| `technical founders` | 1 | 0 | kept | a job title that exists only in tech |
| `technical cofounder` | 0 | 0 | kept | a job title that exists only in tech |
| `technical cofounders` | 0 | 0 | new | a job title that exists only in tech |
| `technical co-founder` | 0 | 0 | new | a job title that exists only in tech |
| `it professionals` | 0 | 0 | from HINT | a job title that exists only in tech |
| `it pros` | 0 | 0 | new | a job title that exists only in tech |
| `it leaders` | 3 | 1 | from HINT | a job title that exists only in tech |
| `it security` | 1 | 1 | from HINT | a job title that exists only in tech |
| `vibe coders` | 3 | 1 | new | a job title that exists only in tech |
| `ux designers` | 0 | 0 | new | a job title that exists only in tech |
| `ux researchers` | 0 | 0 | new | a job title that exists only in tech |
| `ux designer` | 0 | 0 | new | a job title that exists only in tech |
| `ethical hackers` | 0 | 0 | new | a job title that exists only in tech |
| `growth hackers` | 0 | 0 | new | a job title that exists only in tech |
| `tech founders` | 99 | 50 | new | a job title that exists only in tech |
| `tech workers` | 3 | 2 | new | a job title that exists only in tech |
| `tech professionals` | 11 | 4 | new | a job title that exists only in tech |

#### disciplines and practices (114)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `software` | 72 | 24 | kept | names a technical discipline or practice |
| `computer science` | 6 | 6 | kept | names a technical discipline or practice |
| `computer engineering` | 1 | 1 | new | names a technical discipline or practice |
| `software engineering` | 1 | 0 | kept | names a technical discipline or practice |
| `software development` | 7 | 3 | kept | names a technical discipline or practice |
| `information technology` | 4 | 4 | new | names a technical discipline or practice |
| `web development` | 11 | 9 | kept | names a technical discipline or practice |
| `web dev` | 0 | 0 | kept | names a technical discipline or practice |
| `web design` | 4 | 3 | kept | names a technical discipline or practice |
| `app development` | 2 | 0 | kept | names a technical discipline or practice |
| `mobile development` | 0 | 0 | new | names a technical discipline or practice |
| `ios development` | 0 | 0 | new | names a technical discipline or practice |
| `android development` | 0 | 0 | new | names a technical discipline or practice |
| `game dev` | 52 | 15 | kept | names a technical discipline or practice |
| `gamedev` | 16 | 6 | kept | names a technical discipline or practice |
| `game programming` | 0 | 0 | new | names a technical discipline or practice |
| `game engine` | 0 | 0 | new | names a technical discipline or practice |
| `game engines` | 0 | 0 | new | names a technical discipline or practice |
| `full stack` | 11 | 3 | kept | names a technical discipline or practice |
| `full-stack` | 11 | 3 | kept | names a technical discipline or practice |
| `fullstack` | 0 | 0 | kept | names a technical discipline or practice |
| `frontend` | 0 | 0 | kept | names a technical discipline or practice |
| `backend` | 3 | 1 | kept | names a technical discipline or practice |
| `back-end` | 0 | 0 | kept | names a technical discipline or practice |
| `devtools` | 5 | 1 | kept | names a technical discipline or practice |
| `dev tools` | 2 | 2 | kept | names a technical discipline or practice |
| `no-code` | 6 | 4 | kept | names a technical discipline or practice |
| `nocode` | 0 | 0 | new | names a technical discipline or practice |
| `low-code` | 0 | 0 | kept | names a technical discipline or practice |
| `lowcode` | 0 | 0 | new | names a technical discipline or practice |
| `devops` | 13 | 0 | kept | names a technical discipline or practice |
| `devsecops` | 1 | 0 | kept | names a technical discipline or practice |
| `mlops` | 6 | 2 | kept | names a technical discipline or practice |
| `llmops` | 0 | 0 | kept | names a technical discipline or practice |
| `aiops` | 0 | 0 | new | names a technical discipline or practice |
| `finops` | 6 | 4 | new | names a technical discipline or practice |
| `gitops` | 0 | 0 | new | names a technical discipline or practice |
| `sre` | 3 | 0 | kept | names a technical discipline or practice |
| `site reliability` | 2 | 0 | kept | names a technical discipline or practice |
| `platform engineering` | 6 | 0 | kept | names a technical discipline or practice |
| `chaos engineering` | 0 | 0 | new | names a technical discipline or practice |
| `observability` | 19 | 2 | kept | names a technical discipline or practice |
| `infrastructure as code` | 0 | 0 | new | names a technical discipline or practice |
| `ci/cd` | 2 | 0 | new | names a technical discipline or practice |
| `cicd` | 0 | 0 | new | names a technical discipline or practice |
| `microservices` | 0 | 0 | new | names a technical discipline or practice |
| `serverless` | 3 | 0 | kept | names a technical discipline or practice |
| `data structures` | 2 | 1 | kept | names a technical discipline or practice |
| `distributed systems` | 0 | 0 | new | names a technical discipline or practice |
| `operating systems` | 1 | 0 | new | names a technical discipline or practice |
| `compilers` | 4 | 4 | new | names a technical discipline or practice |
| `programming language` | 2 | 2 | new | names a technical discipline or practice |
| `programming languages` | 3 | 3 | new | names a technical discipline or practice |
| `systems programming` | 0 | 0 | new | names a technical discipline or practice |
| `functional programming` | 1 | 0 | new | names a technical discipline or practice |
| `competitive programming` | 1 | 0 | new | names a technical discipline or practice |
| `computer programming` | 2 | 2 | new | names a technical discipline or practice |
| `python programming` | 0 | 0 | new | names a technical discipline or practice |
| `programming meetup` | 0 | 0 | new | names a technical discipline or practice |
| `learn to code` | 3 | 2 | new | names a technical discipline or practice |
| `vibe coding` | 37 | 15 | kept | names a technical discipline or practice |
| `vibecoding` | 7 | 2 | new | names a technical discipline or practice |
| `vibe code` | 15 | 4 | kept | names a technical discipline or practice |
| `ai coding` | 8 | 2 | new | names a technical discipline or practice |
| `coding agent` | 1 | 1 | new | names a technical discipline or practice |
| `coding agents` | 7 | 0 | new | names a technical discipline or practice |
| `coding bootcamp` | 0 | 0 | new | names a technical discipline or practice |
| `coding interview` | 1 | 0 | new | names a technical discipline or practice |
| `coding interviews` | 0 | 0 | new | names a technical discipline or practice |
| `leetcode` | 3 | 0 | new | names a technical discipline or practice |
| `creative coding` | 4 | 0 | new | names a technical discipline or practice |
| `open source` | 50 | 14 | kept | names a technical discipline or practice |
| `open-source` | 50 | 14 | kept | names a technical discipline or practice |
| `foss` | 0 | 0 | new | names a technical discipline or practice |
| `test automation` | 2 | 0 | new | names a technical discipline or practice |
| `software testing` | 0 | 0 | new | names a technical discipline or practice |
| `human-computer interaction` | 0 | 0 | new | names a technical discipline or practice |
| `hci` | 1 | 1 | new | names a technical discipline or practice |
| `computer networking` | 0 | 0 | new | names a technical discipline or practice |
| `signal processing` | 0 | 0 | new | names a technical discipline or practice |
| `embedded systems` | 0 | 0 | kept | names a technical discipline or practice |
| `embedded linux` | 1 | 0 | kept | names a technical discipline or practice |
| `mechatronics` | 1 | 1 | new | names a technical discipline or practice |
| `quantum computing` | 10 | 2 | kept | names a technical discipline or practice |
| `hpc` | 2 | 0 | kept | names a technical discipline or practice |
| `supercomputing` | 1 | 0 | kept | names a technical discipline or practice |
| `high performance computing` | 0 | 0 | kept | names a technical discipline or practice |
| `edge computing` | 0 | 0 | kept | names a technical discipline or practice |
| `cloud computing` | 1 | 0 | kept | names a technical discipline or practice |
| `spatial computing` | 2 | 1 | kept | names a technical discipline or practice |
| `computational biology` | 1 | 0 | new | names a technical discipline or practice |
| `bioinformatics` | 1 | 0 | new | names a technical discipline or practice |
| `computational social science` | 0 | 0 | new | names a technical discipline or practice |
| `growth hacking` | 0 | 0 | new | names a technical discipline or practice |
| `tech stack` | 2 | 2 | new | names a technical discipline or practice |
| `tech industry` | 12 | 12 | new | names a technical discipline or practice |
| `big tech` | 6 | 4 | new | names a technical discipline or practice |
| `tech startup` | 98 | 43 | new | names a technical discipline or practice |
| `tech startups` | 130 | 106 | new | names a technical discipline or practice |
| `tech meetup` | 39 | 6 | kept | names a technical discipline or practice |
| `tech meetups` | 0 | 0 | new | names a technical discipline or practice |
| `tech community` | 28 | 4 | new | names a technical discipline or practice |
| `tech scene` | 0 | 0 | new | names a technical discipline or practice |
| `tech ecosystem` | 4 | 3 | new | names a technical discipline or practice |
| `tech conference` | 8 | 5 | new | names a technical discipline or practice |
| `tech jobs` | 0 | 0 | new | names a technical discipline or practice |
| `tech for good` | 0 | 0 | new | names a technical discipline or practice |
| `civic hacking` | 0 | 0 | new | names a technical discipline or practice |
| `hardware hacking` | 3 | 1 | kept | names a technical discipline or practice |
| `hardware startups` | 4 | 3 | new | names a technical discipline or practice |
| `hardware startup` | 0 | 0 | new | names a technical discipline or practice |
| `creative technology` | 3 | 3 | new | names a technical discipline or practice |
| `information architecture` | 0 | 0 | new | names a technical discipline or practice |
| `a11y` | 2 | 0 | new | names a technical discipline or practice |

#### languages (28)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `javascript` | 9 | 0 | kept | a programming language name with no common other meaning |
| `typescript` | 1 | 0 | kept | a programming language name with no common other meaning |
| `golang` | 8 | 1 | kept | a programming language name with no common other meaning |
| `kotlin` | 2 | 0 | kept | a programming language name with no common other meaning |
| `c++` | 3 | 1 | kept | a programming language name with no common other meaning |
| `php` | 9 | 3 | kept | a programming language name with no common other meaning |
| `perl` | 0 | 0 | kept | a programming language name with no common other meaning |
| `clojure` | 0 | 0 | kept | a programming language name with no common other meaning |
| `ocaml` | 0 | 0 | new | a programming language name with no common other meaning |
| `fortran` | 0 | 0 | new | a programming language name with no common other meaning |
| `cobol` | 0 | 0 | new | a programming language name with no common other meaning |
| `erlang` | 0 | 0 | new | a programming language name with no common other meaning |
| `objective-c` | 0 | 0 | new | a programming language name with no common other meaning |
| `solidity` | 0 | 0 | kept | a programming language name with no common other meaning |
| `webassembly` | 0 | 0 | kept | a programming language name with no common other meaning |
| `wasm` | 0 | 0 | new | a programming language name with no common other meaning |
| `sql` | 10 | 5 | kept | a programming language name with no common other meaning |
| `nosql` | 0 | 0 | new | a programming language name with no common other meaning |
| `graphql` | 0 | 0 | kept | a programming language name with no common other meaning |
| `matlab` | 1 | 1 | new | a programming language name with no common other meaning |
| `rustlang` | 0 | 0 | new | a programming language name with no common other meaning |
| `rust lang` | 0 | 0 | new | a programming language name with no common other meaning |
| `js` | 9 | 0 | new | a programming language name with no common other meaning |
| `node.js` | 0 | 0 | kept | a programming language name with no common other meaning |
| `nodejs` | 0 | 0 | kept | a programming language name with no common other meaning |
| `.net` | 5 | 1 | new | a programming language name with no common other meaning |
| `dotnet` | 0 | 0 | new | a programming language name with no common other meaning |
| `asp.net` | 0 | 0 | new | a programming language name with no common other meaning |

#### frameworks and libraries (38)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `react native` | 0 | 0 | new | a framework or library name with no common other meaning |
| `reactjs` | 0 | 0 | new | a framework or library name with no common other meaning |
| `react.js` | 0 | 0 | new | a framework or library name with no common other meaning |
| `vue.js` | 0 | 0 | new | a framework or library name with no common other meaning |
| `vuejs` | 0 | 0 | new | a framework or library name with no common other meaning |
| `next.js` | 0 | 0 | new | a framework or library name with no common other meaning |
| `nextjs` | 0 | 0 | new | a framework or library name with no common other meaning |
| `nuxt` | 0 | 0 | new | a framework or library name with no common other meaning |
| `angularjs` | 0 | 0 | new | a framework or library name with no common other meaning |
| `svelte` | 0 | 0 | new | a framework or library name with no common other meaning |
| `sveltekit` | 0 | 0 | new | a framework or library name with no common other meaning |
| `deno` | 0 | 0 | new | a framework or library name with no common other meaning |
| `htmx` | 1 | 0 | new | a framework or library name with no common other meaning |
| `tailwindcss` | 0 | 0 | new | a framework or library name with no common other meaning |
| `fastapi` | 0 | 0 | new | a framework or library name with no common other meaning |
| `spring boot` | 0 | 0 | new | a framework or library name with no common other meaning |
| `laravel` | 3 | 3 | kept | a framework or library name with no common other meaning |
| `symfony` | 0 | 0 | new | a framework or library name with no common other meaning |
| `ruby on rails` | 1 | 0 | kept | a framework or library name with no common other meaning |
| `blazor` | 0 | 0 | new | a framework or library name with no common other meaning |
| `swiftui` | 1 | 0 | new | a framework or library name with no common other meaning |
| `jetpack compose` | 0 | 0 | new | a framework or library name with no common other meaning |
| `three.js` | 0 | 0 | new | a framework or library name with no common other meaning |
| `webgl` | 0 | 0 | new | a framework or library name with no common other meaning |
| `webgpu` | 0 | 0 | new | a framework or library name with no common other meaning |
| `pytorch` | 5 | 2 | kept | a framework or library name with no common other meaning |
| `tensorflow` | 0 | 0 | kept | a framework or library name with no common other meaning |
| `keras` | 0 | 0 | new | a framework or library name with no common other meaning |
| `numpy` | 1 | 1 | new | a framework or library name with no common other meaning |
| `scikit-learn` | 0 | 0 | new | a framework or library name with no common other meaning |
| `jupyter` | 0 | 0 | new | a framework or library name with no common other meaning |
| `tidyverse` | 0 | 0 | new | a framework or library name with no common other meaning |
| `rstudio` | 0 | 0 | new | a framework or library name with no common other meaning |
| `unity3d` | 0 | 0 | new | a framework or library name with no common other meaning |
| `unreal engine` | 0 | 0 | kept | a framework or library name with no common other meaning |
| `pyspark` | 0 | 0 | new | a framework or library name with no common other meaning |
| `llama.cpp` | 0 | 0 | new | a framework or library name with no common other meaning |
| `mlx` | 0 | 0 | new | a framework or library name with no common other meaning |

#### platforms, infrastructure and tooling (94)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `kubernetes` | 10 | 2 | kept | a developer platform or tool name with no common other meaning |
| `k8s` | 3 | 0 | kept | a developer platform or tool name with no common other meaning |
| `docker` | 2 | 0 | kept | a developer platform or tool name with no common other meaning |
| `podman` | 1 | 1 | new | a developer platform or tool name with no common other meaning |
| `terraform` | 3 | 0 | kept | a developer platform or tool name with no common other meaning |
| `ansible` | 2 | 2 | new | a developer platform or tool name with no common other meaning |
| `pulumi` | 2 | 0 | new | a developer platform or tool name with no common other meaning |
| `hashicorp` | 2 | 1 | new | a developer platform or tool name with no common other meaning |
| `istio` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `argocd` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `opentelemetry` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `ebpf` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `grafana` | 3 | 0 | new | a developer platform or tool name with no common other meaning |
| `cloud native` | 5 | 0 | kept | a developer platform or tool name with no common other meaning |
| `cloud-native` | 5 | 0 | new | a developer platform or tool name with no common other meaning |
| `multi-cloud` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `hybrid cloud` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `cloud engineering` | 2 | 1 | new | a developer platform or tool name with no common other meaning |
| `amazon web services` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `microsoft azure` | 1 | 0 | new | a developer platform or tool name with no common other meaning |
| `azure ai` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `google cloud` | 19 | 2 | kept | a developer platform or tool name with no common other meaning |
| `oracle cloud` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `ibm cloud` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `cloudflare` | 5 | 3 | kept | a developer platform or tool name with no common other meaning |
| `digitalocean` | 2 | 0 | new | a developer platform or tool name with no common other meaning |
| `heroku` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `linode` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `akamai` | 3 | 1 | new | a developer platform or tool name with no common other meaning |
| `fastly` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `vercel` | 8 | 3 | new | a developer platform or tool name with no common other meaning |
| `netlify` | 1 | 0 | new | a developer platform or tool name with no common other meaning |
| `supabase` | 9 | 1 | new | a developer platform or tool name with no common other meaning |
| `firebase` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `fly.io` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `linux` | 28 | 3 | kept | a developer platform or tool name with no common other meaning |
| `unix` | 0 | 0 | kept | a developer platform or tool name with no common other meaning |
| `debian` | 1 | 0 | new | a developer platform or tool name with no common other meaning |
| `redhat` | 1 | 1 | new | a developer platform or tool name with no common other meaning |
| `nixos` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `freebsd` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `openbsd` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `zsh` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `neovim` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `emacs` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `vscode` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `vs code` | 1 | 0 | new | a developer platform or tool name with no common other meaning |
| `xcode` | 1 | 0 | new | a developer platform or tool name with no common other meaning |
| `android studio` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `git` | 6 | 0 | new | a developer platform or tool name with no common other meaning |
| `github` | 23 | 6 | kept | a developer platform or tool name with no common other meaning |
| `gitlab` | 0 | 0 | kept | a developer platform or tool name with no common other meaning |
| `bitbucket` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `apis` | 4 | 0 | kept | a developer platform or tool name with no common other meaning |
| `rest api` | 1 | 1 | new | a developer platform or tool name with no common other meaning |
| `grpc` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `websockets` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `oauth` | 1 | 0 | new | a developer platform or tool name with no common other meaning |
| `sdk` | 3 | 1 | new | a developer platform or tool name with no common other meaning |
| `sdks` | 1 | 1 | new | a developer platform or tool name with no common other meaning |
| `saas` | 24 | 8 | kept | a developer platform or tool name with no common other meaning |
| `paas` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `iaas` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `webflow` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `retool` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `airtable` | 3 | 0 | new | a developer platform or tool name with no common other meaning |
| `zapier` | 2 | 0 | new | a developer platform or tool name with no common other meaning |
| `n8n` | 15 | 2 | kept | a developer platform or tool name with no common other meaning |
| `jira` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `atlassian` | 9 | 2 | new | a developer platform or tool name with no common other meaning |
| `figma` | 28 | 12 | kept | a developer platform or tool name with no common other meaning |
| `datadog` | 6 | 2 | new | a developer platform or tool name with no common other meaning |
| `splunk` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `dynatrace` | 2 | 0 | new | a developer platform or tool name with no common other meaning |
| `pagerduty` | 1 | 0 | new | a developer platform or tool name with no common other meaning |
| `mulesoft` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `apigee` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `servicenow` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `salesforce admins` | 2 | 0 | new | a developer platform or tool name with no common other meaning |
| `salesforce admin` | 3 | 0 | new | a developer platform or tool name with no common other meaning |
| `salesforce developers` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `salesforce saturday` | 3 | 0 | new | a developer platform or tool name with no common other meaning |
| `agentforce` | 3 | 0 | new | a developer platform or tool name with no common other meaning |
| `watsonx` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `sagemaker` | 2 | 0 | new | a developer platform or tool name with no common other meaning |
| `vertex ai` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `amazon bedrock` | 5 | 0 | new | a developer platform or tool name with no common other meaning |
| `cncf` | 1 | 0 | new | a developer platform or tool name with no common other meaning |
| `openjs` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `mozilla` | 1 | 0 | new | a developer platform or tool name with no common other meaning |
| `firefox` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `chromium` | 0 | 0 | new | a developer platform or tool name with no common other meaning |
| `dweb` | 4 | 0 | kept | a developer platform or tool name with no common other meaning |
| `ipfs` | 0 | 0 | new | a developer platform or tool name with no common other meaning |

#### data and databases (60)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `data science` | 33 | 24 | kept | a data discipline or database name with no common other meaning |
| `data engineering` | 9 | 2 | kept | a data discipline or database name with no common other meaning |
| `data analytics` | 10 | 4 | kept | a data discipline or database name with no common other meaning |
| `data analysis` | 6 | 4 | new | a data discipline or database name with no common other meaning |
| `big data` | 1 | 0 | kept | a data discipline or database name with no common other meaning |
| `data visualization` | 2 | 2 | kept | a data discipline or database name with no common other meaning |
| `data viz` | 3 | 1 | new | a data discipline or database name with no common other meaning |
| `dataviz` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `data platform` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `data platforms` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `data infrastructure` | 3 | 0 | new | a data discipline or database name with no common other meaning |
| `data pipeline` | 1 | 0 | new | a data discipline or database name with no common other meaning |
| `data pipelines` | 1 | 0 | new | a data discipline or database name with no common other meaning |
| `data mesh` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `data lake` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `data lakehouse` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `data warehouse` | 1 | 0 | new | a data discipline or database name with no common other meaning |
| `data warehousing` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `data governance` | 6 | 1 | new | a data discipline or database name with no common other meaning |
| `stream processing` | 0 | 0 | kept | a data discipline or database name with no common other meaning |
| `business intelligence` | 1 | 1 | new | a data discipline or database name with no common other meaning |
| `power bi` | 10 | 1 | new | a data discipline or database name with no common other meaning |
| `sports analytics` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `postgres` | 6 | 2 | kept | a data discipline or database name with no common other meaning |
| `postgresql` | 4 | 1 | kept | a data discipline or database name with no common other meaning |
| `mysql` | 0 | 0 | kept | a data discipline or database name with no common other meaning |
| `sqlite` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `mariadb` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `mongodb` | 13 | 2 | kept | a data discipline or database name with no common other meaning |
| `redis` | 0 | 0 | kept | a data discipline or database name with no common other meaning |
| `valkey` | 3 | 2 | kept | a data discipline or database name with no common other meaning |
| `scylladb` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `cockroachdb` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `neo4j` | 6 | 0 | new | a data discipline or database name with no common other meaning |
| `clickhouse` | 6 | 1 | kept | a data discipline or database name with no common other meaning |
| `duckdb` | 2 | 0 | kept | a data discipline or database name with no common other meaning |
| `motherduck` | 1 | 0 | new | a data discipline or database name with no common other meaning |
| `databricks` | 11 | 1 | kept | a data discipline or database name with no common other meaning |
| `bigquery` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `dagster` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `apache kafka` | 1 | 0 | kept | a data discipline or database name with no common other meaning |
| `kafka streams` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `flink` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `apache flink` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `apache spark` | 1 | 0 | kept | a data discipline or database name with no common other meaning |
| `hadoop` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `apache iceberg` | 1 | 0 | new | a data discipline or database name with no common other meaning |
| `elasticsearch` | 5 | 0 | new | a data discipline or database name with no common other meaning |
| `opensearch` | 2 | 2 | kept | a data discipline or database name with no common other meaning |
| `solr` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `kibana` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `datafusion` | 1 | 0 | kept | a data discipline or database name with no common other meaning |
| `vector database` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `vector databases` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `vector db` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `vector search` | 1 | 0 | new | a data discipline or database name with no common other meaning |
| `weaviate` | 0 | 0 | new | a data discipline or database name with no common other meaning |
| `qdrant` | 3 | 2 | new | a data discipline or database name with no common other meaning |
| `milvus` | 1 | 0 | new | a data discipline or database name with no common other meaning |
| `zilliz` | 0 | 0 | new | a data discipline or database name with no common other meaning |

#### ai and ml: concepts and practice (94)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `machine learning` | 27 | 8 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ml` | 16 | 4 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai/ml` | 32 | 4 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ml/ai` | 1 | 1 | new | names an AI/ML technique or practice; no non-tech meaning |
| `reinforcement learning` | 1 | 1 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `neural network` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `neural networks` | 4 | 2 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `neural nets` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `natural language processing` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `computer vision` | 8 | 0 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `generative ai` | 12 | 5 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `genai` | 16 | 4 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `gen ai` | 6 | 2 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `gen-ai` | 6 | 2 | new | names an AI/ML technique or practice; no non-tech meaning |
| `llms` | 20 | 9 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `large language model` | 2 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `large language models` | 1 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `small language models` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `foundation model` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `foundation models` | 0 | 0 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `frontier model` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `frontier models` | 2 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `frontier ai` | 4 | 2 | new | names an AI/ML technique or practice; no non-tech meaning |
| `open models` | 7 | 0 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `open-weight` | 6 | 2 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `open weights` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `diffusion models` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `embeddings` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `retrieval augmented generation` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `retrieval-augmented generation` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `graphrag` | 1 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `finetuning` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `quantization` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `pretraining` | 1 | 1 | new | names an AI/ML technique or practice; no non-tech meaning |
| `post-training` | 3 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `rlhf` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `cpu` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `cpus` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `spatial intelligence` | 1 | 1 | new | names an AI/ML technique or practice; no non-tech meaning |
| `evals` | 15 | 4 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `llm inference` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai inference` | 1 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `inference engine` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `compute` | 32 | 10 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `gpu` | 7 | 1 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `gpus` | 3 | 0 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `tpu` | 1 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `tpus` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `cuda` | 1 | 1 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai agent` | 51 | 22 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai agents` | 143 | 29 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `agentic` | 228 | 68 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `agentics` | 12 | 1 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `multi-agent` | 12 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `multiagent` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `autonomous agents` | 4 | 1 | new | names an AI/ML technique or practice; no non-tech meaning |
| `agent framework` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `agent frameworks` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `model context protocol` | 1 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `mcp` | 28 | 3 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `a2a` | 2 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `context engineering` | 6 | 3 | new | names an AI/ML technique or practice; no non-tech meaning |
| `prompt engineering` | 10 | 1 | new | names an AI/ML technique or practice; no non-tech meaning |
| `prompt injection` | 2 | 1 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai engineering` | 11 | 2 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai developers` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai startup` | 42 | 8 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai startups` | 36 | 9 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai founder` | 13 | 5 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai founders` | 31 | 12 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai builder` | 26 | 2 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai builders` | 77 | 24 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai hackers` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai safety` | 72 | 20 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai security` | 38 | 15 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai alignment` | 1 | 0 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `interpretability` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai infrastructure` | 13 | 4 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai infra` | 12 | 6 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai research` | 7 | 2 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai researchers` | 7 | 3 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `ai hardware` | 4 | 2 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai chips` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai model` | 3 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai models` | 4 | 1 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai-native` | 29 | 11 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai native` | 29 | 11 | new | names an AI/ML technique or practice; no non-tech meaning |
| `physical ai` | 113 | 42 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `embodied ai` | 8 | 3 | new | names an AI/ML technique or practice; no non-tech meaning |
| `physical intelligence` | 3 | 1 | kept | names an AI/ML technique or practice; no non-tech meaning |
| `artificial general intelligence` | 0 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `superintelligence` | 6 | 4 | new | names an AI/ML technique or practice; no non-tech meaning |
| `red teaming` | 1 | 0 | new | names an AI/ML technique or practice; no non-tech meaning |
| `ai red teaming` | 2 | 1 | new | names an AI/ML technique or practice; no non-tech meaning |

#### ai and ml: models, products and agent frameworks (52)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `gpt` | 3 | 1 | kept | an AI model, product or framework name with no common other meaning |
| `openai` | 61 | 19 | kept | an AI model, product or framework name with no common other meaning |
| `anthropic` | 22 | 5 | kept | an AI model, product or framework name with no common other meaning |
| `claude code` | 47 | 9 | kept | an AI model, product or framework name with no common other meaning |
| `claude agent sdk` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `deepmind` | 4 | 0 | new | an AI model, product or framework name with no common other meaning |
| `google deepmind` | 2 | 0 | new | an AI model, product or framework name with no common other meaning |
| `xai` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `grok` | 26 | 17 | new | an AI model, product or framework name with no common other meaning |
| `mistral ai` | 3 | 0 | new | an AI model, product or framework name with no common other meaning |
| `deepseek` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `qwen` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `midjourney` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `stable diffusion` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `dall-e` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `elevenlabs` | 5 | 2 | new | an AI model, product or framework name with no common other meaning |
| `notebooklm` | 1 | 0 | new | an AI model, product or framework name with no common other meaning |
| `llama stack` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `hugging face` | 2 | 1 | kept | an AI model, product or framework name with no common other meaning |
| `huggingface` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `langchain` | 8 | 0 | kept | an AI model, product or framework name with no common other meaning |
| `langgraph` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `llamaindex` | 2 | 0 | new | an AI model, product or framework name with no common other meaning |
| `crewai` | 1 | 0 | new | an AI model, product or framework name with no common other meaning |
| `autogen` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `dspy` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `pydantic` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `semantic kernel` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `smolagents` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `mastra` | 2 | 1 | new | an AI model, product or framework name with no common other meaning |
| `langfuse` | 3 | 0 | new | an AI model, product or framework name with no common other meaning |
| `vllm` | 2 | 0 | kept | an AI model, product or framework name with no common other meaning |
| `sglang` | 20 | 6 | kept | an AI model, product or framework name with no common other meaning |
| `ollama` | 0 | 0 | kept | an AI model, product or framework name with no common other meaning |
| `replit` | 8 | 0 | kept | an AI model, product or framework name with no common other meaning |
| `openai codex` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `codex cli` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `bolt.new` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `v0` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `scale ai` | 1 | 1 | new | an AI model, product or framework name with no common other meaning |
| `together ai` | 4 | 0 | new | an AI model, product or framework name with no common other meaning |
| `fireworks ai` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `groq` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `cerebras` | 2 | 0 | new | an AI model, product or framework name with no common other meaning |
| `sambanova` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `coreweave` | 3 | 0 | new | an AI model, product or framework name with no common other meaning |
| `lambda labs` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `runpod` | 2 | 0 | new | an AI model, product or framework name with no common other meaning |
| `baseten` | 1 | 1 | new | an AI model, product or framework name with no common other meaning |
| `anyscale` | 2 | 0 | new | an AI model, product or framework name with no common other meaning |
| `wandb` | 0 | 0 | new | an AI model, product or framework name with no common other meaning |
| `arize` | 5 | 1 | new | an AI model, product or framework name with no common other meaning |

#### tech companies and investors (39)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `vmware` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `browserstack` | 6 | 3 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `dynamics 365` | 1 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `nvidia` | 32 | 10 | kept | a tech company, lab or tech investor whose name has no common other meaning |
| `qualcomm` | 1 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `tsmc` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `broadcom` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `ibm` | 9 | 3 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `cisco` | 5 | 4 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `lenovo` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `palantir` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `twilio` | 3 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `workos` | 7 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `auth0` | 5 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `okta` | 5 | 2 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `brex` | 3 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `stripe sessions` | 0 | 0 | new | Stripe's conference |
| `crowdstrike` | 1 | 1 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `fortinet` | 1 | 1 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `zscaler` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `palo alto networks` | 1 | 1 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `snyk` | 1 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `jetbrains` | 1 | 1 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `y combinator` | 1 | 1 | kept | a tech company, lab or tech investor whose name has no common other meaning |
| `techstars` | 8 | 6 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `500 global` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `masschallenge` | 1 | 1 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `alchemist accelerator` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `a16z` | 11 | 3 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `andreessen horowitz` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `kleiner perkins` | 1 | 1 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `general catalyst` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `index ventures` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `khosla ventures` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `bessemer venture partners` | 1 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `softbank` | 1 | 1 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `south park commons` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `hf0` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |
| `creative destruction lab` | 0 | 0 | new | a tech company, lab or tech investor whose name has no common other meaning |

#### security (34)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `cybersecurity` | 96 | 61 | kept | names a security discipline or practice in computing |
| `cyber security` | 11 | 9 | kept | names a security discipline or practice in computing |
| `cyber-security` | 11 | 9 | new | names a security discipline or practice in computing |
| `infosec` | 11 | 6 | kept | names a security discipline or practice in computing |
| `information security` | 1 | 0 | new | names a security discipline or practice in computing |
| `appsec` | 5 | 2 | kept | names a security discipline or practice in computing |
| `application security` | 0 | 0 | new | names a security discipline or practice in computing |
| `security meetup` | 4 | 3 | kept | names a security discipline or practice in computing |
| `shecurity` | 0 | 0 | kept | names a security discipline or practice in computing |
| `isaca` | 4 | 3 | kept | names a security discipline or practice in computing |
| `isc2` | 5 | 4 | new | names a security discipline or practice in computing |
| `threat modeling` | 0 | 0 | kept | names a security discipline or practice in computing |
| `threat modelling` | 0 | 0 | new | names a security discipline or practice in computing |
| `threat hunting` | 0 | 0 | new | names a security discipline or practice in computing |
| `threat intelligence` | 1 | 0 | new | names a security discipline or practice in computing |
| `ethical hacking` | 0 | 0 | kept | names a security discipline or practice in computing |
| `penetration testing` | 0 | 0 | kept | names a security discipline or practice in computing |
| `pentest` | 0 | 0 | kept | names a security discipline or practice in computing |
| `pentesting` | 0 | 0 | new | names a security discipline or practice in computing |
| `bug bounty` | 0 | 0 | new | names a security discipline or practice in computing |
| `siem` | 1 | 0 | new | names a security discipline or practice in computing |
| `zero trust` | 3 | 0 | kept | names a security discipline or practice in computing |
| `malware` | 2 | 1 | new | names a security discipline or practice in computing |
| `ransomware` | 4 | 4 | new | names a security discipline or practice in computing |
| `cyberattack` | 0 | 0 | kept | names a security discipline or practice in computing |
| `cyberattacks` | 1 | 0 | kept | names a security discipline or practice in computing |
| `osint` | 1 | 1 | kept | names a security discipline or practice in computing |
| `cloud security` | 7 | 2 | kept | names a security discipline or practice in computing |
| `cryptography` | 1 | 1 | new | names a security discipline or practice in computing |
| `post-quantum` | 1 | 1 | new | names a security discipline or practice in computing |
| `privacy engineering` | 0 | 0 | new | names a security discipline or practice in computing |
| `secops` | 1 | 1 | new | names a security discipline or practice in computing |
| `dfir` | 0 | 0 | new | names a security discipline or practice in computing |
| `security engineering` | 2 | 0 | new | names a security discipline or practice in computing |

#### hardware, embedded and robotics (44)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `robotics` | 164 | 103 | kept | names a hardware or robotics technology with no common other meaning |
| `humanoid` | 8 | 3 | kept | names a hardware or robotics technology with no common other meaning |
| `humanoids` | 5 | 1 | new | names a hardware or robotics technology with no common other meaning |
| `humanoid robots` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `autonomous vehicles` | 1 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `self-driving` | 5 | 1 | new | names a hardware or robotics technology with no common other meaning |
| `lidar` | 1 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `uav` | 4 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `uavs` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `ros2` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `ros 2` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `ros meetup` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `semiconductor` | 5 | 2 | kept | names a hardware or robotics technology with no common other meaning |
| `semiconductors` | 2 | 2 | kept | names a hardware or robotics technology with no common other meaning |
| `chip design` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `asic` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `fpga` | 0 | 0 | kept | names a hardware or robotics technology with no common other meaning |
| `fpgas` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `risc-v` | 1 | 0 | kept | names a hardware or robotics technology with no common other meaning |
| `vlsi` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `firmware` | 0 | 0 | kept | names a hardware or robotics technology with no common other meaning |
| `iot` | 2 | 0 | kept | names a hardware or robotics technology with no common other meaning |
| `internet of things` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `arduino` | 19 | 8 | kept | names a hardware or robotics technology with no common other meaning |
| `raspberry pi` | 7 | 2 | kept | names a hardware or robotics technology with no common other meaning |
| `esp32` | 2 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `microcontroller` | 1 | 0 | kept | names a hardware or robotics technology with no common other meaning |
| `microcontrollers` | 0 | 0 | kept | names a hardware or robotics technology with no common other meaning |
| `mcus` | 1 | 1 | new | names a hardware or robotics technology with no common other meaning |
| `pcb design` | 1 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `circuit design` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `additive manufacturing` | 6 | 5 | new | names a hardware or robotics technology with no common other meaning |
| `hackerspace` | 1 | 0 | kept | names a hardware or robotics technology with no common other meaning |
| `hackaday` | 1 | 0 | kept | names a hardware or robotics technology with no common other meaning |
| `hardtech` | 2 | 1 | kept | names a hardware or robotics technology with no common other meaning |
| `hard tech` | 13 | 5 | kept | names a hardware or robotics technology with no common other meaning |
| `hard-tech` | 13 | 5 | new | names a hardware or robotics technology with no common other meaning |
| `tough tech` | 21 | 10 | kept | names a hardware or robotics technology with no common other meaning |
| `deep tech` | 33 | 17 | kept | names a hardware or robotics technology with no common other meaning |
| `deeptech` | 17 | 7 | kept | names a hardware or robotics technology with no common other meaning |
| `neurotech` | 4 | 3 | new | names a hardware or robotics technology with no common other meaning |
| `neurotechnology` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `brain-computer interface` | 0 | 0 | new | names a hardware or robotics technology with no common other meaning |
| `bci` | 1 | 0 | new | names a hardware or robotics technology with no common other meaning |

#### design and product (software) (14)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `ux` | 39 | 11 | kept | names software design or product work specifically |
| `ui/ux` | 1 | 1 | kept | names software design or product work specifically |
| `ux/ui` | 3 | 1 | kept | names software design or product work specifically |
| `ux design` | 2 | 1 | kept | names software design or product work specifically |
| `ui design` | 1 | 0 | kept | names software design or product work specifically |
| `ux research` | 5 | 2 | kept | names software design or product work specifically |
| `uxr` | 4 | 2 | new | names software design or product work specifically |
| `ixd` | 0 | 0 | new | names software design or product work specifically |
| `interaction design` | 0 | 0 | kept | names software design or product work specifically |
| `design systems` | 1 | 1 | kept | names software design or product work specifically |
| `design system` | 2 | 0 | new | names software design or product work specifically |
| `product builders` | 3 | 1 | kept | names software design or product work specifically |
| `product-led` | 0 | 0 | new | names software design or product work specifically |
| `product-led growth` | 0 | 0 | new | names software design or product work specifically |

#### crypto and web3 (building) (24)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `web3` | 5 | 4 | kept | names blockchain technology or a developer ecosystem rather than coins as investments |
| `blockchain` | 120 | 70 | kept | names blockchain technology or a developer ecosystem rather than coins as investments |
| `ethereum` | 2 | 1 | kept | names blockchain technology or a developer ecosystem rather than coins as investments |
| `ethdenver` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `ethglobal` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `solana` | 1 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `polkadot` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `aptos` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `starknet` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `chainlink` | 1 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `uniswap` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `farcaster` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `nostr` | 1 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `lightning network` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `crypto builders` | 0 | 0 | kept | names blockchain technology or a developer ecosystem rather than coins as investments |
| `smart contract` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `smart contracts` | 0 | 0 | kept | names blockchain technology or a developer ecosystem rather than coins as investments |
| `zero knowledge` | 1 | 0 | kept | names blockchain technology or a developer ecosystem rather than coins as investments |
| `zk` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `zkp` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `onchain` | 2 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `on-chain` | 1 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `dapp` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |
| `dapps` | 0 | 0 | new | names blockchain technology or a developer ecosystem rather than coins as investments |

#### xr and spatial (11)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `vr` | 8 | 7 | kept | names an immersive-computing technology |
| `xr` | 6 | 3 | kept | names an immersive-computing technology |
| `ar/vr` | 4 | 3 | new | names an immersive-computing technology |
| `vr/ar` | 2 | 2 | new | names an immersive-computing technology |
| `virtual reality` | 0 | 0 | kept | names an immersive-computing technology |
| `augmented reality` | 0 | 0 | kept | names an immersive-computing technology |
| `mixed reality` | 0 | 0 | kept | names an immersive-computing technology |
| `android xr` | 1 | 0 | kept | names an immersive-computing technology |
| `vision pro` | 0 | 0 | new | names an immersive-computing technology |
| `webxr` | 0 | 0 | new | names an immersive-computing technology |
| `openxr` | 0 | 0 | new | names an immersive-computing technology |

#### tech sectors (<domain> tech) (58)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `fintech` | 123 | 33 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `fin tech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `regtech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `insurtech` | 4 | 2 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `insurance tech` | 1 | 1 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `proptech` | 6 | 5 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `real estate tech` | 1 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `legaltech` | 0 | 0 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `legal tech` | 2 | 2 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `govtech` | 1 | 0 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `gov tech` | 3 | 3 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `civic tech` | 16 | 3 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `edtech` | 9 | 8 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `ed tech` | 1 | 1 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `hrtech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `hr tech` | 4 | 4 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `martech` | 4 | 4 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `adtech` | 6 | 6 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `ad tech` | 1 | 1 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `agtech` | 1 | 0 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `ag tech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `agritech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `foodtech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `food tech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `retail tech` | 1 | 1 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `retailtech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `travel tech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `traveltech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `sports tech` | 4 | 4 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `sportstech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `music tech` | 3 | 2 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `musictech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `fashion tech` | 1 | 1 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `fashiontech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `wellness tech` | 2 | 2 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `mental health tech` | 2 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `healthtech` | 80 | 45 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `health tech` | 16 | 11 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `digital health` | 14 | 8 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `techbio` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `femtech` | 0 | 0 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `climate tech` | 20 | 6 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `climatetech` | 4 | 3 | kept | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `cleantech` | 4 | 2 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `clean tech` | 1 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `energy tech` | 2 | 1 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `energytech` | 1 | 1 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `construction tech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `contech` | 4 | 3 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `defense tech` | 12 | 9 | from HINT | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `space tech` | 1 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `spacetech` | 2 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `age tech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `agetech` | 1 | 1 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `nonprofit tech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `nptech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `civictech` | 0 | 0 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |
| `aectech` | 3 | 1 | new | a sector name built on "tech" where "tech" can only mean technology, not a technician |

### HINT


#### ai, bare and consumer-facing (41)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `ai` | 3671 | 1744 | kept | AI by name, but also used by consumer classes, small-business seminars and spam |
| `a.i.` | 13 | 9 | kept | AI by name, but also used by consumer classes, small-business seminars and spam |
| `artificial intelligence` | 38 | 13 | kept | AI by name, but also used by consumer classes, small-business seminars and spam |
| `ia` | 24 | 10 | kept | French/Spanish for AI; also the Iowa abbreviation |
| `chatgpt` | 19 | 11 | kept | AI by name, but also used by consumer classes, small-business seminars and spam |
| `claude` | 183 | 34 | kept | also a first name (Claude Monet) |
| `gemini` | 18 | 1 | kept | also the zodiac sign |
| `copilot` | 13 | 5 | kept | also an aircraft co-pilot |
| `perplexity` | 4 | 1 | new | everyday word |
| `llama` | 2 | 0 | new | also the animal (llama walks) |
| `mistral` | 2 | 0 | new | also a wind and restaurant name |
| `sora` | 0 | 0 | new | also a first name |
| `kimi` | 1 | 1 | new | also a first name |
| `devin` | 5 | 3 | new | also a first name |
| `manus` | 1 | 1 | new | everyday Latin word, brand |
| `cursor` | 4 | 3 | new | everyday word |
| `windsurf` | 0 | 0 | new | also the water sport |
| `lovable` | 22 | 5 | new | everyday word |
| `cohere` | 3 | 2 | new | everyday verb |
| `codex` | 18 | 2 | from SURE | also a manuscript (book-arts fairs) |
| `llm` | 20 | 6 | from SURE | also the LL.M. law degree (law-school info sessions) |
| `inference` | 27 | 5 | from SURE | also logic and statistics (philosophy colloquia) |
| `neural` | 0 | 0 | from SURE | also neuroscience seminars |
| `deep learning` | 4 | 3 | from SURE | also an education framework (teacher development) |
| `model training` | 0 | 0 | from SURE | also fashion-model training |
| `fine-tuning` | 2 | 1 | from SURE | everyday: fine-tuning your pitch |
| `fine tuning` | 2 | 1 | new | everyday |
| `rag` | 8 | 2 | from SURE | also a rag quilt, rag rug |
| `transformers` | 2 | 0 | new | also electrical transformers, the films |
| `multimodal` | 7 | 2 | new | also multimodal transportation |
| `nlp` | 0 | 0 | new | also neuro-linguistic programming (coaching) |
| `rl` | 8 | 2 | new | abbreviation with other uses |
| `agi` | 14 | 4 | kept | also adjusted gross income (tax seminars) |
| `responsible ai` | 14 | 5 | new | AI policy for general audiences |
| `ai ethics` | 5 | 2 | new | AI policy for general audiences |
| `ai governance` | 12 | 6 | new | AI policy for general audiences |
| `ai policy` | 4 | 0 | new | policy, not building |
| `lora` | 0 | 0 | new | also a first name |
| `distillation` | 0 | 0 | new | also spirits distillation |
| `benchmarks` | 3 | 0 | new | everyday word |
| `paper reading` | 9 | 0 | new | also literary reading groups |

#### everyday-word languages, frameworks and tools (62)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `python` | 48 | 17 | from SURE | also the snake (python challenge, ball pythons) and Monty Python |
| `java` | 15 | 7 | kept | also coffee (Java Joggers) |
| `ruby` | 23 | 2 | kept | also the gem and a first name |
| `rust` | 29 | 2 | kept | also corrosion, the Rust Belt |
| `swift` | 6 | 1 | kept | also the bird, Taylor Swift |
| `go meetup` | 2 | 0 | kept | Go is also the board game |
| `gophers` | 0 | 0 | kept | also the Minnesota Gophers |
| `react` | 7 | 1 | kept | everyday verb |
| `rails` | 9 | 5 | kept | also railways, rails-to-trails |
| `django` | 1 | 0 | new | also Django Reinhardt (jazz festivals) |
| `flask` | 0 | 0 | new | everyday word |
| `elixir` | 2 | 2 | new | everyday word (cocktail menus) |
| `scala` | 4 | 3 | new | La Scala, place names |
| `haskell` | 1 | 1 | from SURE | also a surname and place |
| `lisp` | 0 | 0 | new | everyday word |
| `c#` | 2 | 0 | from SURE | also the musical key in concert titles |
| `flutter` | 2 | 1 | new | everyday word |
| `dart` | 0 | 0 | new | also darts |
| `angular` | 0 | 0 | new | everyday word |
| `vue` | 0 | 0 | new | also a cinema and venue name |
| `node` | 1 | 0 | new | everyday word |
| `kafka` | 0 | 0 | new | also Franz Kafka (reading groups) |
| `airflow` | 3 | 3 | new | everyday word |
| `snowflake` | 17 | 1 | new | everyday word |
| `dbt` | 6 | 5 | new | also dialectical behaviour therapy |
| `tableau` | 0 | 0 | new | everyday word |
| `pandas` | 1 | 0 | new | also the animal |
| `godot` | 5 | 0 | new | also Waiting for Godot (theatre) |
| `blender` | 4 | 2 | new | also the appliance |
| `fedora` | 0 | 0 | new | also the hat |
| `red hat` | 5 | 2 | new | also the Red Hat Society social clubs |
| `prometheus` | 1 | 0 | new | also the myth |
| `sentry` | 3 | 0 | new | everyday word |
| `vim` | 1 | 1 | new | everyday word (vim and vigour) |
| `cassandra` | 0 | 0 | new | also a first name |
| `tailwind` | 0 | 0 | new | everyday word |
| `wordpress` | 9 | 8 | new | also small-business website classes |
| `woocommerce` | 1 | 1 | new | also small-business store classes |
| `drupal` | 4 | 1 | new | tech, kept hint for consistency with wordpress |
| `shopify` | 2 | 0 | new | also seller and dropshipping classes |
| `api` | 5 | 2 | from SURE | also Asian and Pacific Islander (API heritage events) |
| `aws` | 117 | 27 | from SURE | also the American Welding Society (welding certification classes) |
| `azure` | 7 | 1 | from SURE | also a colour and venue name |
| `gcp` | 1 | 0 | from SURE | also Good Clinical Practice (clinical-research training) |
| `acm` | 5 | 1 | from SURE | also the Academy of Country Music |
| `pcb` | 1 | 0 | from SURE | also polychlorinated biphenyls (environmental hearings) |
| `colm` | 21 | 3 | from SURE | also a first name |
| `acl` | 0 | 0 | new | also the knee ligament (sports medicine) |
| `gerrit` | 1 | 1 | from SURE | also a first name |
| `eda` | 0 | 0 | new | also the Economic Development Administration |
| `front-end` | 0 | 0 | from SURE | also a front-end loader (equipment classes) |
| `front end` | 0 | 0 | new | everyday |
| `ios` | 4 | 1 | kept | also industrial outdoor storage |
| `android` | 6 | 3 | kept | consumer smartphone classes |
| `website` | 20 | 7 | kept | small-business how-tos |
| `app` | 43 | 12 | kept | everyday |
| `apps` | 33 | 8 | kept | everyday |
| `mobile app` | 4 | 1 | new | consumer how-tos |
| `database` | 7 | 4 | kept | also a contact list |
| `databases` | 0 | 0 | kept | also library and genealogy databases |
| `algorithms` | 6 | 2 | kept | also social-media literacy talks |
| `user group` | 44 | 28 | new | also used by non-tech product and hobby groups |

#### loose tech words (69)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `tech` | 1059 | 581 | kept | also a technician (nail tech, vet tech) and university names |
| `technology` | 160 | 112 | kept | also "technology for seniors" classes |
| `technologies` | 12 | 7 | new | means tech in most titles, but has a common non-tech use |
| `tech talk` | 31 | 16 | kept | also trade-show and library "tech talks" |
| `tech talks` | 11 | 2 | new | means tech in most titles, but has a common non-tech use |
| `techtalk` | 6 | 1 | new | means tech in most titles, but has a common non-tech use |
| `security` | 97 | 45 | new | also Social Security, food security, security guards |
| `cybernetics` | 2 | 1 | new | also a social-science tradition |
| `digital transformation` | 2 | 2 | new | business-consulting phrase |
| `intelligence artificielle` | 3 | 1 | new | French for AI; same standing as ai |
| `tech networking` | 146 | 122 | kept | templated general-business networking |
| `tech careers` | 0 | 0 | kept | also trade-school technician careers |
| `code` | 212 | 61 | kept | dress code, building code, promo code |
| `coding` | 70 | 40 | from SURE | also medical coding |
| `coders` | 7 | 5 | from SURE | also medical coders |
| `programming` | 8 | 3 | from SURE | also youth, public and campus event programming |
| `developer` | 14 | 3 | from SURE | also real-estate and business developers |
| `developers` | 29 | 6 | from SURE | also real-estate developers |
| `dev` | 65 | 14 | from SURE | also biz dev |
| `dev day` | 1 | 0 | new | also professional development days |
| `game developer` | 4 | 0 | from SURE | also board-game developers |
| `game developers` | 5 | 4 | from SURE | also board-game developers |
| `game development` | 13 | 2 | from SURE | also board-game development |
| `game design` | 2 | 1 | new | also board-game design |
| `engineer` | 26 | 15 | kept | other engineering fields |
| `engineers` | 22 | 13 | kept | other engineering fields |
| `engineering` | 202 | 152 | kept | other fields; Inner Engineering (meditation) |
| `engineering managers` | 0 | 0 | new | usually software, not always |
| `engineering manager` | 0 | 0 | new | means tech in most titles, but has a common non-tech use |
| `engineering leaders` | 16 | 5 | new | usually software, not always |
| `engineering leadership` | 1 | 0 | new | means tech in most titles, but has a common non-tech use |
| `staff engineer` | 0 | 0 | new | also other engineering fields |
| `staff engineers` | 0 | 0 | new | means tech in most titles, but has a common non-tech use |
| `electrical engineering` | 0 | 0 | new | an adjacent engineering field |
| `hack` | 97 | 29 | kept | life hack |
| `hacks` | 31 | 9 | kept | life hacks |
| `hacking` | 10 | 6 | kept | growth/travel/bio hacking |
| `hacker` | 9 | 3 | kept | also golf slang, Hacker-Pschorr beer |
| `hackers` | 8 | 5 | kept | also travel hackers |
| `capture the flag` | 3 | 2 | from SURE | also the outdoor game |
| `cloud` | 79 | 30 | kept | everyday |
| `agent` | 174 | 67 | kept | real-estate and insurance agents |
| `agents` | 189 | 60 | kept | real-estate and insurance agents |
| `cyber` | 78 | 42 | kept | Cyber Monday; consumer cyber-safety talks |
| `quantum` | 50 | 40 | kept | quantum healing, quantum leap |
| `infrastructure` | 58 | 29 | kept | civil and water infrastructure |
| `hardware` | 77 | 25 | kept | hardware store |
| `electronics` | 42 | 28 | kept | electronics recycling days |
| `embedded` | 1 | 0 | kept | everyday |
| `computer` | 18 | 13 | kept | consumer computer classes |
| `computers` | 3 | 1 | kept | consumer |
| `computing` | 14 | 7 | kept | general |
| `automation` | 51 | 23 | kept | industrial and home automation |
| `data` | 210 | 75 | kept | everyday |
| `analytics` | 42 | 25 | kept | templated business-analysis courses |
| `data center` | 10 | 7 | kept | civic hearings |
| `data centers` | 11 | 8 | kept | civic hearings |
| `datacenter` | 0 | 0 | kept | means tech in most titles, but has a common non-tech use |
| `datacenters` | 3 | 2 | kept | means tech in most titles, but has a common non-tech use |
| `data privacy` | 1 | 1 | new | consumer talks |
| `stem` | 24 | 19 | kept | children's education |
| `geeks` | 12 | 11 | kept | loose (payment geeks) |
| `nerds` | 6 | 3 | new | loose (science nights) |
| `digital twin` | 2 | 1 | new | also used in manufacturing |
| `shipping` | 9 | 1 | kept | everyday: logistics |
| `ship it` | 8 | 3 | kept | everyday |
| `sandboxes` | 2 | 0 | kept | everyday |
| `solder` | 2 | 0 | kept | jewellery soldering |
| `chips` | 3 | 2 | new | also food |

#### crowds and roles not necessarily tech (29)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `founder` | 432 | 188 | kept | names a crowd or role found in tech but not only there |
| `founders` | 832 | 362 | kept | names a crowd or role found in tech but not only there |
| `cofounder` | 17 | 2 | kept | names a crowd or role found in tech but not only there |
| `co-founder` | 29 | 13 | kept | names a crowd or role found in tech but not only there |
| `cofounders` | 0 | 0 | new | names a crowd or role found in tech but not only there |
| `co-founders` | 1 | 0 | new | names a crowd or role found in tech but not only there |
| `startup` | 740 | 352 | kept | names a crowd or role found in tech but not only there |
| `startups` | 334 | 179 | kept | names a crowd or role found in tech but not only there |
| `start-up` | 5 | 5 | kept | names a crowd or role found in tech but not only there |
| `start-ups` | 31 | 20 | kept | names a crowd or role found in tech but not only there |
| `entrepreneur` | 119 | 105 | kept | names a crowd or role found in tech but not only there |
| `entrepreneurs` | 361 | 300 | kept | names a crowd or role found in tech but not only there |
| `builder` | 79 | 24 | kept | also home builders |
| `builders` | 181 | 75 | kept | also home builders |
| `maker` | 9 | 2 | kept | also crafts |
| `makers` | 8 | 4 | kept | also crafts |
| `product manager` | 0 | 0 | from SURE | also non-software products |
| `product managers` | 2 | 0 | from SURE | names a crowd or role found in tech but not only there |
| `product management` | 6 | 1 | from SURE | names a crowd or role found in tech but not only there |
| `product people` | 1 | 0 | kept | names a crowd or role found in tech but not only there |
| `product leaders` | 7 | 3 | kept | names a crowd or role found in tech but not only there |
| `product marketing` | 1 | 1 | kept | names a crowd or role found in tech but not only there |
| `product design` | 11 | 7 | from SURE | also industrial product design |
| `product designers` | 0 | 0 | new | names a crowd or role found in tech but not only there |
| `cio` | 3 | 1 | kept | also chief investment officer |
| `gtm` | 105 | 44 | kept | sales and go-to-market crowd |
| `go-to-market` | 5 | 0 | new | names a crowd or role found in tech but not only there |
| `solo founders` | 0 | 0 | new | names a crowd or role found in tech but not only there |
| `indie makers` | 0 | 0 | new | names a crowd or role found in tech but not only there |

#### startup and investor vocabulary (22)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `vc` | 144 | 54 | kept | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `vcs` | 17 | 9 | kept | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `venture capital` | 40 | 25 | kept | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `venture capitalists` | 0 | 0 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `investor` | 304 | 107 | kept | also real-estate investors |
| `investors` | 469 | 257 | kept | also real-estate investors |
| `angel investor` | 3 | 2 | kept | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `angel investors` | 1 | 1 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `angel investing` | 0 | 0 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `pre-seed` | 3 | 1 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `seed round` | 0 | 0 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `seed stage` | 0 | 0 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `series a` | 24 | 17 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `pitch deck` | 0 | 0 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `accelerator` | 31 | 17 | new | also particle and generic business programmes |
| `incubator` | 17 | 6 | new | also kitchen and egg incubators |
| `startup weekend` | 3 | 3 | new | runs non-tech editions too |
| `startup grind` | 32 | 16 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `startup school` | 1 | 1 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `founder institute` | 4 | 3 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `venture studio` | 2 | 2 | new | startup finance words: used by tech, but equally by consumer-goods and local-business founders |
| `yc` | 39 | 14 | from SURE | also yacht-club abbreviation |

#### event formats common in tech (30)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `pitch night` | 83 | 56 | kept | a format tech uses a lot but does not own |
| `pitch competition` | 40 | 30 | kept | a format tech uses a lot but does not own |
| `pitch event` | 105 | 82 | new | a format tech uses a lot but does not own |
| `demo day` | 156 | 75 | kept | also demolition day (renovation) |
| `demo night` | 83 | 22 | kept | a format tech uses a lot but does not own |
| `build night` | 55 | 26 | kept | a format tech uses a lot but does not own |
| `build bar` | 3 | 0 | kept | a format tech uses a lot but does not own |
| `build day` | 26 | 3 | new | also Habitat for Humanity build days |
| `coworking` | 240 | 93 | kept | a format tech uses a lot but does not own |
| `cowork` | 53 | 29 | kept | a format tech uses a lot but does not own |
| `co-working` | 40 | 11 | kept | a format tech uses a lot but does not own |
| `co-work` | 18 | 2 | new | a format tech uses a lot but does not own |
| `unconference` | 7 | 5 | new | a format tech uses a lot but does not own |
| `lightning talks` | 22 | 1 | new | a format tech uses a lot but does not own |
| `game jam` | 16 | 8 | from SURE | also board and tabletop game jams |
| `build-a-thon` | 4 | 2 | from SURE | also Habitat-style build-a-thons |
| `ideathon` | 0 | 0 | new | a format tech uses a lot but does not own |
| `designathon` | 1 | 0 | new | a format tech uses a lot but does not own |
| `makeathon` | 1 | 1 | new | a format tech uses a lot but does not own |
| `edit-a-thon` | 0 | 0 | new | a format tech uses a lot but does not own |
| `design night` | 1 | 1 | kept | design is broad |
| `design critique` | 0 | 0 | kept | design is broad |
| `design roast` | 0 | 0 | kept | design is broad |
| `design roasting` | 1 | 0 | kept | design is broad |
| `design thinking` | 2 | 0 | new | a format tech uses a lot but does not own |
| `service design` | 1 | 1 | new | a format tech uses a lot but does not own |
| `product meetup` | 0 | 0 | from SURE | a format tech uses a lot but does not own |
| `product happy hour` | 5 | 1 | kept | a format tech uses a lot but does not own |
| `design development` | 2 | 2 | kept | also an architecture project phase; in titles usually web (Design & Development meetups) |
| `design and development` | 1 | 0 | kept | broad |

#### companies whose name is an everyday word or a consumer brand (45)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `google` | 86 | 20 | kept | consumer how-tos (Google Maps for small business) |
| `microsoft` | 54 | 16 | kept | Office classes |
| `amazon` | 7 | 1 | new | the river; seller classes |
| `meta` | 15 | 4 | new | everyday word |
| `samsung` | 0 | 0 | new | consumer phone classes |
| `tesla` | 7 | 2 | new | the car; Nikola Tesla |
| `spacex` | 2 | 0 | new | space-launch watch parties |
| `intel` | 3 | 0 | new | everyday: market intel |
| `amd` | 3 | 0 | new | also macular degeneration |
| `micron` | 0 | 0 | new | unit |
| `oracle` | 4 | 2 | new | everyday word |
| `salesforce` | 40 | 1 | new | also venue names (Salesforce Tower, Salesforce Park, Salesforce Transit Center) |
| `sap` | 2 | 1 | new | everyday word |
| `workday` | 3 | 1 | new | also volunteer workdays |
| `dell` | 2 | 1 | new | surname |
| `hp` | 1 | 1 | new | horsepower |
| `stripe` | 20 | 5 | new | everyday word |
| `plaid` | 1 | 0 | new | everyday word |
| `ramp` | 7 | 3 | new | everyday word |
| `notion` | 19 | 5 | new | everyday word |
| `linear` | 2 | 0 | new | everyday word |
| `slack` | 3 | 0 | new | everyday word |
| `miro` | 3 | 2 | new | first name |
| `loom` | 0 | 0 | new | weaving loom |
| `postman` | 2 | 0 | new | everyday word |
| `elastic` | 12 | 1 | new | everyday word |
| `confluent` | 0 | 0 | new | everyday word |
| `modal` | 9 | 0 | new | everyday word |
| `replicate` | 0 | 0 | new | everyday word |
| `render` | 1 | 0 | new | everyday word |
| `pinecone` | 1 | 0 | new | everyday word |
| `chroma` | 2 | 1 | new | everyday word |
| `bedrock` | 5 | 2 | new | everyday word |
| `lambda` | 1 | 0 | new | Greek letter, Lambda fraternities |
| `crusoe` | 3 | 0 | new | Robinson Crusoe |
| `clerk` | 2 | 0 | new | everyday word |
| `sequoia` | 2 | 1 | new | the tree and park |
| `accel` | 2 | 1 | new | brand |
| `greylock` | 2 | 0 | new | place |
| `lightspeed` | 3 | 1 | new | everyday word |
| `antler` | 8 | 2 | new | everyday word |
| `uber` | 2 | 2 | new | everyday word |
| `lyft` | 0 | 0 | new | rideshare driver orientations |
| `anduril` | 2 | 0 | new | Tolkien |
| `reddit` | 0 | 0 | new | consumer |

#### crypto as an asset (11)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `crypto` | 59 | 23 | kept | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `cryptocurrency` | 3 | 2 | new | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `bitcoin` | 78 | 42 | kept | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `bitcoiners` | 3 | 3 | new | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `btc` | 0 | 0 | new | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `defi` | 25 | 2 | kept | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `nft` | 2 | 0 | new | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `nfts` | 20 | 0 | new | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `dao` | 5 | 0 | new | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `metaverse` | 14 | 0 | new | blockchain words that templated investing courses and get-rich seminars use as much as builders do |
| `eth` | 0 | 0 | new | also ETH Zurich, a first name |

#### adjacent fields (20)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `biotech` | 119 | 73 | kept | a neighbouring field: often in the same rooms, not tech in itself |
| `medtech` | 79 | 59 | kept | a neighbouring field: often in the same rooms, not tech in itself |
| `synthetic biology` | 0 | 0 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `synbio` | 0 | 0 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `nanotech` | 0 | 0 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `nanotechnology` | 1 | 0 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `aerospace` | 13 | 8 | kept | a neighbouring field: often in the same rooms, not tech in itself |
| `space week` | 6 | 1 | kept | a neighbouring field: often in the same rooms, not tech in itself |
| `satellites` | 1 | 1 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `drone` | 17 | 12 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `drones` | 9 | 3 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `indie games` | 5 | 2 | kept | also tabletop indie games |
| `indie game` | 7 | 5 | new | also tabletop |
| `robot` | 29 | 15 | kept | toys and kids classes |
| `robots` | 48 | 27 | kept | toys and kids classes |
| `wearables` | 6 | 6 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `smart city` | 0 | 0 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `smart cities` | 2 | 0 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `advanced manufacturing` | 0 | 0 | new | a neighbouring field: often in the same rooms, not tech in itself |
| `beauty tech` | 1 | 1 | new | also a beauty technician |

#### maker tools (12)

| Term | Feed events | Decided events | Status | Why |
|---|---:|---:|---|---|
| `makerspace` | 80 | 6 | kept | real digital fabrication, but mostly craft classes at makerspaces |
| `makerspaces` | 0 | 0 | new | real digital fabrication, but mostly craft classes at makerspaces |
| `maker faire` | 1 | 1 | new | real digital fabrication, but mostly craft classes at makerspaces |
| `fab lab` | 10 | 4 | new | real digital fabrication, but mostly craft classes at makerspaces |
| `fablab` | 0 | 0 | new | real digital fabrication, but mostly craft classes at makerspaces |
| `3d printing` | 69 | 33 | kept | real digital fabrication, but mostly craft classes at makerspaces |
| `3d printer` | 14 | 7 | kept | real digital fabrication, but mostly craft classes at makerspaces |
| `3d printers` | 0 | 0 | new | real digital fabrication, but mostly craft classes at makerspaces |
| `cnc` | 44 | 9 | kept | real digital fabrication, but mostly craft classes at makerspaces |
| `laser cutter` | 18 | 0 | kept | real digital fabrication, but mostly craft classes at makerspaces |
| `laser cutting` | 12 | 4 | new | real digital fabrication, but mostly craft classes at makerspaces |
| `soldering` | 22 | 12 | kept | real digital fabrication, but mostly craft classes at makerspaces |

### NON-TECH


#### religion and spirituality (39)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `prayer` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `worship` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `bible` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `bible study` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `rosary` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `sermon` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `gospel` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `christian` | 2 | 1 | kept | worship, scripture or a faith practice is the subject |
| `christians` | 1 | 0 | new | worship, scripture or a faith practice is the subject |
| `jesus` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `catholic` | 9 | 9 | kept | worship, scripture or a faith practice is the subject |
| `catholic mass` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `sunday mass` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `holy mass` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `eucharist` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `adoration` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `novena` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `shabbat` | 4 | 2 | kept | worship, scripture or a faith practice is the subject |
| `torah` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `synagogue` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `mosque` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `quran` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `jummah` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `ramadan` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `iftar` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `kirtan` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `satsang` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `bhajan` | 0 | 0 | kept | worship, scripture or a faith practice is the subject |
| `puja` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `spiritual` | 1 | 1 | kept | worship, scripture or a faith practice is the subject |
| `spirituality` | 3 | 1 | kept | worship, scripture or a faith practice is the subject |
| `faith-based` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `faith driven` | 1 | 1 | new | worship, scripture or a faith practice is the subject |
| `faith-driven` | 1 | 1 | new | worship, scripture or a faith practice is the subject |
| `churches` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `church service` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `church planting` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `baptist` | 0 | 0 | new | worship, scripture or a faith practice is the subject |
| `ministry` | 0 | 0 | kept | church ministry (no secular "Ministry of" title found in our data) |

#### esoteric and self-help (32)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `astrology` | 1 | 0 | new | an esoteric practice or a self-help method is the subject |
| `tarot` | 2 | 0 | new | an esoteric practice or a self-help method is the subject |
| `manifestation` | 2 | 1 | new | an esoteric practice or a self-help method is the subject |
| `manifesting` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `law of attraction` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `moon circle` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `new moon` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `full moon` | 2 | 2 | new | an esoteric practice or a self-help method is the subject |
| `reiki` | 0 | 0 | kept | an esoteric practice or a self-help method is the subject |
| `chakra` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `crystal healing` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `energy healing` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `sound healing` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `psychic` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `shamanic` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `ayahuasca` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `plant medicine` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `kundalini` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `tantra` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `hypnosis` | 1 | 0 | new | an esoteric practice or a self-help method is the subject |
| `hypnotherapy` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `life coach` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `life coaching` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `neuro-linguistic programming` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `neuro linguistic programming` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `nlp practitioner` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `inner engineering` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `life hack` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `life hacks` | 2 | 1 | new | an esoteric practice or a self-help method is the subject |
| `kitchen hacks` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `home hacks` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |
| `health hacks` | 0 | 0 | new | an esoteric practice or a self-help method is the subject |

#### wellness and body practices (34)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `yoga` | 1 | 0 | kept | a wellness or body practice is the activity |
| `pilates` | 0 | 0 | kept | a wellness or body practice is the activity |
| `barre` | 0 | 0 | new | a wellness or body practice is the activity |
| `sound bath` | 0 | 0 | kept | a wellness or body practice is the activity |
| `breathwork` | 0 | 0 | kept | a wellness or body practice is the activity |
| `meditation` | 8 | 2 | kept | a wellness or body practice is the activity |
| `mindfulness` | 0 | 0 | new | a wellness or body practice is the activity |
| `qigong` | 0 | 0 | kept | a wellness or body practice is the activity |
| `tai chi` | 0 | 0 | kept | a wellness or body practice is the activity |
| `cacao ceremony` | 0 | 0 | kept | a wellness or body practice is the activity |
| `cacao` | 3 | 2 | kept | a wellness or body practice is the activity |
| `acupuncture` | 0 | 0 | kept | a wellness or body practice is the activity |
| `chiropractic` | 0 | 0 | kept | a wellness or body practice is the activity |
| `sauna` | 5 | 3 | kept | a wellness or body practice is the activity |
| `cold plunge` | 2 | 0 | kept | a wellness or body practice is the activity |
| `spa day` | 2 | 0 | new | a wellness or body practice is the activity |
| `massage` | 0 | 0 | new | a wellness or body practice is the activity |
| `wellness retreat` | 0 | 0 | new | a wellness or body practice is the activity |
| `day of wellness` | 0 | 0 | new | a wellness or body practice is the activity |
| `wellness day` | 0 | 0 | new | a wellness or body practice is the activity |
| `wellness fair` | 0 | 0 | new | a wellness or body practice is the activity |
| `healing circle` | 0 | 0 | new | a wellness or body practice is the activity |
| `self-care` | 0 | 0 | kept | a wellness or body practice is the activity |
| `weight loss` | 0 | 0 | kept | a wellness or body practice is the activity |
| `skincare` | 0 | 0 | kept | a wellness or body practice is the activity |
| `makeup class` | 0 | 0 | new | a wellness or body practice is the activity |
| `makeup` | 0 | 0 | kept | a wellness or body practice is the activity |
| `lash` | 0 | 0 | new | a wellness or body practice is the activity |
| `lashes` | 0 | 0 | new | a wellness or body practice is the activity |
| `nail tech` | 1 | 0 | new | a wellness or body practice is the activity |
| `nail techs` | 0 | 0 | new | a wellness or body practice is the activity |
| `blood drive` | 0 | 0 | kept | a wellness or body practice is the activity |
| `health fair` | 1 | 0 | kept | a wellness or body practice is the activity |
| `forest bathing` | 0 | 0 | new | a wellness or body practice is the activity |

#### fitness, sport and outdoors (52)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `run club` | 29 | 10 | kept | a sport, workout or outdoor activity is the activity |
| `running club` | 12 | 11 | kept | a sport, workout or outdoor activity is the activity |
| `run crew` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `5k run` | 1 | 1 | kept | a sport, workout or outdoor activity is the activity |
| `5k walk` | 1 | 1 | kept | a sport, workout or outdoor activity is the activity |
| `fun run` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `jog` | 2 | 1 | kept | a sport, workout or outdoor activity is the activity |
| `hike` | 23 | 18 | kept | a sport, workout or outdoor activity is the activity |
| `hiking` | 5 | 4 | kept | a sport, workout or outdoor activity is the activity |
| `bike ride` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `cycling` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `spin class` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `golf` | 14 | 7 | kept | a sport, workout or outdoor activity is the activity |
| `pickleball` | 14 | 7 | kept | a sport, workout or outdoor activity is the activity |
| `tennis` | 4 | 3 | kept | a sport, workout or outdoor activity is the activity |
| `basketball` | 23 | 14 | kept | a sport, workout or outdoor activity is the activity |
| `soccer` | 5 | 3 | kept | a sport, workout or outdoor activity is the activity |
| `football` | 8 | 2 | kept | a sport, workout or outdoor activity is the activity |
| `hockey` | 1 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `volleyball` | 2 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `dodgeball` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `bowling` | 7 | 3 | kept | a sport, workout or outdoor activity is the activity |
| `curling` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `ice skating` | 2 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `skiing` | 1 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `snowboarding` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `fencing` | 1 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `rugby` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `climbing` | 1 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `bouldering` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `workout` | 3 | 1 | kept | a sport, workout or outdoor activity is the activity |
| `bootcamp workout` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `calisthenics` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `zumba` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `crossfit` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `triathlon` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `kayaking` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `paddleboard` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `camping` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `fishing` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `padel` | 5 | 2 | kept | a sport, workout or outdoor activity is the activity |
| `tailgate` | 4 | 3 | kept | a sport, workout or outdoor activity is the activity |
| `tryouts` | 1 | 1 | kept | a sport, workout or outdoor activity is the activity |
| `bodybuilding` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `body builders` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `muscle builders` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `bird walk` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `birding` | 0 | 0 | kept | a sport, workout or outdoor activity is the activity |
| `nature walk` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `rails to trails` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |
| `chimney swift` | 2 | 0 | new | a sport, workout or outdoor activity is the activity |
| `chimney swifts` | 0 | 0 | new | a sport, workout or outdoor activity is the activity |

#### arts, crafts and hobbies (80)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `book swap` | 1 | 0 | kept | a craft, art practice or hobby is the activity |
| `silent reading` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `poetry` | 1 | 0 | kept | a craft, art practice or hobby is the activity |
| `spoken word` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `romantasy` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `knitting` | 1 | 0 | kept | a craft, art practice or hobby is the activity |
| `crochet` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `sewing` | 26 | 3 | kept | a craft, art practice or hobby is the activity |
| `quilting` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `embroidery` | 9 | 3 | kept | a craft, art practice or hobby is the activity |
| `needlepoint` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `stitchers` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `weaving` | 4 | 0 | new | a craft, art practice or hobby is the activity |
| `macrame` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `watercolor` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `watercolour` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `painting class` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `paint and sip` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `paint sip` | 0 | 0 | new | "paint & sip" (the ampersand is dropped before matching) |
| `sip paint` | 0 | 0 | new | "sip & paint" |
| `sip and paint` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `paint night` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `pottery` | 1 | 0 | kept | a craft, art practice or hobby is the activity |
| `ceramics` | 1 | 0 | kept | a craft, art practice or hobby is the activity |
| `glassblowing` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `stained glass` | 2 | 0 | new | a craft, art practice or hobby is the activity |
| `candle making` | 1 | 1 | kept | a craft, art practice or hobby is the activity |
| `candle-making` | 1 | 1 | kept | a craft, art practice or hobby is the activity |
| `candles` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `soap making` | 1 | 0 | new | a craft, art practice or hobby is the activity |
| `jewelry making` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `jewellery making` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `jewelry workshop` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `jewelry class` | 2 | 0 | new | a craft, art practice or hobby is the activity |
| `jewellery workshop` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `beading` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `calligraphy` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `hand lettering` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `scrapbooking` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `woodworking` | 12 | 4 | kept | a craft, art practice or hobby is the activity |
| `woodcarving` | 3 | 3 | kept | a craft, art practice or hobby is the activity |
| `wood lathe` | 3 | 3 | kept | a craft, art practice or hobby is the activity |
| `table saw` | 3 | 3 | kept | a craft, art practice or hobby is the activity |
| `sign making` | 3 | 3 | kept | a craft, art practice or hobby is the activity |
| `wreath` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `wreath making` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `flower arranging` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `floral design` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `floral arranging` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `floral arrangement` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `floral workshop` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `makers market` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `arts and crafts` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `arts crafts` | 1 | 0 | kept | "arts & crafts" |
| `crafts` | 6 | 0 | kept | a craft, art practice or hobby is the activity |
| `craft time` | 8 | 8 | kept | a craft, art practice or hobby is the activity |
| `bonsai` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `gardening` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `plant swap` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `journaling` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `vision board` | 3 | 1 | kept | a craft, art practice or hobby is the activity |
| `vision boarding` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `zine` | 1 | 0 | kept | a craft, art practice or hobby is the activity |
| `sketch crawl` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `life drawing` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `figure drawing` | 1 | 0 | kept | a craft, art practice or hobby is the activity |
| `drawing class` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `gallery opening` | 1 | 0 | kept | a craft, art practice or hobby is the activity |
| `art fair` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `photo walk` | 0 | 0 | kept | a craft, art practice or hobby is the activity |
| `origami` | 1 | 0 | kept | a craft, art practice or hobby is the activity |
| `gingerbread` | 1 | 0 | new | a craft, art practice or hobby is the activity |
| `cookie decorating` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `cake decorating` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `sip n paint` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `magic the gathering` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `pumpkin carving` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `ornament making` | 2 | 0 | new | a craft, art practice or hobby is the activity |
| `creative writing` | 0 | 0 | new | a craft, art practice or hobby is the activity |
| `memoir` | 0 | 0 | new | a craft, art practice or hobby is the activity |

#### music, performance and nightlife (27)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `karaoke` | 1 | 0 | kept | a performance or night out is the activity |
| `concert` | 0 | 0 | kept | a performance or night out is the activity |
| `rave` | 0 | 0 | kept | a performance or night out is the activity |
| `dance party` | 0 | 0 | kept | a performance or night out is the activity |
| `dance class` | 0 | 0 | kept | a performance or night out is the activity |
| `salsa` | 1 | 0 | kept | a performance or night out is the activity |
| `bachata` | 0 | 0 | kept | a performance or night out is the activity |
| `tango` | 0 | 0 | new | a performance or night out is the activity |
| `line dancing` | 0 | 0 | new | a performance or night out is the activity |
| `swing dance` | 0 | 0 | new | a performance or night out is the activity |
| `ecstatic dance` | 0 | 0 | new | a performance or night out is the activity |
| `voguing` | 0 | 0 | new | a performance or night out is the activity |
| `ballet` | 0 | 0 | new | a performance or night out is the activity |
| `opera` | 0 | 0 | new | a performance or night out is the activity |
| `symphony` | 0 | 0 | new | a performance or night out is the activity |
| `orchestra` | 0 | 0 | new | a performance or night out is the activity |
| `choir` | 0 | 0 | new | a performance or night out is the activity |
| `jazz` | 4 | 1 | new | a performance or night out is the activity |
| `album release` | 0 | 0 | new | a performance or night out is the activity |
| `improv` | 3 | 2 | kept | a performance or night out is the activity |
| `magic show` | 0 | 0 | new | a performance or night out is the activity |
| `burlesque` | 0 | 0 | new | a performance or night out is the activity |
| `drag show` | 0 | 0 | kept | a performance or night out is the activity |
| `drag brunch` | 0 | 0 | kept | a performance or night out is the activity |
| `casino night` | 3 | 2 | kept | a performance or night out is the activity |
| `taylor swift` | 0 | 0 | new | a performance or night out is the activity |
| `monty python` | 0 | 0 | new | a performance or night out is the activity |

#### games (non-digital) (15)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `board game` | 5 | 3 | kept | a non-digital game is the activity |
| `board games` | 4 | 0 | kept | a non-digital game is the activity |
| `board game night` | 6 | 0 | kept | a non-digital game is the activity |
| `bingo` | 6 | 4 | kept | a non-digital game is the activity |
| `mahjong` | 11 | 4 | kept | a non-digital game is the activity |
| `mahj` | 0 | 0 | new | a non-digital game is the activity |
| `poker` | 32 | 16 | kept | a non-digital game is the activity |
| `chess` | 3 | 0 | kept | a non-digital game is the activity |
| `backgammon` | 0 | 0 | kept | a non-digital game is the activity |
| `scrabble` | 0 | 0 | new | a non-digital game is the activity |
| `crossword` | 0 | 0 | new | a non-digital game is the activity |
| `card game` | 0 | 0 | new | a non-digital game is the activity |
| `card games` | 0 | 0 | new | a non-digital game is the activity |
| `dungeons` | 0 | 0 | kept | a non-digital game is the activity |
| `tabletop games` | 0 | 0 | kept | a non-digital game is the activity |

#### food and drink as the subject (19)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `wine tasting` | 0 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `beer tasting` | 0 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `whisky` | 1 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `whiskey` | 2 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `bourbon tasting` | 0 | 0 | new | tasting, cooking or making food or drink is the activity |
| `cooking class` | 0 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `baking` | 0 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `dumpling` | 0 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `dumpling making` | 0 | 0 | new | tasting, cooking or making food or drink is the activity |
| `tea ceremony` | 1 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `chocolate tasting` | 0 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `latte art` | 0 | 0 | kept | tasting, cooking or making food or drink is the activity |
| `coffee roasting` | 1 | 1 | kept | tasting, cooking or making food or drink is the activity |
| `cheese makers` | 0 | 0 | new | tasting, cooking or making food or drink is the activity |
| `wine makers` | 0 | 0 | new | tasting, cooking or making food or drink is the activity |
| `candle makers` | 0 | 0 | new | tasting, cooking or making food or drink is the activity |
| `winemaking` | 0 | 0 | new | tasting, cooking or making food or drink is the activity |
| `food handler` | 0 | 0 | new | tasting, cooking or making food or drink is the activity |
| `servsafe` | 0 | 0 | new | tasting, cooking or making food or drink is the activity |

#### dating and singles (12)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `singles` | 0 | 0 | kept | meeting a partner is the purpose |
| `speed dates` | 0 | 0 | new | meeting a partner is the purpose |
| `slow dating` | 0 | 0 | new | meeting a partner is the purpose |
| `dating night` | 0 | 0 | new | meeting a partner is the purpose |
| `dating nights` | 0 | 0 | new | meeting a partner is the purpose |
| `personality matched` | 0 | 0 | new | meeting a partner is the purpose |
| `dating mixer` | 0 | 0 | kept | meeting a partner is the purpose |
| `date night` | 0 | 0 | kept | meeting a partner is the purpose |
| `30s/40s` | 0 | 0 | kept | meeting a partner is the purpose |
| `20s/30s` | 0 | 0 | kept | meeting a partner is the purpose |
| `40s/50s` | 0 | 0 | new | meeting a partner is the purpose |
| `matchmaking for singles` | 0 | 0 | new | meeting a partner is the purpose |

#### children, teens and parenting (audience) (48)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `kids` | 30 | 9 | kept | the audience is children, teens or parents as parents |
| `kid` | 6 | 2 | kept | the audience is children, teens or parents as parents |
| `girl scout` | 1 | 1 | new | the audience is children, teens or parents as parents |
| `girl scouts` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `boy scouts` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `cub scouts` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `for children` | 0 | 0 | kept | the audience is children, teens or parents as parents |
| `toddler` | 0 | 0 | kept | the audience is children, teens or parents as parents |
| `toddlers` | 0 | 0 | kept | the audience is children, teens or parents as parents |
| `teens` | 11 | 2 | kept | the audience is children, teens or parents as parents |
| `teen` | 4 | 2 | kept | the audience is children, teens or parents as parents |
| `tweens` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `for teens` | 3 | 3 | kept | the audience is children, teens or parents as parents |
| `youth` | 26 | 12 | kept | the audience is children, teens or parents as parents |
| `homeschool` | 1 | 1 | kept | the audience is children, teens or parents as parents |
| `homeschoolers` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `parent and child` | 0 | 0 | kept | the audience is children, teens or parents as parents |
| `parents and kids` | 0 | 0 | kept | the audience is children, teens or parents as parents |
| `family day` | 0 | 0 | kept | the audience is children, teens or parents as parents |
| `kids camp` | 0 | 0 | kept | the audience is children, teens or parents as parents |
| `summer camp` | 0 | 0 | kept | the audience is children, teens or parents as parents |
| `winter camp` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `day camp` | 1 | 1 | new | the audience is children, teens or parents as parents |
| `storytime` | 4 | 3 | new | the audience is children, teens or parents as parents |
| `story time` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `playgroup` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `playdate` | 1 | 0 | new | the audience is children, teens or parents as parents |
| `preschool` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `kindergarten` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `baby shower` | 0 | 0 | kept | the audience is children, teens or parents as parents |
| `parenting` | 1 | 1 | kept | the audience is children, teens or parents as parents |
| `mommy and me` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `youth programming` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `family programming` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `ages 5` | 1 | 1 | new | the audience is children, teens or parents as parents |
| `ages 6` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `ages 7` | 9 | 0 | new | the audience is children, teens or parents as parents |
| `ages 8` | 13 | 3 | new | the audience is children, teens or parents as parents |
| `ages 9` | 1 | 1 | new | the audience is children, teens or parents as parents |
| `ages 10` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `ages 11` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `ages 12` | 1 | 1 | new | the audience is children, teens or parents as parents |
| `grades 3` | 1 | 1 | new | the audience is children, teens or parents as parents |
| `grades 4` | 8 | 0 | new | the audience is children, teens or parents as parents |
| `grades 5` | 4 | 4 | new | the audience is children, teens or parents as parents |
| `grades 6` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `photos with santa` | 0 | 0 | new | the audience is children, teens or parents as parents |
| `breakfast with santa` | 0 | 0 | new | the audience is children, teens or parents as parents |

#### older adults and consumer tech help (audience) (33)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `seniors` | 8 | 8 | kept | older adults; college seniors are not a tech audience either |
| `for seniors` | 7 | 3 | kept | the audience is older adults or novices getting help with their own devices |
| `senior class` | 1 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `senior citizens` | 0 | 0 | new | the audience is older adults or novices getting help with their own devices |
| `older adults` | 0 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `senior planet` | 2 | 2 | kept | the audience is older adults or novices getting help with their own devices |
| `retirees` | 0 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `computer basics` | 20 | 1 | kept | the audience is older adults or novices getting help with their own devices |
| `internet basics` | 1 | 0 | new | the audience is older adults or novices getting help with their own devices |
| `basic computer` | 16 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `computer skills` | 16 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `smart phone class` | 3 | 3 | kept | the audience is older adults or novices getting help with their own devices |
| `smartphone class` | 0 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `smartphone basics` | 0 | 0 | new | the audience is older adults or novices getting help with their own devices |
| `iphone basics` | 0 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `ipad basics` | 0 | 0 | new | the audience is older adults or novices getting help with their own devices |
| `qr code basics` | 1 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `scam awareness` | 1 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `tech made simple` | 2 | 2 | kept | the audience is older adults or novices getting help with their own devices |
| `computer assistance` | 1 | 1 | kept | the audience is older adults or novices getting help with their own devices |
| `tech help` | 3 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `ask a tech` | 7 | 1 | kept | the audience is older adults or novices getting help with their own devices |
| `digital navigator` | 1 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `digital literacy` | 4 | 0 | from HINT | the audience is older adults or novices getting help with their own devices |
| `digital skills` | 5 | 1 | kept | the audience is older adults or novices getting help with their own devices |
| `microsoft word` | 5 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `microsoft excel` | 6 | 0 | kept | the audience is older adults or novices getting help with their own devices |
| `medicare` | 1 | 1 | new | the audience is older adults or novices getting help with their own devices |
| `social security` | 0 | 0 | new | the audience is older adults or novices getting help with their own devices |
| `financial security` | 0 | 0 | new | the audience is older adults or novices getting help with their own devices |
| `estate planning` | 0 | 0 | new | the audience is older adults or novices getting help with their own devices |
| `retirement planning` | 0 | 0 | new | the audience is older adults or novices getting help with their own devices |
| `annuities` | 0 | 0 | new | the audience is older adults or novices getting help with their own devices |

#### weddings and life events (8)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `bridal` | 0 | 0 | kept | a private life event is the subject |
| `wedding` | 0 | 0 | kept | a private life event is the subject |
| `wedding expo` | 0 | 0 | kept | a private life event is the subject |
| `quinceanera` | 0 | 0 | new | a private life event is the subject |
| `funeral` | 0 | 0 | new | a private life event is the subject |
| `memorial service` | 0 | 0 | new | a private life event is the subject |
| `celebration of life` | 0 | 0 | new | a private life event is the subject |
| `founders day` | 0 | 0 | new | a school, club or company anniversary |

#### real estate investing, get-rich schemes and MLM (54)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `real estate investing` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `real estate investor` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `real estate investors` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `real estate investment` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `real estate license` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `reia` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `rental property` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `rental properties` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `short-term rental` | 1 | 1 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `short term rental` | 1 | 1 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `wholesaling` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `flip houses` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `fix and flip` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `house flipping` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `homebuyer` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `homebuyers` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `home buying` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `first-time homebuyer` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `landlord` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `landlords` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `airbnb business` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `travel hacking` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `travel hackers` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `forex` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `trading signals` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `day trading` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `options trading` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `stock trading` | 1 | 1 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `make money online` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `passive income` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `financial freedom` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `wealth building` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `wealth builders` | 1 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `generational wealth` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `millionaire` | 1 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `six figure` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `six figures` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `side hustle` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `store on autopilot` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `business on autopilot` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `income on autopilot` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |
| `ebooks` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `dropshipping` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `amazon fba` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `print on demand` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `affiliate marketing` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `network marketing` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `mlm` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `credit repair` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `credit score` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `bitcoin mining profits` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `tax lien` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `life insurance` | 0 | 0 | kept | property investing, trading-for-income or multi-level marketing is the subject |
| `money hacks` | 0 | 0 | new | property investing, trading-for-income or multi-level marketing is the subject |

#### non-tech professional courses (35)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `negotiation skills` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `pmp` | 0 | 0 | kept | a non-tech professional qualification is the subject |
| `pmi` | 1 | 0 | new | a non-tech professional qualification is the subject |
| `capm` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `cbap` | 9 | 9 | kept | a non-tech professional qualification is the subject |
| `six sigma` | 0 | 0 | kept | a non-tech professional qualification is the subject |
| `lean six sigma` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `conflict management` | 0 | 0 | kept | a non-tech professional qualification is the subject |
| `presentation skills` | 0 | 0 | kept | a non-tech professional qualification is the subject |
| `time management` | 1 | 1 | kept | a non-tech professional qualification is the subject |
| `leadership training` | 0 | 0 | kept | a non-tech professional qualification is the subject |
| `medical coding` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `medical billing` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `phlebotomy` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `notary` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `forklift` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `cpr` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `first aid` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `osha` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `security guard` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `aws section` | 0 | 0 | new | an American Welding Society chapter |
| `american welding society` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `cosmetology` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `esthetician` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `barber` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `vet tech` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `vet techs` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `pharmacy tech` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `pharmacy techs` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `surgical tech` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `dental tech` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `hvac tech` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `ultrasound tech` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `radiology tech` | 0 | 0 | new | a non-tech professional qualification is the subject |
| `toastmasters` | 7 | 2 | kept | a non-tech professional qualification is the subject |

#### campus admissions (5)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `campus tour` | 6 | 6 | kept | recruiting students to a school is the purpose |
| `admissions` | 1 | 1 | kept | recruiting students to a school is the purpose |
| `college fair` | 0 | 0 | kept | recruiting students to a school is the purpose |
| `programming board` | 1 | 0 | new | recruiting students to a school is the purpose |
| `programming interest meeting` | 1 | 0 | new | recruiting students to a school is the purpose |

#### pets and animals (10)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `pet adoption` | 0 | 0 | new | animals are the subject |
| `adoption event` | 0 | 0 | new | animals are the subject |
| `puppies` | 0 | 0 | new | animals are the subject |
| `dog park` | 0 | 0 | new | animals are the subject |
| `dog walk` | 0 | 0 | new | animals are the subject |
| `cat cafe` | 0 | 0 | new | animals are the subject |
| `ball python` | 0 | 0 | new | animals are the subject |
| `ball pythons` | 0 | 0 | new | animals are the subject |
| `reptile` | 0 | 0 | new | animals are the subject |
| `reptiles` | 0 | 0 | new | animals are the subject |

#### civic and household (13)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `recycling` | 10 | 4 | kept | a household chore or civic service is the subject |
| `collection event` | 1 | 1 | kept | a household chore or civic service is the subject |
| `shred event` | 0 | 0 | new | a household chore or civic service is the subject |
| `beach cleanup` | 0 | 0 | new | a household chore or civic service is the subject |
| `park cleanup` | 0 | 0 | new | a household chore or civic service is the subject |
| `river cleanup` | 0 | 0 | new | a household chore or civic service is the subject |
| `litter cleanup` | 0 | 0 | new | a household chore or civic service is the subject |
| `community cleanup` | 0 | 0 | new | a household chore or civic service is the subject |
| `building code` | 0 | 0 | new | a household chore or civic service is the subject |
| `building codes` | 0 | 0 | new | a household chore or civic service is the subject |
| `fire code` | 0 | 0 | new | a household chore or civic service is the subject |
| `health code` | 0 | 0 | new | a household chore or civic service is the subject |
| `hardware store` | 0 | 0 | new | a household chore or civic service is the subject |

#### language and culture (4)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `language exchange` | 0 | 0 | kept | practising a spoken language is the activity |
| `conversation club` | 0 | 0 | kept | practising a spoken language is the activity |
| `esl` | 0 | 0 | new | practising a spoken language is the activity |
| `english conversation` | 0 | 0 | new | practising a spoken language is the activity |

#### art world (1)

| Term | Feed events | Drops | Status | Why |
|---|---:|---:|---|---|
| `ai weiwei` | 0 | 0 | new | an art-world event is the subject |
