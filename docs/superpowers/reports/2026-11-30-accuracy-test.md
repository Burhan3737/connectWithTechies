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
