#!/usr/bin/env node
/* seo-audit.mjs — FULL-SITE SEO AUDIT, any website (read-only; nothing on the site is changed)
   Part of the SEO toolkit: one folder, many projects. Settings come from
     keys.env               shared keys (PageSpeed, Search Console, Bing)
     projects/<name>.env    the website: SITE, GSC_SITE, business name/phone/address, special checks
   RUN (PowerShell, in the toolkit folder):
     node seo-audit.mjs --project clehomebuyers                 crawl + all static checks (1–2 min)
     node seo-audit.mjs --project clehomebuyers --all --shots   everything (15–30 min)
     or simply:  .\seo audit clehomebuyers   /   .\seo audit-full clehomebuyers
   Single modules: --browser --shots --external --psi --gsc --bing
     --browser   real Chrome: opens every page, clicks buttons/links, checks forms and phone links
     --shots     with --browser: full-page screenshots of every page + every failed click
     --external  checks links to other websites
     --psi       PageSpeed mobile on the pages in PSI_PAGES
     --gsc       Search Console data (keys.env)     --bing   Bing Webmaster data (keys.env)
     --all       everything above (GSC/Bing only if their keys are set)
   Output: reports/<project>/audit-YYYY-MM-DD/
     report.md        findings by rule, PASS / WARN / FAIL with the evidence
     (plus the raw CSV/JSON files listed in the report)
   Extra pages nothing links to: projects/<name>.urls.txt (one URL per line).
   SOP-6 … SOP-9 are CLE Home Buyers rules: they run only with CLE_CHECKS=1 / SUBURB_PAGES / SNIPPET_PAGES.
*/
import * as cheerio from 'cheerio';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv, reportDir, list } from './lib/env.mjs';
import { googleToken, googleUserToken, gscClient } from './lib/google.mjs';
import { bingClient } from './lib/bing.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV_FILE = loadEnv(HERE);
const ARGS = new Set(process.argv.slice(2));
const ALL = ARGS.has('--all');
const FLAGS = { browser: ALL || ARGS.has('--browser'), shots: ARGS.has('--shots'), external: ALL || ARGS.has('--external'),
  psi: ALL || ARGS.has('--psi'), gsc: ARGS.has('--gsc') || (ALL && !!(process.env.GSC_SERVICE_ACCOUNT_FILE || process.env.GSC_OAUTH_CLIENT_FILE)), bing: ARGS.has('--bing') || (ALL && !!process.env.BING_API_KEY) };

/* ---------------- settings: from projects/<name>.env ---------------- */
if (!process.env.SITE) { console.log('\x1b[31mNo SITE set.\x1b[0m Make projects/<name>.env (copy projects/_template.env) and run with --project <name>.'); process.exit(1); }
const SITE = process.env.SITE.replace(/\/+$/, '');
const HOST = new URL(SITE).host;
const BRAND = process.env.BRAND || process.env.NAP_NAME || HOST;
const MAX_PAGES = Number(process.env.MAX_PAGES || 300);
const GSC_SITE = process.env.GSC_SITE || 'sc-domain:' + HOST.replace(/^www\./, '');
const BING_SITE = process.env.BING_SITE || SITE + '/';
const CONCURRENCY = 3;
const DELAY_MS = 250;
const UA = process.env.AUDIT_UA || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36 SEO-Audit/2.1';
// business details: checked against the LocalBusiness schema and the page (leave empty to skip a field)
const NAP = {
  name: process.env.NAP_NAME || '',
  phoneDigits: (process.env.NAP_PHONE || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''),
  street: process.env.NAP_STREET || '',   // the start is enough: "3681 Green R" matches "Green Rd" and "Green Road"
  suite: process.env.NAP_SUITE || '', city: process.env.NAP_CITY || '', region: process.env.NAP_REGION || '', zip: process.env.NAP_ZIP || '',
  url: process.env.NAP_URL || SITE
};
const OLD_PHONES = list(process.env.OLD_PHONES).map((x) => x.replace(/\D/g, ''));
const NOT_IN_SITEMAP = [/privacy/i, /terms/i, /thank-?you/i, /sitemap\.xml/i, /home-\d+/i];
const PSI_PAGES = list(process.env.PSI_PAGES, ['/']);
const WEST_SUBURBS = list(process.env.SUBURB_PAGES);     // CLE SOP-7 (empty = skip)
const SNIPPET_PAGES = list(process.env.SNIPPET_PAGES);   // CLE SOP-8 (empty = skip)
const NAV_SEL = process.env.NAV_SELECTOR || 'header, nav';
const FOOTER_SEL = process.env.FOOTER_SELECTOR || 'footer';
const CLE_CHECKS = process.env.CLE_CHECKS === '1';                // CLE SOP-6 + SOP-9 (best-time / cash-vs-traditional pages)
const IMG_MAX_BYTES = Number(process.env.IMG_MAX_KB || 200) * 1024;
/* ------------------------------------------------------ */

const wait = ms => new Promise(r => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);
const OUT = reportDir(HERE, `audit-${today}`);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

function norm(u, base = SITE) {
  try {
    const x = new URL(u, base);
    if (!/^https?:$/.test(x.protocol)) return null;
    x.hash = '';
    let p = x.pathname.replace(/\/{2,}/g, '/');
    if (p.length > 1) p = p.replace(/\/+$/, '');
    return `${x.protocol}//${x.host}${p}${x.search}`;
  } catch { return null; }
}
const isInternal = u => { try { return new URL(u).host === HOST; } catch { return false; } };
const pathOf = u => { try { const p = new URL(u).pathname; return p === '' ? '/' : p; } catch { return u; } };

async function fetchChain(url, method = 'GET') {
  const chain = []; let cur = url;
  for (let i = 0; i < 6; i++) {
    let res;
    try {
      res = await fetch(cur, { method, redirect: 'manual', headers: { 'user-agent': UA, accept: '*/*' }, signal: AbortSignal.timeout(25000) });
    } catch (e) { const c = e.cause || {}; return { url, finalUrl: cur, status: 0, error: [e.name === 'TimeoutError' ? 'no answer within 25s' : e.message, c.code, c.message].filter(Boolean).join(' · '), chain }; }
    const loc = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && loc) {
      chain.push({ url: cur, status: res.status, location: loc });
      cur = new URL(loc, cur).href; continue;
    }
    const headers = Object.fromEntries(res.headers.entries());
    let body = '';
    if (method === 'GET') { try { body = await res.text(); } catch (e) { return { url, finalUrl: cur, status: 0, error: 'body read failed: ' + (e.message || e), chain }; } }
    return { url, finalUrl: cur, status: res.status, headers, body, chain };
  }
  return { url, finalUrl: cur, status: 0, error: 'too many redirects', chain };
}

