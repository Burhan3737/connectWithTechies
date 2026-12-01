# Accuracy test of the new refresh flow — 2026-11-30

**Method.** 180 real script-collected events from `data/events.json`, sampled across every
route the new flow can take (15 tech board, 30 marked organiser, 25 sure title word, 30
hint-only title, 25 dropped by title, 15 decided by context, 40 undecided). An Opus agent
labelled each one independently ("would you meet tech people here?"; 33 checked on the
web). The new flow was run on the same events: step 1's real tech check
(`scripts/feeds/lib/relevance.mjs` `judge`), then a real `tech-judge` agent (Sonnet) on the
110 events step 1 sends to the AI pass. Only 2 of the 180 had Luma's new context (hosts,
calendar description), because almost all were collected before the new step 1.

**Caveat.** The sample is stratified, not proportional to the site, so the percentages
describe each route, not the site as a whole. Labels at low or medium confidence (80 of 180)
are genuinely borderline.

Scripts and raw files: `.agentTempWork/accuracy/` (`build.mjs`, `score.mjs`, `labels.json`,
`tech-acc-b1.json`).

## Results (raw output of score.mjs)

```
labelled 180 of 180; missing labels 0
NEW FLOW overall: 143/180 correct (79%); wrongly shown 12; wrongly hidden 25
  precision (shown that are tech) 90%; recall (tech that are shown) 80%
OLD FLOW (all 180 are on the site today): 128/180 are tech (71%); 52 non-tech shown

by stratum (how step 1 routed it):
  board       n= 15  correct 100%  wrongly shown 0  wrongly hidden 0  (labelled tech 15/15)
  organiser   n= 30  correct  83%  wrongly shown 5  wrongly hidden 0  (labelled tech 25/30)
  title-sure  n= 25  correct  96%  wrongly shown 1  wrongly hidden 0  (labelled tech 22/25)
  title-hint  n= 30  correct  73%  wrongly shown 6  wrongly hidden 2  (labelled tech 22/30)
  title-drop  n= 25  correct  64%  wrongly shown 0  wrongly hidden 9  (labelled tech 9/25)
  context     n= 15  correct  80%  wrongly shown 0  wrongly hidden 3  (labelled tech 13/15)
  undecided   n= 40  correct  73%  wrongly shown 0  wrongly hidden 11  (labelled tech 22/40)

AI pass alone: 87/110 agree with the labels (79%); said tech but not 7; said not tech but tech 16
high-confidence labels only: 93/100 correct (93%)

ALL MISTAKES:
  WRONGLY SHOWN  | Choose Used: Buying and Selling Items Online | step 1: organiser | step1: organiser marked tech | AI: - | label(high): Consumer class on buying/selling items online
  WRONGLY SHOWN  | Midlife AI Basics: Free Beginner AI Class at High Point Library | step 1: organiser | step1: organiser marked tech | AI: - | label(medium): Beginner AI class at a public library for midlife adults (consumer class)
  WRONGLY SHOWN  | Welding - Intro to Stick | step 1: organiser | step1: organiser marked tech | AI: - | label(medium): Stick welding class at a makerspace
  WRONGLY SHOWN  | Claude SMB Workshop with LaFargue - Jefferson Parish, LA | step 1: organiser | step1: organiser marked tech | AI: - | label(low): Claude SMB workshop for non-technical small-business users
  WRONGLY SHOWN  | Intro to Canister Damascus - Brooklyn | step 1: organiser | step1: organiser marked tech | AI: - | label(medium): Damascus-steel bladesmithing class at a makerspace
  WRONGLY SHOWN  | Claude SMB Workshop with AI Builder Academy - Frisco, TX | AI pass | step1: title: sure ai builder | AI: Claude AI builder workshop | label(low): Claude workshop explicitly for non-technical small-business users, not builders
  WRONGLY SHOWN  | The AI Playbook | AI pass | step1: title: hint ai | AI: AI training and networking event | label(low): AI-at-work training for general business attendees at a social club
  WRONGLY SHOWN  | Smart Growth: AI + Founder Roundtable | AI pass | step1: title: hint ai, founder | AI: practical AI workshop for founders via GeekWire | label(low): Practical AI roundtable for women small-business owners
  WRONGLY SHOWN  | WTIA | AI 101: What It Is, What It Isn't, and Why It Matters Here | AI pass | step1: title: hint ai | AI: Seattle AI Week, WTIA tech association | label(low): Plain-English AI intro for the general public, no technical background
  WRONGLY SHOWN  | Let's Learn AI | AI pass | step1: title: hint ai | AI: community AI learning | label(low): General-public learn-AI session, no tech audience indicated
  WRONGLY SHOWN  | AI Basics: Drinks & Connections at The Coop | AI pass | step1: title: hint ai | AI: AI basics social | label(low): AI basics social for local business owners, no tech background needed
  WRONGLY SHOWN  | From Zero to AI: A Business Owner’s Cohort | AI pass | step1: title: hint ai | AI: AI toolkit workshop series | label(low): AI marketing toolkit cohort for non-technical small-business owners
  WRONGLY HIDDEN | Certified DeFi Associate | Washington DC | AI pass | step1: title: hint defi | AI: paid online training course | label(low): DeFi/crypto certification training
  WRONGLY HIDDEN | Manassas, VA Qualifier II - FIRST Tech Challenge | AI pass | step1: title: hint tech | AI: student robotics competition, family event | label(low): FIRST Tech Challenge student robotics competition
  WRONGLY HIDDEN | Corgi Run Club NYC | step 1: dropped by title | step1: title: non-tech run club | AI: - | label(medium): Run club by Corgi (insurance startup for tech cos) aimed at founders, operators and VCs
  WRONGLY HIDDEN | Ship 'n Run: a run club for founders & builders | step 1: dropped by title | step1: title: hint founders, builders + non-tech run club | AI: - | label(high): Run club for founders and builders by TechUnited:NJ
  WRONGLY HIDDEN | Scrappy Founders Play Soccer | step 1: dropped by title | step1: title: hint founders + non-tech soccer | AI: - | label(medium): Soccer social for startup founders
  WRONGLY HIDDEN | Climbing @ Benchmark | step 1: dropped by title | step1: title: non-tech climbing | AI: - | label(high): Climbing social by Judgment Labs (AI startup)
  WRONGLY HIDDEN | Best Move Club: Chess Community Event Series | step 1: dropped by title | step1: title: non-tech chess | AI: - | label(high): Chess social run by OpenRouter (AI company)
  WRONGLY HIDDEN | Proof Of Chi vol. 4 - Meditation for Founders and Operators | step 1: dropped by title | step1: title: hint founders + non-tech meditation | AI: - | label(medium): Meditation session for founders/operators run by Monad crypto foundation
  WRONGLY HIDDEN | Scrappy Founders Play Soccer | step 1: dropped by title | step1: title: hint founders + non-tech soccer | AI: - | label(medium): Soccer social for startup founders
  WRONGLY HIDDEN | Operators Club: AI, Knowledge & Golf | step 1: dropped by title | step1: title: hint ai + non-tech golf | AI: - | label(medium): Operators club golf social on AI and knowledge by Shelf (AI software)
  WRONGLY HIDDEN | YOUNG FOUNDERS HIKE 🗺️🌍 | step 1: dropped by title | step1: title: hint founders + non-tech hike | AI: - | label(high): Young founders hike by SF Tech Week
  WRONGLY HIDDEN | Decrypting DeSci (Decentralized Science) | Boston | AI pass | step1: context: sure blockchain, web3 | AI: paid online training course | label(medium): Blockchain/Web3 DeSci training
  WRONGLY HIDDEN | AEASO Digital Prefabrication Panel | AI pass | step1: context: hint technologies | AI: architecture student panel | label(low): Architecture student panel on digital fabrication and construction tech
  WRONGLY HIDDEN | 1 Million Cups Indy | AI pass | step1: context: hint entrepreneurs, founder | AI: general entrepreneur coffee | label(low): 1 Million Cups entrepreneur/founder showcase
  WRONGLY HIDDEN | Armada at Ignite - Bridge the Digital Divide | AI pass | step1: no term in title or context | AI: no clear tech signal | label(high): Armada edge-infrastructure tour for Microsoft Ignite attendees
  WRONGLY HIDDEN | SparkHaus Member Town Hall | AI pass | step1: no term in title or context | AI: coworking town hall, no tech signal | label(medium): Member town hall at SparkHaus startup hub
  WRONGLY HIDDEN | Prediction Markets: Beyond the Bet | AI pass | step1: no term in title or context | AI: coffee meetup on prediction markets, weak tech signal | label(medium): Prediction-markets talk by a startup founder at an innovation coffee meetup
  WRONGLY HIDDEN | Success Looks Like Her: Women Pushing Innovation Summit | AI pass | step1: no term in title or context | AI: general women's innovation summit, no clear tech subject | label(medium): Women innovation/funding summit for founders hosted at Snowflake
  WRONGLY HIDDEN | SparkHaus Holiday Party | AI pass | step1: no term in title or context | AI: coworking holiday party, no tech signal | label(medium): Holiday party at SparkHaus, Northern Kentucky startup hub
  WRONGLY HIDDEN | Audit World Tour - TOR | AI pass | step1: no term in title or context | AI: unclear, no signal | label(medium): AI assurance networking for AI builders, security hackers, auditors
  WRONGLY HIDDEN | The Future of Finance Roundtable (STATION DC MEMBERS ONLY) | AI pass | step1: no term in title or context | AI: finance roundtable for members, no tech signal | label(medium): Finance roundtable at STATION DC, a DC tech/startup hub
  WRONGLY HIDDEN | Jetpacks! After Hours | AI pass | step1: no term in title or context | AI: no signal beyond a name | label(high): Product-people networking on AI-powered products, hosted by a nearshore tech firm
  WRONGLY HIDDEN | ULTIMATE GAME NIGHT | AI pass | step1: no term in title or context | AI: game night | label(medium): Game night at Hacker Dojo
  WRONGLY HIDDEN | Everything You Need to Know About Plug-in Solar (PIPV) and How to Do I | AI pass | step1: no term in title or context | AI: DIY solar, climate hub, not software | label(low): Plug-in solar lunch & learn at 9Zero climate-tech hub for its founder/innovator community
  WRONGLY HIDDEN | Private Capital Forum | AI pass | step1: no term in title or context | AI: private capital forum, no tech signal | label(low): Invite-only venture capital forum for VCs, LPs and venture-backed founders
```


