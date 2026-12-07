/* index-push.mjs — v2.1 · SEO toolkit (any project) · Bing submit + Google sitemap + Google index check
   Settings: keys.env (BING_API_KEY, GSC_OAUTH_CLIENT_FILE …) + projects/<name>.env (SITE, GSC_SITE, BING_SITE).
   Runs on YOUR computer with Node 18+. Never put a key in this file.

   WHAT IT DOES
     1. Reads the live sitemap (SITE/sitemap.xml) → every page.
     2. BING   — shows your daily quota, submits the sitemap, then every page (URL Submission API).
     3. GOOGLE — resubmits the sitemap in Search Console, then INSPECTS every page (read-only):
                 indexed or not, last crawl, Google's canonical. Google has no API that requests
                 indexing for normal pages, so it writes a to-do list AND a ready-to-paste
                 Search Console script with those pages filled in.
     4. Writes to reports/<project>/index-<date>/:
          index-report.csv / .json          every page, every field
          request-indexing-todo.txt         the pages to request, most urgent first
          gsc-request-indexing.js           paste in the Search Console Console (DRY_RUN on)

   RUN (PowerShell, in the toolkit folder)
     node index-push.mjs --project clehomebuyers --check-only   # nothing submitted — report only
     node index-push.mjs --project clehomebuyers                # real run
     or:  .\seo index-check clehomebuyers   /   .\seo index-push clehomebuyers

   OPTIONS
     --check-only   submit nothing (no Bing submit, no sitemap resubmit) — just read + inspect
     --no-bing      skip Bing          --no-google   skip Google
     --urls a,b     only these paths (e.g. --urls /about,/contact)
   Google: --check-only reuses the read-only sign-in (gsc-token.json). The first real run opens a
   Google sign-in ONCE to allow the sitemap resubmit (gsc-token-write.json). Both are shared by all projects.
*/
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!existsSync(path.join(HERE, "lib", "env.mjs")) || !existsSync(path.join(HERE, "lib", "google.mjs"))) {
  console.log("\x1b[31mRun index-push.mjs from the toolkit folder (next to keys.env and the lib folder).\x1b[0m");
  process.exit(1);
}
const { loadEnv, reportDir, list } = await import(pathToFileURL(path.join(HERE, "lib", "env.mjs")).href);
const { googleToken: saToken, googleUserToken } = await import(pathToFileURL(path.join(HERE, "lib", "google.mjs")).href);
// v2.1: a failed connection now says WHY (DNS, VPN, antivirus HTTPS scanning …) and the sitemap is retried 3 times
const { why, retry } = existsSync(path.join(HERE, "lib", "net.mjs")) ? await import(pathToFileURL(path.join(HERE, "lib", "net.mjs")).href) : { why: (e) => e.message, retry: (f) => f() };
const envFile = loadEnv(HERE); // projects/<name>.env + keys.env → process.env (real env vars win)

// ─── SETTINGS ────────────────────────────────────────────────────────────────
if (!process.env.SITE) { console.log("\x1b[31mNo SITE set.\x1b[0m Make projects/<name>.env (copy projects/_template.env) and run with --project <name>."); process.exit(1); }
const SITE = process.env.SITE.replace(/\/+$/, "");
const SITEMAP = process.env.SITEMAP || SITE + "/sitemap.xml";
const GSC_PROPERTY = process.env.GSC_SITE || process.env.GSC_PROPERTY || "sc-domain:" + new URL(SITE).hostname.replace(/^www\./, "");
const BING_SITE = process.env.BING_SITE || process.env.BING_SITE_URL || SITE + "/"; // exactly as listed in Bing Webmaster Tools
// "Google has seen the new version" = last crawl on/after this date. Empty = on/after the page's sitemap date.
const CHANGED_SINCE = process.env.CHANGED_SINCE || "";
const MANUAL_DAILY_LIMIT = 10; // "Request indexing" is a small daily limit in Search Console — keep the to-do short
// pages that changed the most — first in line for "Request indexing" (projects/<name>.env: PRIORITY_PAGES=/a,/b)
const PRIORITY = list(process.env.PRIORITY_PAGES);
// ─────────────────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const CHECK_ONLY = args.includes("--check-only");
const DO_BING = !args.includes("--no-bing");
const DO_GOOGLE = !args.includes("--no-google");
const ONLY = (() => { const i = args.indexOf("--urls"); return i >= 0 && args[i + 1] ? args[i + 1].split(",").map((s) => s.trim()).filter(Boolean) : null; })();

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);
const OUT = reportDir(HERE, `index-${today}`);
const pathOf = (u) => { try { return new URL(u).pathname.replace(/\/+$/, "") || "/"; } catch { return u; } };
const norm = (u) => String(u || "").trim().toLowerCase().replace(/\/+$/, "");
const c = { b: (s) => `\x1b[1m${s}\x1b[0m`, g: (s) => `\x1b[32m${s}\x1b[0m`, y: (s) => `\x1b[33m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m` };
const head = (t) => console.log("\n" + c.b("── " + t + " " + "─".repeat(Math.max(0, 60 - t.length))));
const raw = { site: SITE, at: new Date().toISOString(), checkOnly: CHECK_ONLY, bing: {}, google: { sitemap: {}, inspect: {} } };

