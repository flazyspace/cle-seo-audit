/* gsc-positions.mjs — v1.0 (Nov 30, 2026) · SEO toolkit (any project) · keyword position tracker
   Positions come straight from GOOGLE (Search Console API) — no rank-tracker tool, no scraping, free.
   For each keyword in your list it shows Google's average position for clehomebuyers.com, the page that
   ranks, impressions, clicks, mobile vs desktop, and the change since the period before.
   Read-only: changes nothing in Search Console or on the website.

   WHAT "POSITION" MEANS HERE
     Google's own number: the average spot of your best result each time the search was shown
     (1 = top). It is an average over the period, for real searches by real people — so it is
     steadier and more honest than a one-off check from one computer in one city.
     A keyword with no row = Google did not show the site for it in the period (not in roughly the
     top 100, or nobody searched it). Data is 2–3 days behind.

   KEYWORDS  projects/<project>-keywords.txt — one search per line (# = comment).
             Made for you with a starter list on the first run; edit it any time.

   WRITES  reports/<project>/positions-<date>/positions.md (read this) · positions.csv
           reports/<project>/positions-history.csv  (one line per keyword per run → trend over time)

   RUN (PowerShell, in the toolkit folder)
     node gsc-positions.mjs --project clehomebuyers                 last 7 days vs the 7 before, US searches
     node gsc-positions.mjs --project clehomebuyers --days 28       last 28 days vs the 28 before
     node gsc-positions.mjs --project clehomebuyers --country all   every country
   Uses the same Google sign-in as gsc-stats (gsc-token.json). Days in STATS_EXCLUDE_DAYS are left out.
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const imp = (f) => import(pathToFileURL(path.join(HERE, 'lib', f)).href);
const { loadEnv, reportDir, list } = await imp('env.mjs');
const { googleToken: saToken, googleUserToken, gscClient } = await imp('google.mjs');
const envFile = loadEnv(HERE);

const c = { b: (s) => `\x1b[1m${s}\x1b[0m`, g: (s) => `\x1b[32m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, y: (s) => `\x1b[33m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m` };
if (!process.env.SITE) { console.log(c.r('No SITE set.') + ' Run with --project <name>.'); process.exit(1); }
const SITE = process.env.SITE.replace(/\/+$/, '');
const GSC = process.env.GSC_SITE || process.env.GSC_PROPERTY || 'sc-domain:' + new URL(SITE).hostname.replace(/^www\./, '');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const DAYS = Math.max(1, Number(opt('--days', process.env.POSITIONS_DAYS || 7)) || 7);
const COUNTRY = String(opt('--country', process.env.POSITIONS_COUNTRY || 'usa')).toLowerCase();
const EXCLUDE = new Set(list(opt('--exclude', process.env.STATS_EXCLUDE_DAYS || '')));
const KW_FILE = path.resolve(HERE, opt('--keywords', path.join('projects', `${process.env.PROJECT}-keywords.txt`)));

const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const today = day(0);
const END = day(1);
const CUR = [day(DAYS), END];
const PREV = [day(DAYS * 2), day(DAYS + 1)];
const inR = (d, [a, b]) => d >= a && d <= b;
const pathOf = (u) => { try { return new URL(u).pathname.replace(/\/+$/, '') || '/'; } catch { return u; } };
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// ---------- keyword list (starter list on first run) ----------
const STARTER = `# Keywords to track — one search per line. Lines starting with # are ignored.
# Positions come from Google Search Console (real searches, average position).
sell my house fast cleveland
we buy houses cleveland
cash home buyers cleveland
sell house for cash cleveland
sell house as is cleveland
sell house needs repairs cleveland
sell inherited house cleveland
sell probate house cleveland
sell house foreclosure cleveland
sell house during divorce cleveland
sell rental property cleveland
sell vacant house cleveland
sell my house fast parma
sell my house fast lakewood ohio
sell my house fast brook park
sell my house fast brooklyn ohio
sell my house fast tremont
sell my house fast ohio city
best time to sell a house in cleveland
how long do homes take to sell in cleveland
cleveland housing market 2026
cle home buyers
`;
if (!fs.existsSync(KW_FILE)) {
  fs.mkdirSync(path.dirname(KW_FILE), { recursive: true });
  fs.writeFileSync(KW_FILE, STARTER);
  console.log(c.y(`Made a starter keyword list: ${path.relative(HERE, KW_FILE)} — edit it any time.`));
}
const KEYWORDS = [...new Set(fs.readFileSync(KW_FILE, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map(norm))];

console.log(c.b(`Keyword positions from Google — ${process.env.PROJECT} (${SITE}) — ${today}`) + c.d('  [read-only · Search Console]'));
console.log(c.d(`Settings: ${envFile || 'environment'} · ${GSC} · last ${DAYS} days ${CUR[0]} → ${CUR[1]} vs ${PREV[0]} → ${PREV[1]} · country ${COUNTRY} · ${KEYWORDS.length} keywords${EXCLUDE.size ? ' · excluded days ' + [...EXCLUDE].join(', ') : ''}`));

async function token() {
  if (process.env.GOOGLE_ACCESS_TOKEN) return { token: process.env.GOOGLE_ACCESS_TOKEN.trim(), email: 'token' };
  const scope = ['https://www.googleapis.com/auth/webmasters.readonly'];
  if (process.env.GSC_OAUTH_CLIENT_FILE) return googleUserToken(path.resolve(HERE, process.env.GSC_OAUTH_CLIENT_FILE), path.join(HERE, 'gsc-token.json'), [...scope, 'openid', 'email']);
  if (process.env.GSC_SERVICE_ACCOUNT_FILE) return saToken(path.resolve(HERE, process.env.GSC_SERVICE_ACCOUNT_FILE), scope);
  throw new Error('GSC_OAUTH_CLIENT_FILE (or GSC_SERVICE_ACCOUNT_FILE) is empty in keys.env');
}
let auth;
try { auth = await token(); } catch (e) { console.log(c.r('Google sign-in failed: ') + e.message); process.exit(1); }
if (auth.email && auth.email !== 'token') console.log(c.d(`Signed in as ${auth.email}`));
const gsc = gscClient(auth.token, GSC);

// ---------- one query covering both periods ----------
process.stdout.write(c.d('  reading searches (query × page × device × country × day)… '));
let rows;
try { rows = await gsc.searchAnalytics(PREV[0], CUR[1], ['date', 'query', 'page', 'device', 'country']); }
catch (e) { console.log(c.r('\nSearch Console error: ') + e.message); process.exit(1); }
rows = rows.filter((r) => !EXCLUDE.has(r.date) && (COUNTRY === 'all' || r.country === COUNTRY));
console.log(c.d(`${rows.length} rows`));

// weighted average position: sum(pos × impressions) / sum(impressions)
function agg(rs) {
  let imp = 0, clk = 0, w = 0;
  for (const r of rs) { imp += r.impressions; clk += r.clicks; w += r.position * r.impressions; }
  return imp ? { imp, clk, pos: w / imp } : null;
}
const byQuery = new Map();
for (const r of rows) { const q = norm(r.query); if (!byQuery.has(q)) byQuery.set(q, []); byQuery.get(q).push(r); }

// for a keyword: the exact search if Google has it, otherwise the closest variant (same words, any order, extra words allowed)
function rowsFor(kw) {
  if (byQuery.has(kw)) return { match: kw, how: 'exact', rs: byQuery.get(kw) };
  const words = kw.split(' ');
  let best = null;
  for (const [q, rs] of byQuery) {
    const qw = new Set(q.split(' '));
    if (!words.every((w) => qw.has(w))) continue;
    const imp = rs.reduce((s, r) => s + r.impressions, 0);
    if (!best || imp > best.imp) best = { match: q, how: 'variant', rs, imp };
  }
  return best || { match: '', how: 'none', rs: [] };
}

const fmt = (p) => (p == null ? '—' : p.toFixed(1));
const results = KEYWORDS.map((kw) => {
  const { match, how, rs } = rowsFor(kw);
  const cur = rs.filter((r) => inR(r.date, CUR)), prev = rs.filter((r) => inR(r.date, PREV));
  const a = agg(cur), b = agg(prev);
  const pages = {};
  for (const r of cur) { const p = pathOf(r.page); pages[p] = (pages[p] || 0) + r.impressions; }
  const topPages = Object.entries(pages).sort((x, y) => y[1] - x[1]);
  const mob = agg(cur.filter((r) => r.device === 'MOBILE')), desk = agg(cur.filter((r) => r.device === 'DESKTOP'));
  const change = a && b ? b.pos - a.pos : null; // positive = moved up (better)
  return {
    keyword: kw, match: how === 'variant' ? match : how === 'exact' ? '' : '', how,
    position: a?.pos ?? null, prevPosition: b?.pos ?? null, change,
    impressions: a?.imp || 0, clicks: a?.clk || 0,
    topPage: topPages[0]?.[0] || '', pagesCount: topPages.length,
    mobile: mob?.pos ?? null, desktop: desk?.pos ?? null,
  };
});

// ---------- console table ----------
const arrow = (ch) => (ch == null ? '' : ch >= 0.5 ? c.g(`▲${ch.toFixed(1)}`) : ch <= -0.5 ? c.r(`▼${(-ch).toFixed(1)}`) : c.d('='));
console.log('');
console.log(c.b('  pos   (prev)   change   impr  clicks  keyword  →  ranking page'));
for (const r of [...results].sort((x, y) => (x.position ?? 999) - (y.position ?? 999))) {
  if (r.position == null) { console.log(c.d(`    —                               ${r.keyword}  (not shown by Google in the last ${DAYS} days)`)); continue; }
  const p = r.position.toFixed(1).padStart(5);
  const pp = `(${fmt(r.prevPosition)})`.padEnd(8);
  const col = r.position <= 3 ? c.g : r.position <= 10 ? (s) => s : r.position <= 20 ? c.y : c.d;
  console.log(`${col(p)}   ${pp} ${arrow(r.change).padEnd(15)} ${String(r.impressions).padStart(5)}  ${String(r.clicks).padStart(5)}   ${r.keyword}${r.how === 'variant' ? c.d(` [as "${r.match}"]`) : ''}  →  ${r.topPage}${r.pagesCount > 1 ? c.y(` (+${r.pagesCount - 1} other page)`) : ''}`);
}

// searches the site shows for that are NOT in the list (ideas for the list)
const tracked = new Set(results.map((r) => r.match || r.keyword));
const extra = [...byQuery.entries()].map(([q, rs]) => ({ q, a: agg(rs.filter((r) => inR(r.date, CUR))) }))
  .filter((x) => x.a && !tracked.has(x.q) && !KEYWORDS.includes(x.q)).sort((x, y) => y.a.imp - x.a.imp).slice(0, 15);

// ---------- files ----------
const dir = reportDir(HERE, `positions-${today}`);
const csvEsc = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const cols = ['keyword', 'how', 'match', 'position', 'prevPosition', 'change', 'impressions', 'clicks', 'mobile', 'desktop', 'topPage', 'pagesCount'];
fs.writeFileSync(path.join(dir, 'positions.csv'), [cols.join(','), ...results.map((r) => cols.map((k) => csvEsc(typeof r[k] === 'number' && !Number.isInteger(r[k]) ? r[k].toFixed(1) : r[k] ?? '')).join(','))].join('\n'));

const histFile = path.join(reportDir(HERE), 'positions-history.csv');
if (!fs.existsSync(histFile)) fs.writeFileSync(histFile, 'runDate,periodStart,periodEnd,country,keyword,position,impressions,clicks,topPage\n');
fs.appendFileSync(histFile, results.map((r) => [today, CUR[0], CUR[1], COUNTRY, r.keyword, r.position == null ? '' : r.position.toFixed(1), r.impressions, r.clicks, r.topPage].map(csvEsc).join(',')).join('\n') + '\n');

const md = [];
md.push(`# Keyword positions from Google — ${process.env.PROJECT} — ${today}`, '');
md.push(`Source: Google Search Console (${GSC}), real searches. Period **${CUR[0]} → ${CUR[1]}** (last ${DAYS} days) vs **${PREV[0]} → ${PREV[1]}**. Country: ${COUNTRY}.`);
md.push(`Position = Google's average position of the site's best result (1 = top). "—" = not shown by Google in the period. Change: ▲ = moved up.`, '');
md.push('| Keyword | Position | Before | Change | Impressions | Clicks | Mobile | Desktop | Ranking page |', '|---|---|---|---|---|---|---|---|---|');
for (const r of [...results].sort((x, y) => (x.position ?? 999) - (y.position ?? 999))) {
  const ch = r.change == null ? '' : r.change >= 0.5 ? `▲ ${r.change.toFixed(1)}` : r.change <= -0.5 ? `▼ ${(-r.change).toFixed(1)}` : '=';
  md.push(`| ${r.keyword}${r.how === 'variant' ? ` *(as "${r.match}")*` : ''} | ${fmt(r.position)} | ${fmt(r.prevPosition)} | ${ch} | ${r.impressions} | ${r.clicks} | ${fmt(r.mobile)} | ${fmt(r.desktop)} | ${r.topPage}${r.pagesCount > 1 ? ` (+${r.pagesCount - 1})` : ''} |`);
}
md.push('', `## Other searches the site showed for (not in the list)`, '', '| Search | Position | Impressions | Clicks |', '|---|---|---|---|');
for (const x of extra) md.push(`| ${x.q} | ${x.a.pos.toFixed(1)} | ${x.a.imp} | ${x.a.clk} |`);
md.push('', `Notes: "(+N)" after a page = Google showed more than one of your pages for that search (they compete). A keyword "as …" = the exact words had no data, so the closest search Google did show was used.`);
fs.writeFileSync(path.join(dir, 'positions.md'), md.join('\n'));

const shown = results.filter((r) => r.position != null);
console.log('');
console.log(`${c.b(`${shown.length}/${results.length}`)} keywords shown by Google · top 3: ${shown.filter((r) => r.position <= 3).length} · page 1: ${shown.filter((r) => r.position <= 10).length} · page 2: ${shown.filter((r) => r.position > 10 && r.position <= 20).length}`);
if (extra.length) console.log(c.d(`Also showing for: ${extra.slice(0, 5).map((x) => `"${x.q}" (${x.a.pos.toFixed(1)})`).join(', ')}${extra.length > 5 ? ' …' : ''}`));
console.log(c.g(`Saved in ${path.relative(HERE, dir)}: positions.md (read this) · positions.csv`) + c.d(` · history: ${path.relative(HERE, histFile)}`));
