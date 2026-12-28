# Can we monitor student clubs' Instagram accounts?

Researched 2026-11-15, as a follow-up to [ontario-uni-club-sources.md](ontario-uni-club-sources.md).
Most Ontario CS/AI/ML clubs post events only on Instagram.

**Short answer:** as of November 2026 there is no reliable way to read a public Instagram account's posts
without a login and without an API key. There are three workable routes:

- Meta's official **Business Discovery** API: free, but needs our own Instagram and Meta accounts.
- A **paid scraping API**: about $1–9 a month.
- Getting clubs to publish on **Luma**, which the refresh cycle already reads.

## Probe results (2026-11-15)

Five logged-out requests to instagram.com, about a minute apart, with a desktop Chrome user-agent.
Nothing was retried, and no IP was changed.

| # | Request | Result |
|---|---|---|
| P1 | `/api/v1/users/web_profile_info/?username=laurier.cs` + `x-ig-app-id` | **429 Too Many Requests**, on the very first request |
| P2 | `/laurier.cs/` | 200, but an empty page shell (no profile id, no posts, page type "error") |
| P3 | `/qmind.ai/?__a=1&__d=dis` | 201 with an empty body |
| P4 | `/qmind.ai/` | empty error shell |
| P5 | `/qmind.ai/embed/` | empty error shell, no post links |

Mirrors and bridges:

- **RSSHub public instance:** 403 (Cloudflare challenge).
- **RSS-Bridge public instance:** 500 (Instagram redirected it to the login page).
- **Picuki, Imginn, Pixwox/Piokok:** 403 (Cloudflare challenge). Two of them now redirect to new domains.
- **Dumpor/Greatfon:** posts load through JavaScript behind Cloudflare.

## Options

| Method | Works today? | Needs | Cost (~150 accounts) | ToS / legal | Fit with ground rules |
|---|---|---|---|---|---|
| **Business Discovery (Graph API)** | Yes, per Meta's docs (Aug 2026). Not tested here; it needs an account | Our own IG Business/Creator account linked to a Facebook Page, plus a Meta app. Basic access covers people with a role on the app, so **no App Review**. Tokens last 60 days (or use a system-user token) | $0; 200 calls/hour; one call returns a profile and its recent posts | Sanctioned | A "later" (needs a key and a login), otherwise ideal |
| ↳ against personal accounts | **No.** Only reads Business/Creator accounts | – | – | – | Clubs on personal accounts are invisible; switching is free for them |
| oEmbed | Only for a post URL we already have. No thumbnail or author since Nov 3 2025 | App Review + Business Verification | $0 | Sanctioned | Can't discover posts |
| Basic Display API | Retired Dec 4 2024 | – | – | – | Dead |
| Logged-out endpoints | **No.** Blocked on the first request | proxies / other IPs in practice | $0 | Against IG terms. *Meta v. Bright Data* (N.D. Cal., Jan 2024) says logged-out public scraping isn't bound by Meta's terms, but that's US contract law. Canada's privacy commissioner (Oct 2024 joint statement) says public personal data is still covered by privacy law | Fails: constant false "no events" reads |
| RSSHub (self-hosted) | Only from a clean IP. Shipped 4 Instagram fixes between Sep 30 and Nov 5 2026 | Self-hosting; a session cookie for reliability | $0 | Cookie mode breaks the terms | Fails |
| RSS-Bridge | No; the bridge has no maintainer | a logged-in cookie | $0 | Breaks the terms | Fails |
| Viewer sites | Behind Cloudflare; domains keep changing | evasion | $0 | Grey | Fails |
| Apify `instagram-post-scraper` | Yes. Has a "newer than" filter | Account and token | ~$2–6/month | Vendor carries the scraping risk | "Later" with a cost note |
| ScrapeCreators | Yes, per the vendor (not tested) | API key | $47 = 25k credits that don't expire. Weekly ≈ $1/month, daily ≈ $8.50/month | same | Simplest paid option |
| Bright Data | Yes | Account and identity checks | ~$0.75–1.50 per 1k records | same | Heavier setup |
| Widgets (Behold, Elfsight, Curator.io, Juicer) | Yes, if the club connects its own account | The club logs in. Behold gives a JSON feed URL on every plan | Behold free: 1 feed, 6 posts, daily refresh | Clean (owner-authorised, official API) | Fits as a partnership route |
| Clubs publish on Luma | – | Outreach | $0 | Clean | **Best fit**; the Luma adapter already reads it |
| Weekly manual / agent sweep in a logged-in browser | Yes | A person's time | – | Negligible at this volume | Fits as a curator step |

## Turning a post into an event

- **Captions alone** often lack the date, time or room, which are on the flyer.
- **OCR** handles stylised fonts badly and gives no structure.
- **A vision model fits best.** Send the caption and the image(s) and get structured fields back:
  is it an event, title, start, end, venue, in-person, registration link, confidence.
  - Haiku: about $0.0004 per post (~$0.25 a week for 600 posts).
  - Sonnet: about $0.01 per post.
- **False positives to filter:** recaps, giveaways, application or exec-hiring deadlines, sponsor shout-outs,
  "save the date" posts with no details, online-only sessions, reposts of another club's event,
  multi-event "this week" carousels, posts with an ambiguous year.
