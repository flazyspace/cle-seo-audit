# CLE Home Buyers: project extras (updated Nov 20, 2026)
Run any of these from PowerShell with `.\seo run clehomebuyers <name>` (see the main README), or get a ready copy
for pasting by hand with `.\seo copy clehomebuyers <name>`.

## Status, Nov 20
- **FAQ repair (ghl-faq-fix v6.2)** — fixes the FAQ damage from fix-all v6.1 (Brook Park schema 4 → 2, wrong answers,
  section headings read as questions). Cleveland City Pages dry run: Brook Park 2 → 4 · Brooklyn 4 → 4 (re-worded) ·
  Parma 4 → 5 · Lakewood 4 → 5. Tremont + Ohio City frozen until 2026-12-15.
  Next: Cleveland City Pages real run → Marketing Hub dry run → real run → `.\seo live clehomebuyers`.
- Undo files to keep in `projects\clehomebuyers\backups\`: `fixall-v6-all-2026-11-20.json` (before fix-all v6.1) and
  the ghl-faq-fix backups (`chbFaqFix-v62:backup:<page>`; the runner saves them in `saved.json`).
- Waiting on Sam: keep or restore "Should I sell now or wait…" on Neighborhoods; the second repairs question in the
  extra box on Lakewood and Parma; removing internal notes in HTML comments (old phone number, "facts to verify");
  phone 216-777-4150 vs 216-859-0452 on the as-is page (Dom).

## ghl-scripts\ (GHL website builder)
- `ghl-faq-fix` **v6.2** — FAQ only: FAQ schema = the FAQ the page shows (accordion / `<details>`), read from the real
  markup; an extra-box question is removed only when it repeats the page's own FAQ (place names ignored).
  `.\seo run clehomebuyers ghl-faq-fix` (dry run), then `--real`. Progress key chbFaqFix-v62.
- `ghl-fix-batch` **v6.2** — every page fix in one script: heavy JPGs → WebP, footer logo, Related box (before
  `</main>`, never inside a quote), FAQ exact. The v5/v6 FAQ "sync" that guessed is gone. Progress key chbFixAll-v6
  (pages done earlier are skipped).
- `ghl-record-save-publish` — records the builder's Save / Publish buttons.
- `_done\` — 19 one-time fixes already applied Nov 10–17 (SEO settings, city pages, situation pages, edu hub,
  service areas, images, hero). Kept for reference; not listed by `.\seo scripts`; don't re-run blindly.
- Shared for any site (in the main `browser-scripts\`): `ghl-faq-sync` (same FAQ engine, no CLE settings),
  `ghl-extract-code-blocks` (read-only export of the open page's code blocks).

## browser-scripts\ (live site / Search Console) — all read-only
- `cle-seo-check-full` **v4** — full-site live check (every sitemap page). v4 compares the FAQ schema with the visible
  FAQ question by question, both directions. `.\seo live clehomebuyers`.
- `cle-live-batch-check` — Related box, extra FAQ box, heavy JPGs, old footer logo on every page (report.txt saved).
- `related-position-check` — whether a Related / extra FAQ box sits inside a quote, article or figure.
- `cle-seo-check` — the first checker (Marketing Hub articles).
- `gsc-request-indexing-cle` — the v5 copy used Nov 17–18. For new runs: `.\seo index-check clehomebuyers`, then
  `.\seo run clehomebuyers gsc-request-indexing`.

## image-kit\ and favicon\
- `.\seo prep-images clehomebuyers` makes the WebP files for ghl-fix-batch (needs `sharp`: `.\seo setup` installs it).
- `upload-cle-images.mjs`, `upload-favicon.mjs` read the token from `$env:GHL_PIT = "pit-…"` (a NEW token for that
  job, scope medias.write). Delete it in GHL (Settings → Private Integrations) when the job is done.

## site-blocks\
The HTML blocks that are on the site: homepage sections, inner-pages header, Educational Resources and Service Areas
blocks, reviews, schema JSON.

## Handy Console commands (pasting by hand; the runner saves these automatically)
- `copy(chbBatchBackup)` — backup of the last fix-batch / faq-fix real run.
- `copy(chbSeoReport.text)` — the live checker's report. `copy(cleLiveCheckText)` — the batch live check.
- `chbReqIdx()` — the Search Console request log. `chbRecDone()` — finishes the Save/Publish recorder.
