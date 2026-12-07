/* ga4-stats.mjs — v1.0 (Nov 27, 2026) · SEO toolkit (any project) · Google Analytics 4 snapshot
   Read-only, free (Google Analytics Data API). Changes nothing in GA4 or on the website.

   SETUP (once)
     1. Google Cloud (same project as the Search Console sign-in) → APIs & Services → Library →
        "Google Analytics Data API" → Enable.            (no API key needed — keys cannot read GA4)
     2. projects/<name>.env:   GA4_PROPERTY=562157776
     3. First run opens a browser: approve "See and download your Google Analytics data" (read-only).
        The sign-in is saved in ga4-token.json next to gsc-token.json — keep it on this computer only.

   WHAT IT REPORTS (last 28 days vs the 28 days before)
     · Real visitors: only hostname = your site (GHL editor/preview visits removed) and, by default,
       only visitors from the United States (removes you, the team, most bots). --all-countries to turn off.
     · Totals: users, sessions, engagement, average time, leads (key event generate_lead)
     · Landing pages · traffic sources (AI tools such as ChatGPT / Perplexity / Copilot flagged) ·
       devices · US cities · leads per page and per source · weekly trend
     · Countries (all traffic) so you can see how much was team / bot traffic

   RUN (PowerShell, toolkit folder)
     node ga4-stats.mjs --project clehomebuyers
     node ga4-stats.mjs --project clehomebuyers --all-countries
   Output: reports/<project>/ga4-YYYY-MM-DD/  ga4.md (read this) · pages.csv · sources.csv · leads.csv
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const imp = (f) => import(pathToFileURL(path.join(HERE, 'lib', f)).href);
const { loadEnv, reportDir } = await imp('env.mjs');
const { googleUserToken } = await imp('google.mjs');
const envFile = loadEnv(HERE);

const c = { b: (s) => `\x1b[1m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, g: (s) => `\x1b[32m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m` };
const PROP = String(process.env.GA4_PROPERTY || '').replace(/\D/g, '');
if (!PROP) { console.log(c.r('GA4_PROPERTY is empty.') + ' Add GA4_PROPERTY=<number> to projects/<name>.env (GA4 → Admin → Property details).'); process.exit(1); }
if (!process.env.SITE) { console.log(c.r('No SITE set.') + ' Run with --project <name>.'); process.exit(1); }
const HOST = new URL(process.env.SITE).hostname.replace(/^www\./, '');
const ALL_COUNTRIES = process.argv.includes('--all-countries');
const LEAD_EVENT = process.env.GA4_LEAD_EVENT || 'generate_lead';
const API = (process.env.GA4_API_BASE || 'https://analyticsdata.googleapis.com') + `/v1beta/properties/${PROP}:runReport`;
const today = new Date().toISOString().slice(0, 10);
const L28 = { startDate: '28daysAgo', endDate: 'yesterday' };
const P28 = { startDate: '56daysAgo', endDate: '29daysAgo' };

console.log(c.b(`GA4 snapshot — ${process.env.PROJECT} (property ${PROP}) — ${today}`) + c.d('  [read-only]'));
console.log(c.d(`Settings from: ${envFile || 'environment'} · ${ALL_COUNTRIES ? 'all countries' : 'United States only'} · hostname ${HOST} · leads = key event "${LEAD_EVENT}"`));

// ── sign-in (separate token file so the Search Console sign-in is not touched) ──
let auth;
try {
  if (process.env.GOOGLE_ACCESS_TOKEN) auth = { token: process.env.GOOGLE_ACCESS_TOKEN.trim(), email: 'token' };
  else {
    if (!process.env.GSC_OAUTH_CLIENT_FILE) throw new Error('GSC_OAUTH_CLIENT_FILE is empty in keys.env (the same Google sign-in as Search Console is used)');
    console.log(c.d('If a browser opens: approve read-only Google Analytics access (once).'));
    auth = await googleUserToken(path.resolve(HERE, process.env.GSC_OAUTH_CLIENT_FILE), path.join(HERE, 'ga4-token.json'),
      ['https://www.googleapis.com/auth/analytics.readonly', 'openid', 'email']);
  }
} catch (e) { console.log(c.r('Google sign-in failed: ') + e.message); process.exit(1); }
console.log(c.d(`Signed in as ${auth.email}`));

// ── filters: real site only (+ US by default) ──
const sf = (field, value) => ({ filter: { fieldName: field, stringFilter: { matchType: 'EXACT', value } } });
const baseFilters = [sf('hostName', HOST), ...(ALL_COUNTRIES ? [] : [sf('country', 'United States')])];
const andF = (extra = []) => { const all = [...baseFilters, ...extra]; return all.length === 1 ? all[0] : { andGroup: { expressions: all } }; };

async function report({ dims = [], mets, range = L28, extra = [], limit = 1000, order, noBase = false }) {
  const body = { dateRanges: [range], dimensions: dims.map((name) => ({ name })), metrics: mets.map((name) => ({ name })), limit };
  const f = noBase ? (extra.length ? (extra.length === 1 ? extra[0] : { andGroup: { expressions: extra } }) : null) : andF(extra);
  if (f) body.dimensionFilter = f;
  if (order) body.orderBys = [order];
  const res = await fetch(API, { method: 'POST', headers: { authorization: `Bearer ${auth.token}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = j.error?.message || res.statusText;
    if (/has not been used|is disabled|SERVICE_DISABLED/i.test(msg)) throw new Error('Google Analytics Data API is not enabled in this Google Cloud project. Enable it (APIs & Services → Library) and run again.');
    if (res.status === 403) throw new Error(`No access to GA4 property ${PROP} for ${auth.email}. Check the property number and that this account has at least Viewer access. (${msg})`);
    throw new Error(`${res.status} ${msg}`);
  }
  return (j.rows || []).map((r) => {
    const o = {};
    dims.forEach((d, i) => { o[d] = r.dimensionValues[i].value; });
    mets.forEach((m, i) => { o[m] = Number(r.metricValues[i].value); });
    return o;
  });
}

const M = ['activeUsers', 'sessions', 'engagedSessions', 'averageSessionDuration', 'keyEvents'];
const leadF = sf('eventName', LEAD_EVENT);
let tot, totP, pages, pagesP, sources, sourcesP, devices, cities, countries, weekly, leadsByPage, leadsBySource, leadsTotal, leadsTotalP;
try {
  process.stdout.write(c.d('  reading totals, pages, sources, devices, cities, countries, leads… '));
  [tot, totP, pages, pagesP, sources, sourcesP, devices, cities, countries, weekly, leadsByPage, leadsBySource, leadsTotal, leadsTotalP] = await Promise.all([
    report({ mets: M }), report({ mets: M, range: P28 }),
    report({ dims: ['landingPage'], mets: M }), report({ dims: ['landingPage'], mets: ['sessions'], range: P28 }),
    report({ dims: ['sessionSourceMedium'], mets: M }), report({ dims: ['sessionSourceMedium'], mets: ['sessions'], range: P28 }),
    report({ dims: ['deviceCategory'], mets: M }),
    report({ dims: ['city', 'region'], mets: ['activeUsers', 'sessions'], limit: 25, order: { metric: { metricName: 'activeUsers' }, desc: true } }),
    report({ dims: ['country'], mets: ['activeUsers', 'sessions'], noBase: true, extra: [sf('hostName', HOST)], limit: 30, order: { metric: { metricName: 'activeUsers' }, desc: true } }),
    report({ dims: ['isoYearIsoWeek'], mets: ['activeUsers', 'sessions', 'engagedSessions'], range: { startDate: '90daysAgo', endDate: 'yesterday' } }),
    report({ dims: ['landingPage'], mets: ['eventCount'], extra: [leadF] }),
    report({ dims: ['sessionSourceMedium'], mets: ['eventCount'], extra: [leadF] }),
    report({ mets: ['eventCount'], extra: [leadF] }), report({ mets: ['eventCount'], extra: [leadF], range: P28 }),
  ]);
  console.log(c.d('done'));
} catch (e) { console.log('\n' + c.r('GA4 API error: ') + e.message); process.exit(1); }

// ── helpers ──
const sum = (rows, k) => rows.reduce((a, r) => a + (r[k] || 0), 0);
const one = (rows) => rows[0] || { activeUsers: 0, sessions: 0, engagedSessions: 0, averageSessionDuration: 0, keyEvents: 0 };
const T = one(tot), TP = one(totP);
const leads = sum(leadsTotal, 'eventCount'), leadsP = sum(leadsTotalP, 'eventCount');
const pct = (a, b) => (b ? `${a - b >= 0 ? '+' : ''}${Math.round(((a - b) / b) * 100)}%` : a ? 'new' : '—');
const rate = (r) => (r.sessions ? Math.round((r.engagedSessions / r.sessions) * 100) + '%' : '—');
const secs = (s) => { s = Math.round(s || 0); return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`; };
const cleanPage = (p) => (p || '(not set)').replace(/\?.*$/, '') || '/';
const AI = /chatgpt|openai|perplexity|copilot|bing\.com\/chat|gemini|claude|anthropic|you\.com|phind/i;
const prevMap = (rows, key) => { const m = {}; for (const r of rows) { const k = key === 'landingPage' ? cleanPage(r[key]) : r[key]; m[k] = (m[k] || 0) + r.sessions; } return m; };
const pagesPrev = prevMap(pagesP, 'landingPage'), sourcesPrev = prevMap(sourcesP, 'sessionSourceMedium');
const leadPage = {}; for (const r of leadsByPage) { const k = cleanPage(r.landingPage); leadPage[k] = (leadPage[k] || 0) + r.eventCount; }
const leadSrc = Object.fromEntries(leadsBySource.map((r) => [r.sessionSourceMedium, r.eventCount]));
// merge landing pages that differ only by query string
const pageAgg = {};
for (const r of pages) { const k = cleanPage(r.landingPage); const a = (pageAgg[k] ||= { page: k, activeUsers: 0, sessions: 0, engagedSessions: 0, dur: 0 }); a.activeUsers += r.activeUsers; a.sessions += r.sessions; a.engagedSessions += r.engagedSessions; a.dur += r.averageSessionDuration * r.sessions; }
const pageRows = Object.values(pageAgg).map((a) => ({ ...a, averageSessionDuration: a.sessions ? a.dur / a.sessions : 0 })).sort((x, y) => y.sessions - x.sessions);

// ── files ──
const dir = reportDir(HERE, `ga4-${today}`);
const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
fs.writeFileSync(path.join(dir, 'pages.csv'), ['landing_page,users,sessions,sessions_prev28,engagement_rate,avg_time_s,leads', ...pageRows.map((r) => [r.page, r.activeUsers, r.sessions, pagesPrev[r.page] || 0, rate(r), Math.round(r.averageSessionDuration), leadPage[r.page] || 0].map(esc).join(','))].join('\n'));
fs.writeFileSync(path.join(dir, 'sources.csv'), ['source_medium,users,sessions,sessions_prev28,engagement_rate,leads,ai_tool', ...sources.sort((a, b) => b.sessions - a.sessions).map((r) => [r.sessionSourceMedium, r.activeUsers, r.sessions, sourcesPrev[r.sessionSourceMedium] || 0, rate(r), leadSrc[r.sessionSourceMedium] || 0, AI.test(r.sessionSourceMedium) ? 'yes' : ''].map(esc).join(','))].join('\n'));
fs.writeFileSync(path.join(dir, 'leads.csv'), ['type,name,leads', ...leadsByPage.map((r) => ['landing_page', cleanPage(r.landingPage), r.eventCount].map(esc).join(',')), ...leadsBySource.map((r) => ['source', r.sessionSourceMedium, r.eventCount].map(esc).join(','))].join('\n'));

const L = [`# GA4 snapshot — ${process.env.SITE} — ${today}`, '',
  `Last 28 days vs the 28 days before · ${ALL_COUNTRIES ? 'all countries' : '**United States only**'} · hostname ${HOST} only (GHL editor/preview visits removed) · leads = key event \`${LEAD_EVENT}\``, '',
  '## Totals', '', '| | Last 28 days | Previous 28 | Change |', '|---|---|---|---|',
  `| Users | ${T.activeUsers} | ${TP.activeUsers} | ${pct(T.activeUsers, TP.activeUsers)} |`,
  `| Sessions | ${T.sessions} | ${TP.sessions} | ${pct(T.sessions, TP.sessions)} |`,
  `| Engagement rate | ${rate(T)} | ${rate(TP)} | |`,
  `| Average time per session | ${secs(T.averageSessionDuration)} | ${secs(TP.averageSessionDuration)} | |`,
  `| **Leads** (${LEAD_EVENT}) | **${leads}** | ${leadsP} | ${pct(leads, leadsP)} |`, '',
  leads === 0 && leadsP === 0 ? '> No leads recorded yet. The key event only counts from the day it was created (Nov 26, 2026), and only forms that send visitors to /thank-you.\n' : '',
  '## Landing pages', '', '| Page | Users | Sessions | vs prev 28 | Engaged | Avg time | Leads |', '|---|---|---|---|---|---|---|'];
for (const r of pageRows.slice(0, 40)) L.push(`| ${r.page} | ${r.activeUsers} | ${r.sessions} | ${pct(r.sessions, pagesPrev[r.page] || 0)} | ${rate(r)} | ${secs(r.averageSessionDuration)} | ${leadPage[r.page] || 0} |`);
L.push('', '## Traffic sources', '', '| Source / medium | Users | Sessions | vs prev 28 | Engaged | Leads | |', '|---|---|---|---|---|---|---|');
for (const r of sources.sort((a, b) => b.sessions - a.sessions).slice(0, 30)) L.push(`| ${r.sessionSourceMedium} | ${r.activeUsers} | ${r.sessions} | ${pct(r.sessions, sourcesPrev[r.sessionSourceMedium] || 0)} | ${rate(r)} | ${leadSrc[r.sessionSourceMedium] || 0} | ${AI.test(r.sessionSourceMedium) ? '🤖 AI tool' : ''} |`);
const ai = sources.filter((r) => AI.test(r.sessionSourceMedium));
L.push('', ai.length ? `**AI tools sent ${sum(ai, 'sessions')} session(s)** (${ai.map((r) => r.sessionSourceMedium).join(', ')}).` : 'No visits from AI tools (ChatGPT, Perplexity, Copilot, Gemini, Claude) in this period.');
L.push('', '## Devices', '', '| Device | Users | Sessions | Engaged | Avg time |', '|---|---|---|---|---|');
for (const r of devices.sort((a, b) => b.sessions - a.sessions)) L.push(`| ${r.deviceCategory} | ${r.activeUsers} | ${r.sessions} | ${rate(r)} | ${secs(r.averageSessionDuration)} |`);
L.push('', `## Cities${ALL_COUNTRIES ? '' : ' (US)'}`, '', '| City | Region | Users | Sessions |', '|---|---|---|---|');
for (const r of cities) L.push(`| ${r.city} | ${r.region} | ${r.activeUsers} | ${r.sessions} |`);
const usUsers = countries.find((r) => r.country === 'United States')?.activeUsers || 0, allUsers = sum(countries, 'activeUsers');
L.push('', '## Countries (all traffic, for reference)', '', `${usUsers} of ${allUsers} users were in the United States; the rest is mostly the team, testers and bots.`, '', '| Country | Users | Sessions |', '|---|---|---|');
for (const r of countries.slice(0, 15)) L.push(`| ${r.country} | ${r.activeUsers} | ${r.sessions} |`);
L.push('', '## Weekly (last 90 days)', '', '| ISO week | Users | Sessions | Engaged sessions |', '|---|---|---|---|');
for (const r of weekly.sort((a, b) => a.isoYearIsoWeek.localeCompare(b.isoYearIsoWeek))) L.push(`| ${r.isoYearIsoWeek} | ${r.activeUsers} | ${r.sessions} | ${r.engagedSessions} |`);
fs.writeFileSync(path.join(dir, 'ga4.md'), L.join('\n') + '\n');

console.log('');
console.log(c.b('Last 28 days: ') + `${T.activeUsers} users · ${T.sessions} sessions · engaged ${rate(T)} · leads ${leads}` + c.d(`   (previous 28: ${TP.activeUsers} users · ${TP.sessions} sessions · leads ${leadsP})`));
console.log(c.g(`Saved in ${path.relative(HERE, dir)}: ga4.md (read this) · pages.csv · sources.csv · leads.csv`));
