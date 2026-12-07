#!/usr/bin/env node
/* seo-audit-extra.mjs — v1.0 (Nov 25, 2026) · SEO toolkit (any project) · READ-ONLY, changes nothing
   The Semrush-Site-Audit checks that seo-audit.mjs does not have. Run both: seo-audit.mjs covers titles,
   descriptions, H1, canonicals, sitemap, schema business details, orphans, broken internal pages, images,
   PageSpeed, Search Console and the CLE SOP rules. This file adds:

   SITE         HTTP→HTTPS and www→non-www redirects (one hop, 301) · SSL certificate days left ·
                "page not found" returns a real 404 (soft-404 check) · robots.txt: AI crawlers and Googlebot
                not blocked · llms.txt · HSTS header
   LINKS        internal links that go through a redirect · redirect chains/loops · nofollow on internal links ·
                links with no anchor text · broken external links (--external) · crawl depth > 3 clicks ·
                pages with only 1 incoming internal link
   RESOURCES    broken JS / CSS / images / iframes (4xx/5xx) · mixed content (http:// on an https page) ·
                too many JS+CSS files · uncompressed HTML
   PERFORMANCE  slow server answer (TTFB) · large HTML · low text-to-HTML ratio
   ON-PAGE      title too short · description too short · H1 identical to the title · missing <!DOCTYPE> ·
                URL with underscores / capitals / parameters / over 115 characters · trailing-slash duplicates
   SCHEMA       JSON-LD checked against Google's required/recommended fields: Organization, LocalBusiness,
                Article/BlogPosting, BreadcrumbList, FAQPage, Service, WebSite, WebPage, Person

   Each finding says WHO can fix it:  site = in the GHL page/code  ·  platform = GHL hosting (cannot be
   changed from the site; listed so nobody spends time on it).
   Severity follows Semrush: ERROR · WARNING · NOTICE.

   RUN (PowerShell, toolkit folder):
     node seo-audit-extra.mjs --project clehomebuyers
     node seo-audit-extra.mjs --project clehomebuyers --external     (also checks links to other websites)
   Output: reports/<project>/audit-extra-YYYY-MM-DD/  report.md (read this) · issues.csv · pages.csv
*/
import * as cheerio from 'cheerio';
import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const imp = (f) => import(pathToFileURL(path.join(HERE, 'lib', f)).href);
const { loadEnv, reportDir, list } = await imp('env.mjs');
const envFile = loadEnv(HERE);
if (!process.env.SITE) { console.log('\x1b[31mNo SITE set.\x1b[0m Run with --project <name>.'); process.exit(1); }