async function http(url, opt = {}, label = url) {
  let r;
  try { r = await fetch(url, { ...opt, signal: AbortSignal.timeout(30000) }); }
  catch (e) { const er = new Error(`${label} → ${why(e)}`); er.cause = e; throw er; }
  const text = await r.text();
  let json = null; try { json = text ? JSON.parse(text) : null; } catch {}
  if (!r.ok) {
    const msg = json?.error?.message || json?.Message || json?.message || text.slice(0, 300);
    const e = new Error(`${label} → HTTP ${r.status}: ${msg}`); e.status = r.status; e.body = json || text; throw e;
  }
  return json ?? text;
}

// ═══════════════════════════ 1. SITEMAP ═══════════════════════════
async function readSitemap(url, depth = 0) {
  const xml = await http(url, { headers: { "user-agent": "cle-index-push/1.0" } }, "sitemap");
  const locs = [...String(xml).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
  if (/<sitemapindex/i.test(xml) && depth < 2) { const out = []; for (const l of locs) out.push(...(await readSitemap(l, depth + 1))); return out; }
  const lastmods = {};
  for (const m of String(xml).matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const loc = m[1].match(/<loc>\s*([^<\s]+)/i)?.[1], lm = m[1].match(/<lastmod>\s*([^<\s]+)/i)?.[1];
    if (loc && !lastmods[norm(loc)]) lastmods[norm(loc)] = lm || "";
  }
  return locs.map((u) => ({ url: u, lastmod: lastmods[norm(u)] || "" }));
}

// ═══════════════════════════ 2. BING ═══════════════════════════
const BING = "https://ssl.bing.com/webmaster/api.svc/json/";
const bingCall = (method, body, key) => http(`${BING}${method}?apikey=${encodeURIComponent(key)}${body ? "" : "&siteUrl=" + encodeURIComponent(BING_SITE)}`,
  body ? { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify(body) } : {}, "Bing " + method);

async function doBing(pages) {
  head("BING");
  const key = process.env.BING_API_KEY;
  if (!key) { console.log(c.y("BING_API_KEY is empty in keys.env — Bing skipped.")); raw.bing.skipped = "no key"; return null; }
  const res = { site: BING_SITE, quotaBefore: null, sitemap: null, submitted: 0, quotaAfter: null, error: null };
  try {
    const q = await bingCall("GetUrlSubmissionQuota", null, key);
    res.quotaBefore = { daily: q?.d?.DailyQuota, monthly: q?.d?.MonthlyQuota };
    console.log(`Site in Bing: ${BING_SITE} · quota today: ${c.b(res.quotaBefore.daily)} · this month: ${res.quotaBefore.monthly}`);
  } catch (e) {
    res.error = e.message; console.log(c.r(e.message));
    if (e.status === 400 || e.status === 401 || e.status === 403) console.log(c.y(`Check: the key is right, and the site is listed in Bing Webmaster Tools EXACTLY as ${BING_SITE} (change BING_SITE in projects/<name>.env if it's listed differently, e.g. with www).`));
    raw.bing = res; return res;
  }
  if (CHECK_ONLY) { console.log(c.d("--check-only: nothing submitted to Bing.")); raw.bing = res; return res; }

  try { await bingCall("SubmitFeed", { siteUrl: BING_SITE, feedUrl: SITEMAP }, key); res.sitemap = "submitted"; console.log(c.g("✓ sitemap submitted to Bing")); }
  catch (e) { res.sitemap = "failed: " + e.message; console.log(c.y("Sitemap submit: " + e.message + " (not a problem — the URL batch below is what matters)")); }

  const rank = (u) => { const i = PRIORITY.indexOf(pathOf(u)); return i < 0 ? 99 : i; };
  const urls = pages.map((p) => p.url).sort((a, b) => rank(a) - rank(b)); // most-changed pages first if the quota is short
  const room = Number(res.quotaBefore?.daily);
  const send = Number.isFinite(room) && room < urls.length ? urls.slice(0, room) : urls;
  if (send.length < urls.length) console.log(c.y(`Quota today is ${room} — sending the first ${send.length} of ${urls.length}. Run again tomorrow for the rest.`));
  if (!send.length) { console.log(c.y("No Bing quota left today.")); raw.bing = res; return res; }
  for (let i = 0; i < send.length; i += 500) {
    const chunk = send.slice(i, i + 500);
    try { await bingCall("SubmitUrlBatch", { siteUrl: BING_SITE, urlList: chunk }, key); res.submitted += chunk.length; }
    catch (e) { res.error = e.message; console.log(c.r(e.message)); break; }
  }
  if (res.submitted) console.log(c.g(`✓ ${res.submitted} page(s) submitted to Bing`));
  try { const q = await bingCall("GetUrlSubmissionQuota", null, key); res.quotaAfter = { daily: q?.d?.DailyQuota, monthly: q?.d?.MonthlyQuota }; console.log(c.d(`Quota left today: ${res.quotaAfter.daily}`)); } catch {}
  raw.bing = res; return res;
}

// ═══════════════════════════ 3. GOOGLE ═══════════════════════════
// same sign-in as the audit kit: your own Google account (OAuth desktop client) or a service account
async function googleToken() {
  if (process.env.GOOGLE_ACCESS_TOKEN) return process.env.GOOGLE_ACCESS_TOKEN.trim();
  const write = !CHECK_ONLY; // resubmitting the sitemap needs the full Search Console scope
  const scope = write ? "https://www.googleapis.com/auth/webmasters" : "https://www.googleapis.com/auth/webmasters.readonly";
  if (process.env.GSC_OAUTH_CLIENT_FILE) {
    const tokenFile = path.join(HERE, write ? "gsc-token-write.json" : "gsc-token.json");
    if (write && !existsSync(tokenFile)) console.log(c.y("One-time Google sign-in: this run submits the sitemap, which needs more than the audit's read-only access. A browser tab opens — sign in with the same Google account and allow Search Console."));
    const a = await googleUserToken(path.resolve(HERE, process.env.GSC_OAUTH_CLIENT_FILE), tokenFile, [scope, "openid", "email"]);
    raw.google.account = a.email; return a.token;
  }
  if (process.env.GSC_SERVICE_ACCOUNT_FILE) {
    const a = await saToken(path.resolve(HERE, process.env.GSC_SERVICE_ACCOUNT_FILE), [scope]);
    raw.google.account = a.email; return a.token;
  }
  return null;
}

async function doGoogle(pages) {
  head("GOOGLE");
  let token;
  try { token = await googleToken(); } catch (e) { console.log(c.r(e.message)); raw.google.error = e.message; return null; }
  if (!token) { console.log(c.y("GSC_OAUTH_CLIENT_FILE (or GSC_SERVICE_ACCOUNT_FILE) is empty in keys.env — Google skipped.")); raw.google.skipped = "no credentials"; return null; }
  const auth = { authorization: "Bearer " + token };
  console.log(`Signed in as ${raw.google.account || "token"} · property ${GSC_PROPERTY}`);
  const prop = encodeURIComponent(GSC_PROPERTY), feed = encodeURIComponent(SITEMAP);
  const WM = `https://www.googleapis.com/webmasters/v3/sites/${prop}/sitemaps/${feed}`;

  // sitemap
  if (!CHECK_ONLY) {
    try { await http(WM, { method: "PUT", headers: auth }, "Google sitemap submit"); console.log(c.g("✓ sitemap resubmitted to Google")); raw.google.sitemap.submitted = true; }
    catch (e) {
      console.log(c.r(e.message)); raw.google.sitemap.submitError = e.message;
      if (e.status === 403) console.log(c.y(`Your Google account needs Owner or Full permission on ${GSC_PROPERTY} to submit the sitemap (the report below still works).`));
    }
  } else console.log(c.d("--check-only: sitemap not resubmitted."));
  try {
    const s = await http(WM, { headers: auth }, "Google sitemap status");
    raw.google.sitemap.status = s;
    const n = (s.contents || []).map((x) => `${x.submitted ?? "?"} ${x.type}`).join(", ");
    console.log(`Sitemap in Google: last submitted ${s.lastSubmitted || "—"} · last read by Google ${s.lastDownloaded || "—"} · ${n || "no counts yet"} · errors ${s.errors || 0} · warnings ${s.warnings || 0}${s.isPending ? c.y(" · Google hasn't read it yet (pending)") : ""}`);
  } catch (e) {
    console.log(c.y(e.message)); raw.google.sitemap.statusError = e.message;
    if (e.status === 403) { console.log(c.r(`This Google account has no access to ${GSC_PROPERTY}. Sign in with the account that owns it (delete the gsc-token file to sign in again).`)); return null; }
  }

  // inspect every page (read-only; limit 2,000 a day per property)
  console.log(`Inspecting ${pages.length} page(s) in Google…`);
  const rows = [];
  for (const [i, p] of pages.entries()) {
    process.stdout.write(`\r  ${i + 1}/${pages.length} ${pathOf(p.url).slice(0, 60).padEnd(60)}`);
    let r = null, fail = null;
    for (let attempt = 1; attempt <= 3 && !r; attempt++) {
      try {
        r = await http("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
          method: "POST", headers: { ...auth, "content-type": "application/json" },
          body: JSON.stringify({ inspectionUrl: p.url, siteUrl: GSC_PROPERTY, languageCode: "en-US" }),
        }, "Inspect " + pathOf(p.url));
      } catch (e) {
        fail = e;
        if (e.status === 429 && attempt < 3) { console.log("\n" + c.y("Google rate limit — waiting 60 s…")); await wait(60000); continue; }
        if (!e.status && attempt < 3) { await wait(3000 * attempt); continue; } // v2.1: network drop / timeout → try again
        break;
      }
    }
    if (!r) {
      rows.push({ path: pathOf(p.url), url: p.url, error: fail.message }); raw.google.inspect[p.url] = { error: fail.message };
      if (fail.status === 403) { console.log("\n" + c.r(fail.message) + "\n" + c.y(`This Google account has no access to ${GSC_PROPERTY}.`)); break; }
      continue;
    }
    raw.google.inspect[p.url] = r;
    const ix = r?.inspectionResult?.indexStatusResult || {};
    const gCan = ix.googleCanonical || "", uCan = ix.userCanonical || "";
    const crawl = ix.lastCrawlTime ? ix.lastCrawlTime.slice(0, 10) : "";
    const indexed = ix.verdict === "PASS" || /indexed/i.test(ix.coverageState || "") && !/not indexed/i.test(ix.coverageState || "");
    rows.push({
      path: pathOf(p.url), url: p.url, indexed, verdict: ix.verdict || "", coverage: ix.coverageState || "",
      lastCrawl: crawl, crawledAs: ix.crawledAs || "", fetch: ix.pageFetchState || "", robots: ix.robotsTxtState || "", indexing: ix.indexingState || "",
      googleCanonical: gCan, userCanonical: uCan,
      canonicalOk: !gCan || norm(gCan) === norm(p.url),
      seenNewVersion: !!crawl && crawl >= (CHANGED_SINCE || String(p.lastmod || "").slice(0, 10)),
      inSitemap: (ix.sitemap || []).length > 0, sitemapLastmod: p.lastmod,
      referrers: (ix.referringUrls || []).length,
      link: r?.inspectionResult?.inspectionResultLink || `https://search.google.com/search-console/inspect?resource_id=${prop}&id=${encodeURIComponent(p.url)}`,
    });
    await wait(400);
  }
  process.stdout.write("\r" + " ".repeat(80) + "\r");
  return rows;
}