# Test 2 — events collected by the new step 1 (San Francisco + New York, 2026-11-30)

128 events first seen in the new step 1 run, all with Luma host and calendar details and 108 with a fetched description; the AI pass input as it will really be. Labelled independently by Opus (12 checked on the web); judged by a real tech-judge (Sonnet). Note: the "OLD FLOW" line below does not apply to this sample (these are new events, many of which the old check dropped).

```
labelled 128 of 128; missing labels 0
NEW FLOW overall: 113/128 correct (88%); wrongly shown 2; wrongly hidden 13
  precision (shown that are tech) 96%; recall (tech that are shown) 79%
OLD FLOW (all 128 are on the site today): 63/128 are tech (49%); 65 non-tech shown

by stratum (how step 1 routed it):
  title-sure  n= 25  correct  96%  wrongly shown 0  wrongly hidden 1  (labelled tech 25/25)
  title-hint  n= 30  correct  83%  wrongly shown 2  wrongly hidden 3  (labelled tech 22/30)
  title-mixed n=  8  correct  75%  wrongly shown 0  wrongly hidden 2  (labelled tech 6/8)
  context     n= 15  correct 100%  wrongly shown 0  wrongly hidden 0  (labelled tech 3/15)
  context-mixed n= 10  correct  90%  wrongly shown 0  wrongly hidden 1  (labelled tech 1/10)
  undecided   n= 40  correct  85%  wrongly shown 0  wrongly hidden 6  (labelled tech 6/40)

AI pass alone: 113/128 agree with the labels (88%); said tech but not 2; said not tech but tech 13
high-confidence labels only: 86/86 correct (100%)

ALL MISTAKES:
  WRONGLY HIDDEN | Onchain Intelligence: After Hours By McDermott Will & Schulte, Arkham, | AI pass | step1: title: sure onchain | AI: legal and compliance cocktail hour | label(medium): Blockchain analytics for compliance and investigations (Arkham); tech is the subject
  WRONGLY HIDDEN | [BEFORE AI for Real-World Impact Event] Harlem Biospace Tour | AI pass | step1: title: hint ai | AI: biotech lab tour | label(low): Tour of a biotech startup incubator ahead of an AI for real-world impact event
  WRONGLY HIDDEN | 𓊍 Community Co-Work | AI pass | step1: title: hint co-work | AI: generic co-work, no signal | label(medium): Weekly co-work at 1RG, a Toronto space for people in tech
  WRONGLY HIDDEN | Marketing Mentorship at Salesforce Tower | AI pass | step1: title: hint salesforce | AI: marketing mentorship circles | label(medium): Career mentorship with Salesforce product marketing leaders for COOP fellows
  WRONGLY SHOWN  | 🔥Mississauga Founder Coffee #3 - Meet ambitious founders and builders | AI pass | step1: title: hint founder, founders, builders | AI: founders and builders coffee meetup | label(low): Coffee meetup for general entrepreneurs, business owners and creators (AI only a side topi
  WRONGLY SHOWN  | In-Person TKS Demo Day | AI pass | step1: title: hint demo day | AI: student emerging tech project demo day | label(low): Teen education program demo day for families (TKS student projects)
  WRONGLY HIDDEN | Founders Running Club NYC x Moonrise Sanctuary: Morning 5K & Meditatio | AI pass | step1: title: hint founders + non-tech running club, meditation | AI: run and meditation | label(medium): Founders running club 5K and meditation (founder-community social)
  WRONGLY HIDDEN | Founders Fitness Club: Female Founders Workout presented by FH x FCIB | AI pass | step1: title: hint founders + non-tech workout | AI: pilates and sauna workout | label(medium): Founder fitness class run by a founders house and innovation bank (startup-community socia
  WRONGLY HIDDEN | Writing Club | AI pass | step1: context: hint programming + non-tech journaling | AI: writing club | label(medium): Weekly writing club of Interact, a fellowship of technologists (tech-community social)
  WRONGLY HIDDEN | The Hard Half with Mark Ang - 5 to 9 Society | AI pass | step1: no term in title or context | AI: no tech signal | label(medium): Invite-only dinner for founders/operating execs of high-growth companies (5 to 9 Society),
  WRONGLY HIDDEN | Tokenized Assets Are Here. Is Your Desk Ready to Trade Them? | AI pass | step1: no term in title or context | AI: institutional finance on tokenized trading, finance-led | label(medium): Institutional event on trading tokenized assets (digital-asset infrastructure)
  WRONGLY HIDDEN | Red Hour - 5 to 9 Society Year-End Reception | AI pass | step1: no term in title or context | AI: general reception, no tech signal | label(medium): Year-end reception of 5 to 9 Society, founders/operators of high-growth companies
  WRONGLY HIDDEN | EmpowHER 2026: Showcase Day | AI pass | step1: no term in title or context | AI: no signal on subject | label(medium): Showcase of a women-led tech venture accelerator (EmpowHER Tech Launchpad, YSpace)
  WRONGLY HIDDEN | Un-Silent Night: A Goody Holiday Party | AI pass | step1: no term in title or context | AI: company holiday party | label(low): Holiday party at the showroom of Goody, a B2B gifting platform startup; general party cont
  WRONGLY HIDDEN | Mathematical Sociodynamics reading group (Psychohistory but real) | AI pass | step1: no term in title or context | AI: math and sociology reading group | label(low): Quantitative modeling reading group at Mox, an SF AI/tech community space; subject is math
```


