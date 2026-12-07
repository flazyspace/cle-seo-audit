/* gsc-wins.mjs — v1.0 · SEO toolkit (any project) · Search Console opportunities
   Settings: keys.env (GSC_OAUTH_CLIENT_FILE or GSC_SERVICE_ACCOUNT_FILE) + projects/<name>.env (SITE, GSC_SITE).
   Read-only: it changes nothing in Search Console or on the website.

   WHAT IT DOES
     1. Pulls the last 90 days from Search Console: every search (query) per page — impressions, clicks, position.
     2. Reads every page in the sitemap and checks whether each search's words are in the page's
        title, headings (H1–H3), FAQ questions or anywhere in the text.
     3. Sorts the searches into what to do next:
          A  QUICK WIN      position 4–10      → on page one already: sharper title/description, or an
                                                   answer box near the top, can lift it into the top 3
          B  ALMOST THERE   position 11–30     → page two/three: add the phrase as a heading, a section or a
                                                   FAQ question where it is missing (the report says where)
          C  NOBODY CLICKS  page on page one, impressions but CTR under 1% → rewrite the title/description
          D  TWO PAGES      the same search shows two of your pages → pick one, link the other to it
          E  NO SHOWINGS    sitemap pages with no impressions in 90 days → links in + content
     4. Writes reports/<project>/wins-<date>/:  wins.txt (read this)  wins.csv (all rows)  wins.json
   Pages listed in FROZEN_PAGES (projects/<name>.env, e.g. /sell-house-fast-tremont:2026-12-15) are marked
   "frozen" — the report still shows them, but says not to edit until that date.

   RUN (PowerShell, in the toolkit folder)
     .\seo wins clehomebuyers
     node gsc-wins.mjs --project clehomebuyers [--days 90] [--min 5]
   Inspired by the "quick wins" rule in claude-seo (github.com/AgriciDaniel/claude-seo, MIT): position 4–10, high impressions.
*/
import { writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const imp = (f) => import(pathToFileURL(path.join(HERE, 'lib', f)).href);
const { loadEnv, reportDir, list } = await imp('env.mjs');
const { googleToken: saToken, googleUserToken, gscClient } = await imp('google.mjs');
const { readSitemap, getText, why } = await imp('net.mjs');
const envFile = loadEnv(HERE);

const c = { b: (s) => `\x1b[1m${s}\x1b[0m`, g: (s) => `\x1b[32m${s}\x1b[0m`, y: (s) => `\x1b[33m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m` };
if (!process.env.SITE) { console.log(c.r('No SITE set.') + ' Run with --project <name>.'); process.exit(1); }
const SITE = process.env.SITE.replace(/\/+$/, '');
const GSC = process.env.GSC_SITE || process.env.GSC_PROPERTY || 'sc-domain:' + new URL(SITE).hostname.replace(/^www\./, '');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const DAYS = Number(opt('--days', 90));
const MIN = Number(opt('--min', 5)); // a search needs at least this many impressions to be listed
const FROZEN = Object.fromEntries(list(process.env.FROZEN_PAGES).map((x) => { const [p, d] = x.split(/:(?=\d{4}-)/); return [p.replace(/\/+$/, '') || '/', d || '']; }));
const today = new Date().toISOString().slice(0, 10);
const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const pathOf = (u) => { try { return new URL(u).pathname.replace(/\/+$/, '') || '/'; } catch { return u; } };
const frozenNote = (p) => (FROZEN[p] && today < FROZEN[p] ? `frozen until ${FROZEN[p]}` : '');

console.log(c.b(`Search Console opportunities — ${process.env.PROJECT} (${SITE}) — ${today}`) + c.d(`  [read-only]`));
console.log(c.d(`Settings from: ${envFile || 'environment'} · property ${GSC} · last ${DAYS} days · searches with ${MIN}+ impressions`));

// ── 1. sign in (same Google sign-in as index-check: gsc-token.json, read-only) ──
async function token() {
  if (process.env.GOOGLE_ACCESS_TOKEN) return { token: process.env.GOOGLE_ACCESS_TOKEN.trim(), email: 'token' };
  const scope = ['https://www.googleapis.com/auth/webmasters.readonly'];
  if (process.env.GSC_OAUTH_CLIENT_FILE) return googleUserToken(path.resolve(HERE, process.env.GSC_OAUTH_CLIENT_FILE), path.join(HERE, 'gsc-token.json'), [...scope, 'openid', 'email']);
  if (process.env.GSC_SERVICE_ACCOUNT_FILE) return saToken(path.resolve(HERE, process.env.GSC_SERVICE_ACCOUNT_FILE), scope);
  throw new Error('GSC_OAUTH_CLIENT_FILE (or GSC_SERVICE_ACCOUNT_FILE) is empty in keys.env');
}
let auth;
try { auth = await token(); } catch (e) { console.log(c.r('Google sign-in: ' + why(e))); process.exit(1); }
console.log(`Signed in as ${auth.email}`);
const gsc = gscClient(auth.token, GSC);

// Search Console data is ~2–3 days behind
const END = day(3), START = day(3 + DAYS - 1);
let rows, pageRows;
try {
  rows = await gsc.searchAnalytics(START, END, ['page', 'query']);
  pageRows = await gsc.searchAnalytics(START, END, ['page']);
} catch (e) {
  console.log(c.r('Search Console: ' + why(e)));
  if (/403/.test(e.message)) console.log(c.y(`This Google account has no access to ${GSC}. Delete gsc-token.json and sign in with the account that owns the property.`));
  process.exit(1);
}
console.log(`${rows.length} search/page rows · ${pageRows.length} pages with impressions (${START} → ${END})`);

// ── 2. read the pages ──
let pages = [];
try { pages = await readSitemap(SITE + '/sitemap.xml', { site: SITE }); }
catch (e) { console.log(c.y(`Sitemap not readable (${e.message}) — using the pages Search Console knows instead.`)); }
const urls = [...new Set([...pages.map((p) => p.url), ...pageRows.map((r) => r.page)])].filter((u) => { try { return new URL(u).origin === new URL(SITE).origin; } catch { return false; } });

const decode = (s) => String(s || '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&#8217;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));
const strip = (h) => decode(String(h || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const all = (h, rx) => [...String(h).matchAll(rx)].map((m) => strip(m[1])).filter(Boolean);
const doc = {};
process.stdout.write(`Reading ${urls.length} page(s)…`);
for (const u of urls) {
  try {
    const h = await getText(u, { tries: 2 });
    const body = h.replace(/<header\b[\s\S]*?<\/header>/gi, ' ').replace(/<footer\b[\s\S]*?<\/footer>/gi, ' ');
    const faq = [...all(h, /<summary[^>]*>([\s\S]*?)<\/summary>/gi), ...all(h, /class="[^"]*(?:faq-btn|fq|faq-q)[^"]*"[^>]*>([\s\S]*?)<\/(?:button|div|span)>/gi)];
    for (const m of h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) for (const q of m[1].matchAll(/"@type"\s*:\s*"Question"\s*,\s*"name"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) faq.push(q[1]);
    doc[pathOf(u)] = {
      title: strip(h.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]),
      desc: decode(h.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] || ''),
      heads: [...all(body, /<h1[^>]*>([\s\S]*?)<\/h1>/gi), ...all(body, /<h2[^>]*>([\s\S]*?)<\/h2>/gi), ...all(body, /<h3[^>]*>([\s\S]*?)<\/h3>/gi)],
      faq, text: strip(body),
    };
  } catch (e) { doc[pathOf(u)] = { error: e.message }; }
}
console.log(' done');

// ── 3. does the page cover the search? ──
const STOP = new Set('a an the and or of to in on for with is are do does can i my me you your how what when where why which who much many it its be by at from vs as best'.split(' '));
const stem = (w) => w.replace(/'s$/, '').replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1');
const words = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map(stem);
const covers = (text, q) => { const t = new Set(words(text)), w = words(q); if (!w.length) return 1; return w.filter((x) => t.has(x)).length / w.length; };
function where(p, q) {
  const d = doc[p]; if (!d || d.error) return { title: null, heading: null, faq: null, text: null };
  return { title: covers(d.title, q), heading: Math.max(0, ...d.heads.map((h) => covers(h, q))), faq: Math.max(0, ...d.faq.map((f) => covers(f, q))), text: covers(d.text, q) };
}
const yes = (x) => x != null && x >= 0.99;
function advice(cat, w) {
  if (cat === 'A') {
    if (yes(w.title)) return 'In the title already: make the description answer it, and put a 1–2 sentence answer near the top';
    if (yes(w.heading) || yes(w.faq)) return 'Answered on the page (heading/FAQ): move a short direct answer higher up; use the words in the description';
    if (yes(w.text)) return 'Only in the text: make it a heading or FAQ question with a direct answer';
    return 'The page doesn\'t use these words: add a short answer section, and the words to the title if it is the page\'s main search';
  }
  if (cat === 'B') {
    if (!yes(w.text)) return 'The page never says this — add a section (H2 + 80–150 words) that answers it';
    if (!yes(w.heading) && !yes(w.faq)) return 'Mentioned in the text only — make it an H2 or a FAQ question with a direct answer';
    return 'Covered — needs links in from other pages and a stronger answer near the top';
  }
  return '';
}

// ── 4. sort ──
const out = [];
const R = (x) => Math.round(x * 10) / 10;
for (const r of rows) {
  if (r.impressions < MIN) continue;
  const p = pathOf(r.page), w = where(p, r.query);
  const cat = r.position >= 4 && r.position <= 10.5 ? 'A' : r.position > 10.5 && r.position <= 30 ? 'B' : '';
  if (!cat) continue;
  out.push({ cat, page: p, query: r.query, impressions: r.impressions, clicks: r.clicks, ctr: R(r.ctr * 100), position: R(r.position), inTitle: yes(w.title), inHeading: yes(w.heading), inFaq: yes(w.faq), inText: yes(w.text), advice: advice(cat, w), frozen: frozenNote(p) });
}
out.sort((a, b) => a.cat.localeCompare(b.cat) || b.impressions - a.impressions);
const lowCtr = pageRows.filter((r) => r.position <= 10.5 && r.impressions >= 50 && r.ctr < 0.01).map((r) => ({ page: pathOf(r.page), impressions: r.impressions, clicks: r.clicks, ctr: R(r.ctr * 100), position: R(r.position), title: doc[pathOf(r.page)]?.title || '', frozen: frozenNote(pathOf(r.page)) })).sort((a, b) => b.impressions - a.impressions);
const byQuery = {};
for (const r of rows) if (r.impressions >= MIN) (byQuery[r.query] ||= []).push(r);
const twoPages = Object.entries(byQuery).filter(([, v]) => new Set(v.map((x) => pathOf(x.page))).size > 1).map(([q, v]) => ({ query: q, pages: v.sort((a, b) => b.impressions - a.impressions).map((x) => `${pathOf(x.page)} (pos ${R(x.position)}, ${x.impressions} impr)`) })).sort((a, b) => b.pages.length - a.pages.length);
const seenPages = new Set(pageRows.filter((r) => r.impressions > 0).map((r) => pathOf(r.page)));
const noShow = pages.map((p) => pathOf(p.url)).filter((p) => !seenPages.has(p));

// ── 5. write ──
const OUT = reportDir(HERE, `wins-${today}`);
const L = [];
const line = (s = '') => L.push(s);
line(`SEARCH CONSOLE OPPORTUNITIES — ${SITE} — ${today}`);
line(`Data: ${START} → ${END} (${DAYS} days) · searches with ${MIN}+ impressions · read-only report`);
line(`Totals: ${pageRows.reduce((s, r) => s + r.impressions, 0)} impressions · ${pageRows.reduce((s, r) => s + r.clicks, 0)} clicks on ${pageRows.length} pages`);
line('');
const block = (cat, head, expl) => {
  const xs = out.filter((x) => x.cat === cat);
  line(`=== ${head} (${xs.length}) ===`); line(expl);
  if (!xs.length) line('  none');
  for (const x of xs.slice(0, 40)) {
    line(`  ${x.page}  "${x.query}"  pos ${x.position} · ${x.impressions} impr · ${x.clicks} clicks · CTR ${x.ctr}%${x.frozen ? '  [' + x.frozen + ']' : ''}`);
    line(`      title ${x.inTitle ? '✓' : '✗'}  heading ${x.inHeading ? '✓' : '✗'}  FAQ ${x.inFaq ? '✓' : '✗'}  text ${x.inText ? '✓' : '✗'}  → ${x.advice}`);
  }
  if (xs.length > 40) line(`  … ${xs.length - 40} more in wins.csv`);
  line('');
};
block('A', 'A · QUICK WINS — page one, positions 4–10', 'Already seen. A clearer title/description and a direct answer near the top can move these into the top 3, where most clicks are.');
block('B', 'B · ALMOST THERE — positions 11–30', 'Page two or three. Adding the exact question as a heading or FAQ (where it is missing) is the usual way up.');
line(`=== C · NOBODY CLICKS — page one, CTR under 1% (${lowCtr.length}) ===`);
line('Seen often, rarely clicked: rewrite the title and description (client-facing text — get approval first).');
if (!lowCtr.length) line('  none');
for (const x of lowCtr) { line(`  ${x.page}  pos ${x.position} · ${x.impressions} impr · ${x.clicks} clicks · CTR ${x.ctr}%${x.frozen ? '  [' + x.frozen + ']' : ''}`); line(`      now: "${x.title}"`); }
line('');
line(`=== D · TWO OF YOUR PAGES FOR ONE SEARCH (${twoPages.length}) ===`);
line('Google is unsure which page answers it. Make one page the answer and link the other to it.');
if (!twoPages.length) line('  none');
for (const x of twoPages.slice(0, 25)) line(`  "${x.query}": ${x.pages.join('  vs  ')}`);
line('');
line(`=== E · NO IMPRESSIONS IN ${DAYS} DAYS (${noShow.length}) ===`);
line('In the sitemap but never shown. Check it is indexed (.\\seo index-check), then add links to it from related pages.');
if (!noShow.length) line('  none');
for (const p of noShow) line(`  ${p}${frozenNote(p) ? '  [' + frozenNote(p) + ']' : ''}`);
const unreadable = Object.entries(doc).filter(([, d]) => d.error);
if (unreadable.length) { line(''); line(`Pages that could not be read (coverage columns empty): ${unreadable.map(([p, d]) => `${p} (${d.error})`).join('; ')}`); }
writeFileSync(path.join(OUT, 'wins.txt'), '\ufeff' + L.join('\r\n'), 'utf8');
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const cols = ['cat', 'page', 'query', 'impressions', 'clicks', 'ctr', 'position', 'inTitle', 'inHeading', 'inFaq', 'inText', 'advice', 'frozen'];
writeFileSync(path.join(OUT, 'wins.csv'), '\ufeff' + [cols.join(','), ...out.map((x) => cols.map((k) => esc(x[k])).join(','))].join('\r\n'), 'utf8');
writeFileSync(path.join(OUT, 'wins.json'), JSON.stringify({ site: SITE, property: GSC, start: START, end: END, min: MIN, quickWins: out.filter((x) => x.cat === 'A'), almostThere: out.filter((x) => x.cat === 'B'), lowCtr, twoPages, noImpressions: noShow }, null, 2));

console.log('');
console.log(`${c.g('A quick wins: ' + out.filter((x) => x.cat === 'A').length)} · ${c.y('B almost there: ' + out.filter((x) => x.cat === 'B').length)} · C nobody clicks: ${lowCtr.length} · D two pages: ${twoPages.length} · E no impressions: ${noShow.length}`);
console.log(`Report: ${path.relative(HERE, path.join(OUT, 'wins.txt'))}  (+ wins.csv for Excel)`);
