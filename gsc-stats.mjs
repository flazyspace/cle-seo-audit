/* gsc-stats.mjs — v1.0 (Nov 24, 2026) · SEO toolkit (any project) · Search Console snapshot of the whole site
   Read-only: it changes nothing in Search Console or on the website. Free (Search Console API).
   Uses the same Google sign-in as index-check / wins (keys.env: GSC_OAUTH_CLIENT_FILE → gsc-token.json).

   WHAT IT WRITES  reports/<project>/stats-<date>/
     stats.md        read this: site totals, trend (last 28 days vs the 28 before), every page, devices,
                     countries, top searches, searches close to page one
     pages.csv       every page: clicks, impressions, CTR, position — last 28 days, previous 28, last 90
     queries.csv     every search: same columns
     page-queries.csv  every search per page (last 90 days)
     daily.csv       clicks, impressions, CTR, position per day (last 90 days)
     devices.csv · countries.csv
   Days listed in STATS_EXCLUDE_DAYS (projects/<name>.env, or --exclude 2026-11-06,2026-11-11) are left out
   of every total — use it for rank-tracker scan days that inflate impressions.

   RUN (PowerShell, in the toolkit folder)
     node gsc-stats.mjs --project clehomebuyers
     node gsc-stats.mjs --project clehomebuyers --exclude 2026-11-06,2026-11-11
*/
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const imp = (f) => import(pathToFileURL(path.join(HERE, 'lib', f)).href);
const { loadEnv, reportDir, list } = await imp('env.mjs');
const { googleToken: saToken, googleUserToken, gscClient } = await imp('google.mjs');
const envFile = loadEnv(HERE);

const c = { b: (s) => `\x1b[1m${s}\x1b[0m`, g: (s) => `\x1b[32m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m` };
if (!process.env.SITE) { console.log(c.r('No SITE set.') + ' Run with --project <name>.'); process.exit(1); }
const SITE = process.env.SITE.replace(/\/+$/, '');
const GSC = process.env.GSC_SITE || process.env.GSC_PROPERTY || 'sc-domain:' + new URL(SITE).hostname.replace(/^www\./, '');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const EXCLUDE = new Set(list(opt('--exclude', process.env.STATS_EXCLUDE_DAYS || '')));
const FROZEN = Object.fromEntries(list(process.env.FROZEN_PAGES).map((x) => { const [p, d] = x.split(/:(?=\d{4}-)/); return [p.replace(/\/+$/, '') || '/', d || '']; }));

const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const today = day(0);
const END = day(1);                       // Search Console has (partial) data up to yesterday
const L28 = [day(28), END];               // last 28 days
const P28 = [day(56), day(29)];           // the 28 days before
const D90 = [day(90), END];               // last 90 days
const inR = (d, [a, b]) => d >= a && d <= b;
const pathOf = (u) => { try { return new URL(u).pathname.replace(/\/+$/, '') || '/'; } catch { return u; } };

console.log(c.b(`Search Console snapshot — ${process.env.PROJECT} (${SITE}) — ${today}`) + c.d('  [read-only]'));
console.log(c.d(`Settings from: ${envFile || 'environment'} · property ${GSC} · ${D90[0]} → ${END}${EXCLUDE.size ? ' · excluded days: ' + [...EXCLUDE].join(', ') : ''}`));

async function token() {
  if (process.env.GOOGLE_ACCESS_TOKEN) return { token: process.env.GOOGLE_ACCESS_TOKEN.trim(), email: 'token' };
  const scope = ['https://www.googleapis.com/auth/webmasters.readonly'];
  if (process.env.GSC_OAUTH_CLIENT_FILE) return googleUserToken(path.resolve(HERE, process.env.GSC_OAUTH_CLIENT_FILE), path.join(HERE, 'gsc-token.json'), [...scope, 'openid', 'email']);
  if (process.env.GSC_SERVICE_ACCOUNT_FILE) return saToken(path.resolve(HERE, process.env.GSC_SERVICE_ACCOUNT_FILE), scope);
  throw new Error('GSC_OAUTH_CLIENT_FILE (or GSC_SERVICE_ACCOUNT_FILE) is empty in keys.env');
}

let auth;
try { auth = await token(); } catch (e) { console.log(c.r('Google sign-in failed: ') + e.message); process.exit(1); }
console.log(c.d(`Signed in as ${auth.email}`));
const gsc = gscClient(auth.token, GSC);

const pull = async (dims, label) => {
  process.stdout.write(c.d(`  reading ${label}… `));
  const rows = (await gsc.searchAnalytics(D90[0], END, ['date', ...dims])).filter((r) => !EXCLUDE.has(r.date));
  console.log(c.d(`${rows.length} rows`));
  return rows;
};
let byPage, byQuery, byPageQuery, byDate, byDevice, byCountry;
try {
  byDate = await pull([], 'daily totals');
  byPage = await pull(['page'], 'pages');
  byQuery = await pull(['query'], 'searches');
  byPageQuery = await pull(['page', 'query'], 'searches per page');
  byDevice = await pull(['device'], 'devices');
  byCountry = await pull(['country'], 'countries');
} catch (e) { console.log(c.r('\nSearch Console API error: ') + e.message); process.exit(1); }

