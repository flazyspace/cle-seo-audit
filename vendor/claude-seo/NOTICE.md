# claude-seo scripts (vendored)

These 11 Python files come **unchanged** from https://github.com/AgriciDaniel/claude-seo
(commit 468ed5b, 15 Nov 2026), MIT licence — see LICENSE in this folder.

They run on their own here, through `claude-seo-run.mjs` / `.\seo <command>`; nothing is installed into
Claude Code. Used for:

| Command | Script |
|---|---|
| `.\seo drift-save` / `drift-check` | drift_baseline.py, drift_compare.py (+ fetch_page.py, parse_html.py, pagespeed_check.py) |
| `.\seo ai-check` | agentic_check.py |
| `.\seo content-check` | content_quality.py |
| (helpers) | google_auth.py (only its URL check is used), profile_paths.py, url_safety.py, drift_report.py |

To update: copy the same files from a newer claude-seo version over these, then run
`.\seo content-check <project> --urls /` as a quick test.
Not included on purpose: their Google Indexing API script (Google allows it only for job-posting and
livestream pages), the Claude Code skills/agents/hooks, and everything that needs extra paid APIs.
