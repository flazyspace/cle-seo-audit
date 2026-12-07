# SEO toolkit v2.5: one folder for every project

Read-only SEO audit, indexing report and Search Console helpers for any website.
Keys are shared once in **keys.env**; each website has its own small file in **projects/**.
Nothing here ever changes a website. Only `index-push` (without `--check-only`) *submits* to Bing and resubmits the sitemap to Google.

```
seo-toolkit\
  seo.cmd                 quick commands (.\seo …)
  keys.env                YOUR keys, shared by all projects  (copy keys.env.example; never share)
  projects\
    _template.env         copy for a new website  (.\seo new <name>)
    clehomebuyers.env     CLE Home Buyers settings
    clehomebuyers\        CLE-only extras: live checkers, GHL builder scripts (done ones in ghl-scripts\_done), image kit, favicon, page blocks
  seo-audit.mjs           full-site audit        → reports\<project>\audit-<date>\report.md
  index-push.mjs          Bing + Google index    → reports\<project>\index-<date>\
  gsc-wins.mjs            Search Console opportunities → reports\<project>\wins-<date>\wins.txt
  claude-seo-run.mjs      drift / AI-readiness / content checks from claude-seo → reports\<project>\<command>-<date>\
  vendor\claude-seo\      the 11 claude-seo Python scripts it runs (MIT, unchanged — see NOTICE.md)
  console-run.mjs         runs any browser-Console script FROM POWERSHELL (GHL builder, Search Console, live site)
  ghl-map.mjs             records GHL screens (read-only)
  browser-scripts\        shared scripts for EVERY project (live check, GHL FAQ sync, Search Console)
  lib\                    shared code
  reports\                all output, one folder per project (made automatically)
```


## What changed in v2.5 (Nov 20, 2026)

- **ghl-fix-batch v7** (CLE): body links from words already on the page (probate, divorce, vacant, as-is,
  best time to sell, traditional sale…), max 3 per page and 5 per target, never in headings/FAQ/buttons/reviews/
  menus/A2P blocks; width/height on images ON; 19 more JPGs → WebP; a dated comment in every changed block.
  Tremont + Ohio City untouched until 2026-12-15. Progress key chbFixAll-v7.
- **prep-images v2**: 22 JPGs (3 from Nov 17 + 19 still on the site). `.\seo prep-images clehomebuyers`, then
  `--upload` with a new token typed in PowerShell.
- **cle-seo-check-full v5**: shows links from Related boxes on their own line, next to the body-copy count.
- Run order: see CHANGES-v2.5.txt.
- **`.\seo speed <project>`**: PageSpeed for every sitemap page (mobile + desktop), SOP-3 PASS/FAIL per page,
  and a before/after column from the previous run (reports\<project>\speed-<date>\speed.md). Add a free PSI_KEY to
  keys.env so Google doesn't slow it down.
- **`.\seo chrome <name>`**: a separate toolkit Chrome profile per person (chrome-profile-<name>\). Your everyday
  Chrome profile can't be used: Chrome blocks remote control of it.

## What changed in v2.4 (Nov 20, 2026)
- **`.\seo wins <project>`** (new, read-only): 90 days of Search Console searches per page, sorted into
  A quick wins (positions 4–10), B almost there (11–30), C page-one pages nobody clicks, D one search showing two of
  your pages, E sitemap pages with no impressions. For each search it checks whether the words are in the page's
  title, headings, FAQ or text and says what to add where. Pages in `FROZEN_PAGES` are marked "frozen until …".
  Uses the same Google sign-in as `index-check` (gsc-token.json).
- **Four checks from claude-seo** (github.com/AgriciDaniel/claude-seo), run here like every other command —
  **not** installed into Claude Code. One-time: install Python 3.10+ (python.org, tick "Add to PATH"), then
  `.\seo setup-python` (makes a private `.venv-cs\` folder; nothing installed system-wide).
  - `.\seo drift-save <project>` before a GHL script, `.\seo drift-check <project>` after it: lists every page whose
    title, description, canonical, headings, schema or status changed (would have caught the Nov 19 FAQ damage).
  - `.\seo ai-check <project>`: can AI crawlers (ChatGPT, Perplexity, Google AI …) reach and read the site.
  - `.\seo content-check <project>`: every page scored for filler, AI-sounding wording and repetition.
  Their data stays in `data\claude-seo\` in this folder.
- **index-push v2.1**: when the connection fails it now says why (DNS, VPN, antivirus HTTPS scanning, firewall)
  instead of just "fetch failed", and reads the sitemap up to 3 times.
- Not added on purpose: Google Indexing API scripts (claude-seo's `indexing_notify.py`, goenning/google-indexing-script).
  Google allows that API only for job-posting and livestream pages and revokes access for misuse.

## What changed in v2.3 (Nov 20, 2026)
- **Publish fix** in `ghl-faq-fix.js` (v6.2.1), `ghl-fix-batch.js` (v6.2.1) and `browser-scripts/ghl-faq-sync.js` (v1.1):
  once GHL shows "Page published successfully", a Publish button that stays busy no longer stops the run
  (this is what stopped the Nov 20 Lakewood run).
- **Near-repeat note**: an extra-box FAQ question that matches a page question only through singular/plural words
  ("month" / "months") is listed in the notes for a person to check. It is never removed automatically.
- **New** `browser-scripts/ghl-backup-copy.js`: copies the undo backups the GHL scripts keep in the browser, also after a
  reload (when `copy(chbBatchBackup)` says "not defined"). Save the result in `projects\<project>\backups\`.

## Setup: once per computer (Node 18 or newer)
1. Unzip to a fixed place, e.g. `C:\seo-toolkit`, open PowerShell there.
2. `.\seo setup`  (installs cheerio + Playwright's Chrome)
3. Keys:
   - **Coming from the old `cle-seo-audit` folder?** Copy these into this folder:
     `audit.env` → rename to **keys.env** (the SITE lines in it are ignored; the project file decides the site) and
     **delete its `GHL_PIT=` line** (a GHL token is set per job in PowerShell, never kept in a file);
     your Google OAuth client `.json`, `gsc-token.json`, `gsc-token-write.json` (saves signing in again);
     `chrome-profile\` (keeps the toolkit Chrome logged in); `reports\` (old run logs and backups).
     Old audit folders `cle-audit-2026-11-12` / `-18` → move into `reports\clehomebuyers\`.
     Not needed any more: `cle-seo-audit.mjs`, `audit.env.example`, `audit.env.new.example`, and the copies of
     `ghl-fix-batch.js` / `heavy-jpgs-to-webp.mjs` in the main folder (the project folder has the current ones).
   - New computer: `copy keys.env.example keys.env`, then fill it in with Notepad.

## Every day
| Command | What it does | Time |
|---|---|---|
| `.\seo list` | show the projects | |
| `.\seo audit clehomebuyers` | crawl + every static check | 1–2 min |
| `.\seo audit-full clehomebuyers` | + real Chrome clicks, screenshots, external links, PageSpeed, Google, Bing | 15–30 min |
| `.\seo index-check clehomebuyers` | Google index status of every page, Bing quota. **Nothing submitted.** Also writes a ready **gsc-request-indexing.js** | 2–5 min |
| `.\seo index-push clehomebuyers` | submit all pages to Bing + resubmit the sitemap to Google + the same report | 2–5 min |
| `.\seo reports clehomebuyers` | open that project's reports folder | |
| `.\seo prep-images clehomebuyers` | CLE: make the 3 WebP files for ghl-fix-batch (see projects\clehomebuyers\README.md) | 1 min |

Same thing without the shortcut: `node seo-audit.mjs --project clehomebuyers --all --shots`.
Extra options go at the end, e.g. `.\seo audit clehomebuyers --psi` or `.\seo index-check clehomebuyers --urls /about,/contact`.

## A new website (2 minutes)
1. `.\seo new acme`: makes `projects\acme.env` and opens it in Notepad.
2. Fill in `SITE`, `GSC_SITE` (as shown top-left in Search Console), `BING_SITE` (as listed in Bing), and the business
   details (`BRAND`, `NAP_PHONE`, `NAP_EMAIL`, `OLD_PHONES`, `LOGO_FILE` …). Save.
3. Make sure your Google account can see the site in Search Console and the site is in your Bing Webmaster account.
4. `.\seo audit acme`, `.\seo index-check acme`, `.\seo live acme`.

### What works for a new website just by filling in its project file
| | Command | Works for any site? |
|---|---|---|
| Full audit (crawl, titles, schema, links, images, PageSpeed, Google, Bing) | `.\seo audit` / `audit-full` | **Yes** |
| Google index report + Bing submit | `.\seo index-check` / `index-push` | **Yes** |
| Search Console "Request indexing" script, filled in with that site's pages | made by `index-check`, run with `.\seo run <p> gsc-request-indexing` | **Yes** |
| Live-site SEO / AEO check of every sitemap page | `.\seo live <p>` (shared `site-check`) | **Yes** |
| GHL: FAQ schema = the visible FAQ, every page of a website | `.\seo run <p> ghl-faq-sync` | **Yes**, for GoHighLevel sites whose FAQ is an accordion or `<details>` in a Custom Code block |
| GHL: export the code blocks of the open page | `.\seo run <p> ghl-extract-code-blocks` | **Yes** (GoHighLevel) |
| Page fixes (images, related links, headers, city pages…) | CLE's `ghl-scripts` | **No** — written for CLE's pages, addresses and files. A new site gets its own scripts in `projects\<p>\ghl-scripts\` |

**How the shared scripts get the site:** a setting the script leaves empty (`const SITE = "";`, `NAP_PHONE`, `BRAND` …)
is filled in from `projects\<p>.env` when you use `.\seo run` or `.\seo copy`. Only site/business values are filled
in, never keys. A value typed into a script always wins. `.\seo copy <p> <script>` gives you that filled-in copy for
pasting by hand.

## Browser scripts from PowerShell: no F12, no pasting
Every script we used in the Console (GHL builder, Search Console, live site) runs from here.
1. `.\seo chrome`: opens the **toolkit Chrome** (your normal Chrome program, with its own profile in `chrome-profile\`).
   **First time only:** log in to GHL and to Google Search Console in that window. It remembers you.
2. `.\seo scripts clehomebuyers`: lists every script and where it runs (**ghl** = website builder, **gsc** = Search Console, **live** = the website).
3. Run one:
   - `.\seo run clehomebuyers ghl-fix-seo-v2` runs a dry run (DRY_RUN as written in the file).
   - `.\seo run clehomebuyers ghl-fix-seo-v2 --real` runs it for real (DRY_RUN = false for this run only; the file is not changed).
   - `.\seo run clehomebuyers gsc-request-indexing --real` uses the newest filled-in copy from `index-check`.
   - `.\seo live clehomebuyers` runs the live-site checker (`cle-seo-check-full`) in its own hidden browser; no login needed. The report is saved automatically.
   - For **ghl** scripts: first open the right website in the GHL builder (any page) in the toolkit Chrome. The runner finds the builder frame by itself (the "page-builder.leadconnectorhq.com" frame you used to pick in DevTools).
   - Other settings: `--set "MAX_THIS_RUN=5"` (keep the quotes) changes any `const NAME = …;` for that run only.
4. While it runs:
   - The script's **confirm boxes are asked in PowerShell** (`y` = OK, Enter = Cancel).
   - **Ctrl+C** presses the script's Stop button; Ctrl+C again quits.
   - The gold bar still shows progress in Chrome.
5. Everything is saved in `reports\<project>\console\<date time> <script>\`:
   - `console.txt`: everything the script printed.
   - `saved.json`: every backup it kept (`chb…Backup`, its localStorage), which replaces `copy(chbSeo2Backup)` by hand.
   - `report.txt`: the script's report, if it made one.
   - `copied-N.txt`: whatever the script `copy()`-ed.
   - `end.png`: a screenshot at the end.
- The toolkit Chrome's debugging port only listens on this computer. Close that window when you're done.
- Pasting by hand in DevTools still works exactly as before.

## Request indexing in Search Console (the ~10-a-day limit)
1. `.\seo index-check <project>` → open `reports\<project>\index-<date>\gsc-request-indexing.js`
   (site and pages are filled in: not indexed first, then pages Google has an old copy of; `DRY_RUN` is on).
2. `.\seo run <project> gsc-request-indexing` (dry run), then add `--real`. Or by hand: Chrome → Search Console → **that project's property** → F12 → Console (frame **top**) → paste → Enter.
3. If the dry run looks right, set `DRY_RUN = false` at the top and run again. Keep the tab visible
   (its own window beside your work is fine). It stops by itself at Google's daily limit; run it again the next day:
   it skips what's done. `chbReqIdx()` in the Console shows the done-list.
- `browser-scripts\gsc-watch.js`: recorder for when Search Console changes its layout: paste it, click by hand, send the output.

## Keep out of zips and Git
`keys.env`, `gsc-token*.json`, the Google client file, `chrome-profile\`, `reports\`, `node_modules\`,
`.venv-cs\` and `data\` — they hold keys, logins or your own data. `.\seo setup` and `.\seo setup-python` rebuild the rest.

## Safety
- Keys and logins stay in this folder: `keys.env`, the Google `.json` files, `gsc-token*.json`, `ghl-profile\`. Never paste them into a chat or email.
- `.gitignore` already keeps them (and `reports\`) out of Git.
- Audit, index-check, `site-check` and the other live checkers only **read**.
- GHL scripts that change pages always start as a dry run (`DRY_RUN = true`); `--real` is needed to save + publish, and they keep a backup first.
- CLE's one-time GHL fixes that are already applied live in `projects\clehomebuyers\ghl-scripts\_done\`. `.\seo scripts` doesn't list them; don't re-run them blindly.
- Never keep a GHL Private Integration token in `keys.env`: set it for one job with `$env:GHL_PIT = "pit-…"` in PowerShell, then delete it in GHL.