- **An extracted event is only a lead.** A curator confirms it through a registration link, or it stays
  flagged as unverified. A missing post never takes an event down.

## Ways around Instagram

- **Link-in-bio pages** (`linktr.ee/westernuai`, `linktr.ee/uwogdsc`) answer 200 and their links are readable,
  with no key. A cheap weekly check could flag new Luma, Eventbrite, Form or GDG links.
- **GDG chapter pages** on Bevy already cover several "Instagram-only" clubs.
- **Discord** needs each server to invite a bot (partnership). **LinkedIn** is not viable.
- **Asking clubs to use a Luma calendar** has the most leverage: one email per club.

## Handles (from the per-university research; ~70 in total, ~25 priority AI/CS)

- **Waterloo:** @uwaterloodsc, @wataiteam, @uwblueprint
- **Laurier:** @laurier.cs, @laurierwics, @laurier_analytics, @laurier_gdg, @uxlaurier, @startuplaurier,
  @laurierinnovationsociety, @xleratelazaridis, @laurierbtmsa, @casehacks
- **Guelph:** @socis.uog
- **TMU:** @tmu_cscu, @tmu_wics, @tmu_acc, @mdsa_tmu, @gdgtmu, @ieeetorontometu, @ieeecstmc, @launch.tmu, @tmutron
- **York:** @dscyorku
- **Ontario Tech:** @otu.csclub, @otu_gdsc, @otu_acmw, @ot_gdsa, @ot_netsoc, @bitsociety
- **McMaster:** @macaisociety, @gdgmcmaster, @deltahacks, @mcmaster_ses, @macstartcoding
- **Brock:** @brockcsc
- **Western:** @westernu.ai, @westerndevsociety, @westernfoundersnetwork, @hackwestern, @wquantumclub, @uwogdsc (inactive)
- **Windsor:** @uwindsorcss, @winhacksca, @uwincybersec
- **uOttawa:** @cssa.aei, @uottahack, @uo_sec
- **Carleton:** @carletoncss, @carletonaisociety, @cuhacking, @carletoncybersecurityclub, @cublueprint, @cuscesoc,
  @carletonbitsociety, @carleton_wics, @carletoncqcs, @carleton.cusec, @hackthehill
- **Queen's:** @qmind.ai, @compsa, @qhacksx, @queenstechmedia
- **Trent:** @trentcsca, @hacktrentu, @trentvrclub, @enactus_trentu
- **Lakehead:** @awscloudclub_lu, @womenincs_lu
- **Nipissing:** @numcsclub
- **Algoma:** @alcoms_au
- **UofT:** not collected. The UofT report listed clubs, not handles.

Handles were taken from the research reports and not each re-checked: Instagram pages don't load without a login.

## Recommendation, ranked by feasibility

1. **Now, within the ground rules:**
   - Ask clubs to publish on Luma.
   - Add a keyless weekly check of their link-in-bio pages for new Luma, Form or Eventbrite links.
2. **Now, manual:** a weekly "Instagram sweep" in the curator workflow. A person, or Claude in Chrome on your own
   logged-in browser, skims the ~25 priority handles. A vision agent turns flyers into leads that a curator confirms.
3. **Later, official and free: Business Discovery.**
   - Needs one Meta app plus our own Creator/Business account linked to a Facebook Page.
   - It needs a distinct "personal account / not found" status, so that a failed lookup never reads as "no events".
4. **Later, paid:** ScrapeCreators (~$1–9/month) or Apify (~$2–6/month), if Business Discovery misses too many
   personal accounts. Keep it behind a health check.
5. **Partnership:** clubs that want to be listed connect Behold (free JSON feed).
6. **Don't build:** logged-out scraping, self-hosted RSSHub/RSS-Bridge, or viewer mirrors.

## Unverified

- **Not tested:** Business Discovery and the paid APIs, since they need accounts or sign-ups.
- **Business Discovery docs disagree** on the login type (Facebook Login only vs also Unified Login) and on whether
  `instagram_manage_insights` is required.
- **Prices:** Apify and ScrapeCreators figures conflict between their own pages.
- **Behold** support for personal accounts is unconfirmed.
- **Club account types:** how many clubs use professional accounts is unknown; their profiles weren't readable logged out.

## Sources

- Business Discovery: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-facebook-login/business-discovery
- Access levels: https://developers.facebook.com/docs/graph-api/overview/access-levels/
- Basic Display shutdown: https://developers.facebook.com/blog/post/2024/09/04/update-on-instagram-basic-display-api
- oEmbed updates: https://developers.facebook.com/blog/post/2025/04/08/oembed-updates/
- Meta v. Bright Data: https://blog.ericgoldman.org/archives/2024/01/game-on-bright-data-scores-major-victory-in-web-scraping-dispute-with-meta-guest-blog-post.htm
- OPC statement: https://www.priv.gc.ca/en/opc-news/speeches-and-statements/2024/js-dc_20241028/
- RSSHub route: https://github.com/DIYgod/RSSHub/tree/master/lib/routes/instagram
- Apify: https://apify.com/apify/instagram-post-scraper
- ScrapeCreators: https://scrapecreators.com/instagram-posts-api
- Behold pricing: https://behold.so/pricing/