const SITE = process.env.SITE.replace(/\/+$/, '');
const ORIGIN = new URL(SITE).origin;
const HOST = new URL(SITE).host;
const BARE = HOST.replace(/^www\./, '');
const ARGS = new Set(process.argv.slice(2));
const EXTERNAL = ARGS.has('--external');
const MAX_PAGES = Number(process.env.MAX_PAGES || 300);
const CONCURRENCY = 3, DELAY_MS = 250, TIMEOUT = 20000;
const UA = process.env.AUDIT_UA || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36 SEO-Audit-Extra/1.0';
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'CCBot', 'Bingbot', 'Applebot'];
const today = new Date().toISOString().slice(0, 10);
const c = { b: (s) => `\x1b[1m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, y: (s) => `\x1b[33m${s}\x1b[0m`, g: (s) => `\x1b[32m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m` };

console.log(c.b(`Extra site audit (Semrush-style checks) — ${process.env.PROJECT} (${SITE}) — ${today}`) + c.d('  [read-only]'));
console.log(c.d(`Settings from: ${envFile || 'environment'} · up to ${MAX_PAGES} pages${EXTERNAL ? ' · external links ON' : ''}`));

const issues = [];
const add = (severity, area, check, url, detail = '', fix = 'site') => issues.push({ severity, area, check, url, detail, fix });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pathOf = (u) => { try { const x = new URL(u); return x.pathname + x.search; } catch { return u; } };
const norm = (u) => { try { const x = new URL(u); x.hash = ''; return x.href.replace(/\/+$/, '') || x.href; } catch { return u; } };
const internal = (u) => { try { return new URL(u).host.replace(/^www\./, '') === BARE; } catch { return false; } };

// ── fetch one URL without following redirects; returns the full chain ──
async function fetchChain(url, { method = 'GET', body = true } = {}) {
  const chain = []; let cur = url; let res, t0, ttfb, total, text = '', bytes = 0;
  for (let hop = 0; hop < 8; hop++) {
    t0 = Date.now();
    try {
      res = await fetch(cur, { method, redirect: 'manual', headers: { 'user-agent': UA, 'accept-encoding': 'gzip, br' }, signal: AbortSignal.timeout(TIMEOUT) });
    } catch (e) { return { url, chain, error: (e.cause && e.cause.code) || e.name || e.message }; }
    ttfb = Date.now() - t0;
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      const next = new URL(res.headers.get('location'), cur).href;
      chain.push({ from: cur, to: next, status: res.status });
      if (chain.some((h, i) => i < chain.length - 1 && h.from === next)) return { url, chain, loop: true, status: res.status };
      cur = next; continue;
    }
    if (body && method === 'GET') { const buf = Buffer.from(await res.arrayBuffer()); bytes = buf.length; text = buf.toString('utf8'); }
    total = Date.now() - t0;
    return { url, finalUrl: cur, chain, status: res.status, headers: res.headers, ttfb, total, text, bytes };
  }
  return { url, chain, loop: true };
}
async function pool(items, fn, n = CONCURRENCY) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); await wait(DELAY_MS); } }));
  return out;
}

// ── 1. site-level checks ──
console.log(c.d('  site checks (redirects, certificate, 404, robots.txt, llms.txt)…'));
const variants = [`http://${BARE}/`, `http://www.${BARE}/`, `https://www.${BARE}/`, `https://${BARE}/`].filter((v) => norm(v) !== norm(SITE + '/'));
for (const v of variants) {
  const r = await fetchChain(v, { body: false });
  if (r.error) { add('NOTICE', 'SITE', 'Address variant does not answer', v, r.error, 'platform'); continue; }
  const end = r.chain.length ? r.chain[r.chain.length - 1].to : v;
  if (!r.chain.length) add('ERROR', 'SITE', 'Duplicate site version: answers without redirecting to the main address', v, `status ${r.status} — should 301 to ${SITE}/`, 'platform');
  else if (norm(end) !== norm(SITE + '/')) add('ERROR', 'SITE', 'Redirects to the wrong address', v, `ends at ${end}`, 'platform');
  else if (r.chain.length > 1) add('WARNING', 'SITE', `Redirect chain (${r.chain.length} hops) to the main address`, v, r.chain.map((h) => `${h.status} ${h.to}`).join(' → '), 'platform');
  else if (r.chain[0].status !== 301 && r.chain[0].status !== 308) add('WARNING', 'SITE', `Temporary redirect (${r.chain[0].status}) instead of 301`, v, '', 'platform');
}
await new Promise((resolve) => {
  const s = tls.connect({ host: new URL(SITE).hostname, port: 443, servername: new URL(SITE).hostname, timeout: 15000 }, () => {
    const cert = s.getPeerCertificate(); s.end();
    const days = Math.floor((new Date(cert.valid_to) - Date.now()) / 864e5);
    if (!(days >= 0)) add('ERROR', 'SITE', 'SSL certificate expired or unreadable', SITE, String(cert.valid_to), 'platform');
    else if (days < 14) add('WARNING', 'SITE', `SSL certificate expires in ${days} days`, SITE, String(cert.valid_to), 'platform');
    else add('PASS', 'SITE', `SSL certificate valid, ${days} days left (renews automatically on GHL)`, SITE, String(cert.valid_to), 'platform');
    resolve();
  });
  s.on('error', (e) => { add('WARNING', 'SITE', 'SSL check failed', SITE, e.code || e.message, 'platform'); resolve(); });
  s.on('timeout', () => { s.destroy(); resolve(); });
});
const fake = `${SITE}/this-page-should-not-exist-${Date.now()}`;
const nf = await fetchChain(fake);
if (nf.status === 200) add('WARNING', 'SITE', 'Soft 404: a page that does not exist answers 200 OK', fake, 'Google may index error pages; GHL decides this', 'platform');
else add('PASS', 'SITE', `Missing pages return ${nf.status || nf.error}`, fake, '', 'platform');
const home = await fetchChain(SITE + '/', { body: false });
if (home.headers && !home.headers.get('strict-transport-security')) add('NOTICE', 'SITE', 'No HSTS header', SITE, 'browsers are not told to always use HTTPS', 'platform');

const robotsRes = await fetchChain(ORIGIN + '/robots.txt');
const robotsTxt = robotsRes.status === 200 ? robotsRes.text : '';
if (robotsRes.status !== 200) add('WARNING', 'SITE', `robots.txt returns ${robotsRes.status || robotsRes.error}`, ORIGIN + '/robots.txt');
function robotsBlocks(agent) {
  const groups = []; let cur = null;
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const [k, ...rest] = line.split(':'); const v = rest.join(':').trim(); const key = k.trim().toLowerCase();
    if (key === 'user-agent') { if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(v.toLowerCase()); }
    else if (cur && (key === 'disallow' || key === 'allow')) cur.rules.push({ type: key, path: v });
  }
  const g = groups.find((x) => x.agents.includes(agent.toLowerCase())) || groups.find((x) => x.agents.includes('*'));
  if (!g) return false;
  const root = g.rules.filter((r) => r.path === '/' || r.path === '/*');
  return root.some((r) => r.type === 'disallow') && !g.rules.some((r) => r.type === 'allow' && (r.path === '/' || r.path === '/*'));
}
if (robotsTxt) {
  if (robotsBlocks('Googlebot')) add('ERROR', 'SITE', 'robots.txt blocks Googlebot from the whole site', ORIGIN + '/robots.txt');
  const blocked = AI_BOTS.filter(robotsBlocks);
  if (blocked.length) add('WARNING', 'SITE', `robots.txt blocks AI / search crawlers: ${blocked.join(', ')}`, ORIGIN + '/robots.txt', 'the site cannot appear in those AI answers');
  else add('PASS', 'SITE', `AI and search crawlers allowed (${AI_BOTS.length} checked)`, ORIGIN + '/robots.txt');
}
const llms = await fetchChain(ORIGIN + '/llms.txt');
if (llms.status !== 200 || /<html/i.test(llms.text || '')) add('NOTICE', 'SITE', 'No llms.txt (optional file that summarises the site for AI tools)', ORIGIN + '/llms.txt', 'GHL may not allow root files; low priority', 'platform');

// ── 2. crawl ──
const { readSitemap } = await imp('net.mjs').catch(() => ({}));
let sitemapUrls = [];
try { sitemapUrls = readSitemap ? (await readSitemap(ORIGIN + '/sitemap.xml')).map((x) => (typeof x === 'string' ? x : x.url || x.loc)).filter(Boolean) : []; } catch {}
sitemapUrls = sitemapUrls.filter((u) => internal(u) && !/sitemap\.xml$/i.test(u));
const extraUrls = fs.existsSync(path.join(HERE, 'projects', `${process.env.PROJECT}.urls.txt`)) ? fs.readFileSync(path.join(HERE, 'projects', `${process.env.PROJECT}.urls.txt`), 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];

const pages = new Map();          // norm url → page record
const linkGraph = [];             // { from, to, text, nofollow, area }
const queue = [norm(SITE + '/'), ...sitemapUrls.map(norm), ...extraUrls.map(norm)];
const seen = new Set();
console.log(c.d(`  crawling (homepage + ${sitemapUrls.length} sitemap URLs + links)…`));

function areaOf($, el) {
  const p = $(el).closest('header, nav, footer, [class*="header"], [class*="footer"], [class*="mobile-menu"]');
  return p.length ? 'nav' : 'body';
}
async function crawlOne(u) {
  const r = await fetchChain(u);
  const rec = { url: u, status: r.status, error: r.error, chain: r.chain, loop: r.loop, ttfb: r.ttfb, total: r.total, bytes: r.bytes, finalUrl: r.finalUrl,
    encoding: r.headers?.get('content-encoding') || '', type: r.headers?.get('content-type') || '' };
  pages.set(u, rec);
  if (!r.text || !/html/i.test(rec.type)) return;
  const $ = cheerio.load(r.text);
  rec.doctype = /^\s*<!doctype html/i.test(r.text);
  rec.title = $('head title').first().text().trim();
  rec.description = ($('meta[name="description"]').attr('content') || '').trim();
  rec.h1 = $('h1').map((_, e) => $(e).text().replace(/\s+/g, ' ').trim()).get();
  rec.canonical = $('link[rel="canonical"]').attr('href') || '';
  rec.noindex = /noindex/i.test($('meta[name="robots"]').attr('content') || '') || /noindex/i.test(r.headers.get('x-robots-tag') || '');
  const visible = cheerio.load(r.text); visible('script, style, noscript, svg, template').remove();
  rec.textLen = visible('body').text().replace(/\s+/g, ' ').trim().length;
  rec.jsonld = $('script[type="application/ld+json"]').map((_, e) => $(e).html()).get();
  rec.resources = [];
  $('script[src]').each((_, e) => rec.resources.push({ kind: 'js', src: $(e).attr('src') }));
  $('link[rel="stylesheet"][href], link[rel="preload"][as="style"][href]').each((_, e) => rec.resources.push({ kind: 'css', src: $(e).attr('href') }));
  $('img[src]').each((_, e) => rec.resources.push({ kind: 'img', src: $(e).attr('src') }));
  $('iframe[src]').each((_, e) => rec.resources.push({ kind: 'iframe', src: $(e).attr('src') }));
  rec.resources = rec.resources.filter((x) => x.src && !/^(data:|blob:|about:|javascript:)/i.test(x.src)).map((x) => { try { return { ...x, abs: new URL(x.src, rec.finalUrl).href }; } catch { return { ...x, abs: '' }; } });
  $('a[href]').each((_, e) => {
    const href = ($(e).attr('href') || '').trim();
    if (!href || /^(#|mailto:|tel:|sms:|javascript:)/i.test(href)) return;
    let abs; try { abs = new URL(href, rec.finalUrl).href; } catch { return; }
    if (!/^https?:/i.test(abs)) return;
    const text = ($(e).text() || '').replace(/\s+/g, ' ').trim() || ($(e).attr('aria-label') || '').trim() || ($(e).attr('title') || '').trim() || $(e).find('img[alt]').map((_, i) => $(i).attr('alt')).get().join(' ').trim();
    linkGraph.push({ from: u, raw: abs, to: internal(abs) ? norm(abs) : abs, internal: internal(abs), text, nofollow: /nofollow/i.test($(e).attr('rel') || ''), area: areaOf($, e) });
  });
}
while (queue.length && pages.size < MAX_PAGES) {
  const batch = [];
  while (queue.length && batch.length < CONCURRENCY * 4) { const u = queue.shift(); if (!seen.has(u)) { seen.add(u); batch.push(u); } }
  if (!batch.length) break;
  await pool(batch, crawlOne);
  for (const l of linkGraph) if (l.internal && !seen.has(l.to) && !/\.(pdf|jpe?g|png|webp|gif|svg|zip|mp4|xml)(\?|$)/i.test(l.to)) queue.push(l.to);
  process.stdout.write(c.d(`\r  ${pages.size} URLs checked…`));
}
console.log('');
const html = [...pages.values()].filter((p) => p.title !== undefined && p.status === 200 && !(p.chain && p.chain.length)); // redirect sources are not pages

// ── 3. links ──
const redirecting = new Map([...pages.values()].filter((p) => p.chain?.length).map((p) => [p.url, p]));
const inlinks = {};
for (const l of linkGraph.filter((x) => x.internal)) {
  const target = pages.get(l.to); const dest = target?.chain?.length ? norm(target.chain[target.chain.length - 1].to) : l.to;
  (inlinks[dest] ||= new Set()).add(l.from);
}
for (const [u, p] of redirecting) {
  const from = [...new Set(linkGraph.filter((l) => l.to === u).map((l) => pathOf(l.from)))];
  if (!from.length) continue;
  const sev = p.loop ? 'ERROR' : p.chain.length > 1 ? 'ERROR' : 'WARNING';
  add(sev, 'LINKS', p.loop ? 'Redirect loop' : p.chain.length > 1 ? `Internal link goes through a redirect chain (${p.chain.length} hops)` : `Internal link points to a redirect (${p.chain[0].status})`,
    u, `→ ${p.chain[p.chain.length - 1]?.to} · linked from ${from.slice(0, 5).join(', ')}${from.length > 5 ? ` +${from.length - 5}` : ''}`);
}
const nofollowInt = linkGraph.filter((l) => l.internal && l.nofollow);
for (const [to, ls] of Object.entries(groupBy(nofollowInt, (l) => l.to))) add('WARNING', 'LINKS', 'nofollow on an internal link', to, `from ${[...new Set(ls.map((l) => pathOf(l.from)))].slice(0, 5).join(', ')}`);
const noText = linkGraph.filter((l) => !l.text);
for (const [from, ls] of Object.entries(groupBy(noText, (l) => l.from))) add('NOTICE', 'LINKS', `${ls.length} link(s) with no anchor text`, from, [...new Set(ls.map((l) => pathOf(l.raw)))].slice(0, 6).join(', '));
// crawl depth from homepage
const depth = { [norm(SITE + '/')]: 0 }; const bfs = [norm(SITE + '/')];
while (bfs.length) { const u = bfs.shift(); for (const l of linkGraph) if (l.from === u && l.internal && depth[l.to] == null && pages.get(l.to)?.status === 200) { depth[l.to] = depth[u] + 1; bfs.push(l.to); } }
for (const p of html) {
  p.depth = depth[p.url]; p.inlinks = (inlinks[p.url] || new Set()).size;
  if (p.depth > 3) add('NOTICE', 'LINKS', `Page is ${p.depth} clicks from the homepage (Semrush: more than 3)`, p.url);
  if (p.inlinks === 1 && pathOf(p.url) !== '/') add('NOTICE', 'LINKS', 'Only 1 internal page links here', p.url, `from ${[...inlinks[p.url]].map(pathOf).join(', ')}`);
}
if (EXTERNAL) {
  const ext = [...new Set(linkGraph.filter((l) => !l.internal).map((l) => l.to))].slice(0, 300);
  console.log(c.d(`  checking ${ext.length} external links…`));
  const res = await pool(ext, async (u) => { let r = await fetchChain(u, { method: 'HEAD', body: false }); if (!r.status || r.status === 405 || r.status === 403) r = await fetchChain(u); return r; }, 4);
  res.forEach((r, i) => {
    const st = r.status; if (st && st < 400) return;
    if (/facebook\.com|instagram\.com|linkedin\.com|x\.com|twitter\.com/i.test(ext[i]) && (st === 400 || st === 403 || st === 429 || r.error)) { add('NOTICE', 'LINKS', `External social link could not be checked (${st || r.error}; social sites block crawlers)`, ext[i]); return; }
    const from = [...new Set(linkGraph.filter((l) => l.to === ext[i]).map((l) => pathOf(l.from)))];
    add(st >= 400 && st !== 403 && st !== 429 ? 'ERROR' : 'WARNING', 'LINKS', `Broken external link (${st || r.error})`, ext[i], `on ${from.slice(0, 5).join(', ')}`);
  });
}

// ── 4. resources ──
const allRes = new Map();
for (const p of html) for (const r of p.resources || []) { if (!r.abs) continue; if (!allRes.has(r.abs)) allRes.set(r.abs, { ...r, on: new Set() }); allRes.get(r.abs).on.add(p.url); }
for (const p of html) {
  const mixed = /^https:/i.test(p.finalUrl || p.url) ? (p.resources || []).filter((r) => /^http:/i.test(r.abs)) : [];
  if (mixed.length) add('ERROR', 'RESOURCES', `Mixed content: ${mixed.length} http:// file(s) on an https page`, p.url, mixed.slice(0, 4).map((m) => `${m.kind} ${m.abs}`).join(' · '));
  const jsCss = (p.resources || []).filter((r) => r.kind === 'js' || r.kind === 'css').length;
  if (jsCss > 100) add('WARNING', 'RESOURCES', `Too many JavaScript and CSS files (${jsCss}, Semrush limit 100)`, p.url, '', 'platform');
}
const toCheck = [...allRes.values()].filter((r) => r.kind !== 'iframe' || internal(r.abs)).slice(0, 500);
console.log(c.d(`  checking ${toCheck.length} page files (JS, CSS, images)…`));
const resResults = await pool(toCheck, async (r) => { let x = await fetchChain(r.abs, { method: 'HEAD', body: false }); if (!x.status || x.status === 405 || x.status === 403) x = await fetchChain(r.abs, { body: true }); return x; }, 6);
resResults.forEach((x, i) => {
  const r = toCheck[i]; const st = x.status;
  if (st && st < 400) return;
  if (!st && x.error && !internal(r.abs)) return;  // third-party host refused a crawler; not a page problem
  const on = [...r.on].map(pathOf);
  add(st >= 400 ? 'ERROR' : 'WARNING', 'RESOURCES', `Broken ${r.kind.toUpperCase()} file (${st || x.error})`, r.abs, `on ${on.slice(0, 5).join(', ')}${on.length > 5 ? ` +${on.length - 5} pages` : ''}`, internal(r.abs) ? 'site' : 'site');
});

// ── 5. performance + on-page ──
const many = { gzip: [], ttfb: [], ratio: [], doctype: [] };   // site-wide platform items: one line each, not one per page
for (const p of html) {
  if (!p.encoding) many.gzip.push(p.url);
  if (p.ttfb > 1500) many.ttfb.push(`${pathOf(p.url)} ${p.ttfb} ms`);
  if (p.bytes > 2 * 1024 * 1024) add('WARNING', 'PERFORMANCE', `Large HTML: ${(p.bytes / 1048576).toFixed(1)} MB (Semrush limit 2 MB)`, p.url);
  const ratio = p.bytes ? p.textLen / p.bytes : 1;
  p.textRatio = ratio;
  if (ratio < 0.1) many.ratio.push(`${pathOf(p.url)} ${(ratio * 100).toFixed(1)}%`);
  if (!p.doctype) many.doctype.push(p.url);
  if (p.title && p.title.length < 30) add('NOTICE', 'ON-PAGE', `Title short: ${p.title.length} characters`, p.url, p.title);
  if (p.description && p.description.length < 70) add('NOTICE', 'ON-PAGE', `Meta description short: ${p.description.length} characters`, p.url, p.description);
  if (p.title && p.h1.length && p.h1.some((h) => h.toLowerCase() === p.title.toLowerCase())) add('NOTICE', 'ON-PAGE', 'H1 is identical to the title', p.url, p.title);
  const pth = new URL(p.url).pathname;
  if (/_/.test(pth)) add('NOTICE', 'ON-PAGE', 'Underscore in URL (Google prefers hyphens)', p.url, '', /privacy_policy|terms_conditions/.test(pth) ? 'platform' : 'site');
  if (/[A-Z]/.test(pth)) add('WARNING', 'ON-PAGE', 'Capital letters in URL', p.url);
  if (p.url.length > 115) add('NOTICE', 'ON-PAGE', `Long URL (${p.url.length} characters)`, p.url);
  if (new URL(p.url).search) add('NOTICE', 'ON-PAGE', 'URL with parameters is crawlable', p.url);
}
const ex = (a) => a.slice(0, 4).map((x) => (/^https?:/.test(x) ? pathOf(x) : x)).join(', ') + (a.length > 4 ? ` +${a.length - 4} more` : '');
if (many.gzip.length) add('WARNING', 'PERFORMANCE', `HTML not compressed (no gzip/brotli) on ${many.gzip.length} of ${html.length} pages`, SITE, ex(many.gzip), 'platform');
if (many.ttfb.length) add('WARNING', 'PERFORMANCE', `Slow server answer (TTFB over 1.5 s) on ${many.ttfb.length} pages`, SITE, ex(many.ttfb) + ' · one measurement from your connection; re-run before acting', 'platform');
if (many.ratio.length) add('NOTICE', 'PERFORMANCE', `Low text-to-HTML ratio (under 10%) on ${many.ratio.length} of ${html.length} pages`, SITE, ex(many.ratio) + ' · normal for GHL builder pages; only matters with thin content', 'platform');
if (many.doctype.length) add('WARNING', 'ON-PAGE', `Missing <!DOCTYPE html> on ${many.doctype.length} pages`, SITE, ex(many.doctype), 'platform');
// trailing-slash variants of a few money pages
for (const p of html.slice(0, 6).filter((x) => pathOf(x.url) !== '/')) {
  const r = await fetchChain(p.url + '/', { body: true });
  if (r.status === 200 && !r.chain.length) {
    const can = (cheerio.load(r.text)('link[rel="canonical"]').attr('href') || '');
    if (norm(can) !== p.url) add('WARNING', 'ON-PAGE', 'Trailing-slash duplicate without canonical to the main URL', p.url + '/', `canonical: ${can || 'none'}`, 'platform');
  }
}

// ── 6. structured data (Google's required / recommended fields) ──
const REQ = {
  Organization: { req: ['name'], rec: ['url', 'logo', 'sameAs'] },
  LocalBusiness: { req: ['name', 'address'], rec: ['telephone', 'url', 'image', 'openingHoursSpecification', 'priceRange', 'geo'] },
  RealEstateAgent: { req: ['name', 'address'], rec: ['telephone', 'url', 'image', 'priceRange'] },
  Article: { req: [], rec: ['headline', 'image', 'datePublished', 'dateModified', 'author'] },
  BlogPosting: { req: [], rec: ['headline', 'image', 'datePublished', 'dateModified', 'author'] },
  BreadcrumbList: { req: ['itemListElement'], rec: [] },
  FAQPage: { req: ['mainEntity'], rec: [] },
  Service: { req: ['name'], rec: ['provider', 'areaServed', 'serviceType'] },
  WebSite: { req: ['name', 'url'], rec: [] },
  WebPage: { req: ['name'], rec: ['url'] },
  Person: { req: ['name'], rec: [] },
};
const typesOf = (o) => [].concat(o['@type'] || []).map(String);
function flatten(x, out = []) { if (Array.isArray(x)) x.forEach((y) => flatten(y, out)); else if (x && typeof x === 'object') { if (x['@graph']) flatten(x['@graph'], out); if (x['@type']) out.push(x); } return out; }
for (const p of html) {
  for (const raw of p.jsonld || []) {
    let data; try { data = JSON.parse(raw); } catch (e) { add('ERROR', 'SCHEMA', 'Invalid JSON-LD (does not parse)', p.url, e.message.slice(0, 120)); continue; }
    const ctx = JSON.stringify(data['@context'] || (Array.isArray(data) ? data[0]?.['@context'] : '') || '');
    if (!/schema\.org/i.test(ctx)) add('WARNING', 'SCHEMA', 'JSON-LD without schema.org @context', p.url);
    for (const o of flatten(data)) {
      for (const t of typesOf(o)) {
        const rule = REQ[t] || (/(Business|Agent|Service)$/.test(t) && REQ.LocalBusiness);
        if (!rule) continue;
        const miss = rule.req.filter((f) => o[f] == null || o[f] === '' || (Array.isArray(o[f]) && !o[f].length));
        if (miss.length) add('ERROR', 'SCHEMA', `${t}: missing required field(s) ${miss.join(', ')}`, p.url);
        const missRec = rule.rec.filter((f) => o[f] == null || o[f] === '');
        if (missRec.length) add('NOTICE', 'SCHEMA', `${t}: missing recommended field(s) ${missRec.join(', ')}`, p.url);
        if (t === 'BreadcrumbList') [].concat(o.itemListElement || []).forEach((li, i) => { if (li.position == null || !(li.name || li.item?.name)) add('ERROR', 'SCHEMA', `BreadcrumbList item ${i + 1}: needs position and name`, p.url); });
        if (t === 'FAQPage') [].concat(o.mainEntity || []).forEach((q, i) => { if (!q.name || !q.acceptedAnswer?.text) add('ERROR', 'SCHEMA', `FAQPage question ${i + 1}: needs name and acceptedAnswer.text`, p.url); });
        if (/(Business|Agent)$/.test(t) && o.address && typeof o.address === 'object' && !o.address.addressLocality) add('WARNING', 'SCHEMA', `${t}: address has no addressLocality (city)`, p.url);
        if ((t === 'Article' || t === 'BlogPosting') && o.headline && String(o.headline).length > 110) add('WARNING', 'SCHEMA', `${t}: headline over 110 characters`, p.url);
        if (o.url && internal(o.url) && pages.get(norm(o.url))?.chain?.length) add('WARNING', 'SCHEMA', `${t}: url points to a redirect`, p.url, o.url);
      }
    }
  }
}

// ── 7. report ──
function groupBy(arr, fn) { const m = {}; for (const x of arr) (m[fn(x)] ||= []).push(x); return m; }
const order = { ERROR: 0, WARNING: 1, NOTICE: 2, PASS: 3 };
issues.sort((a, b) => order[a.severity] - order[b.severity] || a.area.localeCompare(b.area) || a.check.localeCompare(b.check));
const dir = reportDir(HERE, `audit-extra-${today}`);
const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
fs.writeFileSync(path.join(dir, 'issues.csv'), ['severity,area,check,url,detail,who_can_fix', ...issues.map((i) => [i.severity, i.area, i.check, i.url, i.detail, i.fix].map(esc).join(','))].join('\n'));
fs.writeFileSync(path.join(dir, 'pages.csv'), ['url,status,ttfb_ms,total_ms,html_kb,compressed,depth,internal_inlinks,text_to_html_pct,title_len,desc_len,h1_count',
  ...html.map((p) => [p.url, p.status, p.ttfb, p.total, Math.round(p.bytes / 1024), p.encoding || 'no', p.depth ?? '', p.inlinks ?? 0, ((p.textRatio || 0) * 100).toFixed(1), p.title?.length || 0, p.description?.length || 0, p.h1.length].map(esc).join(','))].join('\n'));
const cnt = (s, f) => issues.filter((i) => i.severity === s && (!f || i.fix === f)).length;
const L = [`# Extra site audit (Semrush-style checks) — ${SITE} — ${today}`, '',
  `Pages crawled: ${html.length} HTML pages (${pages.size} URLs incl. redirects) · links found: ${linkGraph.length} · page files checked: ${toCheck.length}${EXTERNAL ? ' · external links checked' : ''}`, '',
  '| | Errors | Warnings | Notices |', '|---|---|---|---|',
  `| Fixable on the site (GHL page/code) | ${cnt('ERROR', 'site')} | ${cnt('WARNING', 'site')} | ${cnt('NOTICE', 'site')} |`,
  `| GHL platform (cannot change from the site) | ${cnt('ERROR', 'platform')} | ${cnt('WARNING', 'platform')} | ${cnt('NOTICE', 'platform')} |`, '',
  'Run together with `.\\seo audit <project>` (titles, descriptions, H1, canonicals, sitemap, business details, orphans, images, PageSpeed, Search Console, SOP rules).', ''];
for (const sev of ['ERROR', 'WARNING', 'NOTICE', 'PASS']) {
  const list = issues.filter((i) => i.severity === sev); if (!list.length) continue;
  L.push(`## ${sev === 'PASS' ? 'Passed' : sev[0] + sev.slice(1).toLowerCase() + 's'} (${list.length})`, '', '| Area | Check | URL | Detail | Who fixes |', '|---|---|---|---|---|');
  for (const i of list) L.push(`| ${i.area} | ${i.check} | ${pathOf(i.url) || i.url} | ${String(i.detail).replace(/\|/g, '/')} | ${i.fix} |`);
  L.push('');
}
fs.writeFileSync(path.join(dir, 'report.md'), L.join('\n'));
console.log(`${c.r(cnt('ERROR') + ' errors')} · ${c.y(cnt('WARNING') + ' warnings')} · ${cnt('NOTICE')} notices · ${c.g(cnt('PASS') + ' passed')}  (${html.length} pages)`);
console.log(c.g(`Saved in ${path.relative(HERE, dir)}: report.md (read this) · issues.csv · pages.csv`));
