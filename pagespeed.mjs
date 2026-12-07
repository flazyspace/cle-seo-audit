#!/usr/bin/env node
/* pagespeed.mjs — v1.4 (Nov 23, 2026)
   v1.4: the report also says WHY, from Lighthouse's own diagnosis: LCP timing split into its parts
         (server · load delay · load time · render delay), what CAUSED each layout shift (web font, unsized
         image, injected iframe/content) and the render-blocking files. Nothing else changed.
   v1.3: --runs 3 tests every page 3 times and keeps the MEDIAN run (one lab run can swing ±30%: on Nov 21 the
         untouched Tremont page went 10.2 s → 4.8 s). The before/after now compares with the newest earlier run
         that covered (almost) the same pages, not a small --pages run. Pages with CLS ≥ 0.1 list what moved.
   v1.2
   v1.2: --pages takes a list with commas OR spaces (Windows split "/a,/b" and only the first page was tested).
   v1.1: the report also says WHY a page is slow: the LCP element (works with the newer Lighthouse "insights" too)
         and the 3 heaviest files on the page.
   v1 · PageSpeed Insights for EVERY page in the sitemap (SOP-3) · read-only
   .\seo speed <project>                     mobile + desktop, every sitemap page
   .\seo speed <project> --mobile            mobile only (the SOP-3 test)
   .\seo speed <project> --pages /,/sell-home-fast-lakewood     only these pages
   Output (reports\<project>\speed-<date>\): speed.md (table + before/after), speed.csv, speed.json
   Before/after: compares with the newest earlier speed-* folder automatically.
   SOP-3 pass = LCP < 2.5 s · CLS < 0.1 · INP < 200 ms (INP needs real-user data; the lab test shows TBT instead).
   A free PSI_KEY in keys.env avoids Google's "quota exceeded" for anonymous use (Google Cloud → APIs →
   PageSpeed Insights API → Credentials → API key). Without it the script waits and retries.
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv, reportDir, list } from './lib/env.mjs';
import { readSitemap, why } from './lib/net.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
loadEnv(HERE);
const argv = process.argv.slice(2);
const SITE = (process.env.SITE || '').replace(/\/+$/, '');
if (!SITE) { console.log('No SITE in projects/<name>.env'); process.exit(1); }
const pi = argv.indexOf('--pages');
const ri = argv.indexOf('--runs');
const RUNS = Math.max(1, Math.min(5, parseInt(ri >= 0 ? argv[ri + 1] : '1', 10) || 1));
const STRATS = argv.includes('--mobile') ? ['mobile'] : argv.includes('--desktop') ? ['desktop'] : ['mobile', 'desktop'];
const KEY = process.env.PSI_KEY || '';
const CONCURRENCY = KEY ? 3 : 1;
const today = new Date().toISOString().slice(0, 10);
const sec = (ms) => (ms == null ? '' : (ms / 1000).toFixed(1) + ' s');
const pathOf = (u) => { const p = new URL(u).pathname.replace(/\/+$/, ''); return p || '/'; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pages;
if (pi >= 0) { // v1.2: Windows/PowerShell split "/a,/b" into separate words — take every word after --pages up to the next --option
  const words = []; for (let i = pi + 1; i < argv.length && !argv[i].startsWith('--'); i++) words.push(...argv[i].split(/[,\s]+/));
  pages = [...new Set(words.filter(Boolean).map((p) => (p.startsWith('/') ? p : '/' + p)))].map((p) => SITE + (p === '/' ? '/' : p));
}
else {
  try { pages = (await readSitemap(SITE + '/sitemap.xml', { site: SITE })).map((x) => x.url); }
  catch (e) { console.log(`Couldn't read the sitemap: ${why(e)}`); process.exit(1); }
}
console.log(`PageSpeed for ${pages.length} page(s) × ${STRATS.join(' + ')}${KEY ? '' : ' — no PSI_KEY: one at a time, slower'}`);

// v1.3: what moved (layout shift), newest Lighthouse 'layout-shifts' or the older 'layout-shift-elements'
function shiftCulprits(audits) {
  const items = audits['layout-shifts']?.details?.items || audits['layout-shift-elements']?.details?.items || [];
  return items.slice(0, 3).map((it) => ({ el: String(it.node?.snippet || '').slice(0, 140), score: Math.round((it.score ?? it.weightedScore ?? 0) * 1000) / 1000 })).filter((x) => x.el);
}
// v1.1: the LCP element's HTML, from the old audit or the newer "insight" audits (searched, not hard-coded)
function lcpSnippet(audits) {
  const keys = ['largest-contentful-paint-element', 'lcp-breakdown-insight', 'lcp-discovery-insight', ...Object.keys(audits).filter((k) => /lcp|largest-contentful/i.test(k))];
  const find = (o, d = 0) => {
    if (!o || typeof o !== 'object' || d > 8) return '';
    if (o.type === 'node' && o.snippet) return o.snippet;
    if (o.node?.snippet) return o.node.snippet;
    for (const v of Array.isArray(o) ? o : Object.values(o)) { const r = find(v, d + 1); if (r) return r; }
    return '';
  };
  for (const k of keys) { const r = find(audits[k]?.details); if (r) return r; }
  return '';
}
// v1.4: Lighthouse's own diagnosis, read generically (works with the classic audits and the newer "insights")
function walk(o, fn, d = 0) { if (!o || typeof o !== 'object' || d > 10) return; fn(o); for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v, fn, d + 1); }
const fileOf = (u) => { try { const x = new URL(u); const f = x.pathname.replace(/\/$/, '').split('/').pop() || ''; return f.length >= 12 && !/^css2?$/.test(f) ? f : x.hostname.replace(/^www\./, '') + (f ? '/' + f : ''); } catch { return String(u).slice(0, 60); } };
function lcpPhases(audits) {
  const keys = ['lcp-breakdown-insight', 'largest-contentful-paint-element', ...Object.keys(audits).filter((k) => /lcp/i.test(k))];
  for (const k of keys) {
    const out = [];
    walk(audits[k]?.details, (o) => {
      const name = o.phase || o.subpart || (o.label && (o.duration != null || o.timing != null) ? o.label : null);
      const ms = o.timing ?? o.duration;
      if (name && typeof ms === 'number') out.push({ name: String(name), ms: Math.round(ms) });
    });
    if (out.length) { const seen = new Set(); return out.filter((x) => !seen.has(x.name) && seen.add(x.name)); }
  }
  return [];
}
function shiftCauses(audits) {
  const found = new Set();
  for (const k of ['cls-culprits-insight', 'layout-shifts', ...Object.keys(audits).filter((k) => /cls|layout-shift/i.test(k))]) {
    walk(audits[k]?.details, (o) => {
      if (typeof o.cause === 'string') { const u = o.extra?.value || o.url || ''; found.add(o.cause + (u && typeof u === 'string' ? ': ' + fileOf(u) : '')); }
    });
  }
  return [...found].slice(0, 6);
}
function renderBlocking(audits) {
  const out = [];
  for (const k of ['render-blocking-insight', 'render-blocking-resources']) {
    for (const it of audits[k]?.details?.items || []) {
      if (it.url && !out.some((x) => x.url === it.url)) out.push({ url: String(it.url), ms: Math.round(it.wastedMs ?? it.totalBytes ?? 0) });
    }
    if (out.length) break;
  }
  return out.slice(0, 4);
}
async function run(url, strategy) {
  const api = `${process.env.PSI_API || 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed'}?strategy=${strategy}&category=performance&url=${encodeURIComponent(url)}${KEY ? '&key=' + KEY : ''}`;
  for (let t = 1; t <= 4; t++) {
    try {
      const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 120000);
      const r = await fetch(api, { signal: ctl.signal }); clearTimeout(timer);
      const j = await r.json().catch(() => ({}));
      if (r.status === 429 || /quota/i.test(j.error?.message || '')) { const w = 30000 * t; console.log(`  quota reached — waiting ${w / 1000} s (add PSI_KEY to keys.env to avoid this)`); await sleep(w); continue; }
      if (j.error) { if (t < 4) { await sleep(5000 * t); continue; } return { error: j.error.message }; }
      const a = j.lighthouseResult?.audits || {}, f = j.loadingExperience?.metrics || {};
      const score = j.lighthouseResult?.categories?.performance?.score;
      if (score == null && t < 4) { await sleep(5000); continue; } // Google-side hiccup: try again
      return {
        score: score == null ? null : Math.round(score * 100),
        lcp: a['largest-contentful-paint']?.numericValue ?? null, cls: a['cumulative-layout-shift']?.numericValue ?? null,
        tbt: a['total-blocking-time']?.numericValue ?? null, fcp: a['first-contentful-paint']?.numericValue ?? null,
        weightKB: a['total-byte-weight']?.numericValue ? Math.round(a['total-byte-weight'].numericValue / 1024) : null,
        fieldLcp: f.LARGEST_CONTENTFUL_PAINT_MS?.percentile ?? null, fieldInp: f.INTERACTION_TO_NEXT_PAINT?.percentile ?? null,
        fieldCls: f.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile != null ? f.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100 : null,
        lcpEl: lcpSnippet(a).slice(0, 160),
        shifts: shiftCulprits(a),
        lcpParts: lcpPhases(a), shiftWhy: shiftCauses(a), blocking: renderBlocking(a),
        heavy: (a['total-byte-weight']?.details?.items || []).slice(0, 3).map((x) => ({ url: String(x.url || ''), kb: Math.round((x.totalBytes || 0) / 1024) })),
      };
    } catch (e) { if (t < 4) { await sleep(5000 * t); continue; } return { error: why(e) }; }
  }
  return { error: 'no result after 4 tries' };
}

const jobs = pages.flatMap((u) => STRATS.flatMap((s) => Array.from({ length: RUNS }, () => ({ u, s }))));
const all = {}; // v1.3: every run, then the median is kept
const results = {}; let n = 0;
async function worker() {
  while (jobs.length) {
    const { u, s } = jobs.shift();
    const r = await run(u, s);
    ((all[pathOf(u)] = all[pathOf(u)] || {})[s] = all[pathOf(u)][s] || []).push(r);
    n++; console.log(`${String(n).padStart(3)}  ${s.padEnd(7)} ${pathOf(u).padEnd(48)} ${r.error ? 'ERROR ' + r.error : `score ${r.score} · LCP ${sec(r.lcp)} · CLS ${r.cls?.toFixed(3)}`}`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
for (const [p, byS] of Object.entries(all)) for (const [s, list] of Object.entries(byS)) {
  const ok = list.filter((r) => !r.error).sort((a, b) => a.score - b.score);
  const pick = ok.length ? ok[Math.floor((ok.length - 1) / 2)] : list[0]; // median by score (lower middle when even)
  if (ok.length > 1) pick.runs = ok.map((r) => r.score);
  (results[p] = results[p] || {})[s] = pick;
}

// SOP-3 verdict (mobile): LCP < 2.5 s, CLS < 0.1, INP < 200 ms (real-user INP if Google has it, else TBT < 200 ms as the lab stand-in)
const verdict = (r) => {
  if (!r || r.error) return 'ERROR';
  const lcp = r.fieldLcp ?? r.lcp, cls = r.fieldCls ?? r.cls, inp = r.fieldInp ?? r.tbt;
  return lcp != null && lcp < 2500 && cls != null && cls < 0.1 && inp != null && inp < 200 ? 'PASS' : 'FAIL';
};
// before/after: newest earlier speed-* folder
const base = path.join(HERE, 'reports', process.env.PROJECT || 'site');
const stamp = new Date().toTimeString().slice(0, 5).replace(':', ''); // v1.1: time in the folder name, so a second run today doesn't overwrite the first
const OUT = reportDir(HERE, `speed-${today}_${stamp}`);
let before = null, beforeDate = '';
if (fs.existsSync(base)) {
  const prevs = fs.readdirSync(base).filter((d) => /^speed-\d{4}-\d{2}-\d{2}/.test(d) && path.join(base, d) !== OUT && fs.existsSync(path.join(base, d, 'speed.json'))).sort().reverse();
  // v1.3: the newest earlier run that covered at least 80% of today's pages (else simply the newest)
  const cover = (d) => { try { const r = JSON.parse(fs.readFileSync(path.join(base, d, 'speed.json'), 'utf8')).results; return Object.keys(results).filter((p) => r[p]).length / Math.max(1, Object.keys(results).length); } catch { return 0; } };
  const prev = prevs.find((d) => cover(d) >= 0.8) || prevs[0];
  if (prev) { before = JSON.parse(fs.readFileSync(path.join(base, prev, 'speed.json'), 'utf8')).results; beforeDate = prev.slice(6).replace('_', ' '); }
}
const delta = (now, old) => (now == null || old == null ? '' : now - old >= 0 ? `+${now - old}` : String(now - old));

const rows = [['page', 'device', 'score', 'LCP_s', 'CLS', 'TBT_ms', 'FCP_s', 'weight_KB', 'real_LCP_s', 'real_INP_ms', 'real_CLS', 'SOP3', 'score_before', 'change', 'LCP_element', 'error']];
let md = `# PageSpeed — ${SITE} — ${today}\n\nPages: ${pages.length} · devices: ${STRATS.join(', ')}${RUNS > 1 ? ` · ${RUNS} runs per page, median kept` : ' · 1 run per page (use --runs 3 for steadier numbers)'}${before ? ` · compared with ${beforeDate}` : ' · first run (next run shows before/after)'}\n\n` +
  `SOP-3 pass (mobile) = LCP < 2.5 s · CLS < 0.1 · INP < 200 ms. "Real" = Google's real-user data (only for pages with enough visits); otherwise the lab test.\n\n`;
for (const s of STRATS) {
  md += `## ${s === 'mobile' ? 'Mobile' : 'Desktop'}\n\n| Page | Score | ${before ? 'Before | ' : ''}LCP | CLS | TBT | Weight | ${s === 'mobile' ? 'SOP-3 |' : ''}\n|---|---|${before ? '---|' : ''}---|---|---|---|${s === 'mobile' ? '---|' : ''}\n`;
  for (const p of Object.keys(results).sort((a, b) => (results[a][s]?.score ?? 999) - (results[b][s]?.score ?? 999))) {
    const r = results[p][s], o = before?.[p]?.[s];
    if (!r) continue;
    const v = s === 'mobile' ? verdict(r) : '';
    rows.push([p, s, r.score ?? '', r.lcp != null ? (r.lcp / 1000).toFixed(2) : '', r.cls?.toFixed(3) ?? '', r.tbt != null ? Math.round(r.tbt) : '', r.fcp != null ? (r.fcp / 1000).toFixed(2) : '',
      r.weightKB ?? '', r.fieldLcp != null ? (r.fieldLcp / 1000).toFixed(2) : '', r.fieldInp ?? '', r.fieldCls ?? '', v, o?.score ?? '', delta(r.score, o?.score), r.lcpEl || '', r.error || '']);
    md += r.error ? `| ${p} | ERROR: ${r.error} |${before ? ' |' : ''} | | | |${s === 'mobile' ? ' |' : ''}\n`
      : `| ${p} | **${r.score}** | ${before ? `${o?.score ?? '–'} (${delta(r.score, o?.score) || '–'}) | ` : ''}${sec(r.lcp)} | ${r.cls?.toFixed(3)} | ${Math.round(r.tbt ?? 0)} ms | ${r.weightKB ?? '?'} KB | ${s === 'mobile' ? v + ' |' : ''}\n`;
  }
  md += '\n';
}
const mob = Object.values(results).map((x) => x.mobile).filter((r) => r && !r.error);
if (mob.length) md += `Mobile: ${mob.filter((r) => verdict(r) === 'PASS').length}/${mob.length} pages pass SOP-3 · average score ${Math.round(mob.reduce((a, r) => a + (r.score || 0), 0) / mob.length)}\n`;
// v1.1: why the failing mobile pages are slow
const slow = Object.entries(results).filter(([, x]) => x.mobile && !x.mobile.error && verdict(x.mobile) === 'FAIL').sort((a, b) => (a[1].mobile.score ?? 0) - (b[1].mobile.score ?? 0));
if (slow.length) {
  md += `\n## Why the failing mobile pages are slow\n\n`;
  for (const [p, x] of slow) {
    const r = x.mobile;
    md += `**${p}** — score ${r.score}, LCP ${sec(r.lcp)}, CLS ${r.cls?.toFixed(3)}, TBT ${Math.round(r.tbt ?? 0)} ms\n`;
    md += `- LCP element: ${r.lcpEl ? '`' + r.lcpEl.replace(/`/g, "'") + '`' + (/loading=["']?lazy/i.test(r.lcpEl) ? ' ⚠ lazy-loaded (it should load first)' : '') : '(not reported)'}\n`;
    if (r.runs) md += `- Scores of the ${r.runs.length} runs: ${r.runs.join(' / ')}\n`;
    if ((r.cls ?? 0) >= 0.1 && r.shifts?.length) md += `- What moved (CLS): ${r.shifts.map((x) => '`' + x.el.replace(/`/g, "'") + '` ' + x.score).join(' · ')}\n`;
    if (r.lcpParts?.length) md += `- LCP timing: ${r.lcpParts.map((x) => `${x.name} ${sec(x.ms)}`).join(' · ')}\n`;
    if ((r.cls ?? 0) >= 0.1) md += `- Why it moved (Lighthouse): ${r.shiftWhy?.length ? r.shiftWhy.join(' · ') : 'no cause named (often content redrawn by a script)'}\n`;
    if (r.blocking?.length) md += `- Render-blocking: ${r.blocking.map((b) => `${fileOf(b.url)}${b.ms ? ' (' + b.ms + ' ms)' : ''}`).join(' · ')}\n`;
    if (r.heavy?.length) md += `- Heaviest files: ${r.heavy.map((h) => `${h.url.split('?')[0].split('/').pop() || h.url} ${h.kb} KB`).join(' · ')}\n`;
    md += '\n';
  }
}
const csv = (rs) => rs.map((r) => r.map((c) => { const t = String(c ?? ''); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(',')).join('\n');
fs.writeFileSync(path.join(OUT, 'speed.csv'), csv(rows));
fs.writeFileSync(path.join(OUT, 'speed.md'), md);
fs.writeFileSync(path.join(OUT, 'speed.json'), JSON.stringify({ site: SITE, date: today, strategies: STRATS, results }, null, 1));
console.log(`\n${mob.length ? `Mobile: ${mob.filter((r) => verdict(r) === 'PASS').length}/${mob.length} pass SOP-3. ` : ''}Report: ${path.relative(process.cwd(), OUT)}\\speed.md`);
