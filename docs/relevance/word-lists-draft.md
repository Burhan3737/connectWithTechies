# Tech-word lists for event titles — draft for review

*Drafted 2026-11-28 from `data/raw/feed.json` (18,523 events), `data/feeds/last-run.json`, `data/events.json` and `docs/backlog/organiser-bans-review.md`. Nothing here is wired into the code yet. Scripts behind every number are in `.agentTempWork/wl/` (`draft.mjs` = these lists, `engine.mjs` = the matcher, `diag.mjs` = the counts and the simulation).*

## 1. How to read this

- **The rule.** A title with a **SURE** word is kept, whatever else it says. A title whose only tech words are **HINT**s is kept unless it also has a **NON-TECH** word, in which case it is dropped. A title with no tech word at all is not judged here. **FALSE FRIENDS** are phrases removed before any of this happens, so "real estate developers" never counts as "developers". The longest phrase wins: "ai" is a hint, but "ai agents" is sure.
- **The line used.** SURE = names a tech subject or a tech-only crowd and has no common everyday meaning (hackathon, kubernetes, machine learning, developers). HINT = describes a crowd that is not necessarily tech (founders, investors), an event format (demo day, coworking), has an everyday meaning (code, cloud, java, agent), names an adjacent field (biotech, aerospace), or is used by spam and consumer classes (ai, crypto, android, "3d printing" at craft studios).
- **NON-TECH words name the subject of the event, not its format.** "Founders Yoga Morning" is about yoga; "Founders Happy Hour" is about meeting founders. So yoga, poker and hiking are on the list; happy hour, dinner, brunch, potluck, trivia night and book launch are not. Industry words (film, music, law, HR, insurance, fashion) are left off too: in this data they are almost always "AI for film", "HR Tech Executive Dinner" and the like.
- **Counts** are events (rows) in `feed.json` whose title contains the term after false friends are removed, using the same whole-word matching as `relevance.mjs`. Remember `feed.json` only holds what the old gate kept, so non-tech words are under-represented in it.

**What changed in the refinement of the proposed line.** Data moved a few words across it: `developer/developers`, `techies`, `cto`, `codex`, `inference`, `compute`, `neural`, `genai` stay SURE because nearly every feed title using them is tech (the real-estate "developers" are handled as false friends); `analytics` (templated CBAP business-analysis courses), `data center(s)` (town halls about data centres), `database`, `algorithms`, `android`/`ios` (smartphone classes, "IOS" = industrial outdoor storage), `cio` (chief investment officer), `hardware`, `electronics` (recycling days) and the maker-tool words become HINT. `ruby`, `react`, `java`, `swift` are HINT as proposed even though nearly every feed title using them is tech (Chimney Swift Watch and JAVA JOG 5K show why). `programming` stays SURE, with false friends for "programming board" and "youth programming".

### Counts at a glance

| List | Terms | Of which |
|---|---|---|
| SURE | 332 | 158 from current STRONG, 164 new, 10 new "ai …" phrases that promote hints |
| HINT | 129 | 96 from current STRONG, 33 new |
| NON-TECH | 338 | 78 from current NEGATIVE, 260 new; 3 NEGATIVE entries removed |
| FALSE FRIENDS | 25 patterns | 2 existing, 23 new |
| Removed from STRONG | 1 | `cfo` |

All 255 distinct current STRONG terms are placed: 158 in SURE, 96 in HINT, 1 removed. None dropped silently.

## 2. SURE list

A title containing any of these is kept. "Status" says whether the term is in today's STRONG list. Terms with 0 events were added on general judgement (they are how tech events are commonly titled) or are current STRONG terms the data has not exercised.

### Events that only tech people run

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `hackathon` | 276 | current STRONG | “SF Frontier Hackathon: Build your Autonomous Code Factory”<br>“Personal Agents Hackathon” |
| `hack day` | 8 | new | “MoCo Code & Coffee x MLH Hacktoberfest Hack Day (@ Bethesda Green)”<br>“SF × MIT Hack Day: Peptides - Claims vs Evidence” |
| `hacktoberfest` | 11 | new | “Hacktoberfest Hack Day Hampton x RevolutionVA”<br>“Hacktoberfest Hack Day Portland x Portland AI Devs” |
| `hackathons` | 1 | new | “Anything Applied Agentic Hackathon - hackathons.team” |
| `hack-a-thon` | 1 | new | “Black Code Collective Hack-A-Thon” |
| `hack night` | 48 | current STRONG | “Durham Social Hack Night”<br>“Punk Software Hack Night: Dismantle Network Effects #SFTechWeek” |
| `hacknight` | 9 | current STRONG | “Agentic HackNight #4 - Eval-based agentic workflows”<br>“CivicTechWR Hacknight” |
| `buildathon` | 15 | current STRONG | “Hack & Hang at CMU: An AI Buildathon”<br>“Fireworks: Deploy Buildathon with Microsoft & NVIDIA” |
| `build-a-thon` | 4 | new | “Sunset Neighborhood Build-a-thon”<br>“Colorado AI Summit: Student Build-A-Thon” |
| `codeathon` | 0 | current STRONG | — |
| `datathon` | 2 | new | “Northeastern Datathon Demo Day”<br>“Datathon Season 2026: Build Session 2” |
| `game jam` | 18 | current STRONG | “4H Game Jam - Chroma Awards”<br>“Meet 'Excuse My Bus' the winners of NYC Game Jam” |
| `code jam` | 2 | new | “Houston Code Jam”<br>“AI Code Jam - January 2027” |
| `ctf` | 12 | current STRONG | “WiCyS CTF Competition”<br>“DC303 - Missing: Live-Playing an ARG-Style CTF” |
| `bsides` | 10 | current STRONG | “BSides X Casco Afterparty Dinner”<br>“BSides Birmingham 2026” |
| `owasp` | 14 | current STRONG | “OWASP LA October In Person Meetup”<br>“Amplify Security + Root Evidence OWASP Dinner” |
| `devfest` | 47 | current STRONG | “DevFest Troy, NY 2026”<br>“DevFest GDG on Campus City Tech 2026” |
| `dev fest` | 1 | current STRONG | “Waterloo.Dev Fest: Who Gets to Build, Own, and Define the Future?” |
| `gdg` | 40 | current STRONG | “DevFest GDG on Campus City Tech 2026”<br>“GDG Windsor-Essex DevFest 2026” |
| `google developer` | 3 | current STRONG | “Get Into GEAR: Build AI Agents with Google Cloud \| Google Developer Group - York Un…”<br>“Local Event - DevFest Hackathon 2026 [Google Developer Group Central Florida]” |
| `google developers` | 1 | new | “Google Developers Group - Virginia Beach Social @ Smartmouth Every 1st Fri” |
| `developer group` | 3 | current STRONG | “Get Into GEAR: Build AI Agents with Google Cloud \| Google Developer Group - York Un…”<br>“Local Event - DevFest Hackathon 2026 [Google Developer Group Central Florida]” |
| `kubecon` | 20 | new | “Build Your Own Managed Kubernetes Platform in 2 Hours @ KubeCon SLC”<br>“Observability with ClickStack Fundamentals Kubecon Training” |
| `pycon` | 0 | new | — |
| `pydata` | 2 | new | “First PyData San Diego Meetup: Rancho Bernardo Library”<br>“AI Good Mornings ⛅ with NerdLawyer, PyData Pittsburgh, Steel City AI Innovators & Pi…” |
| `pyladies` | 4 | new | “CambridgeSide PyLadies Hack Night”<br>“PyLadies SF Builder Night @ Okta” |
| `devopsdays` | 3 | new | “DevOpsDays Atlanta 2027”<br>“Devopsdays Baltimore” |
| `wordcamp` | 0 | new | — |
| `drupalcamp` | 0 | new | — |
| `jsconf` | 0 | new | — |
| `hackerx` | 21 | new | “HackerX - Phoenix (AI) - Employer Ticket - 12/21”<br>“HackerX - Toronto (AI) - Employer Ticket - 12/17” |
| `ai tinkerers` | 8 | new | “San Diego \| Claude x AI Tinkerers Meetup \| Physical AI”<br>“AI Tinkerers LA — Tinkerers Holiday Party Edition (Still Demos!)” |
| `neurips` | 8 | current STRONG | “ALICE x AI Circle \| NeurIPS Atlanta Private Dinner & Expert Panel: Trust at Scale”<br>“MatrAIx Neurips Party” |
| `icml` | 0 | current STRONG | — |
| `iclr` | 0 | current STRONG | — |
| `colm` | 21 | current STRONG | “COLM Lunch Stop \| Hosted by Foundation AI”<br>“La Dolce Vita with Abaka AI @ COLM 2026” |
| `cvpr` | 0 | current STRONG | — |
| `corl` | 17 | new | “Post-CoRL 2026: What's Next for Robot Learning? @Robotics Center”<br>“Robotics Community & Coffee Walk - CoRL” |
| `threatmodcon` | 1 | current STRONG | “ThreatModCon 2026 San Francisco” |
| `productcon` | 0 | current STRONG | — |
| `producttank` | 4 | current STRONG | “ProductTank SF: After Hours”<br>“Cheers & Ideas: ProductTank Philly Holiday Party & White Elephant Exchange 🎁🍻” |
| `#sftechweek` | 41 | new | “Potato Meter: The Brand Roast Your Team Won't Give You #SFTechWeek”<br>“After Abundance: What Makes AI Content Worth Making - #SFTechWeek” |
| `#latechweek` | 13 | new | “Build-A-Bachelor Workshop: Bring AI characters to life #LATechWeek”<br>“Visko Live Models: A Night at Google Venice #LATechWeek” |
| `#aiweekny` | 8 | new | “Decentralized AI Day New York - #AIWeekNY”<br>“The AI Founder Playbook, Rewritten - #AIWeekNY #Dinner” |
| `#seattleaiweek` | 4 | new | “#SeattleAIWeek Opening Reception”<br>“#SeattleAIWeek AI Summit” |
| `#productcon` | 2 | new | “#ProductCon New York: The AI Conference for Product Leaders”<br>“#ProductCon San Francisco: The AI Conference for Product Leaders” |
| `tech week` | 115 | current STRONG | “Moona (Central Square): 10% Off Dining for Tough Tech Week Attendees”<br>“Tech Week: Networking Event by Ascent Valley - #LATechWeek” |
| `ai week` | 63 | new | “[AI Week] H3 - Startup Showcase + Closing Halloween Happy Hour”<br>“Mental Health Tech Leaders Happy Hour - PepperNYC - AI Week - MHTS Kickoff” |
| `tech meetup` | 39 | current STRONG | “Tech Meetup: Woodstock”<br>“Fort Lauderdale Tech Meetup • Unlocking the HealthTech Business Model ft. Jake Roths…” |
| `women in tech` | 121 | current STRONG | “Women in Tech & Entrepreneurship - Tampa Chapter New Year Happy Hour”<br>“Women in Tech SF 2027” |