/* ---------- robots + sitemap ---------- */
async function getRobots() {
  const r = await fetchChain(`${SITE}/robots.txt`);
  const txt = r.status === 200 ? r.body : '';
  return { status: r.status, text: txt, sitemaps: [...txt.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(m => m[1]),
    disallow: [...txt.matchAll(/^\s*disallow:\s*(\S*)/gim)].map(m => m[1]).filter(Boolean) };
}
async function getSitemap(url, seen = new Set()) {
  if (seen.has(url)) return []; seen.add(url);
  const r = await fetchChain(url);
  if (r.status !== 200) return [{ loc: url, error: `sitemap HTTP ${r.status}` }];
  const $ = cheerio.load(r.body, { xmlMode: true });
  if ($('sitemapindex').length) {
    let all = [];
    for (const el of $('sitemap > loc').toArray()) all = all.concat(await getSitemap($(el).text().trim(), seen));
    return all;
  }
  return $('url').toArray().map(el => ({ loc: $(el).find('loc').text().trim(), lastmod: $(el).find('lastmod').text().trim() || null, source: url }));
}

/* ---------- page parsing ---------- */
function textOf($, root) {
  const c = root.clone();
  c.find('script,style,noscript,svg,iframe,template').remove();
  return c.text().replace(/\s+/g, ' ').trim();
}
function linkArea($, el) {
  const $el = $(el);
  if ($el.closest(NAV_SEL).length) return 'nav';
  if ($el.closest(FOOTER_SEL).length) return 'footer';
  return 'body';
}
function parsePage(url, html) {
  const $ = cheerio.load(html);
  const meta = n => $(`meta[name="${n}"]`).attr('content') ?? null;
  const prop = n => $(`meta[property="${n}"]`).attr('content') ?? null;
  const og = {}; $('meta[property^="og:"]').each((_, m) => { og[$(m).attr('property')] = $(m).attr('content'); });
  const tw = {}; $('meta[name^="twitter:"]').each((_, m) => { tw[$(m).attr('name')] = $(m).attr('content'); });
  const ids = new Set($('[id]').toArray().map(e => $(e).attr('id')));
  const ldBlocks = $('script[type="application/ld+json"]').toArray().map((s, i) => {
    const raw = $(s).html() || ''; let data = null, error = null;
    try { data = JSON.parse(raw); } catch (e) { error = e.message; }
    const types = [];
    const walk = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(walk);
      if (o['@type']) types.push(...[].concat(o['@type'])); if (o['@graph']) walk(o['@graph']);
      Object.values(o).forEach(v => typeof v === 'object' && walk(v)); };
    walk(data);
    return { index: i, inHead: $(s).closest('head').length > 0, types: [...new Set(types)], parseError: error, raw, data };
  });
  const links = $('a[href]').toArray().map(a => {
    const href = ($(a).attr('href') || '').trim();
    const abs = href.startsWith('#') ? null : norm(href, url);
    return { href, abs, internal: abs ? isInternal(abs) : false, text: $(a).text().replace(/\s+/g, ' ').trim().slice(0, 140),
      rel: $(a).attr('rel') || '', area: linkArea($, a), hashOnly: href.startsWith('#') && href.length > 1,
      hashTargetExists: href.startsWith('#') && href.length > 1 ? ids.has(decodeURIComponent(href.slice(1))) : null };
  });
  const images = $('img').toArray().map(img => {
    const $i = $(img); const style = $i.attr('style') || '';
    return { src: norm($i.attr('src') || $i.attr('data-src') || '', url), alt: $i.attr('alt') ?? null,
      width: $i.attr('width') || null, height: $i.attr('height') || null, aspectRatioCss: /aspect-ratio/i.test(style),
      loading: $i.attr('loading') || null, area: linkArea($, img) };
  });
  const htmlU = html.replace(/\\u002F/gi, '/');
  const bgImages = [...htmlU.matchAll(/background(?:-image)?\s*:[^;"']*url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)].map(m => norm(m[1], url)).filter(u => u && !/\/u002F|\\u002F/i.test(u));
  const headScripts = $('head script[src]').toArray().map(s => ({ src: $(s).attr('src'), async: $(s).is('[async]'), defer: $(s).is('[defer]'), type: $(s).attr('type') || '' }));
  const bodyRoot = $('body').clone(); bodyRoot.find(NAV_SEL).remove(); bodyRoot.find(FOOTER_SEL).remove();
  const bodyText = textOf($, bodyRoot);
  const fullText = textOf($, $('body'));
  const phonesFound = [...new Set([...html.matchAll(/(?:\+?1[\s.-]?)?\(?\b(\d{3})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})\b/g)].map(m => m[1] + m[2] + m[3]))]
    .filter(p => /^[2-9]\d{2}[2-9]/.test(p));
  return {
    title: $('title').first().text().trim() || null,
    titleCount: $('title').length,
    metaDescription: meta('description'),
    metaRobots: meta('robots'),
    metaKeywords: meta('keywords'),
    canonicals: $('link[rel="canonical"]').toArray().map(l => norm($(l).attr('href') || '', url)),
    lang: $('html').attr('lang') || null,
    viewport: meta('viewport'),
    og, twitter: tw,
    h1: $('h1').toArray().map(h => $(h).text().replace(/\s+/g, ' ').trim()),
    h2: $('h2').toArray().map(h => $(h).text().replace(/\s+/g, ' ').trim()),
    h3Count: $('h3').length,
    wordCountBody: bodyText ? bodyText.split(' ').length : 0,
    bodyText,
    links, images, bgImages, headScripts,
    iframes: $('iframe').toArray().map(f => $(f).attr('src')),
    jsonld: ldBlocks,
    todoMarkers: (html.match(/TODO:/g) || []).length,
    placeholders: [...new Set((html.match(/\{\{\s*[\w.-]+\s*\}\}/g) || []))].slice(0, 20),
    phonesFound,
    oldPhonesVisible: OLD_PHONES.filter(p => fullText.replace(/\D/g, '').includes(p) || $('a[href^="tel:"]').toArray().some(a => ($(a).attr('href') || '').replace(/\D/g, '').endsWith(p))),
    oldPhonesInSource: OLD_PHONES.filter(p => html.replace(/\D/g, '').includes(p)),
    mentionsAddress: !!NAP.street && fullText.includes(NAP.street) && (!NAP.zip || fullText.includes(NAP.zip)),
    detailsFaqCount: $('details summary').length,
    htmlBytes: Buffer.byteLength(html)
  };
}

/* ---------- crawl ---------- */
async function crawl(seeds) {
  const queue = [...new Set(seeds.map(s => norm(s)).filter(Boolean))];
  const seen = new Set(queue); const pages = {};
  async function worker() {
    while (queue.length && Object.keys(pages).length < MAX_PAGES) {
      const u = queue.shift();
      const r = await fetchChain(u);
      const rec = { url: u, status: r.status, finalUrl: r.finalUrl, redirectChain: r.chain, error: r.error || null,
        xRobotsTag: r.headers?.['x-robots-tag'] || null, contentType: r.headers?.['content-type'] || null };
      if (r.status === 200 && /html/i.test(rec.contentType || '')) {
        Object.assign(rec, parsePage(r.finalUrl, r.body));
        for (const l of rec.links) if (l.internal && l.abs && !seen.has(l.abs) && !/\/cdn-cgi\//.test(l.abs) && !/\.(pdf|jpe?g|png|webp|svg|gif|xml|zip)$/i.test(l.abs)) { seen.add(l.abs); queue.push(l.abs); }
      }
      pages[u] = rec; log(rec.status, pathOf(u), rec.title ? '· ' + rec.title.slice(0, 60) : '');
      await wait(DELAY_MS);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return pages;
}

/* ---------- helpers for analysis ---------- */
function shingles(text, n = 6) {
  const w = text.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
  const s = new Set(); for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(' ')); return s;
}
function overlap(a, b) {
  if (!a.size || !b.size) return { jaccard: 0, containment: 0 };
  let inter = 0; for (const x of a) if (b.has(x)) inter++;
  return { jaccard: inter / (a.size + b.size - inter), containment: inter / Math.min(a.size, b.size) };
}
const csv = rows => rows.map(r => r.map(v => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');
const pct = x => (x * 100).toFixed(0) + '%';
const findBy = (pages, frag) => Object.values(pages).find(p => p.links && pathOf(p.url).includes(frag));

/* ---------- main ---------- */
(async () => {
  log('Site:', SITE);
  log(ENV_FILE ? `Settings loaded from ${ENV_FILE}${''}` : 'No keys.env found in the toolkit folder: Search Console, Bing and the PageSpeed key are OFF');
  const keepAlive = setInterval(() => {}, 60000);
  process.on('beforeExit', () => { if (!globalThis.__auditDone) { console.error('\nThe audit stopped before finishing (a request never answered). Run it again; if it repeats, send me the last lines.'); process.exitCode = 3; } });
  log('Modules:', Object.entries(FLAGS).filter(([, v]) => v).map(([k]) => k).join(', ') || 'crawl only');
  const robots = await getRobots(); log('robots.txt', robots.status);
  if (!robots.status) {
    const home = await fetchChain(SITE + '/');
    if (!home.status) {
      console.error(`\nThe site is not answering this computer (${home.error || 'connection refused'}).
Most likely the site's firewall is blocking you after the last run. Check: open ${SITE} in your normal browser.
 - If it opens: wait 30-60 minutes, then run again (and set BROWSER_DELAY_MS=6000 in keys.env).
 - If it does not open either: the site or your internet is down right now.`);
      clearInterval(keepAlive); globalThis.__auditDone = true; process.exit(2);
    }
  }
  const smUrls = robots.sitemaps.length ? robots.sitemaps : [`${SITE}/sitemap.xml`];
  let sitemap = []; for (const s of smUrls) sitemap = sitemap.concat(await getSitemap(s));
  log('sitemap entries:', sitemap.length);
  /* Search Console first: its page list can reveal URLs the sitemap and links miss */
  let gsc = null, gscApi = null;
  if (FLAGS.gsc) {
    try {
      const GSC_SCOPES = ['https://www.googleapis.com/auth/webmasters.readonly', 'openid', 'email'];
      let auth;
      if (process.env.GSC_OAUTH_CLIENT_FILE) auth = await googleUserToken(path.resolve(HERE, process.env.GSC_OAUTH_CLIENT_FILE), path.join(HERE, 'gsc-token.json'), GSC_SCOPES);
      else if (process.env.GSC_SERVICE_ACCOUNT_FILE) auth = await googleToken(path.resolve(HERE, process.env.GSC_SERVICE_ACCOUNT_FILE), [GSC_SCOPES[0]]);
      else throw new Error('Set GSC_OAUTH_CLIENT_FILE (or GSC_SERVICE_ACCOUNT_FILE) in keys.env');
      const { token, email } = auth;
      gscApi = gscClient(token, GSC_SITE); log('GSC connected as', email);
      const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
      gsc = { site: GSC_SITE, account: email, ranges: { d90: [day(93), day(3)], last28: [day(31), day(3)], prev28: [day(59), day(32)] } };
      gsc.sitemaps = (await gscApi.sitemaps()).sitemap || [];
      gsc.pages90 = await gscApi.searchAnalytics(...gsc.ranges.d90, ['page']);
      gsc.pageQueries90 = await gscApi.searchAnalytics(...gsc.ranges.d90, ['page', 'query']);
      gsc.pagesLast28 = await gscApi.searchAnalytics(...gsc.ranges.last28, ['page']);
      gsc.pagesPrev28 = await gscApi.searchAnalytics(...gsc.ranges.prev28, ['page']);
      log('GSC rows:', gsc.pages90.length, 'pages,', gsc.pageQueries90.length, 'page+query');
    } catch (e) { gsc = { error: String(e.message || e) }; log('GSC error:', gsc.error); }
  }
  const extra = fs.existsSync(path.join(HERE, 'projects', process.env.PROJECT + '.urls.txt')) ? fs.readFileSync(path.join(HERE, 'projects', process.env.PROJECT + '.urls.txt'), 'utf8').split(/\r?\n/).map(x => x.trim()).filter(x => /^https?:/.test(x)) : [];
  const gscSeeds = (gsc?.pages90 || []).map(r => r.page).filter(u => { try { return new URL(u).host === HOST; } catch { return false; } });
  const pages = await crawl([SITE + '/', ...sitemap.filter(s => s.loc && !s.error && !/sitemap\.xml$/i.test(s.loc)).map(s => s.loc), ...gscSeeds, ...extra]);
  const html = Object.values(pages).filter(p => p.status === 200 && p.title !== undefined);

  /* inbound link graph */
  const inlinks = {}; for (const p of html) inlinks[p.url] = [];
  for (const p of html) for (const l of p.links) {
    if (!l.internal || !l.abs || l.abs === p.url || /\/cdn-cgi\//.test(l.abs)) continue;
    (inlinks[l.abs] ||= []).push({ from: p.url, text: l.text, area: l.area });
  }
  const inlinkStats = u => { const L = inlinks[u] || []; const srcs = new Set(L.map(x => x.from));
    const bodySrcs = new Set(L.filter(x => x.area === 'body').map(x => x.from));
    return { total: L.length, sourcePages: srcs.size, bodySourcePages: bodySrcs.size }; };

  /* images: size + type */
  const imgSet = new Map();
  for (const p of html) for (const i of [...p.images.map(x => ({ ...x, kind: 'img' })), ...p.bgImages.map(src => ({ src, kind: 'background' }))]) {
    if (!i.src) continue; if (!imgSet.has(i.src)) imgSet.set(i.src, { src: i.src, pages: new Set(), kinds: new Set() });
    imgSet.get(i.src).pages.add(p.url); imgSet.get(i.src).kinds.add(i.kind);
  }
  log('checking', imgSet.size, 'images');
  for (const im of imgSet.values()) {
    const r = await fetchChain(im.src, 'HEAD');
    im.status = r.status; im.bytes = Number(r.headers?.['content-length'] || 0) || null; im.type = r.headers?.['content-type'] || null;
    await wait(80);
  }

  /* similarity */
  const content = html.filter(p => p.bodyText && p.wordCountBody > 80 && !NOT_IN_SITEMAP.some(rx => rx.test(pathOf(p.url))));
  const sh = new Map(content.map(p => [p.url, shingles(p.bodyText)]));
  const sims = [];
  for (let i = 0; i < content.length; i++) for (let j = i + 1; j < content.length; j++) {
    const o = overlap(sh.get(content[i].url), sh.get(content[j].url));
    if (o.containment >= 0.1) sims.push({ a: content[i].url, b: content[j].url, ...o });
  }
  sims.sort((x, y) => y.containment - x.containment);

  /* optional PageSpeed */
  let psi = null;
  if (FLAGS.psi) {
    psi = {};
    for (const pth of PSI_PAGES) {
      const u = SITE + (pth === '/' ? '/' : pth);
      const api = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&url=${encodeURIComponent(u)}${process.env.PSI_KEY ? '&key=' + process.env.PSI_KEY : ''}`;
      log('PageSpeed', pth);
      try {
        const j = await (await fetch(api)).json();
        const a = j.lighthouseResult?.audits || {}; const f = j.loadingExperience?.metrics || {};
        psi[pth] = { error: j.error?.message || null, perfScore: j.lighthouseResult?.categories?.performance?.score ?? null,
          lab: { LCP_ms: a['largest-contentful-paint']?.numericValue, CLS: a['cumulative-layout-shift']?.numericValue, TBT_ms: a['total-blocking-time']?.numericValue },
          field: { LCP_ms: f.LARGEST_CONTENTFUL_PAINT_MS?.percentile ?? null, CLS: f.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile != null ? f.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100 : null, INP_ms: f.INTERACTION_TO_NEXT_PAINT?.percentile ?? null },
          lcpElement: a['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node?.snippet || null };
      } catch (e) { psi[pth] = { error: String(e) }; }
    }
  }

  /* Search Console URL inspection for every crawled page */
  if (gscApi && gsc && !gsc.error) {
    gsc.inspection = {};
    for (const p of html) {
      try { const j = await gscApi.inspect(p.url); gsc.inspection[p.url] = j.inspectionResult || j; }
      catch (e) { gsc.inspection[p.url] = { error: String(e.message || e) }; }
      log('GSC inspect', pathOf(p.url), gsc.inspection[p.url]?.indexStatusResult?.coverageState || gsc.inspection[p.url]?.error || '');
      await wait(300);
    }
  }

  /* Bing Webmaster */
  let bing = null;
  if (FLAGS.bing) {
    bing = { site: BING_SITE };
    try {
      if (!process.env.BING_API_KEY) throw new Error('BING_API_KEY not set in keys.env');
      const call = bingClient(process.env.BING_API_KEY, BING_SITE);
      for (const m of ['GetPageStats', 'GetQueryStats', 'GetCrawlIssues', 'GetFeeds', 'GetUrlSubmissionQuota', 'GetCrawlStats']) {
        try { bing[m] = await call(m); } catch (e) { bing[m] = { error: String(e.message || e) }; }
      }
      bing.urlInfo = {};
      for (const p of html) {
        for (let a = 1; a <= 3; a++) {
          try { bing.urlInfo[p.url] = await call('GetUrlInfo', { url: p.url }); break; }
          catch (e) { bing.urlInfo[p.url] = { error: String(e.message || e) }; if (!/Throttle/i.test(e.message) || a === 3) break; await wait(5000 * a); }
        }
        await wait(1200);
      }
      log('Bing done');
    } catch (e) { bing.error = String(e.message || e); log('Bing error:', bing.error); }
  }

  /* external links */
  let external = null;
  if (FLAGS.external) {
    const ext = new Map();
    for (const p of html) for (const l of p.links) if (l.abs && !l.internal) { if (!ext.has(l.abs)) ext.set(l.abs, new Set()); ext.get(l.abs).add(p.url); }
    log('checking', ext.size, 'external links');
    external = [];
    const list = [...ext.entries()];
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (list.length) {
        const [u, from] = list.shift();
        let r = await fetchChain(u, 'HEAD'); if (!r.status || r.status === 405 || r.status === 403) r = await fetchChain(u, 'GET');
        external.push({ url: u, status: r.status, finalUrl: r.finalUrl, redirects: r.chain.length, error: r.error || null, pages: [...from] });
      }
    }));
  }

  /* browser mode */
  let browser = null;
  if (FLAGS.browser) {
    const { runBrowser } = await import('./lib/browser.mjs');
    try { browser = await runBrowser(html.map(p => p.url), { outDir: OUT, shots: FLAGS.shots, host: HOST, phoneDigits: NAP.phoneDigits, log }); }
    catch (e) { browser = [{ fatal: String(e.message || e) }]; log('browser error:', e.message); }
  }

  /* ---------------- checks ---------------- */
  const R = []; const add = (sop, level, msg, evidence = '') => R.push({ sop, level, msg, evidence });
  const smLocs = new Set(sitemap.filter(s => s.loc && !s.error).map(s => norm(s.loc)));

  // SOP-2 sitemap
  add('SOP-2', 'INFO', `Sitemap has ${sitemap.length} entries; crawl found ${html.length} HTML pages.`);
  for (const s of sitemap) {
    if (s.error) { add('SOP-2', 'FAIL', 'Sitemap could not be read', `${s.loc}: ${s.error}`); continue; }
    const n = norm(s.loc); const p = pages[n];
    if (/\/\/sitemap\.xml$/i.test(s.loc)) add('SOP-2', 'INFO', 'Sitemap lists //sitemap.xml: added by GHL automatically, cannot be removed, harmless', s.loc);
    else if (/sitemap\.xml$/i.test(s.loc)) add('SOP-2', 'WARN', 'Sitemap lists a sitemap/non-page URL', s.loc);
    if (NOT_IN_SITEMAP.some(rx => rx.test(pathOf(s.loc))) && !/sitemap/i.test(s.loc)) add('SOP-2', 'FAIL', 'Page that should not be in the sitemap', s.loc);
    if (p && p.redirectChain?.length) add('SOP-2', 'FAIL', 'Sitemap URL redirects', `${s.loc} → ${p.finalUrl}`);
    if (p && p.status && p.status !== 200) add('SOP-2', 'FAIL', `Sitemap URL returns ${p.status}`, s.loc);
    if (p && (/noindex/i.test(p.metaRobots || '') || /noindex/i.test(p.xRobotsTag || ''))) add('SOP-2', 'FAIL', 'Noindexed URL listed in sitemap', s.loc);
  }
  for (const p of html) {
    const pt = pathOf(p.url);
    const indexable = !/noindex/i.test(p.metaRobots || '') && !NOT_IN_SITEMAP.some(rx => rx.test(pt));
    if (indexable && !smLocs.has(p.url)) add('SOP-2', 'FAIL', 'Indexable page missing from sitemap', p.url);
  }
  if (!robots.sitemaps.length) add('SOP-2', 'WARN', 'robots.txt does not reference the sitemap');
  for (const d of robots.disallow) add('SOP-2', 'INFO', 'robots.txt Disallow', d);

  // SOP-1 indexability, canonical, inlinks, duplicates
  for (const p of html) {
    const pt = pathOf(p.url); if (NOT_IN_SITEMAP.some(rx => rx.test(pt))) continue;
    if (p.canonicals.length === 0) add('SOP-1', 'FAIL', 'No canonical tag', p.url);
    if (p.canonicals.length > 1) add('SOP-1', new Set(p.canonicals).size > 1 ? 'FAIL' : 'WARN', `${p.canonicals.length} canonical tags${new Set(p.canonicals).size > 1 ? ' pointing to DIFFERENT URLs' : ' (same URL twice)'}`, `${p.url} → ${p.canonicals.join(' | ')}`);
    if (p.canonicals.length && p.canonicals[0] !== p.url) add('SOP-1', 'FAIL', 'Canonical points elsewhere', `${p.url} → ${p.canonicals[0]}`);
    if (/noindex/i.test(p.metaRobots || '')) add('SOP-1', 'FAIL', 'Page is noindex', p.url);
    const st = inlinkStats(p.url);
    if (st.bodySourcePages < 3) add('SOP-1', st.sourcePages < 3 ? 'FAIL' : 'WARN',
      `Only ${st.bodySourcePages} pages link here from body copy (${st.sourcePages} incl. menu/footer); SOP min = 3`, p.url);
    const weak = (inlinks[p.url] || []).filter(l => /^(click here|here|read more|learn more|more)$/i.test(l.text));
    if (weak.length) add('SOP-1', 'WARN', `${weak.length} inbound links with non-descriptive anchor text`, p.url);
  }
  for (const s of sims.filter(s => s.containment >= 0.3)) add('SOP-1/7', 'FAIL', `Pages share ${pct(s.containment)} of body text (similarity gate 30%)`, `${pathOf(s.a)} ↔ ${pathOf(s.b)}`);
  for (const s of sims.filter(s => s.containment >= 0.15 && s.containment < 0.3)) add('SOP-1/7', 'WARN', `Pages share ${pct(s.containment)} of body text`, `${pathOf(s.a)} ↔ ${pathOf(s.b)}`);

  // SOP-3 static performance signals
  for (const p of html) {
    const noDims = p.images.filter(i => !(i.width && i.height) && !i.aspectRatioCss && i.area === 'body');
    if (noDims.length) add('SOP-3', 'WARN', `${noDims.length} images without width/height (CLS)`, p.url);
    const blocking = p.headScripts.filter(s => !s.async && !s.defer && !/json|module/i.test(s.type));
    if (blocking.length) add('SOP-3', 'WARN', `${blocking.length} render-blocking scripts in <head>`, `${pathOf(p.url)}: ${blocking.map(b => b.src).slice(0, 4).join(', ')}`);
  }
  for (const im of imgSet.values()) {
    if (im.bytes && im.bytes > IMG_MAX_BYTES) add('SOP-3', 'WARN', `Image ${(im.bytes / 1024).toFixed(0)} KB (> 200 KB)${im.type && !/webp|avif|svg/.test(im.type) ? ', not WebP' : ''}`, `${im.src} (on ${im.pages.size} page/s)`);
    if (im.status && im.status >= 400) add('SOP-3', 'FAIL', `Broken image (${im.status})`, im.src);
  }
  if (psi) for (const [pth, v] of Object.entries(psi)) {
    if (v.error) { add('SOP-3', 'WARN', 'PageSpeed failed', `${pth}: ${v.error}`); continue; }
    if (v.perfScore == null) { add('SOP-3', 'WARN', 'PageSpeed returned no score (Google-side hiccup); re-test this page by hand', pth); continue; }
    const lcp = v.field.LCP_ms ?? v.lab.LCP_ms, cls = v.field.CLS ?? v.lab.CLS ?? null, inp = v.field.INP_ms;
    const ok = (lcp ?? 9e9) < 2500 && (cls ?? 0) < 0.1 && (inp == null || inp < 200);
    add('SOP-3', ok ? 'PASS' : 'FAIL', `PSI mobile ${pth}: LCP ${lcp ? (lcp / 1000).toFixed(2) + 's' : '?'} · CLS ${cls != null ? cls.toFixed(3) : '?'} · INP ${inp ?? 'n/a'}ms · score ${Math.round(v.perfScore * 100)} (${v.field.LCP_ms != null ? 'real-user data' : 'lab test, no real-user data yet'})`, v.lcpElement || '');
  }

  // SOP-4 schema
  let faqPages = 0; let lbChecked = false;
  for (const p of html) {
    const faq = p.jsonld.filter(b => b.types.includes('FAQPage'));
    if (faq.length) faqPages++;
    if (faq.length > 1) add('SOP-4', 'FAIL', `${faq.length} FAQPage blocks on one page (duplicate)`, p.url);
    for (const b of p.jsonld.filter(b => b.parseError)) add('SOP-4', 'FAIL', 'JSON-LD parse error', `${p.url}: ${b.parseError}`);
    const lb = p.jsonld.flatMap(b => { const out = []; const walk = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(walk);
      if ([].concat(o['@type'] || []).some(t => /LocalBusiness|RealEstate/i.test(t))) out.push(o); Object.values(o).forEach(walk); }; walk(b.data); return out; });
    for (const o of lb.filter(o => o.name || o.telephone)) {
      const tel = String(o.telephone || '').replace(/\D/g, '').slice(-10);
      const a = o.address || {};
      const errs = [];
      if (NAP.name && o.name !== NAP.name) errs.push(`name="${o.name}"`);
      if (NAP.phoneDigits && tel && tel !== NAP.phoneDigits) errs.push(`telephone=${o.telephone}`);
      if (NAP.street && a.streetAddress && !String(a.streetAddress).startsWith(NAP.street)) errs.push(`street=${a.streetAddress}`);
      if (NAP.zip && a.postalCode && String(a.postalCode) !== NAP.zip) errs.push(`zip=${a.postalCode}`);
      if (o.url && norm(o.url) !== norm(NAP.url)) errs.push(`url=${o.url}`);
      if (errs.length) add('SOP-4', 'FAIL', 'LocalBusiness field mismatch', `${pathOf(p.url)}: ${errs.join(', ')}`);
      if (lbChecked) continue; lbChecked = true;
      if (!o.logo) add('SOP-5', 'WARN', 'LocalBusiness has no logo', pathOf(p.url));
      if (!o.image) add('SOP-5', 'WARN', 'LocalBusiness has no image', pathOf(p.url));
      if (!o.sameAs || ![].concat(o.sameAs).length) add('SOP-5', 'WARN', 'LocalBusiness has no sameAs', pathOf(p.url));
      if (!o.founder) add('SOP-5', 'INFO', 'No founder in LocalBusiness yet', 'site-wide');
    }
    const stray = p.jsonld.filter(b => !b.inHead && !b.types.some(t => /LocalBusiness/i.test(t)) && !b.types.includes('FAQPage'));
    if (stray.length) add('SOP-4', 'WARN', `${stray.length} JSON-LD block(s) in page body besides business/FAQ: ${stray.map(s => s.types.join('+')).join(', ')}`, p.url);
  }
  add('SOP-4', 'INFO', `${faqPages} of ${html.length} pages carry a FAQPage block.`);

  // SOP-5 OG + TODO + placeholders
  const ogImgs = {}; for (const p of html) { const i = p.og['og:image']; if (i) (ogImgs[i] ||= []).push(p.url); }
  for (const [img, us] of Object.entries(ogImgs)) if (us.length > 2) add('SOP-5', 'WARN', `Same og:image on ${us.length} pages (SOP-5: one per money page)`, img);
  for (const p of html) {
    if (!p.og['og:image']) add('SOP-5', 'WARN', 'No og:image', p.url);
    if (p.og['og:url'] && norm(p.og['og:url']) !== p.url) add('SOP-5', 'FAIL', 'og:url does not match page', `${p.url} → ${p.og['og:url']}`);
    if (p.todoMarkers) add('SOP-5', 'FAIL', `${p.todoMarkers} "TODO:" markers in page source`, p.url);
    if (p.placeholders.length) add('ALL', 'FAIL', 'Unfilled {{placeholders}} in page', `${p.url}: ${p.placeholders.join(' ')}`);
  }

  // SOP-6 best time page
  const bt = findBy(pages, 'best-time-to-sell');
  if (bt && CLE_CHECKS) {
    add('SOP-6', bt.title && bt.title.length <= 60 ? 'PASS' : 'FAIL', `Title ${bt.title?.length} chars: "${bt.title}"`);
    add('SOP-6', /ohio/i.test(bt.title || '') ? 'PASS' : 'FAIL', 'Title covers the Ohio intent');
    add('SOP-6', bt.h2.some(h => /best time to sell a house in ohio/i.test(h)) ? 'PASS' : 'FAIL', 'H2 "Best Time to Sell a House in Ohio" present');
    if (/2027/.test(bt.title || '')) add('SOP-6', 'WARN', 'Title claims 2027 data: only OK if the page has 2027 data');
    const trends = findBy(pages, 'market-trends');
    add('SOP-6', bt.links.some(l => l.area === 'body' && l.abs && /market-trends/.test(l.abs)) ? 'PASS' : 'FAIL', 'Links to the market trends page from body copy');
    if (trends) add('SOP-6', trends.links.some(l => l.area === 'body' && l.abs && /best-time-to-sell/.test(l.abs)) ? 'PASS' : 'FAIL', 'Trends page links back from body copy');
  }

  // SOP-7 west suburbs
  for (const s of WEST_SUBURBS) {
    const p = Object.values(pages).find(x => x.links && pathOf(x.url).endsWith('-' + s)); if (!p || !p.title) { add('SOP-7', 'WARN', `No page found for ${s}`); continue; }
    const name = s.replace('-', ' ');
    add('SOP-7', new RegExp('^sell your ' + name, 'i').test(p.title) ? 'PASS' : 'WARN', `Title leads with suburb: "${p.title}" (${p.title.length})`, p.url);
    const fromSituation = new Set((inlinks[p.url] || []).filter(l => l.area === 'body' && /\/sell-(house|rental|probate|inherited|vacant)/.test(pathOf(l.from))).map(l => l.from));
    add('SOP-7', fromSituation.size >= 3 ? 'PASS' : 'FAIL', `${fromSituation.size} contextual links from situation pages (need ≥3)`, p.url);
    const toSituation = p.links.filter(l => l.area === 'body' && l.abs && /\/sell-(house-as-is|inherited|house-needs|house-foreclosure|rental|probate|house-during|vacant)/.test(l.abs));
    add('SOP-7', toSituation.length ? 'PASS' : 'FAIL', `${toSituation.length} links out to situation pages`, p.url);
    add('SOP-7', p.detailsFaqCount >= 3 ? 'PASS' : 'WARN', `${p.detailsFaqCount} on-page FAQ items`, p.url);
  }

  // SOP-8 snippet pages
  for (const s of SNIPPET_PAGES) {
    const p = Object.values(pages).find(x => x.links && pathOf(x.url).includes(s) && /sell/.test(pathOf(x.url))); if (!p || !p.title) continue;
    add('SOP-8', p.title.length <= 60 ? 'PASS' : 'FAIL', `Title ${p.title.length} chars: "${p.title}"`, p.url);
    add('SOP-8', (p.metaDescription || '').length && (p.metaDescription || '').length <= 155 ? 'PASS' : 'FAIL', `Meta description ${(p.metaDescription || '').length} chars`, p.url);
  }

  // SOP-9 cash vs traditional
  const cv = findBy(pages, 'cash-vs-traditional');
  if (cv && CLE_CHECKS) {
    const ranks = html.filter(p => /how-to-sell|what-determines|what-affects|cash-vs|best-time|how-long|market-trends|growing-fastest/.test(pathOf(p.url)))
      .map(p => ({ u: p.url, n: inlinkStats(p.url).sourcePages })).sort((a, b) => b.n - a.n);
    const pos = ranks.findIndex(r => r.u === cv.url) + 1;
    add('SOP-9', pos && pos <= 3 ? 'PASS' : 'FAIL', `Cash vs traditional is #${pos} most internally linked guide (${inlinkStats(cv.url).sourcePages} linking pages)`);
    const home = pages[norm(SITE + '/')];
    if (home?.links) add('SOP-9', home.links.some(l => l.area === 'body' && l.abs && /cash-vs-traditional/.test(l.abs)) ? 'PASS' : 'FAIL', 'Homepage links to it from body copy (not only the footer)');
  }

  // General on-page
  const titles = {}, descs = {};
  for (const p of html) {
    const pt = pathOf(p.url); if (NOT_IN_SITEMAP.some(rx => rx.test(pt))) continue;
    if (!p.title) add('ON-PAGE', 'FAIL', 'Missing title', p.url); else (titles[p.title] ||= []).push(p.url);
    if (p.titleCount > 1) add('ON-PAGE', 'FAIL', `${p.titleCount} <title> tags (GHL SEO title + one in a code block)`, pt);
    if (p.title && p.title.length > 60) add('ON-PAGE', 'WARN', `Title ${p.title.length} chars (>60 may truncate)`, `${pt}: ${p.title}`);
    if (!p.metaDescription) add('ON-PAGE', 'FAIL', 'Missing meta description', p.url); else (descs[p.metaDescription] ||= []).push(p.url);
    if (p.metaDescription && p.metaDescription.length > 155) add('ON-PAGE', 'WARN', `Meta description ${p.metaDescription.length} chars`, pt);
    if (p.h1.length !== 1) add('ON-PAGE', p.h1.length ? 'WARN' : 'FAIL', `${p.h1.length} H1 tags`, `${pt}: ${p.h1.join(' | ')}`);
    if (p.wordCountBody < 300) add('ON-PAGE', 'WARN', `Thin body copy (${p.wordCountBody} words outside header/footer)`, pt);
    const noAlt = p.images.filter(i => i.alt == null); if (noAlt.length) add('ON-PAGE', 'WARN', `${noAlt.length} images missing alt`, pt);
    const dead = p.links.filter(l => l.hashOnly && l.hashTargetExists === false);
    if (dead.length) add('ON-PAGE', 'FAIL', `${dead.length} in-page # links with no target on this page`, `${pt}: ${[...new Set(dead.map(d => `${d.href} (${d.text})`))].slice(0, 8).join(', ')}`);
    if (p.links.length > 300) add('ON-PAGE', 'WARN', `${p.links.length} links on page`, pt);
    if (p.oldPhonesVisible.length) add('NAP', 'FAIL', `Old phone number visible or in a tel: link: ${p.oldPhonesVisible.join(', ')}`, pt);
    else if (p.oldPhonesInSource.length) add('NAP', 'WARN', `Old phone number only in HTML comments/code (not shown, but readable in page source): ${p.oldPhonesInSource.join(', ')}`, pt);
    const otherPhones = p.phonesFound.filter(x => x !== NAP.phoneDigits && !OLD_PHONES.includes(x));
    if (NAP.phoneDigits && otherPhones.length) add('NAP', 'WARN', `Other phone-like numbers: ${otherPhones.join(', ')}`, pt);
    if (!p.lang) add('ON-PAGE', 'WARN', 'No <html lang>', pt);
    if (!p.viewport) add('ON-PAGE', 'FAIL', 'No meta viewport (phones show the desktop layout)', pt);
  }
  for (const [t, us] of Object.entries(titles)) if (us.length > 1) add('ON-PAGE', 'FAIL', `Duplicate title on ${us.length} pages: "${t}"`, us.map(pathOf).join(', '));
  for (const [d, us] of Object.entries(descs)) if (us.length > 1) add('ON-PAGE', 'FAIL', `Duplicate meta description on ${us.length} pages`, us.map(pathOf).join(', '));
  const broken = Object.values(pages).filter(p => p.status >= 400 || p.status === 0);
  for (const b of broken) add('LINKS', 'FAIL', `Internal URL returns ${b.status || 'error'}`, `${b.url} ← linked from ${(inlinks[b.url] || []).slice(0, 3).map(x => pathOf(x.from)).join(', ')}`);
  for (const p of html) if (!(inlinks[p.url] || []).length && pathOf(p.url) !== '/') add('LINKS', 'FAIL', 'Orphan page (no internal links point here)', p.url);

  // Search Console
  if (gsc?.error) add('GSC', 'FAIL', 'Search Console not reachable', gsc.error);
  if (gsc && !gsc.error) {
    for (const sm of gsc.sitemaps || []) {
      if (Number(sm.errors) > 0 || Number(sm.warnings) > 0) add('GSC', 'FAIL', `Sitemap has ${sm.errors} errors / ${sm.warnings} warnings in Search Console`, sm.path);
      if (sm.isPending) add('GSC', 'WARN', 'Sitemap still pending in Search Console', sm.path);
      for (const c of sm.contents || []) add('GSC', 'INFO', `Sitemap ${c.type}: ${c.submitted} URLs submitted; Google last read it ${String(sm.lastDownloaded || '?').slice(0, 10)} (the API no longer reports an indexed count: see the per-page index status)`, sm.path);
    }
    const insp = gsc.inspection || {}; let indexed = 0, total = 0;
    for (const [u, r] of Object.entries(insp)) {
      const pt = pathOf(u); if (NOT_IN_SITEMAP.some(rx => rx.test(pt))) continue; total++;
      if (r.error) { add('GSC', 'WARN', 'URL inspection failed', `${pt}: ${r.error}`); continue; }
      const ix = r.indexStatusResult || {};
      if (ix.verdict === 'PASS') indexed++;
      else add('SOP-1', 'FAIL', `Not indexed: ${ix.coverageState || ix.verdict}`, `${pt} · last crawl ${ix.lastCrawlTime || 'never'} · fetch ${ix.pageFetchState || '?'}`);
      if (ix.googleCanonical && ix.userCanonical && norm(ix.googleCanonical) !== norm(ix.userCanonical)) add('SOP-1', 'FAIL', 'Google chose a different canonical (canonical bug, SOP-1 step 3)', `${pt}: yours ${ix.userCanonical} · Google ${ix.googleCanonical}`);
      if (ix.lastCrawlTime && ix.robotsTxtState && ix.robotsTxtState !== 'ALLOWED') add('SOP-1', 'FAIL', `robots.txt state ${ix.robotsTxtState}`, pt);
      if (ix.lastCrawlTime && ix.indexingState && !/ALLOWED/.test(ix.indexingState)) add('SOP-1', 'FAIL', `Indexing state ${ix.indexingState}`, pt);
      const rr = r.richResultsResult;
      if (rr?.detectedItems) for (const d of rr.detectedItems) {
        const issues = (d.items || []).flatMap(i => i.issues || []);
        add('SOP-4', issues.some(i => i.severity === 'ERROR') ? 'FAIL' : issues.length ? 'WARN' : 'PASS', `Rich result ${d.richResultType}: ${(d.items || []).length} item(s)${issues.length ? ', issues: ' + issues.map(i => i.issueMessage).slice(0, 3).join('; ') : ''}`, pt);
      }
    }
    add('SOP-1', indexed >= 20 ? 'PASS' : 'FAIL', `${indexed} of ${total} pages indexed (SOP-1 target: ≥20 of 23+)`);
    const byPage = Object.fromEntries((gsc.pages90 || []).map(r => [norm(r.page), r]));
    const l28 = Object.fromEntries((gsc.pagesLast28 || []).map(r => [norm(r.page), r]));
    const p28 = Object.fromEntries((gsc.pagesPrev28 || []).map(r => [norm(r.page), r]));
    for (const p of html) {
      const g = byPage[p.url]; if (!g) continue;
      if (g.impressions >= 50 && g.clicks === 0 && g.position <= 10) add('SOP-8', 'WARN', `Page one, zero clicks: ${g.impressions} impr, pos ${g.position.toFixed(1)} (snippet problem)`, pathOf(p.url));
      if (g.position > 7 && g.position <= 20 && g.impressions >= 30) add('OPPORTUNITY', 'INFO', `Almost there: pos ${g.position.toFixed(1)}, ${g.impressions} impr, ${g.clicks} clicks (90d)`, pathOf(p.url));
    }
    for (const sub of WEST_SUBURBS) { const u = Object.keys(byPage).find(k => pathOf(k).endsWith('-' + sub)); if (u) { const g = byPage[u]; add('SOP-7', 'INFO', `Baseline 90d: ${g.clicks} clicks / ${g.impressions} impr / pos ${g.position.toFixed(1)}`, pathOf(u)); } }
    for (const sn of SNIPPET_PAGES) { const u = Object.keys(l28).find(k => pathOf(k).includes(sn)); if (u) { const a = l28[u], b = p28[u] || {}; add('SOP-8', 'INFO', `Last 28d CTR ${(a.ctr * 100).toFixed(1)}% (${a.clicks}/${a.impressions}, pos ${a.position.toFixed(1)}) · prev 28d ${b.ctr != null ? (b.ctr * 100).toFixed(1) + '%' : 'n/a'}`, pathOf(u)); } }
    const btq = (gsc.pageQueries90 || []).filter(r => /best-time-to-sell/.test(r.page) && /best time/i.test(r.query));
    for (const r of btq.sort((a, b) => b.impressions - a.impressions).slice(0, 6)) add('SOP-6', 'INFO', `"${r.query}": pos ${r.position.toFixed(1)}, ${r.impressions} impr, ${r.clicks} clicks (90d)`);
    const cvq = Object.keys(byPage).find(k => /cash-vs-traditional/.test(k)); if (cvq) add('SOP-9', 'INFO', `Baseline 90d: ${byPage[cvq].clicks} clicks / ${byPage[cvq].impressions} impr / pos ${byPage[cvq].position.toFixed(1)}`);
    const unknown = gscSeeds.filter(u => !smLocs.has(norm(u)) && !NOT_IN_SITEMAP.some(rx => rx.test(pathOf(u))));
    for (const u of [...new Set(unknown)]) add('SOP-2', 'WARN', 'Google shows this page in search but it is not in the sitemap', u);
  }

  // Bing
  if (bing?.error) add('BING', 'FAIL', 'Bing Webmaster not reachable', bing.error);
  if (bing && !bing.error) {
    for (const m of ['GetPageStats', 'GetQueryStats', 'GetCrawlIssues', 'GetFeeds', 'GetCrawlStats', 'GetUrlSubmissionQuota']) {
      const v = bing[m]; if (v?.error) add('BING', 'WARN', `${m} failed`, v.error); else add('BING', 'INFO', `${m}: ${Array.isArray(v) ? v.length + ' rows' : 'ok'} (raw in bing.json)`);
    }
    const issues = Array.isArray(bing.GetCrawlIssues) ? bing.GetCrawlIssues : [];
    for (const i of issues.slice(0, 30)) add('BING', 'WARN', `Crawl issue ${i.Issues ?? ''} ${i.HttpCode ? 'HTTP ' + i.HttpCode : ''}`.trim(), i.Url || JSON.stringify(i).slice(0, 120));
    for (const [u, v] of Object.entries(bing.urlInfo || {})) {
      if (v?.error) { add('BING', 'WARN', 'GetUrlInfo failed', `${pathOf(u)}: ${v.error}`); continue; }
      const st = v?.HttpStatus ?? v?.HttpCode; if (st && Number(st) >= 400) add('BING', 'FAIL', `Bing sees HTTP ${st}`, pathOf(u));
      if (v && !v.LastCrawledDate && !v.CrawlDate) add('BING', 'INFO', 'Bing has no crawl date for this page', pathOf(u));
    }
  }

  // External links
  if (external) {
    for (const e of external) {
      if (!e.status || e.status >= 400) add('LINKS', e.status === 403 || e.status === 429 || e.status === 999 ? 'WARN' : 'FAIL',
        `External link ${e.status ? 'returns ' + e.status : 'failed: ' + e.error}${e.status === 403 || e.status === 429 || e.status === 999 ? ' (site may just block bots; open it by hand)' : ''}`, `${e.url} ← ${e.pages.slice(0, 3).map(pathOf).join(', ')}`);
    }
    add('LINKS', 'INFO', `${external.length} external links checked`);
  }

  // Browser
  if (browser) {
    for (const x of browser.filter(x => x.fatal && !x.url)) add('BROWSER', 'FAIL', x.fatal.startsWith('Browser mode stopped') ? x.fatal : 'Browser mode could not start: ' + x.fatal);
    for (const b of browser.filter(x => x.url)) {
      const tag = `${pathOf(b.url)} (${b.device})`;
      if (b.fatal) { add('BROWSER', 'FAIL', 'Page failed to load in Chrome', `${tag}: ${b.fatal}`); continue; }
      for (const e of [...new Set(b.pageErrors)]) add('BROWSER', 'FAIL', `JavaScript error: ${e.slice(0, 140)}`, tag);
      const NOISE = /font-size:0;color:transparent|Content Security Policy|data:,|challenges\.cloudflare/i;
      for (const e of [...new Set(b.consoleErrors)].filter(e => !NOISE.test(e) && !/Failed to load resource/i.test(e)).slice(0, 5)) add('BROWSER', 'WARN', `Console error: ${e.slice(0, 140)}`, tag);
      if (b.consoleErrors.some(e => NOISE.test(e))) add('BROWSER', 'INFO', 'Cloudflare bot-check messages in the console (normal on GHL sites, ignore)', tag);
      for (const f of b.failedRequests.filter(f => f.sameHost && f.type !== 'ping')) add('BROWSER', 'FAIL', `Site request failed (${f.status || f.error})`, `${tag}: ${f.url}`);
      for (const f of b.failedRequests.filter(f => !f.sameHost && /chat-widget/.test(f.url) && f.status === 404)) add('BROWSER', 'FAIL', 'GHL chat widget not found (404): the page loads a chat widget that no longer exists', `${tag}: ${f.url.slice(0, 120)}`);
      for (const f of b.failedRequests.filter(f => !f.sameHost && !/chat-widget|challenges\.cloudflare/.test(f.url) && /script|stylesheet|font|image|document|fetch|xhr/.test(f.type))) add('BROWSER', 'WARN', `Third-party ${f.type} failed (${f.status || f.error})`, `${tag}: ${f.url.slice(0, 120)}`);
      if (b.layout.horizontalOverflowPx > 4) add('BROWSER', 'FAIL', `Page scrolls sideways by ${b.layout.horizontalOverflowPx}px${b.layout.wideElements?.length ? ' (wide: ' + b.layout.wideElements.join(', ') + ')' : ''}`, tag);
      for (const i of b.layout.brokenImages || []) add('BROWSER', 'FAIL', 'Image did not render', `${tag}: ${i}`);
      for (const t of b.links.badTel || []) add('NAP', 'FAIL', `Wrong phone in tel: link ${t}`, tag);
      for (const c of b.clicks) {
        const what = `"${c.text || c.href || c.tag}" [${c.where}]`;
        if (c.outcome === 'NO VISIBLE EFFECT') add('BROWSER', 'FAIL', `Click does nothing: ${what}${c.detail ? ' · ' + c.detail : ''}`, tag);
        else if (c.outcome === 'BROKEN ANCHOR') add('BROWSER', 'FAIL', `Broken jump link: ${what} · ${c.problem}`, tag);
        else if (c.outcome === 'ERROR') add('BROWSER', 'FAIL', `Click failed: ${what} · ${c.problem}`, tag);
        else if (c.problem) add('BROWSER', 'FAIL', `${what}: ${c.problem}`, tag);
        else if (c.outcome === 'OPENS POPUP' && c.popupForm && c.popupFormStatus !== 'loaded') add('BROWSER', 'FAIL', `${what} opens popup but the form inside shows no fields (${c.popupFormStatus})`, tag);
      }
      if (b.untested) add('BROWSER', 'INFO', `${b.untested} clickable elements over the per-page limit were not clicked`, tag);
    }
    const ok = browser.filter(b => b.clicks).reduce((n, b) => n + b.clicks.filter(c => !c.problem && !['NO VISIBLE EFFECT', 'ERROR', 'BROKEN ANCHOR', 'HIDDEN', 'SKIP', 'DISABLED', 'ALREADY ACTIVE'].includes(c.outcome)).length, 0);
    const all = browser.filter(b => b.clicks).reduce((n, b) => n + b.clicks.length, 0);
    add('BROWSER', 'INFO', `${all} clicks tested on ${browser.filter(b => b.clicks).length} page views; ${ok} worked as expected`);
  }

  /* ---------------- write outputs ---------------- */
  const order = { FAIL: 0, WARN: 1, PASS: 2, INFO: 3 };
  R.sort((a, b) => a.sop.localeCompare(b.sop) || order[a.level] - order[b.level]);
  const counts = R.reduce((c, r) => (c[r.level] = (c[r.level] || 0) + 1, c), {});
  let md = `# ${BRAND} — SEO audit ${today}\n\nSite: ${SITE} · pages crawled: ${html.length} · sitemap entries: ${sitemap.length}\n\n` +
    `**FAIL ${counts.FAIL || 0} · WARN ${counts.WARN || 0} · PASS ${counts.PASS || 0}**\n\nModules: crawl ✓ · browser ${FLAGS.browser ? '✓' : '–'} · external links ${FLAGS.external ? '✓' : '–'} · PageSpeed ${FLAGS.psi ? '✓' : '–'} · Search Console ${FLAGS.gsc ? (gsc?.error ? '✗' : '✓') : '–'} · Bing ${FLAGS.bing ? (bing?.error ? '✗' : '✓') : '–'}\n\n`;
  const grouped = []; const gi = new Map();
  for (const r of R) { const k = r.sop + '|' + r.level + '|' + r.msg; if (!gi.has(k)) { gi.set(k, { ...r, ev: [] }); grouped.push(gi.get(k)); } if (r.evidence) gi.get(k).ev.push(String(r.evidence)); }
  for (const g of grouped) { const ev = g.ev.map(e => e.replace(new RegExp(SITE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '')); g.evidence = ev.length > 1 ? `${ev.length} pages: ${ev.slice(0, 12).join(', ')}${ev.length > 12 ? ' …' : ''}` : (ev[0] || ''); }
  {
    const core = html.filter(p => !NOT_IN_SITEMAP.some(rx => rx.test(pathOf(p.url))));
    const ok = f => core.filter(f).length;
    const insp = gsc?.inspection ? Object.entries(gsc.inspection).filter(([u]) => !NOT_IN_SITEMAP.some(rx => rx.test(pathOf(u)))) : [];
    const clicks = (browser || []).filter(b => b.clicks).flatMap(b => b.clicks);
    const tested = clicks.filter(c => !['HIDDEN', 'SKIP', 'DISABLED', 'ALREADY ACTIVE'].includes(c.outcome));
    const good = tested.filter(c => !c.problem && !['NO VISIBLE EFFECT', 'ERROR', 'BROKEN ANCHOR'].includes(c.outcome));
    const rows = [
      ['Pages with a title', ok(p => p.title && p.titleCount === 1), 'exactly one <title>'],
      ['Pages with a meta description', ok(p => p.metaDescription), ''],
      ['Pages with one correct canonical', ok(p => p.canonicals.length === 1 && p.canonicals[0] === p.url), 'self-referencing, only one'],
      ['Pages with exactly one H1', ok(p => p.h1.length === 1), ''],
      ['Pages with no dead # links', ok(p => !p.links.some(l => l.hashOnly && l.hashTargetExists === false)), ''],
      ['Pages with ≥3 body links pointing to them', ok(p => inlinkStats(p.url).bodySourcePages >= 3), 'SOP-1 minimum'],
      ['Pages in the sitemap', ok(p => smLocs.has(p.url)), '']
    ];
    md += `## Scorecard\n\n| Check | Result |\n|---|---|\n`;
    for (const [n, v, note] of rows) md += `| ${n} | **${v} / ${core.length}**${v === core.length ? ' ✅' : ''}${note ? ' · ' + note : ''} |\n`;
    if (insp.length) md += `| Indexed in Google | **${insp.filter(([, r]) => r.indexStatusResult?.verdict === 'PASS').length} / ${insp.length}** · SOP-1 target ≥20 |\n`;
    if (browser) md += `| Buttons/links that worked when clicked | **${good.length} / ${tested.length}**${tested.length ? '' : ' · browser mode did not run, see BROWSER'} |\n`;
    md += `\nFAIL/WARN counts below are per issue per page, so one problem on 8 pages counts 8 times. Checks that pass are mostly not listed.\n\n`;
  }
  for (const sop of [...new Set(grouped.map(r => r.sop))]) {
    md += `## ${sop}\n\n| | Finding | Evidence |\n|---|---|---|\n`;
    for (const r of grouped.filter(x => x.sop === sop)) md += `| ${r.level} | ${r.msg.replace(/\|/g, '/')} | ${String(r.evidence).replace(/\|/g, '/')} |\n`;
    md += '\n';
  }
  md += `## Pages\n\n| Page | Status | Title (len) | Desc len | H1 | Words | Inlinks (body/all pages) | In sitemap |\n|---|---|---|---|---|---|---|---|\n`;
  for (const p of Object.values(pages).sort((a, b) => a.url.localeCompare(b.url))) {
    const st = inlinkStats(p.url);
    md += `| ${pathOf(p.url)} | ${p.status} | ${(p.title || '').replace(/\|/g, '/')} (${p.title?.length || 0}) | ${p.metaDescription?.length || 0} | ${p.h1?.length ?? ''} | ${p.wordCountBody ?? ''} | ${st.bodySourcePages}/${st.sourcePages} | ${smLocs.has(p.url) ? 'yes' : 'no'} |\n`;
  }
  fs.writeFileSync(path.join(OUT, 'report.md'), md);
  const slim = Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, { ...v, bodyText: v.bodyText?.slice(0, 20000) }]));
  fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify({ site: SITE, date: today, robots, sitemap, pages: slim, inlinks,
    images: [...imgSet.values()].map(i => ({ ...i, pages: [...i.pages], kinds: [...i.kinds] })), similarity: sims, pagespeed: psi, external, findings: R }, null, 2));
  fs.writeFileSync(path.join(OUT, 'pages.csv'), csv([['url', 'status', 'redirects', 'title', 'title_len', 'meta_desc_len', 'robots', 'canonical', 'canonical_count', 'h1_count', 'h1', 'h2_count', 'words_body', 'links', 'images', 'jsonld_types', 'og_image', 'in_sitemap', 'inlink_pages_body', 'inlink_pages_all'],
    ...Object.values(pages).map(p => { const st = inlinkStats(p.url); return [p.url, p.status, (p.redirectChain || []).length, p.title, p.title?.length, p.metaDescription?.length, p.metaRobots, p.canonicals?.[0], p.canonicals?.length, p.h1?.length, p.h1?.[0], p.h2?.length, p.wordCountBody, p.links?.length, p.images?.length, (p.jsonld || []).map(b => b.types.join('+')).join(' / '), p.og?.['og:image'], smLocs.has(p.url), st.bodySourcePages, st.sourcePages]; })]));
  fs.writeFileSync(path.join(OUT, 'links.csv'), csv([['from', 'to', 'anchor', 'area', 'rel'], ...html.flatMap(p => p.links.filter(l => l.internal).map(l => [p.url, l.abs, l.text, l.area, l.rel]))]));
  fs.writeFileSync(path.join(OUT, 'inlinks.csv'), csv([['page', 'linking_pages_body', 'linking_pages_all', 'total_links'], ...html.map(p => { const s = inlinkStats(p.url); return [p.url, s.bodySourcePages, s.sourcePages, s.total]; })]));
  fs.writeFileSync(path.join(OUT, 'images.csv'), csv([['src', 'status', 'bytes', 'type', 'kinds', 'pages'], ...[...imgSet.values()].map(i => [i.src, i.status, i.bytes, i.type, [...i.kinds].join('+'), i.pages.size])]));
  fs.writeFileSync(path.join(OUT, 'schema.csv'), csv([['page', 'block', 'in_head', 'types', 'parse_error'], ...html.flatMap(p => p.jsonld.map(b => [p.url, b.index, b.inHead, b.types.join('+'), b.parseError]))]));
  fs.writeFileSync(path.join(OUT, 'similarity.csv'), csv([['page_a', 'page_b', 'shared_of_smaller', 'jaccard'], ...sims.map(s => [s.a, s.b, s.containment.toFixed(3), s.jaccard.toFixed(3)])]));
  if (psi) fs.writeFileSync(path.join(OUT, 'pagespeed.json'), JSON.stringify(psi, null, 2));
  if (gsc) fs.writeFileSync(path.join(OUT, 'gsc.json'), JSON.stringify(gsc, null, 2));
  if (gsc?.inspection) fs.writeFileSync(path.join(OUT, 'gsc-inspection.csv'), csv([['url', 'verdict', 'coverage', 'indexing', 'robots', 'fetch', 'last_crawl', 'user_canonical', 'google_canonical', 'rich_results'],
    ...Object.entries(gsc.inspection).map(([u, r]) => { const i = r.indexStatusResult || {}; return [u, i.verdict, i.coverageState, i.indexingState, i.robotsTxtState, i.pageFetchState, i.lastCrawlTime, i.userCanonical, i.googleCanonical, (r.richResultsResult?.detectedItems || []).map(d => d.richResultType).join('+') || r.error]; })]));
  if (gsc?.pages90) fs.writeFileSync(path.join(OUT, 'gsc-pages-90d.csv'), csv([['page', 'clicks', 'impressions', 'ctr', 'position'], ...gsc.pages90.map(r => [r.page, r.clicks, r.impressions, r.ctr.toFixed(4), r.position.toFixed(1)])]));
  if (gsc?.pageQueries90) fs.writeFileSync(path.join(OUT, 'gsc-queries-90d.csv'), csv([['page', 'query', 'clicks', 'impressions', 'ctr', 'position'], ...gsc.pageQueries90.map(r => [r.page, r.query, r.clicks, r.impressions, r.ctr.toFixed(4), r.position.toFixed(1)])]));
  if (bing) fs.writeFileSync(path.join(OUT, 'bing.json'), JSON.stringify(bing, null, 2));
  if (external) fs.writeFileSync(path.join(OUT, 'external.csv'), csv([['url', 'status', 'final_url', 'redirects', 'error', 'on_pages'], ...external.map(e => [e.url, e.status, e.finalUrl, e.redirects, e.error, e.pages.join(' ')])]));
  if (browser) {
    fs.writeFileSync(path.join(OUT, 'browser.json'), JSON.stringify(browser, null, 2));
    fs.writeFileSync(path.join(OUT, 'browser-clicks.csv'), csv([['page', 'device', 'element', 'tag', 'href', 'where', 'outcome', 'detail', 'problem', 'popup_form_status', 'closes_with'],
      ...browser.filter(b => b.clicks).flatMap(b => b.clicks.map(c => [b.url, b.device, c.text, c.tag, c.href, c.where, c.outcome, c.detail, c.problem, c.popupFormStatus, c.closesWith]))]));
  }
  log(`Done: FAIL ${counts.FAIL || 0} · WARN ${counts.WARN || 0} · PASS ${counts.PASS || 0} → ${OUT}`);
  globalThis.__auditDone = true; clearInterval(keepAlive);
})().catch(e => { globalThis.__auditDone = true; console.error(e); process.exit(1); });