# Test 2 again, with the sharpened tech-judge instructions

Same 128 events and labels as test 2; only `.claude/agents/tech-judge.md` changed (who hosts and who goes decide, not the activity). Old instructions: 113/128 (88%), 13 hidden, 2 shown.

```
labelled 128 of 128; missing labels 0
NEW FLOW overall: 121/128 correct (95%); wrongly shown 3; wrongly hidden 4
  precision (shown that are tech) 95%; recall (tech that are shown) 94%
OLD FLOW (all 128 are on the site today): 63/128 are tech (49%); 65 non-tech shown

by stratum (how step 1 routed it):
  title-sure  n= 25  correct 100%  wrongly shown 0  wrongly hidden 0  (labelled tech 25/25)
  title-hint  n= 30  correct  87%  wrongly shown 2  wrongly hidden 2  (labelled tech 22/30)
  title-mixed n=  8  correct 100%  wrongly shown 0  wrongly hidden 0  (labelled tech 6/8)
  context     n= 15  correct 100%  wrongly shown 0  wrongly hidden 0  (labelled tech 3/15)
  context-mixed n= 10  correct  90%  wrongly shown 1  wrongly hidden 0  (labelled tech 1/10)
  undecided   n= 40  correct  95%  wrongly shown 0  wrongly hidden 2  (labelled tech 6/40)

AI pass alone: 121/128 agree with the labels (95%); said tech but not 3; said not tech but tech 4
high-confidence labels only: 86/86 correct (100%)

ALL MISTAKES:
  WRONGLY HIDDEN | 𓊍 Community Co-Work | AI pass | step1: title: hint co-work | AI: nothing to go on | label(medium): Weekly co-work at 1RG, a Toronto space for people in tech
  WRONGLY HIDDEN | Marketing Mentorship at Salesforce Tower | AI pass | step1: title: hint salesforce | AI: marketing mentorship for fellowship alumni | label(medium): Career mentorship with Salesforce product marketing leaders for COOP fellows
  WRONGLY SHOWN  | 🔥Mississauga Founder Coffee #3 - Meet ambitious founders and builders | AI pass | step1: title: hint founder, founders, builders | AI: founders and builders coffee | label(low): Coffee meetup for general entrepreneurs, business owners and creators (AI only a side topi
  WRONGLY SHOWN  | In-Person TKS Demo Day | AI pass | step1: title: hint demo day | AI: student emerging-tech project demo day | label(low): Teen education program demo day for families (TKS student projects)
  WRONGLY SHOWN  | Uncorked Part Two: Sip, Seed, Sustain, Stars & Stability | AI pass | step1: context: hint founders + non-tech acupuncture, tarot | AI: female founders gathering at founder space | label(medium): Wellness and wine stations by female small-business founders
  WRONGLY HIDDEN | The Hard Half with Mark Ang - 5 to 9 Society | AI pass | step1: no term in title or context | AI: general society event, nothing tech | label(medium): Invite-only dinner for founders/operating execs of high-growth companies (5 to 9 Society),
  WRONGLY HIDDEN | Red Hour - 5 to 9 Society Year-End Reception | AI pass | step1: no term in title or context | AI: general reception, no tech signal | label(medium): Year-end reception of 5 to 9 Society, founders/operators of high-growth companies
```