// ═══════════════════════════ 4. REPORT ═══════════════════════════
function report(rows, pages, bing) {
  const csvCell = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const cols = ["path", "indexed", "verdict", "coverage", "lastCrawl", "seenNewVersion", "googleCanonical", "canonicalOk", "userCanonical", "fetch", "robots", "indexing", "crawledAs", "inSitemap", "sitemapLastmod", "referrers", "url", "link", "error"];
  writeFileSync(path.join(OUT, "index-report.json"), JSON.stringify(raw, null, 2));
  if (!rows) { console.log(c.d(`\nSaved ${path.relative(HERE, OUT)}/index-report.json`)); return; }
  writeFileSync(path.join(OUT, "index-report.csv"), "\uFEFF" + [cols.join(","), ...rows.map((r) => cols.map((k) => csvCell(r[k])).join(","))].join("\n"));

  head("GOOGLE INDEX STATUS");
  console.table(rows.map((r) => ({
    page: r.path.length > 44 ? r.path.slice(0, 43) + "…" : r.path,
    indexed: r.error ? "ERROR" : r.indexed ? "yes" : "NO",
    status: (r.error || r.coverage).slice(0, 38),
    "last crawl": r.lastCrawl || "never",
    "new version seen": r.error ? "" : r.seenNewVersion ? "yes" : "not yet",
    canonical: r.error ? "" : r.canonicalOk ? "ok" : "GOOGLE PICKED OTHER",
  })));

  const ok = rows.filter((r) => !r.error);
  const notIndexed = ok.filter((r) => !r.indexed), wrongCanon = ok.filter((r) => !r.canonicalOk);
  const stale = ok.filter((r) => r.indexed && !r.seenNewVersion), errs = rows.filter((r) => r.error);
  console.log(`\n${c.b("Indexed")}: ${c.g(ok.length - notIndexed.length)}/${ok.length} · ${c.b("not indexed")}: ${notIndexed.length ? c.r(notIndexed.length) : 0} · ${c.b("old version in Google")}: ${stale.length} · ${c.b("canonical problems")}: ${wrongCanon.length ? c.r(wrongCanon.length) : 0}${errs.length ? " · " + c.r(errs.length + " error(s)") : ""}`);
  for (const r of wrongCanon) console.log(c.r(`  ${r.path}: Google chose ${r.googleCanonical} (page says ${r.userCanonical || "—"})`));
  const old = CHANGED_SINCE ? pages.filter((p) => p.lastmod && p.lastmod < CHANGED_SINCE).length : 0;
  if (old) console.log(c.y(`  ${old} sitemap date(s) are older than ${CHANGED_SINCE} — regenerate the sitemap in GHL so Google/Bing see the new dates.`));

  // to-do: not indexed first, then priority pages Google hasn't re-crawled, then other stale pages
  const pri = (r) => { const i = PRIORITY.indexOf(r.path); return i < 0 ? 99 : i; };
  const todo = [
    ...notIndexed.map((r) => ({ ...r, why: "NOT INDEXED — " + (r.coverage || "unknown") })),
    ...wrongCanon.filter((r) => r.indexed).map((r) => ({ ...r, why: "Google picked another canonical: " + r.googleCanonical })),
    ...stale.sort((a, b) => pri(a) - pri(b) || a.lastCrawl.localeCompare(b.lastCrawl)).map((r) => ({ ...r, why: `indexed, but last crawl ${r.lastCrawl} is before the ${CHANGED_SINCE ? CHANGED_SINCE + " changes" : "page's sitemap date " + (r.sitemapLastmod || "")}` })),
  ].filter((r, i, a) => a.findIndex((x) => x.url === r.url) === i);
  const lines = [`REQUEST INDEXING — to-do (${today}) · ${GSC_PROPERTY}`, `Search Console allows only a few manual requests a day — do the top ${MANUAL_DAILY_LIMIT} today, the rest tomorrow.`,
    `For each: open the link → wait for the inspection → "Request indexing" → wait for "Indexing requested".`, ""];
  todo.forEach((r, i) => { if (i === MANUAL_DAILY_LIMIT) lines.push("", "── tomorrow ──", ""); lines.push(`${i + 1}. ${r.path}`, `   why:  ${r.why}`, `   link: ${r.link}`, ""); });
  if (!todo.length) lines.push("Nothing to do — every page is indexed and Google has seen the new versions.");
  writeFileSync(path.join(OUT, "request-indexing-todo.txt"), lines.join("\n"));
  // ready-to-paste Search Console script with this project's to-do filled in (not indexed first)
  let gscNote = "";
  const tpl = path.join(HERE, "browser-scripts", "gsc-request-indexing.js");
  if (todo.length && existsSync(tpl)) {
    let js = readFileSync(tpl, "utf8");
    const paths = todo.map((r) => `    ${JSON.stringify(r.path)}, // ${r.why.replace(/\s+/g, " ").slice(0, 90)}`).join("\n");
    js = js.replace(/const DRY_RUN = (true|false);/, "const DRY_RUN = true;")
      .replace(/const MAX_THIS_RUN = \d+;[^\n]*/, `const MAX_THIS_RUN = ${MANUAL_DAILY_LIMIT}; // Search Console allows about 10 a day`)
      .replace(/const ALREADY_REQUESTED = \[[^\]]*\];[^\n]*/, "const ALREADY_REQUESTED = []; // pages you requested by hand (paths)")
      .replace(/const SITE = "[^"]*";/, `const SITE = ${JSON.stringify(SITE)};`)
      .replace(/const PATHS = \[[\s\S]*?\n  \];/, `const PATHS = [ // from index-push ${today}: ${notIndexed.length} not indexed first, then pages with an old Google copy\n${paths}\n  ];`);
    writeFileSync(path.join(OUT, "gsc-request-indexing.js"), js);
    gscNote = " · gsc-request-indexing.js (DRY_RUN on)";
  }

  head("NEXT");
  console.log(todo.length ? `Request indexing by hand for ${Math.min(todo.length, MANUAL_DAILY_LIMIT)} page(s) today${todo.length > MANUAL_DAILY_LIMIT ? `, ${todo.length - MANUAL_DAILY_LIMIT} tomorrow` : ""} → ${path.relative(HERE, OUT)}${path.sep}request-indexing-todo.txt` : c.g("Google is up to date — nothing to request."));
  if (bing?.submitted) console.log(`Bing: ${bing.submitted} page(s) submitted — check Bing Webmaster Tools → URL Submission in a day or two.`);
  console.log(c.d(`Saved in ${path.relative(HERE, OUT)}: index-report.csv · index-report.json · request-indexing-todo.txt${gscNote}`));
  console.log(c.d("Send me the .csv (or the .json) and I'll read it."));
}

