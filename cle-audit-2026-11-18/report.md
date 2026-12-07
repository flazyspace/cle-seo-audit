# CLE Home Buyers — SEO audit 2026-11-18

Site: https://clehomebuyers.com · pages crawled: 28 · sitemap entries: 26

**FAIL 76 · WARN 361 · PASS 14**

Modules: crawl ✓ · browser ✓ · external links ✓ · PageSpeed ✓ · Search Console ✓ · Bing ✓

## Scorecard

| Check | Result |
|---|---|
| Pages with a title | **15 / 26** · exactly one <title> |
| Pages with a meta description | **26 / 26** ✅ |
| Pages with one correct canonical | **15 / 26** · self-referencing, only one |
| Pages with exactly one H1 | **26 / 26** ✅ |
| Pages with no dead # links | **26 / 26** ✅ |
| Pages with ≥3 body links pointing to them | **16 / 26** · SOP-1 minimum |
| Pages in the sitemap | **25 / 26** |
| Indexed in Google | **25 / 26** · SOP-1 target ≥20 |
| Buttons/links that worked when clicked | **405 / 429** |

FAIL/WARN counts below are per issue per page, so one problem on 8 pages counts 8 times. Checks that pass are mostly not listed.

## BING

| | Finding | Evidence |
|---|---|---|
| WARN | GetUrlInfo failed | /cleveland-housing-market-trends-2026: 400 GetUrlInfo: ERROR!!! ThrottleHost |
| INFO | GetPageStats: 6 rows (raw in bing.json) |  |
| INFO | GetQueryStats: 8 rows (raw in bing.json) |  |
| INFO | GetCrawlIssues: 0 rows (raw in bing.json) |  |
| INFO | GetFeeds: 1 rows (raw in bing.json) |  |
| INFO | GetCrawlStats: 24 rows (raw in bing.json) |  |
| INFO | GetUrlSubmissionQuota: ok (raw in bing.json) |  |

## BROWSER