### People who are tech by definition

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `developer` | 48 | current STRONG | “Workday Developer Meetup Indianapolis”<br>“RocketRide — Developer-First AI Pipeline Infrastructure” |
| `developers` | 36 | current STRONG | “Nov. 30, 2026 - AI & GitHub Copilot for .NET Developers + Lightning Talks”<br>“READ Holiday Party: Celebrating Detroit’s Developers” |
| `devs` | 25 | current STRONG | “AI Agent Harness Night \| devs & technical founders”<br>“Astoria Game Devs Meetup” |
| `dev` | 123 | current STRONG | “Partner Event: Dev Days \| Boston → GitHub Copilot”<br>“[IN-PERSON/ONLINE] Game Dev Meetup (East Columbia) [Year In Review]” |
| `programmer` | 0 | current STRONG | — |
| `programmers` | 1 | new | “Coffee & Code: Falsehoods Programmers Believe About the World” |
| `coders` | 10 | current STRONG | “Coders In Cars Getting Coffee”<br>“Kinder Coders: Unplugged Coding & Storytime” |
| `techies` | 9 | current STRONG | “Downtown Techies Durham and Raleigh MERGE FOR THE SUMMER!”<br>“Downtown Techies Raleigh Happy Hour - Meet, drink and be Techie!” |
| `software engineer` | 0 | new | — |
| `software engineers` | 1 | new | “NYC Job Hunt Club for Product Managers & Software Engineers (All Tech Workers Welcom…” |
| `software developer` | 5 | new | “Building a GPU from Scratch: Glacier, an Open-Source RISC-V GPU - Weekend Function()…”<br>“How to Become an AI Software Developer” |
| `software developers` | 1 | new | “Madison Area Software Developers Meetup Group Monthly Meetup” |
| `ai engineer` | 11 | new | “AI Engineer CODE Summit Official After Party”<br>“AI Engineer NYC 2026” |
| `ai engineers` | 3 | new | “AI Engineers: Poker & Game Night”<br>“Builders & Coffee: AI Engineers Meetup Hosted by BotGauge × Corgi” |
| `ml engineer` | 0 | new | — |
| `ml engineers` | 0 | new | — |
| `data engineer` | 1 | new | “Data Engineering Panel w/ Data Engineer Things” |
| `data engineers` | 3 | new | “Morning Batch: Coffee for Data Engineers”<br>“Data Engineers D.C. Presents: DuckDB 2.0 + Data Infrastructure for Science!” |
| `data scientist` | 0 | new | — |
| `data scientists` | 0 | new | — |
| `cto` | 24 | current STRONG | “MDC Presidential Innovation Series: Blackstone CTO John Stecher”<br>“SPC Post-Training Forum: LangChain CTO, Ankush Gola” |
| `ctos` | 3 | current STRONG | “Founders & CTOs Game Day Tailgate: Mississippi State @ Texas”<br>“Day one: AI Founders & CTOs Dinner” |
| `ciso` | 35 | current STRONG | “New York CISO Dinner”<br>“Birth of the AI CISO — New York” |
| `cisos` | 4 | current STRONG | “Slow Brew: A Private Coffee Experience for CISOs”<br>“CISOs & Sushi: an Executive Dinner Hosted by ATÍCO, Sponosred by Cogent” |
| `sysadmin` | 0 | current STRONG | — |
| `sysadmins` | 0 | current STRONG | — |
| `mac admins` | 3 | current STRONG | “Los Angeles Mac Admins Meetup \| November 2026”<br>“Music City Mac Admins User Group October 2026 Meetup” |
| `devrel` | 1 | current STRONG | “The Future of DevRel Careers” |
| `technical founder` | 0 | new | — |
| `technical founders` | 1 | new | “AI Agent Harness Night \| devs & technical founders” |
| `technical cofounder` | 0 | new | — |
| `game dev` | 52 | current STRONG | “Game Dev Night (DC - MLK Library, Room: 401-A)”<br>“Timpanogos Game Dev Club - January 2026” |
| `gamedev` | 16 | current STRONG | “GameDev Walks”<br>“November GameDev Social!” |
| `game developer` | 4 | new | “South Indy Game Developer Meetup”<br>“Game Developer Pop-up Lounge @ Wayne, NJ Public Library” |
| `game developers` | 5 | current STRONG | “Tampa Bay Game Developers - Social/Mixer - December 2026”<br>“AI Game Developers Meetup #2” |
| `game development` | 13 | current STRONG | “Game Development Working Session (Room: 401-E)”<br>“IGDA Ann Arbor : Game Development (meeting details coming soon)” |
| `product manager` | 0 | current STRONG | — |
| `product managers` | 2 | current STRONG | “NYC Job Hunt Club for Product Managers & Software Engineers (All Tech Workers Welcom…”<br>“GitHub Universe Week: Multiplayer AI for Product Managers & Engineering Leaders (Han…” |
| `product management` | 6 | current STRONG | “Speedrun the Product Community: A Product Management Speed-Networking Event”<br>“Product Management -- Hands-On Builder Event: Create Your Own Agent(s)” |
| `product builders` | 3 | current STRONG | “Mixpanel x Replit - Ship It: The Product Builders' Hackathon”<br>“Grok Bot x Notion for Product Builders night (SF)” |
| `product meetup` | 0 | current STRONG | — |

### The craft

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `software` | 86 | current STRONG | “Austin CTO Luncheon: Software Development in the Agentic Age”<br>“THE SF SOFTWARE FACTORY MEETUP: NOVEMBER 2026” |
| `coding` | 128 | current STRONG | “Machine Learning Reading Group: Augmented Lagrangian Predictive Coding”<br>“Vibe Coding & Cocktails” |
| `vibe coding` | 37 | new | “AIET's Vibe Coding: Build & Ship Your First Web App”<br>“Irving Vibe Coding with Claude – Practical Skills” |
| `vibe code` | 15 | new | “Google Codelab: Vibe Code a Web Application on Intelligent Analytics and Multi-Modal…”<br>“Vibe Code Cincy: From Prompt to Product” |
| `programming` | 24 | current STRONG | “Group Programming - LeetCode”<br>“(NEW!) Ottawa Collaborative Competitive Programming” |
| `open source` | 50 | current STRONG | “Open Source SecurityCon North America”<br>“AI Cyber Alliance Austin: Agents Hunting Agents: Open Source + AI approaches” |
| `open-source` | 3 | current STRONG | “Building a GPU from Scratch: Glacier, an Open-Source RISC-V GPU - Weekend Function()…”<br>“AI Cafe: Replace Seven Paid Media Tools with One Free, Open-Source Toolkit” |
| `software engineering` | 1 | new | “Local LLMs - Agentic Software Engineering Meetup” |
| `software development` | 7 | new | “AI Coding Summit - See how AI transforms software development”<br>“[AI Week] Software Factories: The Next Evolution of Software Development” |
| `web development` | 11 | new | “Coding classes - web development and Python (Cambridge / Boston)”<br>“Coding Class: Web Development & Python” |
| `web dev` | 0 | new | — |
| `web design` | 4 | current STRONG | “Built By Me: Beginner Web Design & Coding Program”<br>“Intro to Interactive Web Design - HTML/CSS/JS” |
| `app development` | 2 | new | “Beyond the Simulator: Perspectives on Modern App Development”<br>“iOS App Development” |
| `full stack` | 11 | new | “Ship Yourself an Assistant: Build Your First Full-Stack App with Base44”<br>“Claude Founder House: Full Stack Builder Brunch with Lovable” |
| `full-stack` | 4 | new | “AWS User Group Toronto: Building with AI — From Data Agents to Full-Stack Apps”<br>“Full-Stack Agents Hackathon” |
| `fullstack` | 0 | new | — |
| `frontend` | 0 | new | — |
| `front-end` | 0 | new | — |
| `backend` | 3 | new | “Building a 4,000-Component Monorepo: How Spotify Uses AI to Scale Backend Development”<br>“GolangNYC: Building a static analyzer on top of Go's SSA Backend” |
| `back-end` | 0 | new | — |
| `devtools` | 5 | new | “NYC B2B: DevTools Founders & Investors Meetup”<br>“SF Devtools Drinkup” |
| `dev tools` | 2 | new | “AI Tinkerers Seattle: AI Dev Tools Track”<br>“Dev Tools After Dark: Rooftop Social” |
| `developer tools` | 1 | new | “AI Infra & Developer Tools Dinner” |
| `no-code` | 6 | new | “Why We Shelved Our No-Code QA Platform \| 17th Toronto Meetup”<br>“Charlotte Ship Your No-Code Project Faster” |
| `low-code` | 0 | new | — |
| `devops` | 13 | current STRONG | “DevOps Columbus: Text to 3D Printing”<br>“How to 10x Your DevOps with AI (Without Deleting Production)” |
| `devsecops` | 1 | current STRONG | “[WSC SoCal WORKSHOP] Intro to DevSecOps in an Agentic AI World” |
| `sre` | 3 | current STRONG | “AI SRE Meetup - KubeCon Edition”<br>“AI SRE Meetup, Salt Lake City, UT- KubeCon Edition” |
| `site reliability` | 2 | new | “SREday: Site Reliability, DevOps and Cloud \| DALLAS 2026 Q4”<br>“SREday: Site Reliability, DevOps and Cloud \| NYC 2026 Q4” |
| `platform engineering` | 6 | current STRONG | “Platform Engineering Meetup: Agents broke the balance (& how to fix it)”<br>“PLATFORMday: In-Person Platform Engineering Event \| Austin \| Q4 2026” |
| `observability` | 19 | current STRONG | “Observability Day North America”<br>“Lunch: Agentic observability to self-healing systems” |
| `data structures` | 2 | current STRONG | “DATA STRUCTURES & ALGORITHMS STUDY GROUP” |
| `computer science` | 6 | new | “25th International Conference on Information Technology & Computer Science”<br>“24th International Conference on Information Technology & Computer Science” |
| `computer vision` | 8 | new | “Computer Vision Vibe Coding (w/ Lovable)”<br>“San Francisco AI, ML, and Computer Vision Meetup” |

### AI and data, the specific forms ("ai" alone is a hint)

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `machine learning` | 27 | current STRONG | “AI & Machine Learning Startups, Investors, Innovators Networking Event”<br>“Machine Learning in Computational Biology x Amplify Bio Happy Hour” |
| `ml` | 49 | current STRONG | “2026 BC MEND ML/ARD Annual Workshop”<br>“Professional Networking Event: Software Developer, Data Science, AI & ML” |
| `ai/ml` | 6 | new | “#29. AI/ML Code And Learn”<br>“#25. AI/ML Code And Learn” |
| `deep learning` | 4 | new | “Deep Learning Architectures & Systems”<br>“Machine Learning Reading Group: Understanding deep learning requires rethinking gene…” |
| `reinforcement learning` | 1 | new | “Accelerating Frontier AI: The Compute Crisis is a Reinforcement Learning Problem” |
| `neural` | 4 | current STRONG | “MLn Club (ML Reading Group) #22: Neural Networks Are Already Clean”<br>“2026 Conference on the Mathematical Theory of Deep Neural Networks” |
| `neural networks` | 4 | new | “2026 Conference on the Mathematical Theory of Deep Neural Networks”<br>“Learning Layer Paper Reading Club - Week 38 - Neural Networks Are Already Clean” |
| `llm` | 20 | current STRONG | “Gavel & Gown: LLM Judge”<br>“Memory & State Management in LLM Applications” |
| `llms` | 20 | current STRONG | “NTXISSA Hands-On: AI Night: Under the Hood of LLMs”<br>“Making LLMs faster: An intro to ML compilers” |
| `genai` | 16 | current STRONG | “evoNexus Irvine's Weekly GenAI Meetup”<br>“November ARC Meetup - GenAI Workshop” |
| `gen ai` | 6 | current STRONG | “Gen AI Experience: Practical AI for Greater Impact”<br>“GEAR - Getting Started with Google Generative AI Using the Gen AI SDK” |
| `generative ai` | 12 | new | “FDA and Regulation of Generative AI-Enabled Medical Devices”<br>“Google Generative AI - Full day Hands on Workshop with Certificate” |
| `gpt` | 3 | current STRONG | “Gemini Argon vs Claude Fable vs GPT Sol”<br>“Inside GPT‑Live‑1: Building Voice Agents with EliseAI and OpenAI” |
| `ai agent` | 51 | new phrase (promotes hints) | “Toronto AI Agent Builder Masterclass”<br>“밴쿠버 AI Meetup — AI Agent Build With Me: 막힌 일 하나 같이 풀어요” |
| `ai agents` | 143 | current STRONG | “BrowserStack Meetup Dallas: AI Agents vs MCP for QA Pros”<br>“AWS x SFVibehouse #1 — Taking AI Agents to Production” |
| `agentic` | 228 | current STRONG | “Agentic QA \| 30th Calgary QA Meetup”<br>“Build After Hours (October Dallas Meetup) - Safeguard Your Agentic Software Factory” |
| `agentics` | 12 | current STRONG | “Agentics Spotlight: Skills, Harnesses & Agent Identity”<br>“Agentics Foundation Meetup - San Francisco” |
| `ai safety` | 72 | new phrase (promotes hints) | “AI Safety Communications Bootcamp”<br>“AI Safety: The Real-World Cost of Unsafe AI (+ exclusive Notion perk)” |
| `ai security` | 38 | new phrase (promotes hints) | “The AI Security Table Series: Boston Dinner”<br>“The Agent Said It Was Fine \| AI Security Engineer Toronto” |
| `ai alignment` | 1 | new | “AI Alignment” |
| `ai infrastructure` | 13 | new phrase (promotes hints) | “Accelerating and Securing AI Infrastructure”<br>“CHRISTMAS AI GALA - Investor Dinner - B2B/Enterprise AI, Vertical AI & Infrastructur…” |
| `ai infra` | 12 | new phrase (promotes hints) | “The Stack: AI Infra & Agents Demo Night”<br>“AI Infra Night @PyTorchCon with dstack, Crusoe, and SGLang” |
| `ai research` | 7 | new phrase (promotes hints) | “CoLM AI Research Happy Hour”<br>“AI 101 Series: Your AI Research Desk” |
| `ai researchers` | 7 | new phrase (promotes hints) | “Top AI Researchers Roundtable & BBQ Party in Atherton”<br>“AI CIRCLE X EPAM \| Signal & Noise: Downtown NYC Gallery Night for AI Researchers” |
| `ai builders` | 77 | new phrase (promotes hints) | “Glendale AI Builders — Meeting #1”<br>“Forward Pass 📊 — Applied AI Builders at Time Out Market DUMBO” |
| `ai builder` | 26 | new phrase (promotes hints) | “Claude SMB Workshop with AI Builder Academy - Frisco, TX”<br>“[Miami] Google Agentic AI Builder Lab” |
| `physical ai` | 113 | new phrase (promotes hints) | “Physical AI After Hours · CoRL Edition”<br>“Machines of Tomorrow: The Future of Physical AI” |
| `physical intelligence` | 3 | current STRONG | “-1 to Physical Intelligence with Sergey Levine”<br>“Lute Evening: deploying physical intelligence - CoRL 2026” |
| `mlops` | 6 | current STRONG | “Hack Fair @ Austin Tech Week - AITX & MLOps World Hackathon Showcase”<br>“Runpod × bem Happy Hour \| MLOps World Austin” |
| `llmops` | 0 | new | — |
| `evals` | 15 | current STRONG | “Braintrust CEO Ankur and Greylock Partner Corinne on how agents are changing evals”<br>“AI Circle x Prolific \| Private Research Dinner & Fireside Chat: Beyond the Base Mod…” |
| `inference` | 28 | current STRONG | “vLLM x AMD Meetup: Agentic Inference”<br>“Inference Hardware That Keeps Up With the Models: Serving Frontier LLMs on Reconfigu…” |
| `compute` | 32 | current STRONG | “Still OG @ OCP: An Open Bar for Open Compute”<br>“Cafe Compute Meetup: Portland” |
| `gpu` | 7 | current STRONG | “Building a GPU from Scratch: Glacier, an Open-Source RISC-V GPU - Weekend Function()…”<br>“hosted·ai: GPU Market Forum, Washington DC Edition” |
| `gpus` | 3 | current STRONG | “SGLang Summit Workshop by AMD: Scalable agentic RL on AMD Instinct GPUs with Miles”<br>“Rust NYC: Zero Knowledge Proofs & GPUs in Rendering” |
| `cuda` | 1 | new | “NVIDIA x Lawrence Harvey \| CUDA Rust” |
| `foundation models` | 0 | current STRONG | — |
| `open models` | 7 | current STRONG | “Serving Open Models on Google Cloud Run and GKE”<br>“Early Days #02 with Google DeepMind: Open Models, Security & AI Defensibility” |
| `open-weight` | 4 | new | “Hacktober Redux: Open-weight models”<br>“Open-weight models and sovereign AI, a Compute Connect Fireside Chat” |
| `model training` | 0 | current STRONG | — |
| `fine-tuning` | 2 | new | “[AI Week] Fine-Tuning Your Own GTM LLM from an OSS Model”<br>“Fine-Tuning Fintech Hosted by Foundation Capital” |
| `rag` | 8 | new | “Workshop: Introduction to RAG”<br>“Is RAG Enough? Ontology and Agents” |
| `mcp` | 28 | current STRONG | “All About the Power BI / Fabric MCP”<br>“MCP: Connecting AI to Tools & Data” |
| `claude code` | 47 | new | “Build & Tell - Chicago (Claude Code Meetup)”<br>“Startup MVP Development with Claude Code” |
| `openai` | 61 | current STRONG | “Christopher Ong \| Research Acceleration: The View Inside OpenAI”<br>“[OpenAI Student Collective] Workshop x A-Level Capital x WiCS” |
| `anthropic` | 22 | current STRONG | “Anthropic + TikTok + Zapier IRL Event”<br>“[FA26] DT x Anthropic Panel” |
| `nvidia` | 32 | current STRONG | “NVIDIA x Nebius: AI Innovators Private Dinner”<br>“Fireworks: Deploy Buildathon with Microsoft & NVIDIA” |
| `pytorch` | 5 | new | “AI Guild: Neural Networks & PyTorch”<br>“PyTorch, Powering the Enterprise” |
| `tensorflow` | 0 | new | — |
| `hugging face` | 2 | new | “NYC AI Safety Primer: Hugging Face and Existential Risk.”<br>“ghost_in_the_machine: AI ethics club: Hugging Face incident” |
| `langchain` | 8 | new | “LangChain Boston Meetup: Friends of LangChain”<br>“Dune: Part Three [Pre-release Screening] - Fireworks x LangChain” |
| `vllm` | 2 | new | “vLLM Meetup Toronto”<br>“vLLM x AMD Meetup: Agentic Inference” |
| `sglang` | 20 | new | “From GPU to token: IOSF x Hyperbolic x Sourcem3d Afterparty @ SGLang Summit”<br>“Rooftop Mixer for AI Researchers, Engineers and Founders @SGLang Summit” |
| `ollama` | 0 | new | — |
| `n8n` | 15 | new | “n8n's Autom8 Boston”<br>“n8n Meetup Houston: FDE Sprint #1 — From Messy Workflow to Trusted AI Automation” |
| `replit` | 8 | new | “[POSTPONED] SoCo x MTC x Replit x Tech For Palestine x Stem4Palestine Colabathon”<br>“Million Dollar Secret - OpenAI, Replit or Campfire” |
| `codex` | 18 | current STRONG | “Codex Community Meetup – Lehi”<br>“The AI-Native Talent Hunt with Codex - #SFTechWeek” |
| `data science` | 33 | current STRONG | “Bits in Bio CO - AI & Data Science in Drug Discovery Lightening Talks & Social”<br>“NYC Data Science & Analytics Social Mixer – Every Friday @ 7PM” |
| `stream processing` | 0 | new | — |
| `data engineering` | 9 | current STRONG | “Data Engineering Open Forum 2027”<br>“Data Engineering + AI Leadership Summit 2026” |
| `data analytics` | 10 | new | “Base44 - Data & analytics build night”<br>“815 ELEVATE * DATA ANALYTICS BOOTCAMP” |
| `big data` | 1 | new | “Optimizing Big Data Pipelines Using Coding Assistants” |
| `data visualization` | 2 | new | “October Data Visualization Meetup”<br>“December Data Visualization Meetup” |

### Security

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `cybersecurity` | 96 | current STRONG | “Cybersecurity for Everyone 10/7/26”<br>“Cybersecurity n' Chill Networking Monthly Meetup by BlackHack Society” |
| `cyber security` | 11 | new | “Cyber Security Briefing: Defending at Machine Speed”<br>“Lock It Down: Cyber Security Tips” |
| `infosec` | 11 | current STRONG | “InfoSec World 2026 Dinner Invitation Aryon Cybersecurity Leadership Dinner - Gaylord…”<br>“️ NYC Cybersecurity & InfoSec Social Mixer – Every Friday @ 7PM” |
| `appsec` | 5 | current STRONG | “CISO Strategy Salon - OWASP AppSec Conference”<br>“The authorized heist: Escape to Vice City for an AppSec games night in NYC” |
| `security meetup` | 4 | current STRONG | “AI Security Meetup & Mixer for Developers and Startups”<br>“[Forus x BCV] Infra + Security Meetup” |
| `shecurity` | 0 | current STRONG | — |
| `threat modeling` | 0 | current STRONG | — |
| `capture the flag` | 3 | current STRONG | “FPS'2026 - Capture The Flag (CTF)”<br>“Capture the Flag for Novices” |
| `ethical hacking` | 0 | new | — |
| `penetration testing` | 0 | new | — |
| `pentest` | 0 | new | — |
| `zero trust` | 3 | new | “Zero Trust for AI: Securing Models, Data, and Autonomous Agents”<br>“AI Cyber Alliance Austin: Zero Trust Agents & Agent Wrangling” |
| `cyberattack` | 0 | current STRONG | — |
| `cyberattacks` | 1 | current STRONG | “The Economy After Infinite Cyberattacks” |
| `osint` | 1 | new | “OSINT/Social Engineering Bootcamp 2026” |
| `isaca` | 4 | new | “ISACA Kentuckiana Chapter - 2026 November”<br>“ISACA Signature Series - AI vs. Human: An Interactive Cyber Awareness Experience” |
| `cloud security` | 7 | new | “AI & Cloud Security Coffee Hangout - AWS Re:Invent 2026”<br>“Cloud Security Alliance - Houston Chapter Meeting” |
| `prompt injection` | 2 | new | “Securing AI in Healthcare: Prompt Injection to Unauthorized Actions”<br>“Ottawa AI SecEng - October Edition - Prompt Injection Deep Dive” |
| `acm` | 5 | new | “ACM Austin + IEEE October Meetup: AI, Data & Modern Infrastructure”<br>“ACM Hack x SpaceXAI HackSchool Kickoff!” |

### Languages, stacks, platforms

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `python` | 48 | current STRONG | “DoJo (Informal Python Meeting)”<br>“Game Design in Python” |
| `javascript` | 9 | current STRONG | “Dev Edmonton JavaScript, Python & Ruby Meetup”<br>“JavaScript HTX: NPM & Building Web Applications with Express.js” |
| `typescript` | 1 | current STRONG | “Boston TypeScript Club” |
| `golang` | 8 | current STRONG | “November Chicago Go/Golang Meetup: Lightning Talks”<br>“Introduction to Golang & Parallel Computing Workshop” |
| `kotlin` | 2 | current STRONG | “You're invited to Kotlin's 15th birthday party!”<br>“Kotlin Turns 15! Let's Celebrate” |
| `node.js` | 0 | current STRONG | — |
| `nodejs` | 0 | current STRONG | — |
| `c++` | 3 | new | “Self Driving Vehicle: Robotics & C++ Workshop (1hr.) for High Schoolers”<br>“Intro to C++” |
| `c#` | 2 | new | “Coding C# with C#”<br>“MI.NET - Janvi Saddi - CAD Automation with C# and .NET” |
| `php` | 9 | new | “Longhorn PHP”<br>“Atlanta PHP” |
| `perl` | 0 | new | — |
| `clojure` | 0 | new | — |
| `haskell` | 1 | new | “Haskell, NJ: PolySweep Live Demo and Training Event” |
| `elixirconf` | 0 | new | — |
| `ruby on rails` | 1 | new | “Ruby on Rails 'Yelp' clone” |
| `laravel` | 3 | new | “Activity Streams in Practice: Building Storyfeed for Laravel”<br>“Rooftop Party and Tech Leader Panel with Laravel & name.com” |
| `graphql` | 0 | new | — |
| `webassembly` | 0 | new | — |
| `unreal engine` | 0 | new | — |
| `solidity` | 0 | current STRONG | — |
| `sql` | 11 | current STRONG | “Phila SQL Nov 10th Meeting - Dani Diaz - Vibe Coding vs Vibe Engineering”<br>“Modernize SQL for an AI-ready data estate” |
| `postgres` | 6 | current STRONG | “AI-use for Postgres: Simple and Safe”<br>“Postgres: Take a Hint” |
| `postgresql` | 4 | current STRONG | “PostgreSQL in a Day”<br>“Hands-On: Getting Started with PostgreSQL \| 2-hour Class with Grant Fritchey” |
| `mysql` | 0 | new | — |
| `mongodb` | 13 | new | “Agent Build Day with MongoDB & Cerebral Valley”<br>“SCALE NYC FORUM \| Supermoon & MongoDB” |
| `redis` | 0 | current STRONG | — |
| `valkey` | 3 | current STRONG | “House of Valkey 2026”<br>“Valkey Nov 2026 meetup” |
| `opensearch` | 2 | current STRONG | “Signal by OpenSearch: One night. One room. One signal.”<br>“Valkey x OpenSearch @ Uber, Sunnyvale” |
| `datafusion` | 1 | current STRONG | “San Francisco Apache DataFusion Meetup” |
| `clickhouse` | 6 | new | “ClickHouse Meetup- Seattle : Real-Time Analytics in Production”<br>“San Francisco Data Engineering Meetup with ClickHouse” |
| `duckdb` | 2 | new | “1/13: Every DuckDB Spatial Function”<br>“Data Engineers D.C. Presents: DuckDB 2.0 + Data Infrastructure for Science!” |
| `databricks` | 11 | new | “Data+AI meetup with Databricks”<br>“Databricks & Coffee — RTP Morning Meetup” |
| `apache kafka` | 1 | new | “Event to Decision: Real-Time Data Architectures with Apache Kafka and RabbitMQ” |
| `apache spark` | 1 | new | “Apache Spark NYC Meetup November 2026” |
| `kubernetes` | 10 | current STRONG | “Build Your Own Managed Kubernetes Platform in 2 Hours @ KubeCon SLC”<br>“Meet OVHcloud at KubeCon: An Evening of Kubernetes Talk” |
| `k8s` | 3 | new | “Nov 2026: Inevitable future of K8s + Fixing image distribution with Dragonfly”<br>“Oct: cloud-native testing + platform agents + K8s updates” |
| `docker` | 2 | new | “[SV] Enterprise AI Showcase with JPMorgan, Docker”<br>“Docker Sandboxes en action : de l’introduction au hands-on lab” |
| `terraform` | 3 | new | “AWS GameDay - Terraform”<br>“From Git commits to Terraform” |
| `serverless` | 3 | new | “Build Your First Serverless API with AWS Lambda”<br>“Intro to AWS SBG @ Berkeley + Workshop 1: Serverless 101” |
| `cloud native` | 5 | new | “Oct: cloud-native testing + platform agents + K8s updates”<br>“Cloud Native Seattle Holiday Social: Games, Community & Good Company!” |
| `cloud computing` | 1 | new | “Intro to AWS Cloud Computing” |
| `aws` | 159 | current STRONG | “AI/ML through AWS”<br>“AWS Partner Showcase (SF) - Temporal, Arize, Databricks” |
| `azure` | 8 | current STRONG | “MI.NET - Mou Rakshit - From Tables to Agents with Azure Databricks Agent Bricks”<br>“From 3 AM Page to One-Click Fix: AI-Powered Operations with Azure SRE Agent” |
| `gcp` | 1 | current STRONG | “Devfest - Gemini Enterprise Demo and Deploy to GCP with Antigravity” |
| `google cloud` | 19 | new | “Serving Open Models on Google Cloud Run and GKE”<br>“Snowflake x Google Cloud AI Agent Lab” |
| `cloudflare` | 5 | new | “ISC2 Joint Holiday Party and Fall Meeting sponsored by Cloudflare”<br>“Cloudflare Build Night: Deploy a Personal Website on Cloudflare Workers. Designed fo…” |
| `github` | 23 | current STRONG | “Nov. 30, 2026 - AI & GitHub Copilot for .NET Developers + Lightning Talks”<br>“Partner Event: Dev Days \| Boston → GitHub Copilot” |
| `gitlab` | 0 | new | — |
| `figma` | 28 | current STRONG | “Figma Polaroid Pop-Up”<br>“Figma x Data Viz @ Parsons” |
| `linux` | 30 | current STRONG | “Windy City Linux Users Group Meeting”<br>“Linux Operating System. Demo CATOSTV and Plasma Big Screen” |
| `unix` | 0 | new | — |
| `api` | 6 | current STRONG | “KONG API + AI Summit 2026”<br>“Building Stateful Agentic Apps with the Gemini Interactions API” |
| `apis` | 4 | current STRONG | “Agents & APIs NYC Developer Meetup”<br>“MCP, APIs & THE AGENT INTEGRATION LAYER” |
| `saas` | 24 | current STRONG | “Comment bâtir des prévisions financières d'une entreprise SaaS en hypercroissance ?”<br>“Rise & Ship: From Microbakery to Micro-Saas” |
| `gerrit` | 1 | current STRONG | “Gerrit User Summit” |
| `dweb` | 4 | current STRONG | “DWeb Weaving & Tooling, November 2026”<br>“DWeb Weaving & Tooling, December 2026” |
| `cocoaheads` | 4 | current STRONG | “AI Agent Teams and macOS Sandboxing — SF Swift × CocoaHeads”<br>“CocoaHeads MTL @ Apple” |
| `nscoder` | 2 | current STRONG | “NSCoder Night”<br>“NSCoder Night - Shipaton 2026” |
| `nscoders` | 1 | current STRONG | “Buckeye Cocoaheads NSCoders” |
| `android xr` | 1 | current STRONG | “Beyond the Screen: Bay Area Android XR Meetup” |
| `spatial computing` | 2 | current STRONG | “Beyond the Screen: Designing Products for the Spatial Computing Era”<br>“Pre-Apple event: "Create immersive media experiences for spatial computing"” |
| `quantum computing` | 10 | new | “Nov. 16th, 2026 NYC Quantum Computing In Person and Zoom Meetup”<br>“Oct 8th, 2026 NYC Quantum Computing In Person and Zoom Meetup” |
| `hpc` | 2 | new | “Containers for HPC: Pre-built Scientific Software with E4S”<br>“HPC Gala” |
| `supercomputing` | 1 | new | “CIQ Supercomputing Local AI Hackathon” |
| `high performance computing` | 0 | new | — |
| `edge computing` | 0 | new | — |

### Hardware and making, the specific forms

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `robotics` | 164 | current STRONG | “Healthcare Robotics Forum - UC Berkeley”<br>“Free In-Person Robotics Demo Workshop in Centennial For Kids (Ages 7–14)” |
| `humanoid` | 8 | current STRONG | “Humanoid Robot Conference 2027 - Los Angeles”<br>“CoRL 2026 Apptronik Humanoid Networking Lunch” |
| `semiconductor` | 5 | current STRONG | “Chips & Pints: AI Club Semiconductor Happy Hour”<br>“Meet the ChipStart UK Semiconductor Startups” |
| `semiconductors` | 2 | new | “The Future of AI Computing: Why Photonic Infrastructure Could Redefine the Next Gene…”<br>“Powering the AI Era: The Essential Role of Semiconductors” |
| `firmware` | 0 | current STRONG | — |
| `embedded systems` | 0 | new | — |
| `embedded linux` | 1 | new | “November 2026 CINLUG Meeting — Reclaiming Embedded Linux Hardware” |
| `iot` | 2 | current STRONG | “IoT & ML Pipeline: Architecture & Live Demonstration”<br>“Data & AI & IoT” |
| `arduino` | 19 | current STRONG | “Electronics: Arduino 101”<br>“Intro to Arduino and Microcontroller Programming” |
| `raspberry pi` | 7 | current STRONG | “NERP is not exclusively Raspberry Pi”<br>“Real Robotics with Raspberry Pi Pico” |
| `fpga` | 0 | new | — |
| `risc-v` | 1 | new | “Building a GPU from Scratch: Glacier, an Open-Source RISC-V GPU - Weekend Function()…” |
| `pcb` | 2 | new | “Hardware Design: Module Integration via PCB”<br>“IEEE PCB Design Workshop” |
| `microcontroller` | 1 | new | “Intro to Arduino and Microcontroller Programming” |
| `microcontrollers` | 0 | new | — |
| `hackerspace` | 1 | current STRONG | “Tampa Hackerspace Board Game Night” |
| `hackaday` | 1 | current STRONG | “Exquisite Circuit: a Hackaday Supercon workshop test-drive with Alessandra” |
| `hardware hacking` | 3 | new | “Hardware Hacking Night”<br>“Hardware Hacking Hands-On Workshop” |

### Design for software

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `ux` | 50 | current STRONG | “Socializing and Trivia for UX Professionals and Friends”<br>“Seattle UX Social Club: Oh the Humanity” |
| `ui/ux` | 1 | current STRONG | “Video Game UI/UX Testing” |
| `ux/ui` | 0 | new | — |
| `ux design` | 2 | new | “Human-maxxing in UX Design with Happen Bank”<br>“UX Design Hack” |
| `ui design` | 1 | new | “Most Useless UI Design Challenge” |
| `ux research` | 5 | new | “UX Research Happy Hour: Winter Edition ❄️”<br>“SRC & Condens: The Importance of International UX Research” |
| `product design` | 11 | current STRONG | “[In-Person] Product Design Office Hours with Phil Balliet”<br>“SheTO Toronto Hub \| Who Owns What Now? Rethinking Engineering, Product & Design” |
| `design systems` | 1 | current STRONG | “Does creativity mean what it used to? Agentic design systems and the role humans play” |
| `interaction design` | 0 | new | — |

### Web3 and xr

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `web3` | 5 | current STRONG | “AI & Web3 Music Meetup”<br>“Web3 & Blockchain Innovation Forum 2027” |
| `blockchain` | 120 | current STRONG | “Tangem × Penn Blockchain: The Rise of Crypto in the AI Era”<br>“Blockchain and Business Networking \| Elevating Your Potential - Montreal” |
| `ethereum` | 2 | current STRONG | “Ethereum Stablecoin Summit @ Money20/20 Las Vegas”<br>“Octant’s Model for Sustainable Ethereum Growth” |
| `crypto builders` | 0 | current STRONG | — |
| `smart contracts` | 0 | new | — |
| `zero knowledge` | 1 | new | “Rust NYC: Zero Knowledge Proofs & GPUs in Rendering” |
| `vr` | 14 | new | “MN VR and HCI Oct 2026: Hotel Infinity”<br>“AWENite presented by The VR/AR Association Alberta” |
| `xr` | 7 | new | “XR Roundup - Halloween Edition”<br>“XR Meetup - Holiday Gathering” |
| `virtual reality` | 0 | new | — |
| `augmented reality` | 0 | new | — |
| `mixed reality` | 0 | new | — |

### Tech-industry sectors (software-led)

| Term | Events | Status | Example titles |
|---|---:|---|---|
| `fintech` | 123 | current STRONG | “Phoenix Rising FinTech Presents: THE FINTECH FRONTIER....RIDE. RALLY. RISE.”<br>“Miami Fintech Club Coworking Day” |
| `healthtech` | 80 | current STRONG | “Brooklyn Healthtech Co-working”<br>“MedTech, HealthTech Networking & Pitch Event Austin” |
| `health tech` | 18 | new | “Pepper's Health Tech Spice Hours: Hands-on AI time”<br>“Vancouver Health Tech, AI , MedTech Networking” |
| `edtech` | 9 | current STRONG | “NYC Edtech Founder Walk 2026”<br>“Math, Tech, and Education - Edtech Social Happy Hour” |
| `proptech` | 6 | current STRONG | “PROPTECH&AI Series: AI•Innovation•Founders”<br>“PropTech Connect: Real Estate Tech Happy Hour” |
| `insurtech` | 4 | new | “InsurTech Florida – November Pitch Night”<br>“InsurTech Chicago Social Meet up” |
| `legaltech` | 0 | new | — |
| `govtech` | 1 | new | “AI Law, Compliance, & GovTech Summit” |
| `civic tech` | 16 | new | “A Civic Tech’ish Happy Hour: Holiday Edition”<br>“Ottawa Civic Tech #149 – Fall Kickoff & Community Social” |
| `climate tech` | 20 | current STRONG | “Baltimore Climate Tech Meetup x Greater Baltimore Climate Summit Afterparty”<br>“The Friction Point: How Acterra Turns Climate Tech into Community Adoption” |
| `climatetech` | 4 | current STRONG | “Boston Climatetech Summit 2026”<br>“ClimateTech Connections: Founder Pitches & Happy Hour” |
| `deep tech` | 33 | current STRONG | “Convergence Quantum/AI Deep Tech Summit”<br>“Deep Tech & Robotics Mixer (NYC)” |
| `hardtech` | 2 | new | “Hardtech Hub Presents: Engineering Therapy Session”<br>“HardTech Forum: What's Driving Robotics Decisions in Manufacturing and Logistics” |
| `deeptech` | 17 | current STRONG | “AI, ML, DeepTech: Business & Startups Networking Mixer with Elevator Pitch”<br>“AI, ML, DeepTech: Business & Startups Networking Mixer in Houston” |
| `hard tech` | 13 | new | “Hard Tech Networking Night (Dessert, Padel & Games)”<br>“Hard Tech Industry Happy Hour - Golden” |
| `tough tech` | 21 | new | “Building the Missing Capital Infrastructure: How We Get More Tough Tech Into the Wor…”<br>“66th Boston Hardware Meetup @ LeafLabs \| Tough Tech Week” |
| `femtech` | 0 | new | — |
| `agtech` | 1 | new | “The AgTech Opportunity in Canada” |
| `techcrunch` | 16 | current STRONG | “THE RUNWAY 🛫 a morning founder run (An Nayal at TechCrunch Disrupt Week)”<br>“The Afterburn w/Backblaze and Flamethrower: TechCrunch Disrupt Edition” |
| `y combinator` | 1 | current STRONG | “Jumbo Ventures: From Tufts to Y Combinator with Ben Skinner” |
| `yc` | 39 | current STRONG | “YC Afterbatch F26”<br>“Table Stakes: A YC F26 x Vanta Ping-Pong Showdown” |

## 3. HINT list

A title whose only tech words are these is kept unless it also has a NON-TECH word.

### Everyday or loose meaning

| Term | Events | Status | Why not sure | Example titles |
|---|---:|---|---|---|
| `ai` | 4504 | current STRONG | everyday: attached to anything (maintainer decision) | “Plan Your 2027 Using AI”<br>“Miami AI & Tech Startups, Investors, Innovators Networking Mixer” |
| `a.i.` | 11 | current STRONG | same as ai | “A.I. made E-Z: Learn about ChatGPT and how it works.”<br>“A.I. in Medicine: A Deep Dive with Justin C. Key and Lakshmi Krishnan” |
| `ia` | 24 | new | same as ai (French/Spanish) | “Convergence IA -Premier rendez-vous exclusif sur l’expertise IA de Drummond”<br>“Panel: Démocratiser l’IA” |
| `artificial intelligence` | 38 | current STRONG | same as ai | “Artificial Intelligence in Medicine: Opportunities and Challenges \| Nov 5”<br>“Good-bye AI: Disabling Artificial Intelligence” |
| `chatgpt` | 19 | new | consumer tool: everyday-use classes | “Coworking Session: Vibecoding with ChatGPT, Claude, SpaceXSI”<br>“RealTalk HQ - its like ChatGPT for ARMLS” |
| `claude` | 230 | new | person name (Claude Monet); "claude code" is sure | “SFASA Claude Cowork Training”<br>“Windsor Master Practical Prompting with Claude” |
| `gemini` | 18 | new | zodiac sign | “CEC x Google Gemini AI Workshop & Mini Buildathon”<br>“Get into GEAR Beyond Prompting: Architecting & Deploying Multi-Agent Systems with Go…” |
| `copilot` | 13 | new | consumer tool | “Copilot for Startups: Calgary Speed Networking Meetup”<br>“Copilot is dead, long live Copilot” |
| `tech` | 2008 | current STRONG | everyday: used loosely (tech mixer, nail tech) | “Women&TECH Colorado Denver Networking Lunch”<br>“Tech Venture Studio \| Product Development Bootcamp” |
| `technology` | 167 | current STRONG | everyday: "technology for seniors" | “How to Get the Most Out of Everyday Technology - Member Education Course”<br>“The Technology & Branding Series: AI Search & LinkedIn Strategy” |
| `tech talk` | 31 | current STRONG | trade-show "tech talks" (HVAC, ASHRAE) | “AI Exchange Tech Talk: Durable Agentic Workflows”<br>“Tech Talk: Wearables & How to Position Your Success” |
| `tech networking` | 146 | current STRONG | templated general business networking | “NYC Finance & Tech Networking \| Founders & Investors Night”<br>“Tech Networking Event by Startup Valley in Boston” |
| `tech careers` | 0 | current STRONG | format | — |
| `code` | 348 | current STRONG | everyday: dress code, building code, Code Ninjas | “Black Boys Code Detroit - Python Unlocked”<br>“Girls’ Coffee & Code: Meet, Build, Chat” |
| `hack` | 159 | current STRONG | everyday: life hack | “Raleigh Hack Night & Happy Hour”<br>“Hack The Box Meetup: Raleigh, NC, USA # 21” |
| `hacks` | 30 | current STRONG | everyday: life hacks | “Zero to 100k followers in 90 days: My TikTok -> Google Flow AI Video Hacks”<br>“FutureForge Hacks” |
| `hacking` | 13 | new | everyday: growth/bio hacking | “Conversations in Computing: Bruce Schneier on Hacking AI”<br>“Breakfast & Agentic Hacking Challenge with Alt Security, Okta Ventures, and Runtime …” |
| `hacker` | 14 | new | everyday | “Hacker Halted 2026”<br>“Winter Hacker Fest” |
| `hackers` | 9 | new | everyday | “Hackers and Founders Minneapolis”<br>“Society of Hackers x Oakland” |
| `cloud` | 110 | current STRONG | everyday | “Cisco + Axis \| Cloud-managed physical security - Washington, DC”<br>“GDG Merced Study Jam: Google Cloud ML Certification” |
| `agent` | 236 | current STRONG | everyday: real-estate/insurance agent | “AGENT GRAND PRIX \| STRAIKER + AWS + CONTEXT66”<br>“NYC Agent-a-thon for the Environment” |
| `agents` | 342 | current STRONG | everyday: real-estate/insurance agents | “Empowering ADK Agents: Toolmaker's Workshop”<br>“Legal AI Vibe Lab #6: Agents, Workflows, and the Future of Legal Work” |
| `cyber` | 88 | current STRONG | everyday: Cyber Monday; consumer "cyber safety" | “Las Vegas Cyber Holiday Party”<br>“New England Cyber Golf Post-Conference Happy Hour” |
| `ruby` | 24 | current STRONG | name, gem | “Indy.rb - The Indianapolis Ruby Brigade Monthly Meetup”<br>“SD Ruby Monthly Meetup” |
| `rails` | 10 | current STRONG | railways | “Ruby on Rails 'Yelp' clone”<br>“Bridging the Rails: A 360° View on Cross-Border Fiat and Stablecoin Payments” |
| `rust` | 29 | current STRONG | rust, Rust Belt | “NVIDIA x Lawrence Harvey \| CUDA Rust”<br>“Rust iterators and streams” |
| `java` | 15 | current STRONG | coffee | “Software Fundamentals Workshop : JAVA”<br>“JavaScriptMN In-Person: Java's Crypt @ Livefront” |
| `swift` | 6 | current STRONG | bird, Taylor Swift | “Beyond Apple: Building Cross-Platform Apps in Swift with ConcordUI”<br>“Swift Automation with Leo \| Bay Area Swift” |
| `react` | 7 | current STRONG | verb | “Optimizing React Apps”<br>“Optimize React Apps” |
| `crypto` | 59 | current STRONG | abused: trading/get-rich | “Future Frontiers: Crypto + AI Film Showcase + Builders = Every 3rd Sat. 10am-4pm”<br>“Certified Crypto Associate \| San Francisco” |
| `defi` | 25 | current STRONG | abused: templated paid "Certified DeFi Associate" courses | “Certified DeFi Associate \| Seattle”<br>“Certified DeFi Associate \| San Francisco” |
| `bitcoin` | 78 | new | abused: investing | “Hunting down a Bitcoin Thief”<br>“Crypto Curious Austin: Bitcoin, Memecoins & What’s Next” |
| `quantum` | 60 | current STRONG | everyday: "quantum healing", "quantum leap" | “Nov. 16th, 2026 NYC Quantum Computing In Person and Zoom Meetup”<br>“EDGE OF AI: Quantum Conversations” |
| `infrastructure` | 74 | current STRONG | everyday: civil/water infrastructure | “Building Energy Infrastructure: The Role of Environmental Permitting in Pro”<br>“Working in Climate Series: Infrastructure” |
| `hardware` | 88 | current STRONG | everyday: hardware store | “Patent Fireside Chat for Hardware Founders with Fearn AI @ Flux”<br>“Local AI Night: Run AI at Home \| Models, Home Labs & Hardware” |
| `electronics` | 42 | current STRONG | everyday: electronics recycling/collection days | “Electronics and Robotics Meet Up: Robotics (Free for members)”<br>“Intro to Electronics, Part 3!” |
| `satellite` | 6 | current STRONG | everyday: satellite site/campus | “Satellite Breakfast”<br>“Seattle Orbit: Satellite Sovereignty & the Future of Space” |
| `shipping` | 9 | current STRONG | everyday: logistics | “Innovate Niagara Tech Tour Series: Intuitive Shipping”<br>“MI.NET - Mike Onslow - The Last 10%: Shipping Real Software with AI Agents” |
| `ship it` | 8 | current STRONG | everyday | “Mixpanel x Replit - Ship It: The Product Builders' Hackathon”<br>“AI Wrote the Code. Should You Ship It? .: AWS Crystal City, VA :.” |
| `sandboxes` | 2 | current STRONG | everyday | “Docker Sandboxes en action : de l’introduction au hands-on lab”<br>“STACKED: Sandboxes, Inference, & Observability” |
| `data` | 309 | new | everyday: data privacy talks for the public | “Data Engineering Panel w/ Data Engineer Things”<br>“Rooftop Happy Hour: Physical AI Data & Sim Infra w/Midcentury and AI Circle” |
| `analytics` | 51 | current STRONG | abused: templated CBAP business-analysis courses | “Anton Paar Polymers Seminar: Extrusion meets analytics”<br>“The Future of AI in Customer Analytics: Chicago” |
| `database` | 7 | current STRONG | everyday: a sales contact list | “THE SF DATABASE MEETUP: November”<br>“Breakthrough Day 1: Database” |
| `databases` | 0 | current STRONG | everyday: library/genealogy databases | — |
| `algorithms` | 6 | current STRONG | everyday: social-media literacy talks | “90/30 Club Reading: Discovering Interpretable Algorithms by Decompiling Transformers…”<br>“Can We Tell When People Are Lying? From Ordeals to Algorithms” |
| `android` | 7 | current STRONG | consumer: "Android Smart Phone Class" | “Dev Community Android Meetup Giveback”<br>“Android/iOS - In Person / Online Monthly Meetup.” |
| `ios` | 4 | current STRONG | everyday: industrial outdoor storage (NAIOS) | “2027 NAIOS INDUSTRIAL OUTDOOR STORAGE SUMMIT - TEXAS MOTOR SPEEDWAY “A SUMMIT FOR EL…”<br>“Android/iOS - In Person / Online Monthly Meetup.” |
| `embedded` | 2 | current STRONG | everyday | “🦀 Bay Area Rust - Embedded Meetup”<br>“November 2026 CINLUG Meeting — Reclaiming Embedded Linux Hardware” |
| `google` | 110 | current STRONG | consumer: "Google Maps for small business" | “Google Build with AI - DC”<br>“Hackathon Google Cloud x NVIDIA” |
| `microsoft` | 66 | current STRONG | consumer: Office/Excel classes | “CPPUG Power Platform Hackathon at Microsoft Calgary”<br>“How an AI Token Meets the best Product？@Microsoft GCR Incubator🦄” |
| `cio` | 3 | current STRONG | also chief investment officer | “CryptoMondays Institutional - Featuring A Fireside Chat With Matt Hougan, CIO Of Bit…”<br>“Beyond the AI Pilot: CIO Dinner” |
| `data center` | 10 | current STRONG | civic: community hearings about data centers | “AI is leaving the data center: how AI is transforming hardware, startups, and the en…”<br>“A TALK Panel Discussion: Probing & Understanding the Data Center Equation” |
| `data centers` | 11 | current STRONG | civic: community hearings about data centers | ““Data Centers and Our Communities” w/ IOP”<br>“What's up with AI Data Centers?” |
| `datacenter` | 0 | current STRONG | civic | — |
| `datacenters` | 3 | current STRONG | civic | “Datacenters”<br>“Datacenters: Powering the AI Revolution” |
| `gophers` | 0 | current STRONG | sports team (Minnesota Gophers) | — |
| `go meetup` | 2 | current STRONG | board game Go | “Go meetup in San Francisco \| Hosted by Antithesis”<br>“Go meetup in San Francisco \| Hosted by Assembled” |
| `indie games` | 5 | current STRONG | board/tabletop games too | “Indie Games x Wearables: Build, Play, Connect”<br>“Oak City Indie Games Festival✨NC's largest celebration of Indie Games!” |
| `computer` | 72 | new | consumer: computer basics classes | “Tech Cafe & Computer Assistance”<br>“Pixels After Dark: Art, Music & Computer Use Agents” |
| `computers` | 3 | new | consumer | “Teaching Computers to Read: Maximizing Accuracy in High-Stakes Use Cases”<br>“Saturday Workshop: Paper Computers” |
| `computing` | 27 | new | general | “Pre-Apple event: "Create immersive media experiences for spatial computing"”<br>“Celebrating AI & Computing at Rice” |
| `digital literacy` | 4 | new | consumer | “Digital Literacy Drop-in Clinic (FREE)” |
| `app` | 51 | new | everyday | “App Happy Hour · Toronto”<br>“AIET's Vibe Coding: Build & Ship Your First Web App” |
| `apps` | 33 | new | everyday | “Optimizing React Apps”<br>“Building Stateful Agentic Apps with the Gemini Interactions API” |
| `website` | 20 | new | small-business how-tos | “Wiretapping Your Own Website: The Tech Behind the CIPA Litigation Wave”<br>“Launch Your First Website: Beginner Portfolio Workshop” |
| `automation` | 53 | new | industrial/home/business automation | “AI on Autopilot: A Hands-On Automation Course”<br>“Energy Efficiency Life Hacks — SMART CHOICES & ENERGY EFFICIENCY AUTOMATION” |
| `stem` | 24 | new | kids education | “Spooky Stem Day”<br>“Shaping the Future of STEM & Cyber Work” |
| `geeks` | 12 | new | loose: "Payment Geeks" | “Geeks&&Drinks: New Braunfels”<br>“AI Geeks [Du Concret] · Édition Mtl #7 - Workleap” |
| `agi` | 14 | new | also adjusted gross income (tax) | “AGI Society Seattle Chapter presents: AGI and Society”<br>“Open AGI Tea House” |
| `solder` | 2 | new | craft (jewelry) | “Learn to Solder a "Ghost" EMF Detector”<br>“Learn to Solder: Make & Take a Colorful Alarm Clock!” |
| `it professionals` | 0 | new | "IT" only matchable inside a phrase | — |
| `it leaders` | 3 | new | "IT" only matchable inside a phrase | “Houston IT Leaders Networking Happy Hour \| Microsoft Teams Rooms & AI”<br>“Ex-Google Security & IT Leaders Meetup” |
| `it security` | 1 | new | "IT" only matchable inside a phrase | “IT Security Conference 2026, NYC” |

### Crowd

| Term | Events | Status | Why not sure | Example titles |
|---|---:|---|---|---|
| `founder` | 476 | current STRONG | crowd | “Founder Panel TKS x Althra”<br>“Meow + Tempo: Private Founder Poker” |
| `founders` | 965 | current STRONG | crowd | “Seasoned Founders Mixer”<br>“Founder/VC Breakfast hosted by Founders Bay” |
| `cofounder` | 17 | current STRONG | crowd | “Find a Cofounder, Help or Join a Tech Startup - ATL Summit”<br>“Inaugural Cofounder SPACE at The Innovation Hub” |
| `co-founder` | 29 | current STRONG | crowd | “Surreal Dinner Series - Recursive Self Improvement talk w/ Recursive Co-founder”<br>“Startup Pitch Night: $1K Cash Drop + Special Guest: Andrei Papancea (NLX Co-founder,…” |
| `startup` | 912 | current STRONG | crowd | “AI Startup Comedy Night with Abaka AI”<br>“Tech Networking Event by Startup Valley in San Francisco” |
| `startups` | 503 | current STRONG | crowd | “Fundamentals For Startups: Effective, Efficient Startup Accounting”<br>“European Startups in Miami: Pitch Night” |
| `start-up` | 2 | new | crowd | “ACH580 Full Day Start-Up and Troubleshooting Class”<br>“Gas Furnace Start-up, Airflow Setup & Combustion Testing” |
| `start-ups` | 31 | new | crowd | “AI & Tech Start-Ups, Professionals, Investors Networking Chicago”<br>“AI & Machine Learning Start-Ups, Professionals, Investors Networking NYC” |
| `entrepreneur` | 119 | current STRONG | crowd | “Bridge of Purpose: Youth Entrepreneur Program (Ages 8–18)”<br>“The Entrepreneur Exchange #2” |
| `entrepreneurs` | 361 | current STRONG | crowd | “Nashville Creatives + Founders + Entrepreneurs 👋”<br>“Women Of Color Entrepreneurs Startup Party with a Purpose” |
| `vc` | 144 | current STRONG | crowd | “Nashville VC Fast Pitch. Pitch, Connect, Fund!”<br>“Beyond VC: How To Fund Your Startup” |
| `vcs` | 17 | current STRONG | crowd | “The Technology Leadership Advantage Series - For CEOs, VCs and PE Firms”<br>“Million Dollar Secret - Founders + VCs” |
| `venture capital` | 40 | current STRONG | crowd | “Vancouver 2026 Venture Capital World Summit”<br>“HBS VC Talk: How To Start A Venture Capital Fund” |
| `investor` | 307 | current STRONG | crowd; abused by real-estate groups | “Investor Networking & Cocktails”<br>“Red Bao & Bubbles Investor Reception” |
| `investors` | 470 | current STRONG | crowd; abused by real-estate groups | “StartUps, Founders, Investors, Talent Networking & Pitch San Diego”<br>“NYC B2B x Asian Tech Week: Founders & Investors Meetup” |
| `angel investor` | 3 | current STRONG | crowd | “Angel Investor Christmas Pub Night”<br>“Raising From Angels in Today’s Market: A Founder Roundtable with Rob Hickey, Angel I…” |
| `gtm` | 105 | current STRONG | crowd: sales/go-to-market | “European Startups in Miami: Panel Night (US GTM & AI)”<br>“Boston GTM: Steal This Workflow” |
| `engineer` | 39 | current STRONG | other engineering fields (civil, HVAC) | “The Non-Engineer Engineering Club”<br>“Data Engineering Panel w/ Data Engineer Things” |
| `engineers` | 32 | current STRONG | other engineering fields | “Building with AI: Elastic × AI Security Engineers”<br>“Grok Bot Atlanta for Engineers” |
| `engineering` | 266 | current STRONG | other fields; "Inner Engineering" yoga; campus tours | “Women in Science & Engineering x RCEO: Summer Internship Networking Workshop”<br>“Engineering and Business Networking \| Elevating Your Potential - Nashville” |
| `builder` | 105 | current STRONG | everyday: home builders | “Claude Builder Club: Kick-off”<br>“South Central Business Builder Pitch Competition Fall 2026” |
| `builders` | 261 | current STRONG | everyday: home builders | “Breaking Bread: European Builders & Backers with Frontline Ventures x O1 Collective”<br>“Builders, Sellers, Measurers - 5 to 9 Society Dinner - Vancouver” |
| `maker` | 10 | current STRONG | everyday: crafts | “Mini Maker Workshops”<br>“East Columbus Maker Meetup - Monday, 14th December” |
| `makers` | 7 | new | everyday: crafts | “AI Makers Workshop”<br>“Makers, Manufacturers & Money Investors” |
| `product people` | 1 | current STRONG | crowd | “Things Product People Don’t Say at Networking Events” |
| `product leaders` | 7 | current STRONG | crowd | “AI Fellowship NYC Launch \| How Product Leaders Think in the Age of AI”<br>“CEOs & Product Leaders of Minneapolis: A Dinner on Closing the Customer Loop” |
| `product happy hour` | 5 | current STRONG | format | “Welcome back! NYC Drinks + Designers (UX, UI, Product) Happy hour!”<br>“Product Happy Hour: South (Opa)” |
| `product marketing` | 1 | new | crowd | “Product Marketing Happy Hour 🍸 Hosted by GTM Studios” |
| `biotech` | 119 | current STRONG | adjacent field (life science) | “A Biotech Arcade Night in Dallas: Bits in Bio x Nucleate Community Mixer”<br>“Climate Biotech Community Social” |
| `medtech` | 79 | new | adjacent field (medical devices) | “The MedTech Conference Afters”<br>“BioTech, MedTech, Pharma Networking & Pitch Event NYC” |
| `aerospace` | 13 | current STRONG | adjacent field | “Robotics & Aerospace Dinner and Drinks \| SYNERGY CLUB”<br>“Legal Strategies for Building and Scaling Defense and Aerospace Startups” |
| `space week` | 6 | current STRONG | adjacent field | “Seattle Space Week: After Hours w/DJ Kevin Cole”<br>“Seattle Space Week: Student & Industry Day at UW Seattle” |
| `defense tech` | 12 | new | adjacent | “Global Trends: Dual-Use Defense Tech Investing”<br>“AUSA GWC Winter Social: Builders in Defense Tech” |
| `robot` | 29 | current STRONG | toys, kids classes | “Robot Hackathon: Harnessing Physical AI & Data”<br>“Rumble in Redmond - Robot Combat Competition” |
| `robots` | 48 | current STRONG | kids classes (Black Boys Code) | “Black Boys Code Vancouver - Robots That Notice”<br>“Black Boys Code Brampton - Sequencing Robots in Motion” |

### Format

| Term | Events | Status | Why not sure | Example titles |
|---|---:|---|---|---|
| `pitch night` | 83 | current STRONG | format | “Project 2.8 Pitch Night with AllianceBernstein”<br>“Startup “Sink or Swim” Pitch Night - RSVP on Luma (Still available)” |
| `pitch competition` | 40 | current STRONG | format | “Pitch Competition hosted by Founders Bay”<br>“Base44 Pitch Competition X CODE” |
| `demo day` | 156 | current STRONG | format | “Humanmade Hardware Accelerator Demo Day”<br>“Avatar Demo Day - Pitch Presentations” |
| `demo night` | 83 | current STRONG | format | “AI for Education Demo Night @ Antler”<br>“Demo Night @ WorkOS (November)” |
| `build night` | 55 | current STRONG | format | “Constants x Party: Holiday Mixer & Build Night”<br>“Forge × Superdebate: AI Debate & Build Night” |
| `build bar` | 3 | current STRONG | format | “Notion Build Bar NYC”<br>“Notion Build Bar SF” |
| `coworking` | 240 | current STRONG | format | “November Free Community Coworking Day”<br>“VDC AI Builders / Experimenters Coworking Meetup” |
| `cowork` | 53 | current STRONG | format | “Community Outing: AWS Claude Code and Cowork Workshop (Boston, in person)”<br>“Cowork & Connect ☕️ \| Casual Café Work Session” |
| `co-working` | 40 | new | format | “Free Co-Working Fridays in Downtown Las Vegas”<br>“CigarSec - Co-Working & Cigars before Prime!” |
| `design night` | 1 | current STRONG | design is broad (interior, fashion) | “Ramp Design Night SF: Craft” |
| `design critique` | 0 | current STRONG | design is broad | — |
| `design roast` | 0 | current STRONG | design is broad | — |
| `design roasting` | 1 | current STRONG | design is broad | “Design Roasting Session (vol. 2)” |
| `design development` | 2 | current STRONG | architecture phase name | “Los Angeles Design & Development Meetup No.18”<br>“Beyond "Vibe Coding" Mastering Spec-Driven Design & Development with Miro” |
| `design and development` | 1 | current STRONG | broad | “Practical Accessibility Across Design and Development” |

### Maker tools: real tech, but mostly makerspace craft classes

| Term | Events | Status | Why not sure | Example titles |
|---|---:|---|---|---|
| `makerspace` | 80 | current STRONG | abused: craft studios | “CNC Router Basics and Certification @ Ace Makerspace”<br>“Wood Lathe Basics and Certification @ Ace Makerspace” |
| `3d printing` | 69 | current STRONG | makerspace classes, kids | “3D Printing Basics”<br>“Intro to 3D Printing/Additive Manufacturing” |
| `3d printer` | 14 | current STRONG | makerspace classes | “3D Printer Meetup - St. Louis”<br>“Intro to 3D Printer Troubleshooting: A Beginner's Guide” |
| `cnc` | 44 | current STRONG | makerspace craft classes (sign making, embroidery) | “Intro to CNC Woodworking — Design & Carve Your First Project (Los Angeles)”<br>“Machining - Intro to Tormach CNC & G-Code” |
| `laser cutter` | 18 | current STRONG | craft studios | “Intro to the Epilog Laser Cutter w/Justin P.”<br>“Laser Cutter : BUS (Basic Use and Safety)” |
| `soldering` | 22 | new | craft (jewelry soldering) | “Intermediate Soldering: Make & Take a Bluetooth Speaker”<br>“BASICS: soldering” |

### Removed from STRONG

| Term | Events | Reason |
|---|---:|---|
| `cfo` | 19 | not a tech word: finance role: "Sushi & Sake: The CFO Playbook for 2027", "CFO & Controller Pickleball Tournament", "MTLC CFO Peer Dinner". |

## 4. NON-TECH list

A hint-only title containing any of these is dropped. They never override a SURE word. Columns: **Drops** = hint-only events in `feed.json` this term would drop; **On sure titles** = events that carry the term but are kept anyway by a SURE word (shown so you can see what the term would do if it ever applied more widely). Where the feed has no hint-only example, an illustrative title is shown from the feed or from the last run's dropped sample. **Wrongly dropped** lists hint-only feed titles I judge genuinely tech; "by design" marks tech-crowd socials whose activity is the subject (the "Founders Yoga Morning" case).

### Religion

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `prayer` | current NEGATIVE | 0 | 0 | — |  |
| `worship` | current NEGATIVE | 0 | 0 | — |  |
| `church` | current NEGATIVE | 0 | 0 | — |  |
| `bible` | current NEGATIVE | 0 | 0 | — |  |
| `rosary` | current NEGATIVE | 0 | 0 | — |  |
| `sermon` | current NEGATIVE | 0 | 0 | — |  |
| `ministry` | current NEGATIVE | 0 | 0 | — |  |
| `gospel` | new | 0 | 0 | — |  |
| `christian` | new | 1 | 0 | “Stones & Markers: A Christian Men's Leadership & AI Workshop” | none |
| `jesus` | new | 0 | 0 | — |  |
| `shabbat` | new | 2 | 0 | “Tech Shabbat \| BK - Tech Tribe x Jewish Latin Center”<br>“Tech Shabbat \| NY” | none; tech-crowd socials dropped by design |
| `torah` | new | 0 | 0 | — |  |
| `synagogue` | new | 0 | 0 | — |  |
| `mosque` | new | 0 | 0 | — |  |
| `quran` | new | 0 | 0 | — |  |
| `ramadan` | new | 0 | 0 | — |  |
| `iftar` | new | 0 | 0 | — |  |
| `kirtan` | new | 0 | 0 | “Kirtan with Anthony” *(dropped sample)* |  |
| `satsang` | new | 0 | 0 | — |  |
| `bhajan` | new | 0 | 0 | — |  |
| `spiritual` | new | 1 | 0 | “Catholic Founders Meetup \| Nashville \| The Spiritual Life of a Catholic Entreprene…” | none |
| `spirituality` | new | 1 | 0 | “Spirituality x AI: Volume 1” | none |
| `faith` | new | 5 | 0 | “Faith at the Frontier: Building the Future of Technology & Community”<br>“Faith, Work & Tech with Jay Kim: The Pace of Peace at Work” | “Faith at Work: A Conversation with Christians Working in Big Tech”<br>“Faith at the Frontier: Building the Future of Technology & Community” |
| `catholic` | new | 9 | 0 | “Catholic Founders Dinner \| Kansas City”<br>“Catholic Founders Meetup \| Nashville \| The Spiritual Life of a Catholic Entreprene…” | none; tech-crowd socials dropped by design |
| `catholic mass` | new | 0 | 0 | — |  |
| `sunday mass` | new | 0 | 0 | — |  |
| `holy mass` | new | 0 | 0 | — |  |

### Hobbies, arts and crafts

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `book club` | current NEGATIVE | 0 | 0 | “Romantasy Book Club: Swordheart”<br>“RI Book Club: Piranesi by Susanna Clarke” *(dropped sample)* |  |
| `book swap` | new | 0 | 0 | “SDN Dallas Social: Reconnect, Network & Book Swap!” *(feed; no tech word)* |  |
| `silent reading` | new | 0 | 0 | “Silent Reading @ Sports Basement Bryant”<br>“格外书店 Silent Reading Club” *(dropped sample)* |  |
| `poetry` | current NEGATIVE | 0 | 1 | “GDG Muncie Poetry Night Social” *(feed; kept anyway by a SURE word)* |  |
| `romantasy` | current NEGATIVE | 0 | 0 | “Romantasy Book Club: Swordheart” *(dropped sample)* |  |
| `knitting` | current NEGATIVE | 0 | 1 | “The Domestic Machine: A History of Knitting Machines & The Community's Open-Source H…” *(feed; kept anyway by a SURE word)* |  |
| `crochet` | current NEGATIVE | 0 | 0 | — |  |
| `sewing` | new | 3 | 0 | “Sewing 101 Bootcamp @ Ace Makerspace”<br>“Tote Bag Sewing Workshop @ Ace Makerspace” | “Wearable Technology: Sewing with Electronics” |
| `quilting` | new | 0 | 0 | — |  |
| `embroidery` | new | 3 | 0 | “CNC Embroidery Basics”<br>“BASICS: CNC Embroidery” | none |
| `needlepoint` | new | 0 | 0 | — |  |
| `stitchers` | new | 0 | 0 | “Nob Hill Stitchers @Better Half Cafe” *(dropped sample)* |  |
| `watercolor` | current NEGATIVE | 0 | 0 | — |  |
| `painting class` | current NEGATIVE | 0 | 0 | — |  |
| `paint and sip` | new | 0 | 0 | — |  |
| `paint & sip` | new | 0 | 0 | — |  |
| `sip and paint` | new | 0 | 0 | — |  |
| `paint night` | new | 0 | 0 | — |  |
| `pottery` | current NEGATIVE | 0 | 1 | “Women In Tech: Private Pottery Class!” *(feed; kept anyway by a SURE word)* |  |
| `ceramics` | new | 0 | 0 | “Ceramics Afterschool classes- Brooklyn” *(feed; no tech word)* |  |
| `candle making` | new | 1 | 0 | “Cogent x Rillet \| Tech Talk & Candle Making” | none |
| `candle-making` | new | 0 | 0 | “Holiday Candle-Making Workshop with Alma” *(dropped sample)* |  |
| `jewelry making` | new | 0 | 0 | — |  |
| `jewelry` | new | 3 | 0 | “Craftsmanship in the Age of Technology at NYC Jewelry Week 2026”<br>“Jewelry Soldering: Beginner” | none |
| `beading` | new | 0 | 0 | — |  |
| `calligraphy` | new | 0 | 0 | — |  |
| `lettering` | new | 0 | 0 | — |  |
| `scrapbooking` | new | 0 | 0 | — |  |
| `woodworking` | new | 4 | 0 | “Intro to Woodworking at the Collab MakerSpace”<br>“Intro to CNC Woodworking — Design & Carve Your First Project (Los Angeles)” | none |
| `woodcarving` | new | 3 | 0 | “CNC - Intro to Woodcarving” | none |
| `wood lathe` | new | 3 | 0 | “Wood Lathe Basics and Certification @ Ace Makerspace” | none |
| `table saw` | new | 3 | 0 | “Jointer, Planer, Table Saw Basics & Certification @ Ace Makerspace” | none |
| `sign making` | new | 3 | 0 | “Intro to CNC Sign Making with Kreig M.” | none |
| `wreath` | new | 0 | 0 | “Wreath Making” *(dropped sample)* |  |
| `floral` | new | 0 | 0 | — |  |
| `flower arranging` | new | 0 | 0 | — |  |
| `arts and crafts` | new | 0 | 0 | — |  |
| `arts crafts` | new | 0 | 0 | “Sew Awesome! (Textile Arts & Crafts)” *(feed; no tech word)* |  |
| `crafts` | new | 0 | 0 | “✨Crafts, Chats and Chicas: A Craft Corner Event🧶🎨🧵”<br>“Press start With Kit @ Kit’s Trackside Crafts” *(feed; no tech word)* |  |
| `craft night` | new | 1 | 0 | “Electronics Craft Night” | “Electronics Craft Night (arguable)” |
| `craft time` | new | 8 | 0 | “FREE. Makerspace Craft Time! Free! Hosted by Craft Wizard Tod!” | none |
| `bonsai` | new | 0 | 0 | — |  |
| `gardening` | new | 0 | 0 | — |  |
| `birding` | new | 0 | 0 | — |  |
| `bird walk` | new | 0 | 0 | — |  |
| `journaling` | new | 0 | 0 | “Boronda Lake Nature Walk & Nature Journaling” *(dropped sample)* |  |
| `vision board` | new | 1 | 0 | “Dream It, Prompt It, Pin It: 2027 AI Vision Board Workshop” | none |
| `vision boarding` | new | 0 | 0 | “Vision Boarding” *(dropped sample)* |  |
| `zine` | new | 0 | 0 | “Percepta zine drop party” *(feed; no tech word)* |  |
| `sketch crawl` | new | 0 | 0 | “✎ Chinatown Sketch Crawl & RISO Zine Project 唐人街漫游速写” *(dropped sample)* |  |
| `life drawing` | new | 0 | 0 | — |  |
| `figure drawing` | new | 0 | 0 | “Costume Figure Drawing” *(feed; no tech word)* |  |
| `art show` | new | 1 | 0 | “Gallery Opening At Satellite Art Show” | none |
| `art exhibition` | new | 0 | 0 | “Vessel: Art Exhibition Opening Reception”<br>“FULL SPECTRUM Immersive Art Exhibition: Opening Night Party!” *(feed; no tech word)* |  |
| `gallery opening` | new | 1 | 0 | “Gallery Opening At Satellite Art Show” | none |
| `art fair` | new | 0 | 0 | — |  |
| `artist talk` | new | 1 | 0 | “AI’s Quest For It's Soul: Exhibit Opening & Artist Talk” | none |
| `photo walk` | new | 0 | 0 | — |  |
| `origami` | new | 0 | 0 | “ENGR 106 - Metal Origami: The process of Sheet Metal Bending” *(feed; no tech word)* |  |
| `lego` | new | 1 | 1 | “Let's P.O.P. Saturday LEGO/Toy Brick Build Night” | none |

### Games

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `board game` | new | 0 | 4 | “FREE Board Game Night!”<br>“Board Game Night! - GLITCHED - Women in Game Dev Meetup” *(feed; no tech word)* |  |
| `board games` | new | 0 | 0 | “GamesGiving: Holiday Potluck, Board Games, and LAN Party”<br>“Face to Face: board games in Griffintown!” *(feed; no tech word)* |  |
| `board game night` | new | 0 | 3 | “FREE Board Game Night!”<br>“Board Game Night! - GLITCHED - Women in Game Dev Meetup” *(feed; no tech word)* |  |
| `bingo` | new | 3 | 0 | “Crypto Clubhouse: Bingo Night + Prizes + Giveaways Tues. 6-9pm at Goat Bar”<br>“Crypto Clubhouse: Privacy on Tap + Bingo + Prizes + Giveaways 6-9pm Goat Bar” | none; tech-crowd socials dropped by design |
| `mahjong` | new | 4 | 4 | “Founders After Hours: Mahjong Night 🀄 (Seed–Series A+) \| AI Valley × Antom”<br>“Mahjong Invitational for NYC Engineers” | none; tech-crowd socials dropped by design |
| `poker` | new | 18 | 5 | “Founder Poker Montreal #19”<br>“Founder Poker Montreal #18” | none; tech-crowd socials dropped by design |
| `chess` | new | 0 | 0 | “Best Move Club: Chess Community Event Series” *(feed; no tech word)* |  |
| `backgammon` | new | 0 | 0 | “Backgammon Night at Cuyana on Fillmore” *(dropped sample)* |  |
| `scavenger hunt` | new | 0 | 0 | “Bird Joy Games HALLOWEEN EDITION: Museum Scavenger Hunt 🦖”<br>“Bird Joy Games TURKEY EDITION: Museum Scavenger Hunt 🦖” *(feed; no tech word)* |  |
| `dungeons` | new | 0 | 0 | — |  |
| `tabletop games` | new | 0 | 0 | — |  |

### Fitness and sport

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `yoga` | current NEGATIVE | 0 | 1 | “Rise & Flow: Women in Tech Hot Yoga at eComm North” *(feed; kept anyway by a SURE word)* |  |
| `pilates` | current NEGATIVE | 0 | 0 | “VeriWell x JETSET Pilates Marina” *(dropped sample)* |  |
| `sound bath` | current NEGATIVE | 0 | 0 | — |  |
| `breathwork` | current NEGATIVE | 0 | 0 | — |  |
| `meditation` | new | 2 | 0 | “Proof Of Chi vol. 4 - Meditation for Founders and Operators”<br>“Quantum Meditation & Sound Journey” | none; tech-crowd socials dropped by design |
| `meditation retreat` | current NEGATIVE | 0 | 0 | — |  |
| `qigong` | new | 0 | 0 | — |  |
| `tai chi` | new | 0 | 0 | — |  |
| `reiki` | new | 0 | 0 | — |  |
| `run club` | new | 12 | 11 | “New York: Shortlist Run Club (Tech, Marketing, Creators)”<br>“SF Biotech Run Club - CHRISSY FIELD -> MARINA [out & back in both directions]” | none; tech-crowd socials dropped by design |
| `running club` | new | 11 | 0 | “5K RUN WITH INNGEST x FOUNDERS RUNNING CLUB”<br>“Founders Running Club :: LA” | none; tech-crowd socials dropped by design |
| `5k run` | new | 1 | 0 | “5K RUN WITH INNGEST x FOUNDERS RUNNING CLUB” | none |
| `5k walk` | new | 1 | 0 | “BC Cancer Foundation x Microsoft 5K Walk/Run & Happy Hour 🍻” | none |
| `jog` | new | 1 | 1 | “JAVA JOG 5K • 222 FIT” | none |
| `fun run` | new | 0 | 0 | — |  |
| `hike` | new | 16 | 1 | “Female Founders Hike at Lands End”<br>“Hike with Romanians in Tech - Coastal Trail and Coastal Fire Road Loop” | none; tech-crowd socials dropped by design |
| `hiking` | new | 4 | 0 | “Startup Hiking at Link Falls at Bull Creek”<br>“Entrepreneurs Hiking” | none; tech-crowd socials dropped by design |
| `bike ride` | new | 0 | 0 | “Day Grooves Community Bike Ride” *(dropped sample)* |  |
| `cycling` | new | 0 | 0 | — |  |
| `golf` | new | 7 | 4 | “Money20/20 Week: Crypto & Golf with Tangem”<br>“New England Cyber Golf Post-Conference Happy Hour” | none; tech-crowd socials dropped by design |
| `pickleball` | new | 8 | 1 | “Pickleball Happy Hour \| Dallas Founders Club”<br>“Scrappy AI Founders Play Pickleball (Seed to Series A)” | none; tech-crowd socials dropped by design |
| `tennis` | new | 2 | 0 | “The Founder Lab Table Tennis Open: Finals Night”<br>“The Founder Lab Table Tennis Open: Group Stage” | none; tech-crowd socials dropped by design |
| `basketball` | new | 14 | 2 | “Tech Basketball Run #52”<br>“Tech Basketball Run 51” | none; tech-crowd socials dropped by design |
| `soccer` | new | 4 | 1 | “Scrappy AI Founders Play Soccer”<br>“Scrappy Founders Play Soccer” | none; tech-crowd socials dropped by design |
| `football` | new | 2 | 2 | “Founders & Funders Football Hang” | none; tech-crowd socials dropped by design |
| `hockey` | new | 0 | 0 | “Pick Up Hockey” *(feed; no tech word)* |  |
| `volleyball` | new | 0 | 0 | “SUNY Potsdam Volleyball Skills Clinic”<br>“Sabeel - Sisters Volleyball” *(feed; no tech word)* |  |
| `dodgeball` | new | 0 | 0 | — |  |
| `bowling` | new | 4 | 2 | “Bowling Night for Founders”<br>“GTM VIP Bowling Night” | none; tech-crowd socials dropped by design |
| `curling` | new | 0 | 0 | — |  |
| `ice skating` | new | 0 | 0 | “⛸️ Chicago Codesgiving \| Ice Skating + Chinatown Dinner 🥟”<br>“Sabeel - Ice Skating Social” *(feed; no tech word)* |  |
| `skiing` | new | 0 | 0 | “Durable Outdoors: Night Skiing for Business Owners at Brighton” *(feed; no tech word)* |  |
| `snowboarding` | new | 0 | 0 | — |  |
| `fencing` | new | 0 | 0 | “Virtual Fencing” *(feed; no tech word)* |  |
| `rugby` | new | 0 | 0 | — |  |
| `climbing` | new | 0 | 0 | “Climbing @ Benchmark” *(feed; no tech word)* |  |
| `bouldering` | new | 0 | 0 | — |  |
| `workout` | new | 1 | 2 | “Workout & Coffee for Catholic Founders + Business Owners \| Nashville” | none |
| `fitness` | new | 4 | 0 | “Fitness × AI: A Build Day”<br>“LA Health, Fitness, Beauty & Wellness: Business and Startups Networking Event” | “Fitness × AI: A Build Day” |
| `sauna` | new | 3 | 1 | “Fridge Fire! Sauna Happy Hour (founders)”<br>“Sauna with the VIM Sauna & Connect Founders” | none; tech-crowd socials dropped by design |
| `cold plunge` | new | 0 | 1 | “Tough Tech, Hot Sauna, Cold Plunge”<br>“831 Community Sauna & Cold Plunge” *(feed; kept anyway by a SURE word)* |  |
| `padel` | new | 3 | 1 | “Side Quests: Founders Padel Night in Mississauga (GTA)”<br>“App Week Padel: Founders Racket Club × RevenueCat × Paddle × BlueThrone” | none; tech-crowd socials dropped by design |
| `tailgate` | new | 3 | 1 | “Yale-Princeton Tailgate for Founders & Funders”<br>“Tech Tailgate \| Tulane vs. USTA” | none; tech-crowd socials dropped by design |

### Dating and singles

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `speed dating` | current NEGATIVE | 0 | 2 | “AI Builders Speed Dating hackathon hosted by Lyzr AI & Plug and Play”<br>“Founder Speed Dating: AI, Fintech & Software” *(feed; kept anyway by a SURE word)* |  |
| `singles` | current NEGATIVE | 0 | 0 | — |  |
| `dating` | new | 1 | 3 | “Swipes, Startups & Soulmates: A conversation on Dating, Relationships & Tech” | none |
| `dating mixer` | current NEGATIVE | 0 | 0 | — |  |
| `matchmaking` | current NEGATIVE | 0 | 0 | — |  |
| `date night` | new | 0 | 0 | “Oakland Art Date Night: 30s/40s”<br>“SF Art Date Night: 30s/40s” *(dropped sample)* |  |
| `speed friending` | new | 0 | 0 | — |  |
| `30s/40s` | new | 0 | 0 | “Oakland Art Date Night: 30s/40s”<br>“Oakland 30s/40s Mixer at the Oakland Museum of California” *(dropped sample)* |  |
| `20s/30s` | new | 0 | 0 | “SF 20s/30s Mixer at the Asian Art Museum” *(dropped sample)* |  |

### Nightlife and entertainment

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `open mic` | current NEGATIVE | 1 | 3 | “AI Startup Open Mic” | “AI Startup Open Mic (a pitch open mic)” |
| `karaoke` | current NEGATIVE | 0 | 1 | “Karaoke night for Voice AI builders” *(feed; kept anyway by a SURE word)* |  |
| `concert` | current NEGATIVE | 0 | 0 | “SUUM. Inaugural Soirée — A Holiday Salon Concert”<br>“Summons Lounge “Parris Lové Holiday Concert”” *(dropped sample)* |  |
| `dj set` | current NEGATIVE | 0 | 0 | — |  |
| `rave` | current NEGATIVE | 0 | 0 | “Once Upon a Holiday Rave” *(dropped sample)* |  |
| `dance party` | new | 0 | 0 | “The times they are a changin' [December Climate Potluck + Dance Party?]” *(dropped sample)* |  |
| `dance class` | new | 0 | 0 | — |  |
| `salsa` | new | 0 | 0 | “Open Level, All Genders Salsa Styling” *(feed; no tech word)* |  |
| `bachata` | new | 0 | 0 | — |  |
| `comedy` | new | 7 | 3 | “Tech Comedy Night: Dinner & Stand-Up”<br>“AI Startup Comedy Night with Abaka AI” | none; tech-crowd socials dropped by design |
| `comedy show` | current NEGATIVE | 1 | 2 | “The JC Collective: Demo Day, a Live Comedy Show” | none |
| `stand-up comedy` | current NEGATIVE | 0 | 0 | — |  |
| `standup comedy` | new | 1 | 0 | “Boots, Bytes & Punchlines: Standup Comedy by Military Veterans in Tech” | none |
| `improv` | new | 2 | 0 | “OffScript: A Night of Improv for Founders & Teams” | none; tech-crowd socials dropped by design |
| `film screening` | new | 3 | 1 | “Machine Cinema Presents: An AI Film Screening Premiere!”<br>“An Exclusive Burning Man Film Screening & Conversation with Award-Winning social ent…” | none |
| `movie night` | new | 2 | 0 | “HACKER'S MOVIE NIGHT”<br>“Movie Night: The AI Doc” | none |
| `movie screening` | new | 0 | 1 | “Whispers: A Gen AI Interactive movie screening hosted by MiniMax and fal” *(feed; kept anyway by a SURE word)* |  |
| `film premiere` | current NEGATIVE | 0 | 0 | — |  |
| `premiere night` | current NEGATIVE | 0 | 0 | — |  |
| `premiere` | new | 2 | 0 | “Machine Cinema Presents: An AI Film Screening Premiere!”<br>“CYBER PROTOCOL - PREMIERE SCREENING” | none |
| `live music` | new | 3 | 0 | “Beers with Peers: Tech Talk, Networking & Live Music at the Gobbler Theater”<br>“Tech or Treat: Tech Recycling, Sidewalk Sales & Live Music” | “Beers with Peers: Tech Talk, Networking & Live Music at the Gobbler Theater” |
| `drag show` | new | 0 | 0 | — |  |
| `drag brunch` | new | 0 | 0 | — |  |
| `bar crawl` | current NEGATIVE | 0 | 0 | — |  |
| `pub crawl` | current NEGATIVE | 0 | 0 | — |  |
| `brunch party` | current NEGATIVE | 0 | 0 | — |  |
| `day party` | current NEGATIVE | 0 | 0 | — |  |
| `casino night` | new | 2 | 0 | “Hack AI × Rho x Geek Ventures: Casino Night”<br>“NYC Startup Casino Night🗽🎲” | none; tech-crowd socials dropped by design |

### Food and drink

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `wine tasting` | current NEGATIVE | 0 | 0 | — |  |
| `beer tasting` | current NEGATIVE | 0 | 0 | — |  |
| `whisky` | new | 0 | 0 | “The Ground Floor: Kick Off the Year & Whisky Prize” *(feed; no tech word)* |  |
| `whiskey` | new | 0 | 0 | “TWIF & Checker: Money20/20 Happy Hour and Whiskey Tasting”<br>“RUCKUS + WAV After Hours at Whiskey Down - Las Vegas” *(feed; no tech word)* |  |
| `cooking class` | new | 0 | 0 | — |  |
| `baking` | new | 0 | 0 | — |  |
| `cookie swap` | new | 0 | 0 | “P Pack Holiday Cookie Swap” *(dropped sample)* |  |
| `cookie exchange` | new | 1 | 0 | “Annual Cookie Exchange and Tech Mixer” | none |
| `dumpling` | new | 0 | 0 | — |  |
| `food truck` | new | 0 | 0 | “BBN Food Truck Fridays”<br>“Buy Black Friday — Food Truck Fridays 2026 Season Finale” *(feed; no tech word)* |  |
| `tea ceremony` | new | 0 | 0 | “Gong Fu Cha (工夫茶) Tea Ceremony Fundraiser” *(feed; no tech word)* |  |
| `chocolate tasting` | new | 0 | 0 | — |  |
| `latte art` | new | 0 | 0 | — |  |
| `coffee roasting` | new | 1 | 0 | “Montclair Cafe Walk ✦ Java Love Coffee Roasting Co.” | none |

### Family and kids (audience)

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `kids` | new | 19 | 25 | “Black Kids Code(Girls) Toronto - Build the Web”<br>“Kids and screen time: how should we model and teach technology usage?” | “Early Operators, Engineers, & Founders in NYC: Halloween Candy Bags for the Kids” |
| `kid` | new | 2 | 0 | “Parent + Kid AI Business Pitch Workshop + Presentation \| Kelly Tutors x Sound Start…”<br>“Parent + Kid AI Business Pitch Workshop - Thursday Session” | none |
| `for children` | new | 0 | 0 | — |  |
| `toddler` | current NEGATIVE | 0 | 0 | — |  |
| `toddlers` | new | 0 | 0 | — |  |
| `teens` | new | 3 | 10 | “AI, Money & Mindset Workshop Series for Teens \| Ages 12-15”<br>“Makerspace Build: Agar Art (Teens and Adults!)” | none |
| `teen` | new | 2 | 0 | “Holiday Youth and Teen Tech & STEAM Festival”<br>“Parent + Teen Intro to Woodworking. Build Together at the Collab MakerSpace” | none |
| `for teens` | new | 1 | 2 | “AI, Money & Mindset Workshop Series for Teens \| Ages 12-15” | none |
| `youth` | new | 12 | 10 | “Youth AI Forum 2026: What Should We Believe?”<br>“Wrench in the Machine: Youth Tech Organizing” | none |
| `homeschool` | new | 1 | 0 | “Homeschool: Explore, Create, Code!” | none |
| `parent and child` | new | 0 | 0 | — |  |
| `parents and kids` | new | 0 | 0 | — |  |
| `family day` | new | 0 | 0 | — |  |
| `kids camp` | current NEGATIVE | 0 | 0 | — |  |
| `summer camp` | new | 0 | 0 | — |  |
| `school's out` | new | 0 | 0 | — |  |
| `grades` | new | 2 | 16 | “STEM for Girls! Grades 5 to 8. Discover Your Future”<br>“AI Literacy in Any Subject: Teaching Students How AI Works (Grades 3-5)” | none |
| `ages` | new | 7 | 19 | “Makerspace Build: Candy Bags (Ages 5 - 8)”<br>“Makerspace Build: Candy Bags (Ages 9 - 12)” | none |
| `baby shower` | current NEGATIVE | 0 | 0 | — |  |
| `bridal` | current NEGATIVE | 0 | 0 | — |  |
| `wedding` | new | 0 | 0 | — |  |
| `wedding expo` | current NEGATIVE | 0 | 0 | — |  |
| `code ninjas` | new | 2 | 0 | “OPEN HOUSE at Code Ninjas Alexandria”<br>“Grand Opening: Code Ninjas Lakeville” | none |
| `black boys code` | new | 32 | 8 | “Black Boys Code Vancouver - Sequencing Robots in Motion”<br>“Black Boys Code Raleigh-Durham: Build the Web” | none |
| `black kids code` | new | 11 | 4 | “Black Kids Code(Girls) Calgary - Sequencing Robots in Motion”<br>“Black Kids Code(Girls) Windsor - Sequencing Robots in Motion” | none |
| `boys code` | new | 33 | 8 | “Black Boys Code Atlanta - Sequencing Robots in Motion”<br>“Black Boys Code Ottawa - Robots That Notice” | none |
| `girls who code` | new | 5 | 0 | “Girls who Code”<br>“Columbia/Barnard: Clay Making w/ Girls Who Code” | none |
| `parenting` | new | 1 | 0 | “Parenting in the Age of AI: The First AI Conversation with Our Kids” | none |
| `moms` | new | 4 | 0 | “Moms Who AI: Holiday Happy Hour 🥂”<br>“Moms Who AI X Wajo: Fo for Moms” | none |

### Seniors and consumer how-tos (audience)

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `seniors` | new | 11 | 3 | “Safe AI for Seniors (SAiS 2026)”<br>“Seniors - AI and Online Safety” | none |
| `for seniors` | new | 3 | 3 | “Tech For Seniors”<br>“Safe AI for Seniors (SAiS 2026)” | none |
| `older adults` | new | 0 | 0 | — |  |
| `senior planet` | new | 2 | 0 | “Senior Planet Tech Talk” | none |
| `senior class` | new | 1 | 0 | “Senior Class: QR Code Basics” | none |
| `senior technology` | new | 1 | 0 | “CLICK WITH CONFIDENCE: Senior Technology Class” | none |
| `retirees` | new | 0 | 0 | — |  |
| `computer basics` | new | 20 | 0 | “Computer Basics”<br>“Computer Basics 101” | none |
| `basic computer` | new | 16 | 0 | “Basic Computer Skills” | none |
| `computer skills` | new | 16 | 0 | “Basic Computer Skills” | none |
| `smart phone class` | new | 3 | 0 | “Android Smart Phone Class” | none |
| `smartphone class` | new | 0 | 0 | — |  |
| `iphone basics` | new | 0 | 0 | — |  |
| `qr code basics` | new | 1 | 0 | “Senior Class: QR Code Basics” | none |
| `scam awareness` | new | 0 | 0 | “Scam Awareness and Avoidance for Seniors” *(feed; no tech word)* |  |
| `tech made simple` | new | 2 | 0 | “FREE Tech Class - Tech Made Simple”<br>“FREE TECH CLASS - Tech Made Simple” | none |
| `computer assistance` | new | 1 | 0 | “Tech Cafe & Computer Assistance” | none |
| `tech help` | new | 3 | 0 | “One on One Tech Help”<br>“Free Tech Help with a FCTV Digital Navigator at the East Falmouth Library” | none |
| `ask a tech` | new | 7 | 0 | “Ask a Tech: Black History Google Images”<br>“Ask a Tech Tutorials” | none |
| `digital navigator` | new | 1 | 0 | “Free Tech Help with a FCTV Digital Navigator at the East Falmouth Library” | none |
| `digital skills` | new | 5 | 0 | “Digital Skills: Computer Basics”<br>“Fall 2026 High River, "Tech Talk", Building Digital Skills” | none |
| `microsoft word` | new | 5 | 0 | “Microsoft Word”<br>“LIVE TRAINING Accessible Microsoft Word, PowerPoint, Excel, PDFs, Outlook.” | none |
| `microsoft excel` | new | 6 | 0 | “Microsoft Excel Skills”<br>“Introduction to Microsoft Excel” | none |
| `toastmasters` | new | 2 | 0 | “NYC Tech Toastmasters December 2026 \| `1st Meeting *One Drink Minimum*”<br>“Vancouver Entrepreneurs Toastmasters Club (in-person meeting)” | “NYC Tech Toastmasters December 2026 (arguable)” |

### Campus and admissions

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `campus tour` | new | 6 | 0 | “Michigan Engineering North Campus Tour”<br>“Michigan Engineering North Campus Tour (Full - Waitlist Only)” | none |
| `admissions` | new | 1 | 0 | “Rethinking College Admissions and Future Pathways in the Age of AI @Stanford Campus” | none |
| `college fair` | new | 0 | 0 | — |  |
| `pickleball tryouts` | new | 0 | 0 | “Georgia Tech Pickleball Tryouts 🏓” *(feed; no tech word)* |  |
| `tryouts` | new | 0 | 0 | “Georgia Tech Pickleball Tryouts 🏓” *(feed; no tech word)* |  |

### Real estate and get-rich schemes

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `real estate` | current NEGATIVE | 0 | 1 | “PropTech Connect: Real Estate Tech Happy Hour” *(feed; kept anyway by a SURE word)* |  |
| `reia` | current NEGATIVE | 0 | 0 | — |  |
| `realtor` | new | 4 | 0 | “The AI Realtor’s Guide to MLS Compliance & Advertising Regulations”<br>“AI for the Modern Realtor: Hands-On Workshop” | none |
| `realtors` | new | 4 | 0 | “AI for Realtors — Do More in Your Day”<br>“AI + YouTube for Realtors” | none |
| `realty` | new | 0 | 0 | — |  |
| `rental property` | current NEGATIVE | 0 | 0 | — |  |
| `short-term rental` | new | 1 | 0 | “San Francisco Investor Meetup: Short-Term Rental Investing & Tax Strategies” | none |
| `wholesaling` | current NEGATIVE | 0 | 0 | — |  |
| `flip houses` | current NEGATIVE | 0 | 0 | — |  |
| `fix and flip` | new | 0 | 0 | — |  |
| `mortgage` | new | 1 | 0 | “The Future Won’t Close Itself: How Sign’D AI Is Transforming Mortgage Execution” | none |
| `homebuyer` | new | 0 | 0 | — |  |
| `homebuyers` | new | 0 | 0 | — |  |
| `landlord` | new | 0 | 0 | — |  |
| `landlords` | new | 0 | 0 | — |  |
| `airbnb business` | current NEGATIVE | 0 | 0 | — |  |
| `forex` | current NEGATIVE | 0 | 0 | — |  |
| `trading signals` | current NEGATIVE | 0 | 0 | — |  |
| `day trading` | current NEGATIVE | 0 | 0 | — |  |
| `options trading` | current NEGATIVE | 0 | 0 | — |  |
| `stock trading` | new | 1 | 0 | “Algo Trading: Use AI to Automate Your Stock Trading Strategies” | none |
| `traders` | new | 0 | 0 | — |  |
| `make money online` | current NEGATIVE | 0 | 0 | — |  |
| `passive income` | current NEGATIVE | 0 | 0 | — |  |
| `financial freedom` | current NEGATIVE | 0 | 0 | — |  |
| `wealth building` | new | 0 | 0 | — |  |
| `generational wealth` | new | 0 | 0 | — |  |
| `millionaire` | new | 0 | 0 | “The Everywhere Millionaire: Who Is Really Rich in America? A Conversation with Co-Au…” *(feed; no tech word)* |  |
| `six figure` | new | 0 | 0 | — |  |
| `six figures` | new | 0 | 0 | — |  |
| `side hustle` | new | 0 | 0 | — |  |
| `on autopilot` | new | 1 | 0 | “AI on Autopilot: A Hands-On Automation Course” | none |
| `ebooks` | new | 0 | 0 | — |  |
| `dropshipping` | new | 0 | 0 | — |  |
| `amazon fba` | new | 0 | 0 | — |  |
| `print on demand` | new | 0 | 0 | — |  |
| `affiliate marketing` | new | 0 | 0 | — |  |
| `network marketing` | current NEGATIVE | 0 | 0 | — |  |
| `mlm` | current NEGATIVE | 0 | 0 | — |  |
| `credit repair` | current NEGATIVE | 0 | 0 | — |  |
| `credit score` | new | 0 | 0 | — |  |
| `bitcoin mining profits` | current NEGATIVE | 0 | 0 | — |  |
| `tax lien` | new | 0 | 0 | — |  |
| `life insurance` | new | 0 | 0 | — |  |
| `cannabis` | new | 0 | 0 | — |  |

### Paid courses and certifications

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `1 day` | current NEGATIVE | 0 | 3 | “Tech Fundamentals: Cloud, AI & Data Science – 1 Day Training, Los Angeles”<br>“Learn Robotics – 1 Day Hands-On Training in San Francisco, CA” *(feed; kept anyway by a SURE word)* |  |
| `1-day` | current NEGATIVE | 0 | 0 | — |  |
| `2 day` | current NEGATIVE | 0 | 0 | “2-Day AI Hackathon ✦ Hosted by Agentic Society in Austin, TX” *(feed; kept anyway by a SURE word)* |  |
| `2-day` | current NEGATIVE | 0 | 1 | “2-Day AI Hackathon ✦ Hosted by Agentic Society in Austin, TX” *(feed; kept anyway by a SURE word)* |  |
| `3 day` | current NEGATIVE | 0 | 0 | — |  |
| `3-day` | current NEGATIVE | 0 | 0 | — |  |
| `skills training` | current NEGATIVE | 0 | 0 | — |  |
| `training course` | current NEGATIVE | 0 | 0 | — |  |
| `certification training` | current NEGATIVE | 1 | 0 | “Ontology of Value® Certification Training: Demo Day — 7 SHRM PDCs / ATD / HRCI / ICF…” | none |
| `certification` | new | 33 | 3 | “Business Analytics Certification (CBAP) Training in Duncanville, TX”<br>“Epson Wide Format Printer Basics and Certification @ Ace Makerspace” | none |
| `certifications` | new | 0 | 0 | “IT Courses & Certifications - Fort Lauderdale - IN PERSON OR ONLINE!”<br>“Live Online - OPEN HOUSE FOR FULLY FUNDED IT TRAINING & CERTIFICATIONS!!” *(feed; no tech word)* |  |
| `certified` | new | 29 | 11 | “Certified DeFi Associate \| Boston”<br>“Certified DeFi Associate \| Washington DC” | none |
| `certificate` | new | 1 | 3 | “AI Governance & Ethics Executive Certificate” | none |
| `negotiation` | current NEGATIVE | 0 | 0 | — |  |
| `conflict management` | current NEGATIVE | 0 | 0 | — |  |
| `presentation skills` | current NEGATIVE | 0 | 0 | — |  |
| `cbap` | current NEGATIVE | 9 | 0 | “Business Analytics Weekend (CBAP) Training in Playa del Rey, CA”<br>“Business Analytics Certification (CBAP) Training in Phoenix, AZ” | none |
| `pmp` | current NEGATIVE | 0 | 0 | — |  |
| `six sigma` | current NEGATIVE | 0 | 0 | — |  |
| `leadership training` | current NEGATIVE | 0 | 0 | — |  |
| `course in` | current NEGATIVE | 0 | 0 | — |  |
| `time management` | new | 1 | 0 | “Run Your Day, Grow Your Business: Time Management & AI Strategies for Realtors” | none |

### Health, beauty and wellness

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `wellness` | new | 16 | 1 | “She AI x 14Y: Wellness, Meet AI”<br>“Activate by Quantum Wellness Spa” | “Endeavor Sports & Wellness Tech Scale Up”<br>“AI for Your Health: Building a Wellness Tech Startup in Richardson”<br>“Claude Build Day \| Mental Health & Wellness” |
| `healing` | new | 1 | 1 | “AI & Indigenous Wisdom: Learning, Wellness & Healing” | none |
| `cacao` | new | 2 | 0 | “Claude on Cacao: Clear Intention, Better AI”<br>“The Human Edge: A Founders' Cacao Salon” | none; tech-crowd socials dropped by design |
| `cacao ceremony` | new | 0 | 0 | “SOUNDSCAPES - Evening of Live Music, Art & Cacao Ceremony” *(dropped sample)* |  |
| `acupuncture` | new | 0 | 0 | — |  |
| `chiropractic` | new | 0 | 0 | — |  |
| `weight loss` | new | 0 | 0 | — |  |
| `menopause` | new | 0 | 0 | “The Liminal Body: When Puberty and Menopause Converge” *(dropped sample)* |  |
| `nutrition` | new | 0 | 0 | — |  |
| `skincare` | new | 0 | 0 | — |  |
| `beauty` | new | 5 | 0 | “LA Health, Fitness, Beauty & Wellness: Business and Startups Networking Event”<br>“Beauty In Tech - Afrotech Brunch” | “🚀 Vancouver's Biggest Tech x Beauty Event 🚀”<br>“Beauty In Tech - Afrotech Brunch” |
| `makeup` | new | 0 | 0 | — |  |
| `self-care` | new | 0 | 0 | — |  |
| `blood drive` | new | 0 | 0 | — |  |
| `health fair` | new | 0 | 0 | “Community Health Fair Hosted by NANNPU-MI” *(feed; no tech word)* |  |

### Civic and household

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `recycling` | new | 4 | 0 | “Tech or Treat: Tech Recycling, Sidewalk Sales & Live Music”<br>“Electronics Recycling” | none |
| `collection event` | new | 1 | 0 | “Household Electronics Collection Event - October 2026” | none |
| `cleanup` | new | 0 | 0 | “Neighborhood Cleanup & Party” *(dropped sample)* |  |
| `volunteering` | new | 0 | 0 | “CAAGE Holiday Volunteering: Gift to Homelessness” *(dropped sample)* |  |

### Language and culture

| Term | Status | Drops | On sure titles | Example titles | Wrongly dropped |
|---|---|---:|---:|---|---|
| `language exchange` | new | 0 | 0 | — |  |
| `conversation club` | new | 0 | 0 | — |  |

### Removed from the current NEGATIVE list

| Term | Reason |
|---|---|
| `mass` | Hits "Mass AI Showcase: Founders X Enterprise" (Massachusetts). Replaced by `catholic mass`, `sunday mass`, `holy mass`, `catholic`. |
| `real estate investing`, `real estate investor` | Redundant: `real estate` already matches both. |

### Considered and left out (each would have wrongly dropped a real tech title)

| Term | Title it would have dropped |
|---|---|
| `5k, 10k` | “Startup Pitch for $5K: 1PB.org Founder Pitch Night”, “Leopard Launch $10k Pitch Competition” (money, not races; `5k run`, `5k walk`, `jog` used instead) |
| `marathon` | “Design, Revealed - Marathon Hardware x LightForm” |
| `therapy` | “Hardtech Hub Presents: Engineering Therapy Session”, “Clay in Toronto: GTM Group Therapy + Holiday Social” |
| `crafting` | “Crafting Cap Tables for Founders”, “Pitch Crafting Workshop” |
| `trivia night` | “AI Trivia Night at re:invent”, “GRADCONNECT2026: Tech Trivia Night” |
| `escape room` | “Twilio Assemble NYC: An AI Escape Room” |
| `book launch, book signing` | “Building Reliable AI Systems: Tech Talk, Panel, Book Launch and Mixer”, “Book Launch: The Collision: What AI Does to Us” |
| `children (bare)` | “Intelligence and Consciousness in AI and Children w/ Dr. Alison Gopnik” (topic, not audience; `for children` kept) |
| `theater, theatre` | “…Live Music at the Gobbler Theater” (venue names) |
| `musical` | “Musical Innovation in the Age of AI” |
| `toy drive, food drive` | “Tech Toy Drive Holiday Party: Toronto … Startup Ecosystem Canada” |
| `potluck, brunch, happy hour, dinner` | formats, not subjects (“/dev/color LA … Friendsgiving Potluck”, “Builder's Brunch”) |
| `tabletop (bare)` | “Workshop Series - Cybersecurity Tabletop Exercise Workshop” (`tabletop games` used instead) |
| `surf, spa` | “Founders Social Breakfast + Parking @ SURF” (SURF Incubator); SPA = single-page app |
| `film, music, fashion, law, HR, insurance, sports, construction` | “Austin AI Film Festival”, “Boston AI Music Meetup @ MIT”, “HR Tech Executive Dinner”, “AI for Construction - Calgary” — industry words mostly appear in AI-for-X titles |
| `walk` | “AI Walk n Talk - Sandy Springs (w/ The AI Collective)” — walk-and-talk is a networking format |
| `library, basics` | “DC Code & Coffee - Southwest Library” (venue); “Kubernetes basics”-style titles |
| `senior (singular)` | “Speed Networking for Senior Executive Women”, senior/staff engineer levels (`seniors`, `for seniors` used instead) |

## 5. FALSE FRIENDS

Removed from the title before matching. Written as patterns because each covers several spellings; the plain-language column says what each catches.

| # | Pattern (regex) | Catches | Status | Real titles it fixes |
|---:|---|---|---|---|
| 1 | `\b(business\|real estate\|property\|land\|personal\|self\|leadership\|community\|economic)[\s-]+develop(ers?\|ment)\b` | business, property, personal and similar developers/development | existing | FREE Monthly Northstar Business Developers Meeting |
| 2 | `\binner[\s-]+engineering\b` | the Isha Foundation meditation course | existing | Inner Engineering Cincinnati (organiser name; banned) |
| 3 | `\b(re\|housing\|residential\|commercial\|small\|multifamily)[\s/-]+developers?\b` | real-estate developers | new | Miami RE/Developers Dinner; Small Developers of Sacramento; LA RE Principals/Developers Dinner |
| 4 | `\b(board\|tabletop\|card)[\s-]+game[\s-]+(develop(ers?\|ment)\|designers?)\b` | board-game developers | new | “Board Game Developer Night” (D6 Tabletop Cafe, banned) |
| 5 | `\bbiz[\s-]?dev\b` | business development | new | none in feed; "Biz Dev Happy Hour" pattern |
| 6 | `\b(real estate\|insurance\|travel\|free\|secret\|change\|talent\|leasing\|booking\|sports\|literary\|listing\|buyers?)[\s-]+agents?\b` | human agents | new | Secret Agent(ic) Unicorns: AWS GameDay; AI for Real Estate Agents (pattern) |
| 7 | `\b(decision\|policy\|film\|movie\|match\|peace\|play\|candle\|coffee\|shoe\|dress\|cheese\|wine\|trouble\|money\|deal\|change)[\s-]?makers?\b` | -makers that are not makers | new | AI Symposium for Nonprofit Decision Makers + AI Hub & Spoke and Trade Fair |
| 8 | `\b(home\|custom home\|wealth\|confidence\|relationship\|body\|muscle)[\s-]+builders?\b` | builders that are not builders | new | BNI Wealth Builders Happy Hour |
| 9 | `\bfounders['’]?[\s-]+(day\|brewing)\b` | anniversaries, a brewery | new | none in feed; "Founders Day" anniversaries, Founders Brewing Co. |
| 10 | `\b(nail\|vet\|pharmacy\|surgical\|lab\|hvac\|auto\|dental\|ultrasound\|radiology\|beauty)[\s-]+tech(s\|nicians?)?\b` | technician trades | new | Nail Tech Social Hour; MYAVANA Certified Beauty Tech Retail Lab |
| 11 | `\b(georgia\|virginia\|texas\|louisiana\|michigan\|tennessee\|ga\|va\|montana)[\s-]+tech\b` | university names | new | Georgia Tech Pickleball Tryouts; Georgia Tech ME 2110 Design Competition |
| 12 | `\b(dress\|zip\|building\|tax\|promo\|discount\|morse\|penal\|fire\|health)[\s-]+codes?\b\|\bcode[\s-]+of[\s-]+conduct\b\|\bda[\s-]+vinci[\s-]+code\b\|\bcode[\s-]+switch(ing)?\b` | codes that are not code | new | Women who Woodwork ($24 with promo code in description) |
| 13 | `\b(medical\|billing and)[\s-]+coding\b\|\bcolou?r[\s-]+coding\b` | medical billing, colour coding | new | none in feed; medical billing & coding courses |
| 14 | `\b(youth\|summer\|public\|radio\|tv\|television\|holiday\|family\|after[\s-]?school\|adult\|teen\|kids\|neuro[\s-]?linguistic)[\s-]+programming\b\|\bprogramming[\s-]+(board\|committee\|interest)\b` | event programming | new | IMPACTdmv SY26-27 Programming Interest Meeting; St. Olaf @ TCO Stadium: A Programming Board Trip |
| 15 | `\b(monty\|ball)[\s-]+pythons?\b` | comedy troupe, pet snake | new | none in feed |
| 16 | `\b(taylor\|chimney)[\s-]+swifts?\b` | singer, bird | new | Chimney Swift Watch; Chimney Swift Night Out 2026 |
| 17 | `\bruby[\s-]+(tuesday\|slippers\|anniversary\|jubilee)\b` | restaurant, anniversary | new | none in feed |
| 18 | `\b(life\|health\|bio\|travel\|money\|kitchen\|home)[\s-]+hacks?\b\|\bholiday[\s-]+hacks\b` | life hacks | new | Formulas and Life Hacks for the Everyday Admin; Merry & Mindful: Holiday Hacks for Protecting Your Peace |
| 19 | `\bcyber[\s-]+monday\b` | shopping day | new | Black Friday Cyber Monday - Wrap Party |
| 20 | `\bcloud[\s-]+(9\|nine)\b` | idiom | new | Full Moon Hike to Cloud 9 Ruins |
| 21 | `\bsatellite[\s-]+(location\|site\|campus\|office\|event\|clinic)\b` | branch locations | new | Carterville satellite site - Brain Aging Conference (and 4 more sites) |
| 22 | `\bhardware[\s-]+stores?\b` | shop | new | none in feed |
| 23 | `\bai[\s-]+weiwei\b` | artist | new | none in feed |
| 24 | `([a-z])\s*,\s*ia\b` | Iowa state abbreviation (", IA") | new | none in feed (protects the new `ia` hint, which is French/Spanish for AI) |
| 25 | `\brails[\s-]+to[\s-]+trails\b` | trail conservancy | new | none in feed |

Side effect to know about: the university pattern also removes "tech" from "BDBI x SpaceXSI Grokathon @ Georgia Tech" and "Mercor Hack Day @ Georgia Tech". The second is still kept by `hack day`; the first is left with no tech word because "Grokathon" is one glued word (see the matcher note in section 7).

## 6. Undecided — for you to decide

**1. Should a kids/seniors audience override SURE?** The rule keeps any SURE title, so 43 distinct titles (67 events) stay in although they carry an audience word: “Free In-person Robotics Class … for Kids Ages (7-14 Yrs)” (many cities), “Coding Club for Teens”, “Black Boys Code Detroit - Python Unlocked”, “Cybersecurity Workshop for Seniors (Hamilton)”, “Cyber Security For Seniors”, “AI Engineer Kids Day”. **For an override:** these are never for tech adults and the pattern is templated across cities. **Against:** it breaks the two-kind rule, and a few are fine (“Youth Voices Wanted - GDG Markham Community AI Hackathon”, “JEWEL CITY HACK NIGHT - Teens Only” is arguably a real hack night). Alternative without changing the rule: make `robotics`, `coding`, `python` hints — but that costs adult titles that also carry a non-tech word.

**2. Tech-crowd socials (poker, basketball, hikes, run clubs, pickleball, golf, mahjong, padel, casino night).** 117 events are dropped this way — the biggest single effect of the NON-TECH list: “Founder Poker Montreal #19”, “Founders Basketball Boston”, “Tech Basketball Run 51”, “Founders Running Club :: Toronto”, “Mahjong Invitational for NYC Engineers”. **Drop:** the activity is the subject, exactly like “Founders Yoga Morning”; Founders Running Club :: Boston is already a banned organiser. **Keep:** the directory asks “could you meet tech people here?” and these rooms are full of them. If you want them, take the sport and game words off the list rather than adding exceptions.

**3. Religion + tech (`faith`, `catholic`, `shabbat`, `christian`).** Drops “Catholic Founders Meetup | Charlotte, NC”, “Tech Shabbat | NY”, “Faith at Work: A Conversation with Christians Working in Big Tech”. **Drop:** worship and Bible-study events were banned before (“Building a Christian Conscience with AI”). **Keep:** several are communities of tech workers who share a faith, not services.

**4. `wellness`, `beauty`.** 16 and 5 drops; about a third are wellness-tech or beauty-tech events (“AI for Your Health: Building a Wellness Tech Startup”, “Beauty In Tech - Afrotech Brunch”). **Keep on list:** the rest are spa sessions and wellness mixers. **Remove:** the misses are startup events.

**5. Maker-tool words as HINT (`3d printing`, `3d printer`, `cnc`, `laser cutter`, `makerspace`, `soldering`).** **HINT (proposed):** makerspace tool classes are dominated by craft (“CNC - Intro to Woodcarving”, “BASICS: CNC Embroidery”, “Intro to CNC Sign Making”), and craft studios were banned. **SURE:** 3D printing and CNC are digital fabrication, and makerspaces are where hardware people meet; as hints they also lose “3D Printing 101 Ages 8-21”-type kids classes, which is good, but also any adult class whose title mentions jewellery or wood.

**6. `cybersecurity` and `cyber security` as SURE.** Kept as SURE because the subject is unambiguous, but that keeps “Cybersecurity Workshop for Seniors”, “Cybersecurity Awareness for Employees”, “Learn Cybersecurity and Get Certified for Free” (a training-recruitment funnel whose organiser is banned). Making them hints would let `seniors`, `certified` drop those, at the cost of any real security event with a sport or hobby word.

**7. `engineering`, `engineer(s)` as HINT.** 209 hint-only keeps. Hint because civil/HVAC/“Inner Engineering” and campus tours use it (“Michigan Engineering North Campus Tour”, “PEO Kingsway: Engineering Explained”). Software forms are SURE (`software engineer`, `ai engineer`, `platform engineering`). Undecided: `engineering leaders` (“Austin GILD AI Forum: AI and Engineering Leaders Dinner”) — usually software managers, but not always.

**8. `biotech`, `medtech` as HINT.** 116 + 40 hint-only keeps, many from one templated “BioTech, MedTech, Pharma Networking & Pitch Event” series. Hint because life science is adjacent, and “Biotech Beach and Brews” was banned as a life-science social. If biotech belongs in the directory, make it SURE.

**9. `data` and `stem` as new HINTs.** `data` adds 171 hint-only keeps (“Low-Key Data Happy Hour”, “RL & Data Meetup #2”, but also “Opposing Data Stories”, “Data Are Made, Not Found”). `stem` adds kids’ STEM events, most of which the audience words then drop. Both widen the gate; leave them out if you want this change to be list-tidying only.

**10. `ai` siblings: `genai` SURE but `chatgpt`, `claude`, `gemini`, `copilot` HINT.** `genai` titles are all developer meetups; `chatgpt` and `claude` (alone) are mostly consumer and small-business classes (“Claude SMB Workshop”, “Free ChatGPT for SEO Workshop”). `claude code` is SURE — note that this keeps the banned “Claude Code session network” titles if they ever reach the title rule; organiser bans handle them today.

**11. `open mic`, `comedy`.** You gave “Open Mic: Demo Night” as a drop, so `open mic` stays; it also drops “AI Startup Open Mic”, which is a pitch event. `comedy` drops “AI Startup Comedy Night with Abaka AI” and “Seattle VC Roast & Comedy Night”. Same question as the socials above.

**12. `certification`, `certified`, `certificate`.** 63 drops: makerspace tool sign-offs at Ace Makerspace, vendor classes (“DW Spectrum / Megapix Ai Certification Class”), CBAP courses, “Certified Crypto Associate | Seattle”. None looked like a community event. Risk: a “Google Cloud certification study group” with only hint words would be dropped (GDG titles are safe because `gdg` is SURE).

**13. `ruby`, `react`, `java`, `swift`, `rust` as HINT.** In the feed `ruby` (24/24) and `react` (7/7) are always the language. Hint only because the words have everyday meanings; the cost is small (they drop only alongside a non-tech word, e.g. “Ruby Drinkup @ Begyle Brewing” is still kept). Make them SURE if you prefer the data over the principle.

## 7. Simulation

The draft rule applied to every title in `feed.json` (title only).

| Outcome | Events | Distinct titles |
|---|---:|---:|
| No tech word (out of scope, unchanged) | 4961 | 4378 |
| Kept on a SURE word | 4072 | 3578 |
| Kept on HINT words only | 9014 | 7350 |
| **Dropped** (hints + a NON-TECH word) | **476** | **359** |
| Total | 18523 | 15665 |

So 476 of the 13562 in-scope events (3.5%) would now be dropped, and 9014 (66%) are kept on hints alone. ai 3110, tech 1330, startup 865, founders 785, startups 422, investors 408, founder 386, entrepreneurs 354, investor 291, coworking 216 are the hint words carrying most of those keeps.

Biggest droppers (events; a title can count under two words): `boys code` 33, `certification` 33, `black boys code` 32, `certified` 29, `computer basics` 20, `kids` 19, `poker` 18, `wellness` 16, `basic computer` 16, `computer skills` 16, `hike` 16, `basketball` 14, `run club` 12, `youth` 12, `seniors` 11.

Other effects of the new lists on the feed:
- 569 events had no current STRONG word and now have a tech word (new terms such as `claude`, `data`, `computing`, `insurtech`, `ia`, `bitcoin`, `app`).
- 34 events lose their only tech word through a false friend or the `cfo` removal (“Chimney Swift Watch”, “Nail Tech Social Hour”, “Carterville satellite site - Brain Aging Conference”, “Miami RE/Developers Dinner”, “The CFO Dinner”). All look correct except “BDBI x SpaceXSI Grokathon @ Georgia Tech”.

### Random sample: 40 would-be-dropped titles

Seed **42**: a linear-congruential shuffle (`seed = (seed*1103515245+12345) mod 2^31`) over the distinct titles in feed order; `node wl/diag.mjs sim` reproduces it.

| # | Title | Hint words | NON-TECH word that dropped it |
|---:|---|---|---|
| 1 | Founders Basketball New York City (October 2026) | founders | basketball |
| 2 | Business Analytics Certification (CBAP) Training in Miami, FL | analytics | certification, cbap |
| 3 | Wrench in the Machine: Youth Tech Organizing | tech | youth |
| 4 | Business Analytics Certification (CBAP) Training in Nashville, TN | analytics | certification, cbap |
| 5 | Black Kids Code(Girls) Edmonton - Precision in Motion | code | kids, black kids code |
| 6 | AI for the Modern Realtor: Hands-On Workshop | ai | realtor |
| 7 | Black Boys Code Calgary - Robots That Notice | code, robots | black boys code, boys code |
| 8 | Catholic Founders Meetup \| Gather & Give: A Thanksgiving Brunch \| New York City | founders | catholic |
| 9 | Microsoft Excel Skills | microsoft | microsoft excel |
| 10 | Yale-Princeton Tailgate for Founders & Funders | founders | tailgate |
| 11 | The Founder Lab Table Tennis Open: Group Stage | founder | tennis |
| 12 | AI on Autopilot: A Hands-On Automation Course | ai, automation | on autopilot |
| 13 | Black Kids Code(Girls) Toronto - Build the Web | code | kids, black kids code |
| 14 | Security & Engineering Leaders Brunch & Bowling Summit Hosted by U&I Ventures #AWSreInvent2026 | engineering | bowling |
| 15 | Miami \| Claude Build Day For Kids | claude | kids |
| 16 | Film Screening & Conversation on How Tech Can Support Parents | tech | film screening |
| 17 | Seniors - AI and Online Safety | ai | seniors |
| 18 | Founders Running Club :: LA | founders | running club |
| 19 | AI Startup Comedy Night with Abaka AI | ai, startup | comedy |
| 20 | Tote Bag Sewing Workshop @ Ace Makerspace | makerspace | sewing |
| 21 | STEM for Girls! Grades 5 to 8. Discover Your Future | stem | grades |
| 22 | Black Boys Code Toronto - Build the Web | code | black boys code, boys code |
| 23 | Mahjong Invitational for NYC Engineers | engineers | mahjong |
| 24 | An Exclusive Burning Man Film Screening & Conversation with Award-Winning social entrepreneur Sophia Swire | entrepreneur | film screening |
| 25 | Certified Crypto Associate \| New York City | crypto | certified |
| 26 | Using Technology Safely: Computer Basics | technology, computer | computer basics |
| 27 | Tech Basketball Run - Forum Ventures x MLVC | tech | basketball |
| 28 | Black Boys Code Montréal - Build the Web | code | black boys code, boys code |
| 29 | Poker Night for B2B Founders | founders | poker |
| 30 | Founders Basketball Los Angeles (December 2026) | founders | basketball |
| 31 | Scrappy AI Founders Play Soccer | ai, founders | soccer |
| 32 | YOUNG FOUNDERS HIKE 🗺️🌍 | founders | hike |
| 33 | The JC Collective: Demo Day, a Live Comedy Show | demo day | comedy, comedy show |
| 34 | Kirkland Faith Driven Entrepreneur Gathering | entrepreneur | faith |
| 35 | Workout & Coffee for Catholic Founders + Business Owners \| Nashville | founders | catholic, workout |
| 36 | Run Club - Chicago Sports Tech | tech | run club |
| 37 | Tech Shabbat \| NY | tech | shabbat |
| 38 | NYC Tech Toastmasters December 2026 \| `1st Meeting *One Drink Minimum* | tech | toastmasters |
| 39 | Black Boys Code Chicago - Precision in Motion | code | black boys code, boys code |
| 40 | Black Boys Code Chicago - Sequencing Robots in Motion | code, robots | black boys code, boys code |

### Random sample: 40 titles kept on hints only

Same seed and shuffle.

| # | Title | Hint words that kept it |
|---:|---|---|
| 1 | Agent-Led Growth / Agent Experience Demo Night @ Auth0/Okta (#7th Edition) | agent, demo night |
| 2 | Claude SMB Workshop with GRCC AI Incubator - Grand Rapids | ai, claude |
| 3 | Detroit AI Tech & Finance Networking Event | ai, tech |
| 4 | BTQ Stack Mixer: An Evening of Quantum Insight | quantum |
| 5 | A Context Engineering & Voice Intelligence Evening for Bay Area Sales & Revenue Leaders | engineering |
| 6 | Tech & Business Networking Los Angeles | tech |
| 7 | Maria Brbic: Multimodal AI for Decoding Cellular Complexity | ai |
| 8 | GLOBAL STARTUPS CLUB l STARTUP NETWORKING TORONTO 2026 | startup, startups |
| 9 | AI for Metro Detroit Nonprofits // AI for Good | ai |
| 10 | AI & Tech Startups, Investors, Innovators Networking Mixer | ai, tech, startups, investors |
| 11 | AI Meets Clinical Data: What Actually Breaks, and What Automates | ai, data |
| 12 | Open Coworking x AI Collective | ai, coworking |
| 13 | AI Readiness for Manufacturing: What to Fix Before You Spend a Dollar | ai |
| 14 | Agent Fabric Field Hub Day - TO | agent |
| 15 | Shipibo Icaro Technology Workshop | technology |
| 16 | HUSTLE Vancouver Entrepreneur Networking Event | entrepreneur |
| 17 | Fireside chat with You Liang, Co-Founder of Dream Labs | co-founder |
| 18 | OTC Seminar Series: Patent Considerations for AI Inventions | ai |
| 19 | Open House + Coworking Experience @Microsoft Garage | microsoft, coworking |
| 20 | Engineering the Future of Media - Seattle Community Meetup | engineering |
| 21 | Female Founder Night | founder |
| 22 | AI in Your IDE: Building a Team of Bots | ai |
| 23 | Rust Tuesdays: Reverse Engineer Anything | rust, engineer |
| 24 | Tech on Tap Powered by uOttawa KN - October 22 | tech |
| 25 | In Person - The Legal/Ethical Landscape of AI and Art: From Artist and Attorney | ai |
| 26 | Nashville Tech Lunch | tech |
| 27 | Social Coworking Session @ Azal Coffee, Forest Hills | coworking |
| 28 | Startup Mentorship Program — Build, Fund & Scale | startup |
| 29 | Stealth Mode Mornings: Founders Breakfast with Cooley and Starcycle | founders |
| 30 | Stanford Computational Medicine Research Colloquium \| AI in Medical Education: From Learner-Led Innovation t… | ai |
| 31 | Vancouver Entrepreneurs & Business Owners Networking \| AI + Funding | ai, entrepreneurs |
| 32 | VIBE, Sip and Learn Entrepreneurs Support Group | entrepreneurs |
| 33 | Simulated-User Evaluation Infrastructure: Evaluating AI Products with 8.3 Billion Persona Agents | ai, agents, infrastructure |
| 34 | Find a Cofounder, Help or Join a Tech Startup | tech, cofounder, startup |
| 35 | Ask Midlife, Live! Free AI Basics for Adults | ai |
| 36 | Open Hack December 16th | hack |
| 37 | Founder & VC Dinner \| Art Basel | founder, vc |
| 38 | Quarterly Founder's Brunch (Founding Member Event) | founder |
| 39 | BVS' Fall Biotech Community Celebration at Tech Square, Cambridge | tech, biotech |
| 40 | Founders, Investors & Talent Networking Mixer NYC | founders, investors |

### The last run's dropped sample (300 titles)

288 of the 300 have no tech word under the draft either and are out of scope. The new rule would now **keep 11**:

| Title | Decided by | Old reason |
|---|---|---|
| Learn to Solder! | HINT: solder | no tech signal |
| Product Marketing Holiday Mixer @Verkada 🥂 | HINT: product marketing | no tech signal |
| Payment Geeks Mixer | HINT: geeks | no tech signal |
| RL & Data Meetup #2 | HINT: data | no tech signal |
| Femtech & Digital Health Innovation - A Public Health Review of Femtech | SURE: femtech | no tech signal |
| Stream Processing Meetup | SURE: stream processing | no tech signal |
| Low-Key Data Happy Hour - San Francisco | HINT: data | no tech signal |
| SRM Co-working & Happy Hour at Reflective (AGU 2026) | HINT: co-working | no tech signal |
| Environmental Data Resilience Gathering | HINT: data | no tech signal |
| Extra Marshmallows: AgTech Alchemy's Musical Christmas Extravaganza | SURE: agtech | no tech signal |
| Edge Cases by AGI, Inc. #005 with Shuo Yang @ UC Berkeley: FreeToken | HINT: agi | no tech signal |

It would still drop “Open Mic: Demo Night with Deepgram” (hint `demo night` + NON-TECH `open mic`; old reason: off-topic title: open mic), as you intended.

Three of those keeps come from terms added after reading this sample (`stream processing`, `agi`, `solder`), so they are not independent evidence. Titles in the sample that look tech but still have no tech word, for a later pass: “Devin Community Meetup”, “Computational Social Science SF Happy Hour”, “d_model Tuesday Social”, “Brackets: TaxGPT Customer Summit 2026”, “Omarchy SF”.

### Matcher notes (not list changes, but they limit any list)

- **Glued words never match.** Whole-word matching misses “HackUMass”, “UGAHacks”, “CppCon”, “BSidesDFW”, “Grokathon”, “TechFest” — of the 633 curated titles in `events.json` that have no tech word under this draft, about 190 are glued names like these. A suffix/prefix rule (`…hacks`, `hack…`, `…athon`, `bsides…`) would catch them; a word list cannot.
- **Hashtags** keep their `#`, so “#SFTechWeek” only matches the literal `#sftechweek` (added as SURE terms for the hashtags that occur). Stripping `#` in `words()` would be cleaner.
- **“IT”** is indistinguishable from “it” once lower-cased, so it only appears inside phrases (`it professionals`, `it leaders`, `it security`).
- **Organiser bans still matter.** The templated “AI Store on Autopilot” seminars and the private-home “Claude Code” session network carry real tech words; `on autopilot` and `ebooks` catch the first only while `ai` is a hint, and `claude code` is SURE, so the second is left to organiser bans.