// ═══════════════════════════ RUN ═══════════════════════════
console.log(c.b(`Index push — ${process.env.PROJECT} (${SITE}) — ${today}${CHECK_ONLY ? "  [CHECK ONLY — nothing will be submitted]" : ""}`));
console.log(c.d(`Settings from: ${envFile || "environment variables (no keys.env found)"}`));
if (!DO_BING && !DO_GOOGLE) { console.log("Both --no-bing and --no-google — nothing to do."); process.exit(0); }
let pages;
try { pages = await retry(() => readSitemap(SITEMAP), 3); }
catch (e) {
  console.log(c.r("Couldn't read the sitemap: " + e.message));
  console.log(c.y(`Open ${SITEMAP} in your browser. If it loads there, the site is fine and something on this PC (VPN, antivirus web shield, proxy) is blocking Node — turn it off and run again.`));
  process.exit(1);
}
pages = pages.filter((p, i, a) => a.findIndex((x) => norm(x.url) === norm(p.url)) === i && norm(new URL(p.url).origin) === norm(SITE));
// v1.2: GHL's sitemap lists itself ("//sitemap.xml") — that's not a page, skip anything that isn't one
const junk = pages.filter((p) => /\.(xml|txt|json)$/i.test(new URL(p.url).pathname) || /\/\//.test(new URL(p.url).pathname));
if (junk.length) console.log(c.y(`Skipped ${junk.length} sitemap entr${junk.length > 1 ? "ies" : "y"} that ${junk.length > 1 ? "are" : "is"} not a page: ${junk.map((p) => p.url).join(", ")} — untick it in GHL's sitemap settings.`));
pages = pages.filter((p) => !junk.includes(p));
if (ONLY) pages = pages.filter((p) => ONLY.some((o) => norm(pathOf(p.url)) === norm(o.startsWith("/") ? o : "/" + o)));
console.log(`Sitemap: ${pages.length} page(s)${ONLY ? " (filtered by --urls)" : ""}`);
if (!pages.length) { console.log(c.r("No pages to work on.")); process.exit(1); }
raw.pages = pages;

const bing = DO_BING ? await doBing(pages) : null;
const rows = DO_GOOGLE ? await doGoogle(pages) : null;
report(rows, pages, bing);