| | Finding | Evidence |
|---|---|---|
| FAIL | Browser mode stopped early: page.goto: net::ERR_CONNECTION_RESET at https://clehomebuyers.com/how-long-do-homes-take-to-sell-in-cleveland |  |
| FAIL | Click does nothing: "Reviews page 1" [page] | 2 pages: / (desktop), / (mobile) |
| FAIL | Page scrolls sideways by 43px (wide: main.cv2-main, section.cv2-section, div.cv2-section-label, h2.cv2-h2, p.cv2-lead) | /what-determines-your-home-value-in-cleveland (mobile) |
| FAIL | Click failed: "See what impacts value ↓" [page] · locator.click: Timeout 4000ms exceeded. | /what-determines-your-home-value-in-cleveland (mobile) |
| FAIL | Click failed: "Get Free Valuation →" [page] · locator.click: Timeout 4000ms exceeded. | /what-determines-your-home-value-in-cleveland (mobile) |
| FAIL | Click failed: "See your options →" [page] · locator.click: Timeout 4000ms exceeded. | /what-determines-your-home-value-in-cleveland (mobile) |
| FAIL | Click failed: "Get a Clear, Data-Backed Valuation" [page] · locator.click: Timeout 4000ms exceeded. | /what-determines-your-home-value-in-cleveland (mobile) |
| FAIL | Click failed: "Get Free Valuation" [page] · locator.click: Timeout 4000ms exceeded. | /what-determines-your-home-value-in-cleveland (mobile) |
| FAIL | Click failed: "GET MY CASH OFFER" [page] · locator.click: Timeout 4000ms exceeded. | 7 pages: /sell-inherited-house-cleveland (mobile), /sell-rental-property-cleveland (mobile), /sell-house-needs-repairs-cleveland (mobile), /sell-house-foreclosure-cleveland (mobile), /sell-probate-house-cleveland (mobile), /sell-house-during-divorce-cleveland (mobile), /sell-vacant-house-cleveland (mobile) |
| FAIL | Click failed: "Get Your Free Valuation" [page] · locator.click: Timeout 4000ms exceeded. | 9 pages: /sell-inherited-house-cleveland (mobile), /sell-house-as-is-cleveland (mobile), /sell-rental-property-cleveland (mobile), /sell-house-needs-repairs-cleveland (mobile), /sell-house-foreclosure-cleveland (mobile), /sell-probate-house-cleveland (mobile), /sell-house-during-divorce-cleveland (mobile), /sell-vacant-house-cleveland (mobile), /sell-home-fast-lakewood (mobile) |
| FAIL | Click failed: "GET MY FREE AS-IS OFFER →" [page] · locator.click: Timeout 4000ms exceeded. | /sell-house-as-is-cleveland (mobile) |
| FAIL | Page failed to load in Chrome | 3 pages: /sell-home-fast-parma (mobile): page.goto: net::ERR_CONNECTION_RESET at /sell-home-fast-parma
Call log:
  [2m- navigating to "/sell-home-fast-parma", waiting until "load"[22m
, /cleveland-housing-market-trends-2026 (mobile): page.goto: net::ERR_CONNECTION_RESET at /cleveland-housing-market-trends-2026
Call log:
  [2m- navigating to "/cleveland-housing-market-trends-2026", waiting until "load"[22m
, /how-long-do-homes-take-to-sell-in-cleveland (mobile): page.goto: net::ERR_CONNECTION_RESET at /how-long-do-homes-take-to-sell-in-cleveland
Call log:
  [2m- navigating to "/how-long-do-homes-take-to-sell-in-cleveland", waiting until "load"[22m
 |
| WARN | Console error: %c%d font-size:0;color:transparent NaN | 44 pages: /how-to-sell-house-cleveland (desktop), /what-determines-your-home-value-in-cleveland (desktop), / (desktop), /cash-vs-traditional-sale (desktop), /sell-inherited-house-cleveland (desktop), /sell-house-as-is-cleveland (desktop), /sell-rental-property-cleveland (desktop), /sell-house-needs-repairs-cleveland (desktop), /sell-house-foreclosure-cleveland (desktop), /sell-probate-house-cleveland (desktop), /sell-house-during-divorce-cleveland (desktop), /sell-vacant-house-cleveland (desktop) … |
| WARN | Console error: %c%o font-size:0;color:transparent {} | 44 pages: /how-to-sell-house-cleveland (desktop), /what-determines-your-home-value-in-cleveland (desktop), / (desktop), /cash-vs-traditional-sale (desktop), /sell-inherited-house-cleveland (desktop), /sell-house-as-is-cleveland (desktop), /sell-rental-property-cleveland (desktop), /sell-house-needs-repairs-cleveland (desktop), /sell-house-foreclosure-cleveland (desktop), /sell-probate-house-cleveland (desktop), /sell-house-during-divorce-cleveland (desktop), /sell-vacant-house-cleveland (desktop) … |
| WARN | Console error: Connecting to 'data:,' violates the following Content Security Policy directive: "connect-src 'self' https://hagen.challenges.cloudflare.com | 44 pages: /how-to-sell-house-cleveland (desktop), /what-determines-your-home-value-in-cleveland (desktop), / (desktop), /cash-vs-traditional-sale (desktop), /sell-inherited-house-cleveland (desktop), /sell-house-as-is-cleveland (desktop), /sell-rental-property-cleveland (desktop), /sell-house-needs-repairs-cleveland (desktop), /sell-house-foreclosure-cleveland (desktop), /sell-probate-house-cleveland (desktop), /sell-house-during-divorce-cleveland (desktop), /sell-vacant-house-cleveland (desktop) … |
| WARN | Console error: Fetch API cannot load data:,. Refused to connect because it violates the document's Content Security Policy. | 44 pages: /how-to-sell-house-cleveland (desktop), /what-determines-your-home-value-in-cleveland (desktop), / (desktop), /cash-vs-traditional-sale (desktop), /sell-inherited-house-cleveland (desktop), /sell-house-as-is-cleveland (desktop), /sell-rental-property-cleveland (desktop), /sell-house-needs-repairs-cleveland (desktop), /sell-house-foreclosure-cleveland (desktop), /sell-probate-house-cleveland (desktop), /sell-house-during-divorce-cleveland (desktop), /sell-vacant-house-cleveland (desktop) … |
| WARN | "Get Free Valuation →" [page] opens popup but its form did not load within 6s | 3 pages: /how-to-sell-house-cleveland (desktop), /what-determines-your-home-value-in-cleveland (desktop), /how-to-sell-house-cleveland (mobile) |
| WARN | "Get a direct offer →" [page] opens popup but its form did not load within 6s | 2 pages: /how-to-sell-house-cleveland (desktop), /how-to-sell-house-cleveland (mobile) |
| WARN | "Get Your Free Professional Valuation" [page] opens popup but its form did not load within 6s | 2 pages: /how-to-sell-house-cleveland (desktop), /how-to-sell-house-cleveland (mobile) |
| WARN | "Get Free Valuation" [page] opens popup but its form did not load within 6s | 9 pages: /how-to-sell-house-cleveland (desktop), /what-determines-your-home-value-in-cleveland (desktop), /service-areas (desktop), /educational-resources (desktop), /how-to-sell-house-cleveland (mobile), /how-to-sell-house-cleveland (mobile), /what-determines-your-home-value-in-cleveland (mobile), /service-areas (mobile), /educational-resources (mobile) |
| WARN | "See your options →" [page] opens popup but its form did not load within 6s | /what-determines-your-home-value-in-cleveland (desktop) |
| WARN | "Get a Clear, Data-Backed Valuation" [page] opens popup but its form did not load within 6s | /what-determines-your-home-value-in-cleveland (desktop) |
| WARN | "Get My Valuation →" [page] opens popup but its form did not load within 6s | 2 pages: / (desktop), / (mobile) |
| WARN | "Get Free Offer or Valuation →" [page] opens popup but its form did not load within 6s | 2 pages: /cash-vs-traditional-sale (desktop), /cash-vs-traditional-sale (mobile) |
| WARN | "Get my cash offer →" [page] opens popup but its form did not load within 6s | 4 pages: /cash-vs-traditional-sale (desktop), /cash-vs-traditional-sale (desktop), /cash-vs-traditional-sale (mobile), /cash-vs-traditional-sale (mobile) |
| WARN | "Get my valuation →" [page] opens popup but its form did not load within 6s | 2 pages: /cash-vs-traditional-sale (desktop), /cash-vs-traditional-sale (mobile) |
| WARN | "Compare my options →" [page] opens popup but its form did not load within 6s | 2 pages: /cash-vs-traditional-sale (desktop), /cash-vs-traditional-sale (mobile) |
| WARN | "Get Started — Free, No Obligation" [page] opens popup but its form did not load within 6s | 2 pages: /cash-vs-traditional-sale (desktop), /cash-vs-traditional-sale (mobile) |
| WARN | "Get Free Offer or Valuation" [page] opens popup but its form did not load within 6s | 2 pages: /cash-vs-traditional-sale (desktop), /cash-vs-traditional-sale (mobile) |
| WARN | "GET MY FREE CASH OFFER" [page] opens popup but its form did not load within 6s | 12 pages: /sell-inherited-house-cleveland (desktop), /sell-inherited-house-cleveland (desktop), /sell-rental-property-cleveland (desktop), /sell-house-needs-repairs-cleveland (desktop), /sell-house-needs-repairs-cleveland (desktop), /sell-vacant-house-cleveland (desktop), /sell-inherited-house-cleveland (mobile), /sell-inherited-house-cleveland (mobile), /sell-rental-property-cleveland (mobile), /sell-house-needs-repairs-cleveland (mobile), /sell-house-needs-repairs-cleveland (mobile), /sell-vacant-house-cleveland (mobile) |
| WARN | "START STEP ONE — FREE OFFER" [page] opens popup but its form did not load within 6s | 2 pages: /sell-house-as-is-cleveland (desktop), /sell-house-as-is-cleveland (mobile) |
| WARN | "GET MY FREE AS-IS OFFER" [page] opens popup but its form did not load within 6s | 2 pages: /sell-house-as-is-cleveland (desktop), /sell-house-as-is-cleveland (mobile) |
| WARN | "PRICE MY RENTAL PORTFOLIO" [page] opens popup but its form did not load within 6s | 2 pages: /sell-rental-property-cleveland (desktop), /sell-rental-property-cleveland (mobile) |
| WARN | Third-party document failed (net::ERR_ABORTED) | 8 pages: /sell-house-needs-repairs-cleveland (desktop): https://challenges.cloudflare.com/cdn-cgi/challenge-platform/h/b/turnstile/f/av0/rch/qs7mc/0x4AAAAAADGOG81Uj_PjZazJ/auto, /sell-home-fast-lakewood (desktop): https://api.leadconnectorhq.com/widget/form/SbbW9LzLdT16kXYhlzXa?notrack=true, /sell-home-fast-brook-park (desktop): https://api.leadconnectorhq.com/widget/form/SbbW9LzLdT16kXYhlzXa?notrack=true, /sell-home-fast-brooklyn (desktop): https://api.leadconnectorhq.com/widget/form/SbbW9LzLdT16kXYhlzXa?notrack=true, /sell-home-fast-brooklyn (desktop): https://challenges.cloudflare.com/cdn-cgi/challenge-platform/h/b/turnstile/f/av0/rchCimjKT0VzDcadluXD18jSevL07fsw1Zzte1C, /sell-home-fast-parma (desktop): https://api.leadconnectorhq.com/widget/form/SbbW9LzLdT16kXYhlzXa?notrack=true, /sell-home-fast-brook-park (mobile): https://api.leadconnectorhq.com/widget/form/SbbW9LzLdT16kXYhlzXa?notrack=true, /sell-home-fast-brooklyn (mobile): https://api.leadconnectorhq.com/widget/form/SbbW9LzLdT16kXYhlzXa?notrack=true |
| WARN | "GET MY CONFIDENTIAL CASH OFFER" [page] opens popup but its form did not load within 6s | 2 pages: /sell-house-foreclosure-cleveland (desktop), /sell-house-foreclosure-cleveland (mobile) |
| WARN | "GET THE ESTATE A CASH OFFER" [page] opens popup but its form did not load within 6s | 2 pages: /sell-probate-house-cleveland (desktop), /sell-probate-house-cleveland (mobile) |
| WARN | "GET OUR FREE CASH OFFER" [page] opens popup but its form did not load within 6s | 2 pages: /sell-house-during-divorce-cleveland (desktop), /sell-house-during-divorce-cleveland (mobile) |
| WARN | Console error: Failed to load resource: the server responded with a status of 404 () | 16 pages: /sell-house-fast-tremont (desktop), /sell-home-fast-in-ohio-city (desktop), /sell-home-fast-lakewood (desktop), /sell-home-fast-brook-park (desktop), /sell-home-fast-brooklyn (desktop), /sell-home-fast-parma (desktop), /cleveland-housing-market-trends-2026 (desktop), /how-long-do-homes-take-to-sell-in-cleveland (desktop), /best-time-to-sell-a-house-in-cleveland (desktop), /cleveland-neighborhoods-growing-fastest (desktop), /what-affects-home-value-in-cleveland (desktop), /sell-house-fast-tremont (mobile) … |
| WARN | "Get Your Free Valuation" [page] opens popup but its form did not load within 6s | / (mobile) |
| WARN | "Get Cash Offer or Valuation" [page] opens popup but its form did not load within 6s | /cash-vs-traditional-sale (mobile) |
| WARN | "Get My Brooklyn Home Evaluation →" [page] opens popup but its form did not load within 6s | /sell-home-fast-brooklyn (mobile) |
| WARN | "Get My Cash Offer →" [page] opens popup but its form did not load within 6s | /sell-home-fast-brooklyn (mobile) |
| WARN | "Start My Free Offer →" [page] opens popup but its form did not load within 6s | /sell-home-fast-brooklyn (mobile) |
| WARN | "Request My Free Cash Offer →" [page] opens popup but its form did not load within 6s | /sell-home-fast-brooklyn (mobile) |
| INFO | 559 clicks tested on 47 page views; 405 worked as expected |  |

## GSC

| | Finding | Evidence |
|---|---|---|
| INFO | Sitemap web: 26 URLs submitted; Google last read it 2026-11-18 (the API no longer reports an indexed count: see the per-page index status) | /sitemap.xml |

## LINKS

| | Finding | Evidence |
|---|---|---|
| FAIL | Orphan page (no internal links point here) | 3 pages: /sell-probate-house-cleveland, /sell-house-during-divorce-cleveland, /sell-vacant-house-cleveland |
| INFO | 1 external links checked |  |

## NAP

| | Finding | Evidence |
|---|---|---|
| WARN | Old phone number only in HTML comments/code (not shown, but readable in page source): 2168590452, 4404291744 | 4 pages: /, /sell-inherited-house-cleveland, /sell-house-as-is-cleveland, / |
| WARN | Old phone number only in HTML comments/code (not shown, but readable in page source): 4404291744 | 17 pages: /sell-rental-property-cleveland, /sell-house-needs-repairs-cleveland, /sell-house-foreclosure-cleveland, /sell-probate-house-cleveland, /sell-house-during-divorce-cleveland, /sell-vacant-house-cleveland, /sell-house-fast-tremont, /sell-home-fast-in-ohio-city, /sell-home-fast-lakewood, /sell-home-fast-brook-park, /sell-home-fast-brooklyn, /sell-home-fast-parma … |

## ON-PAGE

| | Finding | Evidence |
|---|---|---|
| FAIL | 2 <title> tags (GHL SEO title + one in a code block) | 11 pages: /sell-house-fast-tremont, /sell-home-fast-in-ohio-city, /sell-home-fast-lakewood, /sell-home-fast-brook-park, /sell-home-fast-brooklyn, /sell-home-fast-parma, /cleveland-housing-market-trends-2026, /how-long-do-homes-take-to-sell-in-cleveland, /best-time-to-sell-a-house-in-cleveland, /cleveland-neighborhoods-growing-fastest, /what-affects-home-value-in-cleveland |
| FAIL | Duplicate title on 2 pages: "Sell Your House Fast in Cleveland, OH / CLE Home Buyers" | /, / |
| FAIL | Duplicate meta description on 2 pages | /, / |

## OPPORTUNITY

| | Finding | Evidence |
|---|---|---|
| INFO | Almost there: pos 15.4, 57 impr, 0 clicks (90d) | /how-to-sell-house-cleveland |
| INFO | Almost there: pos 14.0, 49 impr, 2 clicks (90d) | /sell-house-as-is-cleveland |
| INFO | Almost there: pos 7.3, 191 impr, 0 clicks (90d) | /sell-home-fast-in-ohio-city |
| INFO | Almost there: pos 7.4, 32 impr, 0 clicks (90d) | /sell-home-fast-brook-park |
| INFO | Almost there: pos 16.3, 63 impr, 0 clicks (90d) | /sell-home-fast-parma |
| INFO | Almost there: pos 7.6, 436 impr, 3 clicks (90d) | /how-long-do-homes-take-to-sell-in-cleveland |
| INFO | Almost there: pos 17.1, 332 impr, 1 clicks (90d) | /best-time-to-sell-a-house-in-cleveland |
| INFO | Almost there: pos 8.6, 175 impr, 6 clicks (90d) | /cleveland-neighborhoods-growing-fastest |

## SOP-1

| | Finding | Evidence |
|---|---|---|
| FAIL | Only 1 pages link here from body copy (1 incl. menu/footer); SOP min = 3 | /sell-house-as-is-cleveland |
| FAIL | Only 0 pages link here from body copy (0 incl. menu/footer); SOP min = 3 | 4 pages: /sell-probate-house-cleveland, /sell-house-during-divorce-cleveland, /sell-vacant-house-cleveland, http://clehomebuyers.com/ |
| FAIL | Canonical points elsewhere | http://clehomebuyers.com/ → / |
| FAIL | Not indexed: Page with redirect | / · last crawl 2026-11-11T19:04:55Z · fetch SUCCESSFUL |
| WARN | Only 2 pages link here from body copy (9 incl. menu/footer); SOP min = 3 | 3 pages: /how-to-sell-house-cleveland, /what-determines-your-home-value-in-cleveland, /cash-vs-traditional-sale |
| WARN | Only 0 pages link here from body copy (11 incl. menu/footer); SOP min = 3 | /service-areas |
| WARN | Only 1 pages link here from body copy (11 incl. menu/footer); SOP min = 3 | /educational-resources |
| WARN | 2 canonical tags (same URL twice) | 10 pages: /sell-home-fast-in-ohio-city → /sell-home-fast-in-ohio-city / /sell-home-fast-in-ohio-city, /sell-home-fast-lakewood → /sell-home-fast-lakewood / /sell-home-fast-lakewood, /sell-home-fast-brook-park → /sell-home-fast-brook-park / /sell-home-fast-brook-park, /sell-home-fast-brooklyn → /sell-home-fast-brooklyn / /sell-home-fast-brooklyn, /sell-home-fast-parma → /sell-home-fast-parma / /sell-home-fast-parma, /cleveland-housing-market-trends-2026 → /cleveland-housing-market-trends-2026 / /cleveland-housing-market-trends-2026, /how-long-do-homes-take-to-sell-in-cleveland → /how-long-do-homes-take-to-sell-in-cleveland / /how-long-do-homes-take-to-sell-in-cleveland, /best-time-to-sell-a-house-in-cleveland → /best-time-to-sell-a-house-in-cleveland / /best-time-to-sell-a-house-in-cleveland, /cleveland-neighborhoods-growing-fastest → /cleveland-neighborhoods-growing-fastest / /cleveland-neighborhoods-growing-fastest, /what-affects-home-value-in-cleveland → /what-affects-home-value-in-cleveland / /what-affects-home-value-in-cleveland |
| PASS | 25 of 26 pages indexed (SOP-1 target: ≥20 of 23+) |  |

## SOP-1/7

| | Finding | Evidence |
|---|---|---|
| FAIL | Pages share 100% of body text (similarity gate 30%) | / ↔ / |
| WARN | Pages share 18% of body text | /sell-home-fast-lakewood ↔ /sell-home-fast-brook-park |
| WARN | Pages share 17% of body text | /sell-home-fast-in-ohio-city ↔ /sell-home-fast-brook-park |

## SOP-2

| | Finding | Evidence |
|---|---|---|
| FAIL | Sitemap lists a sitemap/non-page URL | //sitemap.xml |
| FAIL | Indexable page missing from sitemap | http://clehomebuyers.com/ |
| WARN | robots.txt does not reference the sitemap |  |
| WARN | Google shows this page in search but it is not in the sitemap | http://clehomebuyers.com/ |
| INFO | Sitemap has 26 entries; crawl found 28 HTML pages. |  |

## SOP-3

| | Finding | Evidence |
|---|---|---|
| FAIL | PSI mobile /: LCP 3.73s · CLS 0.000 · INP n/ams · score 71 (lab test, no real-user data yet) |  |
| FAIL | PSI mobile /sell-home-fast-lakewood: LCP 15.23s · CLS 0.000 · INP n/ams · score 44 (lab test, no real-user data yet) |  |
| WARN | 1 images without width/height (CLS) | 2 pages: /, http://clehomebuyers.com/ |
| WARN | 2 images without width/height (CLS) | 4 pages: /sell-home-fast-in-ohio-city, /sell-home-fast-lakewood, /sell-home-fast-brook-park, /sell-home-fast-parma |
| WARN | 6 images without width/height (CLS) | /sell-home-fast-brooklyn |
| WARN | 4 images without width/height (CLS) | 2 pages: /how-long-do-homes-take-to-sell-in-cleveland, /best-time-to-sell-a-house-in-cleveland |
| WARN | 3 images without width/height (CLS) | 2 pages: /cleveland-neighborhoods-growing-fastest, /what-affects-home-value-in-cleveland |
| WARN | Image 223 KB (> 200 KB) | https://files.leadconnectorhq.com/file/6afac4ea77a01e462221709c/cleveland-housing-market-street.webp (on 3 page/s) |
| WARN | Image 240 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69de6558e7237c4dd302964b.jpg (on 3 page/s) |
| WARN | Image 339 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69de6e943677cf2ce25fa5c3.jpg (on 3 page/s) |
| WARN | Image 693 KB (> 200 KB) | https://files.leadconnectorhq.com/file/6af88e3d893246071f79a6cb/hero-house-2048.webp (on 2 page/s) |
| WARN | Image 295 KB (> 200 KB) | https://files.leadconnectorhq.com/file/6afac4ea77a01e46222170a0/hero-house-phone-1.webp (on 2 page/s) |
| WARN | Image 389 KB (> 200 KB) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8bbb8c9d5b7168d977813.webp (on 1 page/s) |
| WARN | Image 340 KB (> 200 KB) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8ab8b36aa4a07e8e12fd6.webp (on 1 page/s) |
| WARN | Image 271 KB (> 200 KB) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8ab8a736386d0dce18f11.webp (on 1 page/s) |
| WARN | Image 367 KB (> 200 KB) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8cdc6736386d0dce62d3a.webp (on 1 page/s) |
| WARN | Image 291 KB (> 200 KB) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8c1a662e27143a1503131.webp (on 1 page/s) |
| WARN | Image 225 KB (> 200 KB) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8c7ab736386d0dce544c4.webp (on 1 page/s) |
| WARN | Image 333 KB (> 200 KB) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8d33173329696580363cb.webp (on 1 page/s) |
| WARN | Image 232 KB (> 200 KB) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8d8a5d40535561ee9ea45.webp (on 1 page/s) |
| WARN | Image 339 KB (> 200 KB) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8dd2ed542268bb445f8ea.webp (on 1 page/s) |
| WARN | Image 246 KB (> 200 KB) | https://files.leadconnectorhq.com/file/6afad13a7c3b573a62792fd9/brook-park-residential-street.webp (on 2 page/s) |
| WARN | Image 248 KB (> 200 KB) | https://files.leadconnectorhq.com/file/6afad1387c3b573a62792f47/ohio-city-aerial-cleveland-skyline.webp (on 1 page/s) |
| WARN | Image 251 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69dd68fb4d9bbeebe6968cfb.jpg (on 1 page/s) |
| WARN | Image 201 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69dd68fbe34cc263fb7fcfb2.jpg (on 1 page/s) |
| WARN | Image 284 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69dd68fb376904eac22f6d5b.jpg (on 1 page/s) |
| WARN | Image 450 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69dd6cf8ef1dbfe76e16e7e2.jpg (on 1 page/s) |
| WARN | Image 238 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69de6564add632fcdc7d0d1e.jpg (on 1 page/s) |
| WARN | Image 277 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69de6ae6add632fcdc7ea704.jpg (on 1 page/s) |
| WARN | Image 214 KB (> 200 KB) | https://files.leadconnectorhq.com/file/6afad141fdf6b54fd7667f78/stressed-seller-for-sale-sign.webp (on 1 page/s) |
| WARN | Image 210 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69de6e94d8d5f6ae8372c4f4.jpg (on 1 page/s) |
| WARN | Image 262 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69de8f5c9ef76eebec551c79.jpg (on 1 page/s) |
| WARN | Image 403 KB (> 200 KB), not WebP | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69de8f5cd8d5f6ae837b9d3f.jpg (on 1 page/s) |
| PASS | PSI mobile /how-to-sell-house-cleveland: LCP 2.04s · CLS 0.000 · INP n/ams · score 96 (lab test, no real-user data yet) |  |

## SOP-4

| | Finding | Evidence |
|---|---|---|
| FAIL | LocalBusiness field mismatch | 5 pages: /sell-home-fast-in-ohio-city: url=/sell-home-fast-in-ohio-city, /sell-home-fast-lakewood: url=/sell-home-fast-lakewood, /sell-home-fast-brook-park: url=/sell-home-fast-brook-park, /sell-home-fast-brooklyn: url=/sell-home-fast-brooklyn, /sell-home-fast-parma: url=/sell-home-fast-parma |
| WARN | 1 JSON-LD block(s) in page body besides business/FAQ: BlogPosting | /how-to-sell-house-cleveland |
| WARN | 2 JSON-LD block(s) in page body besides business/FAQ: HowTo+MonetaryAmount+HowToSupply+HowToStep, Service+City+Offer | 2 pages: /, http://clehomebuyers.com/ |
| WARN | 1 JSON-LD block(s) in page body besides business/FAQ: Article+Organization+WebPage | 4 pages: /how-long-do-homes-take-to-sell-in-cleveland, /best-time-to-sell-a-house-in-cleveland, /cleveland-neighborhoods-growing-fastest, /what-affects-home-value-in-cleveland |
| PASS | Rich result Breadcrumbs: 1 item(s) | 6 pages: /sell-rental-property-cleveland, /sell-house-needs-repairs-cleveland, /service-areas, /educational-resources, /sell-home-fast-in-ohio-city, /how-long-do-homes-take-to-sell-in-cleveland |
| INFO | 19 of 28 pages carry a FAQPage block. |  |

## SOP-5

| | Finding | Evidence |
|---|---|---|
| FAIL | og:url does not match page | http://clehomebuyers.com/ → / |
| WARN | Same og:image on 5 pages (SOP-5: one per money page) | https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69d8185b56abd552c071570c.jpeg |
| WARN | No og:image | 2 pages: /privacy_policy, /terms_conditions |
| INFO | No founder in LocalBusiness yet (waits on Sam sign-off) | site-wide |

## SOP-6

| | Finding | Evidence |
|---|---|---|
| FAIL | H2 "Best Time to Sell a House in Ohio" present |  |
| FAIL | Links to the market trends page from body copy |  |
| FAIL | Trends page links back from body copy |  |
| PASS | Title 57 chars: "Best Time to Sell a House in Cleveland, Ohio (2026 Guide)" |  |
| PASS | Title covers the Ohio intent |  |
| INFO | "best time of year to sell a house in cleveland": pos 7.6, 117 impr, 0 clicks (90d) |  |
| INFO | "best time to sell a house in ohio": pos 69.0, 47 impr, 0 clicks (90d) |  |
| INFO | "best time of year to sell a house in cleveland 2026": pos 7.3, 9 impr, 0 clicks (90d) |  |
| INFO | "best time to sell a house in central ohio": pos 43.9, 7 impr, 0 clicks (90d) |  |
| INFO | "best time of year to sell a house in cleveland in 2026": pos 8.8, 4 impr, 0 clicks (90d) |  |
| INFO | "best time of year to sell a house in cleveland free": pos 9.7, 3 impr, 0 clicks (90d) |  |

## SOP-7

| | Finding | Evidence |
|---|---|---|
| FAIL | 1 contextual links from situation pages (need ≥3) | 4 pages: /sell-home-fast-lakewood, /sell-home-fast-parma, /sell-home-fast-brooklyn, /sell-home-fast-brook-park |
| FAIL | 0 links out to situation pages | 4 pages: /sell-home-fast-lakewood, /sell-home-fast-parma, /sell-home-fast-brooklyn, /sell-home-fast-brook-park |
| WARN | Title leads with suburb: "Sell Your House Fast in Lakewood, Ohio / CLE Home Buyers" (56) | /sell-home-fast-lakewood |
| WARN | 0 on-page FAQ items | 4 pages: /sell-home-fast-lakewood, /sell-home-fast-parma, /sell-home-fast-brooklyn, /sell-home-fast-brook-park |
| WARN | Title leads with suburb: "Sell Your House Fast in Parma, Ohio / CLE Home Buyers" (53) | /sell-home-fast-parma |
| WARN | Title leads with suburb: "Sell Your House Fast in Brooklyn, Ohio / CLE Home Buyers" (56) | /sell-home-fast-brooklyn |
| WARN | Title leads with suburb: "Sell Your House Fast in Brook Park, Ohio / CLE Home Buyers" (58) | /sell-home-fast-brook-park |
| INFO | Baseline 90d: 0 clicks / 7 impr / pos 5.3 | /sell-home-fast-lakewood |
| INFO | Baseline 90d: 0 clicks / 63 impr / pos 16.3 | /sell-home-fast-parma |
| INFO | Baseline 90d: 0 clicks / 56 impr / pos 45.7 | /sell-home-fast-brooklyn |
| INFO | Baseline 90d: 0 clicks / 32 impr / pos 7.4 | /sell-home-fast-brook-park |

## SOP-8

| | Finding | Evidence |
|---|---|---|
| WARN | Page one, zero clicks: 191 impr, pos 7.3 (snippet problem) | /sell-home-fast-in-ohio-city |
| PASS | Title 60 chars: "Sell Your House Fast in Tremont, Cleveland / CLE Home Buyers" | /sell-house-fast-tremont |
| PASS | Meta description 141 chars | /sell-house-fast-tremont |
| PASS | Title 59 chars: "Sell Your Ohio City, Cleveland House Fast / CLE Home Buyers" | /sell-home-fast-in-ohio-city |
| PASS | Meta description 126 chars | /sell-home-fast-in-ohio-city |
| INFO | Last 28d CTR 0.0% (0/25, pos 6.4) · prev 28d 0.0% | /sell-home-fast-in-ohio-city |

## SOP-9

| | Finding | Evidence |
|---|---|---|
| FAIL | Cash vs traditional is #8 most internally linked guide (9 linking pages) |  |
| FAIL | Homepage links to it from body copy (not only the footer) |  |
| INFO | Baseline 90d: 0 clicks / 18 impr / pos 3.1 |  |

## Pages

| Page | Status | Title (len) | Desc len | H1 | Words | Inlinks (body/all pages) | In sitemap |
|---|---|---|---|---|---|---|---|
| / | 200 | Sell Your House Fast in Cleveland, OH / CLE Home Buyers (55) | 144 | 1 | 1424 | 0/0 | no |
| / | 200 | Sell Your House Fast in Cleveland, OH / CLE Home Buyers (55) | 144 | 1 | 1424 | 13/27 | yes |
| /best-time-to-sell-a-house-in-cleveland | 200 | Best Time to Sell a House in Cleveland, Ohio (2026 Guide) (57) | 146 | 1 | 1841 | 3/10 | yes |
| /cash-vs-traditional-sale | 200 | Cash vs Traditional Sale: What's Better in Cleveland? (53) | 149 | 1 | 1075 | 2/9 | yes |
| /cleveland-housing-market-trends-2026 | 200 | Cleveland Housing Market Trends 2026 / CLE Home Buyers (54) | 147 | 1 | 1952 | 4/10 | yes |
| /cleveland-neighborhoods-growing-fastest | 200 | Cleveland's Fastest-Growing Neighborhoods / CLE Home Buyers (59) | 136 | 1 | 1814 | 4/10 | yes |
| /educational-resources | 200 | Cleveland Home Selling Guides & Insights / CLE Home Buyers (58) | 144 | 1 | 1290 | 1/11 | yes |
| /how-long-do-homes-take-to-sell-in-cleveland | 200 | How Long Do Homes Take to Sell in Cleveland? (2026 Guide) (57) | 153 | 1 | 1612 | 4/10 | yes |
| /how-to-sell-house-cleveland | 200 | How to Sell a House in Cleveland, Ohio (2026 Complete Guide) (60) | 154 | 1 | 1168 | 2/9 | yes |
| /privacy_policy | 200 |  (0) | 0 | 0 | 667 | 0/23 | no |
| /sell-home-fast-brook-park | 200 | Sell Your House Fast in Brook Park, Ohio / CLE Home Buyers (58) | 152 | 1 | 1163 | 8/16 | yes |
| /sell-home-fast-brooklyn | 200 | Sell Your House Fast in Brooklyn, Ohio / CLE Home Buyers (56) | 153 | 1 | 985 | 8/16 | yes |
| /sell-home-fast-in-ohio-city | 200 | Sell Your Ohio City, Cleveland House Fast / CLE Home Buyers (59) | 126 | 1 | 1289 | 8/16 | yes |
| /sell-home-fast-lakewood | 200 | Sell Your House Fast in Lakewood, Ohio / CLE Home Buyers (56) | 148 | 1 | 1301 | 8/16 | yes |
| /sell-home-fast-parma | 200 | Sell Your House Fast in Parma, Ohio / CLE Home Buyers (53) | 155 | 1 | 1205 | 8/16 | yes |
| /sell-house-as-is-cleveland | 200 | Sell Your House As-Is in Cleveland, OH / CLE Home Buyers (56) | 153 | 1 | 2292 | 1/1 | yes |
| /sell-house-during-divorce-cleveland | 200 | Sell a House During Divorce in Cleveland / CLE Home Buyers (58) | 138 | 1 | 2418 | 0/0 | yes |
| /sell-house-fast-tremont | 200 | Sell Your House Fast in Tremont, Cleveland / CLE Home Buyers (60) | 141 | 1 | 690 | 8/15 | yes |
| /sell-house-foreclosure-cleveland | 200 | Sell a House in Foreclosure in Cleveland / CLE Home Buyers (58) | 155 | 1 | 1847 | 4/4 | yes |
| /sell-house-needs-repairs-cleveland | 200 | Sell a House Needing Repairs in Cleveland / CLE Home Buyers (59) | 146 | 1 | 1795 | 4/4 | yes |
| /sell-inherited-house-cleveland | 200 | Sell an Inherited House in Cleveland / CLE Home Buyers (54) | 155 | 1 | 2048 | 6/6 | yes |
| /sell-probate-house-cleveland | 200 | Sell a Probate House in Cleveland / CLE Home Buyers (51) | 150 | 1 | 2408 | 0/0 | yes |
| /sell-rental-property-cleveland | 200 | Sell Your Rental Property in Cleveland / CLE Home Buyers (56) | 154 | 1 | 1910 | 3/3 | yes |
| /sell-vacant-house-cleveland | 200 | Sell Your Vacant House in Cleveland / CLE Home Buyers (53) | 144 | 1 | 2330 | 0/0 | yes |
| /service-areas | 200 | Cleveland Neighborhoods We Serve / CLE Home Buyers (50) | 148 | 1 | 823 | 0/11 | yes |
| /terms_conditions | 200 |  (0) | 0 | 0 | 760 | 0/23 | no |
| /what-affects-home-value-in-cleveland | 200 | What Affects Home Value in Cleveland, Ohio? (2026 Guide) (56) | 125 | 1 | 2333 | 3/10 | yes |
| /what-determines-your-home-value-in-cleveland | 200 | What Determines Home Value in Cleveland? (2026 Guide) (53) | 147 | 1 | 1110 | 2/9 | yes |