# Test 3 — 100 sure-word events (evidence for skipping the AI pass on sure words)

100 events whose titles have a sure term, all with Luma context; Opus labels; sharpened tech-judge.

```
labelled 100 of 100; missing labels 0
NEW FLOW overall: 98/100 correct (98%); wrongly shown 1; wrongly hidden 1
  precision (shown that are tech) 99%; recall (tech that are shown) 99%
OLD FLOW (all 100 are on the site today): 98/100 are tech (98%); 2 non-tech shown

by stratum (how step 1 routed it):
  title-sure  n=100  correct  98%  wrongly shown 1  wrongly hidden 1  (labelled tech 98/100)

AI pass alone: 98/100 agree with the labels (98%); said tech but not 1; said not tech but tech 1
high-confidence labels only: 77/77 correct (100%)

ALL MISTAKES:
  WRONGLY SHOWN  | Level up your marketing for 2027 with Meta + Muse + Zapier | AI pass | step1: title: sure zapier | AI: automation event hosted by Zapier with tech partners | label(low): Workshop for marketers running Meta ads (ad tactics, lead automation); audience and subjec
  WRONGLY HIDDEN | Kana Agentic Marketers Dinner | AI pass | step1: title: sure agentic | AI: marketers' dinner; audience is marketers, not tech people | label(medium): Dinner on agentic AI adoption in marketing for marketing/data/AI leaders; AI is the subjec
```