// ── sum rows (position weighted by impressions) ──
function sum(rows) {
  let clicks = 0, impressions = 0, posW = 0;
  for (const r of rows) { clicks += r.clicks; impressions += r.impressions; posW += r.position * r.impressions; }
  return { clicks, impressions, ctr: impressions ? clicks / impressions : 0, position: impressions ? posW / impressions : null };
}
function group(rows, keyFn) {
  const m = new Map();
  for (const r of rows) { const k = keyFn(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
  return [...m].map(([key, rs]) => ({
    key,
    l28: sum(rs.filter((r) => inR(r.date, L28))),
    p28: sum(rs.filter((r) => inR(r.date, P28))),
    d90: sum(rs),
  }));
}
const pct = (x) => (x * 100).toFixed(1) + '%';
const pos = (x) => (x == null ? '—' : x.toFixed(1));
const delta = (a, b) => (b ? `${a - b >= 0 ? '+' : ''}${Math.round(((a - b) / b) * 100)}%` : a ? 'new' : '—');
const posDelta = (a, b) => (a == null || b == null ? '—' : Math.abs(b - a) < 0.05 ? '=' : `${b - a > 0 ? '▲' : '▼'} ${Math.abs(b - a).toFixed(1)}`); // ▲ = better (lower number)
const csvEsc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const toCsv = (rows, cols) => [cols.map((x) => x[0]).join(','), ...rows.map((r) => cols.map((x) => csvEsc(x[1](r))).join(','))].join('\n');
const metricCols = (pre) => [
  [`${pre}_clicks`, (r) => r[pre].clicks], [`${pre}_impressions`, (r) => r[pre].impressions],
  [`${pre}_ctr`, (r) => (r[pre].ctr * 100).toFixed(2)], [`${pre}_position`, (r) => (r[pre].position == null ? '' : r[pre].position.toFixed(2))]];

const site = { l28: sum(byDate.filter((r) => inR(r.date, L28))), p28: sum(byDate.filter((r) => inR(r.date, P28))), d90: sum(byDate) };
const pages = group(byPage, (r) => pathOf(r.page)).sort((a, b) => b.d90.impressions - a.d90.impressions);
const queries = group(byQuery, (r) => r.query).sort((a, b) => b.d90.impressions - a.d90.impressions);
const devices = group(byDevice, (r) => r.device).sort((a, b) => b.d90.impressions - a.d90.impressions);
const countries = group(byCountry, (r) => r.country).sort((a, b) => b.d90.impressions - a.d90.impressions);
const pageQueries = group(byPageQuery, (r) => pathOf(r.page) + '\t' + r.query)
  .map((x) => ({ ...x, page: x.key.split('\t')[0], query: x.key.split('\t')[1] }))
  .sort((a, b) => a.page.localeCompare(b.page) || b.d90.impressions - a.d90.impressions);

// weekly totals (Mon–Sun), excluded days already removed
const weeks = new Map();
for (const r of byDate) {
  const d = new Date(r.date + 'T00:00:00Z'); const mon = new Date(d - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
  if (!weeks.has(mon)) weeks.set(mon, []); weeks.get(mon).push(r);
}
const weekly = [...weeks].sort().map(([w, rs]) => ({ week: w, days: rs.length, ...sum(rs) }));

// ── files ──
const dir = reportDir(HERE, `stats-${today}`);
writeFileSync(path.join(dir, 'pages.csv'), toCsv(pages, [['page', (r) => r.key], ...metricCols('l28'), ...metricCols('p28'), ...metricCols('d90'), ['frozen_until', (r) => FROZEN[r.key] || '']]));
writeFileSync(path.join(dir, 'queries.csv'), toCsv(queries, [['query', (r) => r.key], ...metricCols('l28'), ...metricCols('p28'), ...metricCols('d90')]));
writeFileSync(path.join(dir, 'page-queries.csv'), toCsv(pageQueries, [['page', (r) => r.page], ['query', (r) => r.query], ...metricCols('d90'), ...metricCols('l28')]));
writeFileSync(path.join(dir, 'daily.csv'), toCsv(byDate.sort((a, b) => a.date.localeCompare(b.date)), [['date', (r) => r.date], ['clicks', (r) => r.clicks], ['impressions', (r) => r.impressions], ['ctr', (r) => (r.ctr * 100).toFixed(2)], ['position', (r) => r.position.toFixed(2)]]));
writeFileSync(path.join(dir, 'devices.csv'), toCsv(devices, [['device', (r) => r.key], ...metricCols('l28'), ...metricCols('d90')]));
writeFileSync(path.join(dir, 'countries.csv'), toCsv(countries, [['country', (r) => r.key], ...metricCols('l28'), ...metricCols('d90')]));

// ── stats.md ──
const L = [];
L.push(`# Search Console snapshot — ${SITE} — ${today}`, '');
L.push(`Last 28 days = ${L28[0]} → ${L28[1]} · previous 28 = ${P28[0]} → ${P28[1]} · 90 days = ${D90[0]} → ${D90[1]}`);
L.push(`Position: lower is better (1 = top). ▲ = moved up. Recent 2–3 days are still being filled in by Google.${EXCLUDE.size ? ` Excluded days: ${[...EXCLUDE].join(', ')}.` : ''}`, '');
L.push('## Whole site', '', '| | Clicks | Impressions | CTR | Avg position |', '|---|---|---|---|---|');
L.push(`| Last 28 days | ${site.l28.clicks} | ${site.l28.impressions} | ${pct(site.l28.ctr)} | ${pos(site.l28.position)} |`);
L.push(`| Previous 28 days | ${site.p28.clicks} | ${site.p28.impressions} | ${pct(site.p28.ctr)} | ${pos(site.p28.position)} |`);
L.push(`| Change | ${delta(site.l28.clicks, site.p28.clicks)} | ${delta(site.l28.impressions, site.p28.impressions)} | | ${posDelta(site.l28.position, site.p28.position)} |`);
L.push(`| Last 90 days | ${site.d90.clicks} | ${site.d90.impressions} | ${pct(site.d90.ctr)} | ${pos(site.d90.position)} |`, '');
L.push('## By week', '', '| Week of | Days | Clicks | Impressions | CTR | Avg position |', '|---|---|---|---|---|---|');
for (const w of weekly) L.push(`| ${w.week} | ${w.days} | ${w.clicks} | ${w.impressions} | ${pct(w.ctr)} | ${pos(w.position)} |`);
L.push('', '## Every page (sorted by 90-day impressions)', '', '| Page | Clicks 28d | Impr 28d | Impr change | CTR 28d | Position 28d | Position change | Clicks 90d | Impr 90d | Note |', '|---|---|---|---|---|---|---|---|---|---|');
for (const p of pages) L.push(`| ${p.key} | ${p.l28.clicks} | ${p.l28.impressions} | ${delta(p.l28.impressions, p.p28.impressions)} | ${pct(p.l28.ctr)} | ${pos(p.l28.position)} | ${posDelta(p.l28.position, p.p28.position)} | ${p.d90.clicks} | ${p.d90.impressions} | ${FROZEN[p.key] ? 'test until ' + FROZEN[p.key] : ''} |`);
L.push('', '## Devices (last 28 days)', '', '| Device | Clicks | Impressions | CTR | Position |', '|---|---|---|---|---|');
for (const x of devices) L.push(`| ${x.key} | ${x.l28.clicks} | ${x.l28.impressions} | ${pct(x.l28.ctr)} | ${pos(x.l28.position)} |`);
L.push('', '## Countries (last 28 days, top 8)', '', '| Country | Clicks | Impressions | CTR | Position |', '|---|---|---|---|---|');
for (const x of countries.slice(0, 8)) L.push(`| ${x.key} | ${x.l28.clicks} | ${x.l28.impressions} | ${pct(x.l28.ctr)} | ${pos(x.l28.position)} |`);
L.push('', '## Top 30 searches (90 days, by impressions)', '', '| Search | Clicks | Impressions | CTR | Position |', '|---|---|---|---|---|');
for (const q of queries.slice(0, 30)) L.push(`| ${q.key} | ${q.d90.clicks} | ${q.d90.impressions} | ${pct(q.d90.ctr)} | ${pos(q.d90.position)} |`);
const close = pageQueries.filter((x) => x.d90.position >= 8 && x.d90.position <= 20 && x.d90.impressions >= 5).sort((a, b) => b.d90.impressions - a.d90.impressions).slice(0, 30);
L.push('', '## Close to page one (position 8–20, 5+ impressions, 90 days)', '', '| Page | Search | Impressions | Position |', '|---|---|---|---|');
for (const x of close) L.push(`| ${x.page} | ${x.query} | ${x.d90.impressions} | ${pos(x.d90.position)} |`);
const noClick = pages.filter((p) => p.d90.position != null && p.d90.position <= 10 && p.d90.impressions >= 50 && p.d90.clicks === 0);
L.push('', '## On page one but no clicks (90 days, 50+ impressions)', '');
L.push(noClick.length ? noClick.map((p) => `- ${p.key}: ${p.d90.impressions} impressions at position ${pos(p.d90.position)}${FROZEN[p.key] ? ' (test until ' + FROZEN[p.key] + ')' : ''}`).join('\n') : '- none');
writeFileSync(path.join(dir, 'stats.md'), L.join('\n') + '\n');

console.log('');
console.log(c.b('Whole site, last 28 days: ') + `${site.l28.clicks} clicks · ${site.l28.impressions} impressions · CTR ${pct(site.l28.ctr)} · position ${pos(site.l28.position)}`);
console.log(c.d(`  previous 28 days: ${site.p28.clicks} clicks · ${site.p28.impressions} impressions · change ${delta(site.l28.impressions, site.p28.impressions)} impressions`));
console.log(c.g(`Saved in ${path.relative(HERE, dir)}: stats.md (read this) · pages.csv · queries.csv · page-queries.csv · daily.csv · devices.csv · countries.csv`));
