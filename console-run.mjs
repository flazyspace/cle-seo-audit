#!/usr/bin/env node
/* console-run.mjs — v2.2 · run a browser-Console script FROM POWERSHELL (no F12, no pasting)
   v2.2 (Nov 20): settings a script leaves EMPTY (const SITE = ""; NAP_PHONE, BRAND …) are filled in from
         projects/<name>.env — so the shared scripts work for every project. .\seo live uses site-check when the
         project has no LIVE_SCRIPT.
   It puts the script into the right place for you and saves everything it prints:
     ghl   → the GHL website builder (frame page-builder.leadconnectorhq.com) in the toolkit Chrome
     gsc   → Google Search Console (the project's property) in the toolkit Chrome
     live  → the live website (its own browser, no login needed)
   The kind is found from the script itself (or set it with --where ghl|gsc|live).

   ONCE: .\seo chrome   → opens the "toolkit Chrome" (its own profile, remembered in chrome-profile\).
         Log in to GHL and to Google Search Console in THAT window. Keep it open while you work.

   RUN (PowerShell, toolkit folder):
     .\seo run clehomebuyers ghl-fix-seo-v2            DRY_RUN as written in the script (normally true)
     .\seo run clehomebuyers ghl-fix-seo-v2 --real     sets DRY_RUN = false for this run (file unchanged)
     .\seo run clehomebuyers gsc-request-indexing      uses the newest filled-in one from .\seo index-check
     .\seo live clehomebuyers                          the live-site checker (LIVE_SCRIPT in the project file)
   Options: --where ghl|gsc|live · --set NAME=value (change any "const NAME = …;" setting, e.g. --set MAX_THIS_RUN=5)
            --show (live: show the browser) · --tab <text> (use the open tab whose address contains <text>)
            --port 9222 (toolkit Chrome debugging port)
   While it runs: confirm boxes from the script are asked HERE (y/N). Ctrl+C = press the script's Stop button.
   Saved in reports\<project>\console\<date time> <script>\:
     console.txt   everything the script printed        saved.json  backups the script kept (window.chb…Backup,
     report.txt    the script's report, if it made one              localStorage chb…) — keep this for undo
     end.png       a screenshot of the page at the end
*/
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './lib/env.mjs';
import { cdpTargets, cdpConnect, remoteValue } from './lib/cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const envFrom = loadEnv(HERE);
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const optAll = (n) => argv.flatMap((a, i) => (a === n && argv[i + 1] ? [argv[i + 1]] : []));
const VALUE_OPTS = new Set(['--where', '--set', '--tab', '--port']);
const positional = argv.filter((a, i) => !a.startsWith('--') && !VALUE_OPTS.has(argv[i - 1]) && !(argv[i - 2] === '--set' && !argv[i - 1].includes('=')));
const PROJECT = process.env.PROJECT;
const SITE = (process.env.SITE || '').replace(/\/+$/, '');
const PORT = Number(opt('--port') || process.env.CHROME_DEBUG_PORT || 9222);
const c = { r: (s) => `\x1b[31m${s}\x1b[0m`, g: (s) => `\x1b[32m${s}\x1b[0m`, y: (s) => `\x1b[33m${s}\x1b[0m`, b: (s) => `\x1b[1m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m` };
const die = (m) => { console.log(c.r(m)); process.exit(1); };

// ── list ──
if (flag('--list')) {
  const dirs = [['browser-scripts', path.join(HERE, 'browser-scripts')], ...(PROJECT ? [[`projects/${PROJECT}/browser-scripts`, path.join(HERE, 'projects', PROJECT, 'browser-scripts')], [`projects/${PROJECT}/ghl-scripts`, path.join(HERE, 'projects', PROJECT, 'ghl-scripts')]] : [])];
  for (const [label, d] of dirs) {
    if (!fs.existsSync(d)) continue;
    console.log(c.b(label));
    for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.js')).sort()) {
      const t = fs.readFileSync(path.join(d, f), 'utf8'); const h = t.slice(0, 6000);
      const w = /page-builder\.leadconnectorhq\.com/.test(h) || /^ghl-/i.test(f) ? 'ghl ' : /search\.google\.com\/search-console|Search Console/.test(h) ? 'gsc ' : 'live';
      const dry = (t.match(/const DRY_RUN = (true|false);/) || [])[1];
      const first = (h.match(/\/\*\s*([^\n]*)/) || [])[1] || '';
      console.log(`  ${w}  ${f.replace(/\.js$/, '').padEnd(42)} ${dry ? (dry === 'true' ? 'dry-run first ' : c.y('DRY_RUN=false ')) : '              '}${c.d(first.replace(/^[\w.-]+\.js\s*[—-]\s*/, '').slice(0, 70))}`);
    }
  }
  console.log(c.d(`\nLive checker for this project (.\\seo live ${PROJECT}): ${process.env.LIVE_SCRIPT || 'site-check'}`));
  console.log(c.d(`Shared scripts (browser-scripts) work for every project: settings left empty in them are filled in from projects/${PROJECT}.env.`));
  process.exit(0);
}

// ── which script ──
const LIVE_MODE = flag('--live');
// .\seo live <project>: the project's own checker (LIVE_SCRIPT), else the shared site-check
let name = positional[0] || (LIVE_MODE ? process.env.LIVE_SCRIPT || 'site-check' : '');
if (!name) die('Which script?  .\\seo run <project> <script>   (.\\seo scripts <project> lists them)');
function findScript(n) {
  if (fs.existsSync(n)) return path.resolve(n);
  const base = n.replace(/\.js$/i, '');
  if (base === 'gsc-request-indexing') { // the newest filled-in copy from index-check wins
    const rd = path.join(HERE, 'reports', PROJECT || '', '');
    const made = fs.existsSync(rd) ? fs.readdirSync(rd).filter((d) => /^index-\d{4}-\d\d-\d\d$/.test(d)).sort().reverse()
      .map((d) => path.join(rd, d, 'gsc-request-indexing.js')).find((f) => fs.existsSync(f)) : null;
    if (made) return made;
  }
  const dirs = [path.join(HERE, 'projects', PROJECT || '_', 'browser-scripts'), path.join(HERE, 'projects', PROJECT || '_', 'ghl-scripts'),
    path.join(HERE, 'browser-scripts'), path.join(HERE, 'projects', PROJECT || '_')];
  for (const d of dirs) { const f = path.join(d, base + '.js'); if (fs.existsSync(f)) return f; }
  return null;
}
const file = findScript(path.isAbsolute(name) || name.includes('/') || name.includes('\\') ? path.resolve(HERE, name) : name);
if (!file) die(`Script "${name}" not found. .\\seo scripts ${PROJECT || '<project>'} lists them.`);
let code = fs.readFileSync(file, 'utf8');
const head = code.slice(0, 6000);
const WHERE = opt('--where') || (LIVE_MODE ? 'live' : /page-builder\.leadconnectorhq\.com/.test(head) || /^ghl-/i.test(path.basename(file)) ? 'ghl'
  : /search\.google\.com\/search-console|Search Console/.test(head) ? 'gsc' : 'live');
if (!['ghl', 'gsc', 'live'].includes(WHERE)) die('--where must be ghl, gsc or live');

// ── settings for this run (the file itself is not changed) ──
const changes = [];
const setConst = (n, v) => {
  const rx = new RegExp(`const ${n} = [^;\\n]+;`);
  if (!rx.test(code)) return console.log(c.y(`  (the script has no setting ${n} — ignored)`));
  code = code.replace(rx, `const ${n} = ${v};`); changes.push(`${n} = ${v}`);
};
if (flag('--real') && flag('--dry')) die('Use --real OR --dry, not both.');
if (flag('--real')) setConst('DRY_RUN', 'false');
if (flag('--dry')) setConst('DRY_RUN', 'true');
// --set NAME=value  (cmd.exe splits "NAME=value" at the = sign, so "--set NAME value" works too)
for (let i = 0; i < argv.length; i++) {
  if (argv[i] !== '--set' || !argv[i + 1]) continue;
  let m = argv[i + 1].match(/^([A-Z0-9_]+)=(.+)$/i);
  if (!m && argv[i + 2] && !argv[i + 2].startsWith('--')) m = [null, argv[i + 1], argv[i + 2]];
  if (!m) die(`--set needs NAME=value, got "${argv[i + 1]}"`);
  setConst(m[1], m[2]);
}
// ── project values: a setting the script leaves EMPTY (const NAME = "";) is filled in from projects/<name>.env.
//    Only these business/site values — never anything from keys.env. A value typed in the script always wins.
const PROJECT_VALUES = ['SITE', 'BRAND', 'GSC_SITE', 'BING_SITE', 'NAP_NAME', 'NAP_PHONE', 'NAP_EMAIL', 'NAP_STREET', 'NAP_SUITE', 'NAP_CITY', 'NAP_REGION', 'NAP_ZIP', 'OLD_PHONES', 'LOGO_FILE', 'PLACE_WORDS'];
const filled = [];
for (const n of PROJECT_VALUES) {
  const v = process.env[n];
  if (!v) continue;
  const rx = new RegExp(`(const ${n} = )""(;)`);
  if (rx.test(code)) { code = code.replace(rx, (_, a, b) => a + JSON.stringify(v) + b); filled.push(n); }
}
const dryNow = (code.match(/const DRY_RUN = (true|false);/) || [])[1];

// ── output folder + log ──
const stamp = new Date().toISOString().slice(0, 19).replace('T', ' ').replace(/:/g, '-');
const OUT = path.join(HERE, 'reports', PROJECT || 'site', 'console', `${stamp} ${path.basename(file, '.js')}`);
fs.mkdirSync(OUT, { recursive: true });
const logFile = fs.createWriteStream(path.join(OUT, 'console.txt'));
const out = (s) => { console.log(s); logFile.write(s.replace(/\x1b\[\d+m/g, '') + '\n'); };

// ── terminal questions ──
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let rlClosed = false; rl.on('close', () => { rlClosed = true; });
const ask = (q) => new Promise((r) => { if (rlClosed) { console.log(q + '(no keyboard input — answered No)'); return r(''); } rl.question(q, (a) => r(a)); });

out(c.b(`Console run — ${path.relative(HERE, file)}  →  ${WHERE.toUpperCase()}${PROJECT ? `  ·  project ${PROJECT}` : ''}`));
out(c.d(`Settings: ${envFrom || 'none'}${changes.length ? ' · this run: ' + changes.join(', ') : ''}${dryNow ? ` · DRY_RUN = ${dryNow}` : ''}`));
if (filled.length) out(c.d(`Filled in from projects/${PROJECT}.env: ${filled.join(', ')}`));
if (dryNow === 'false') out(c.y('REAL RUN — the script will change things (it still asks before it starts, if it was written to).'));

// ── --copy: put the ready script on the clipboard for YOUR OWN Chrome window (no debugging connection) ──
if (flag('--copy')) {
  const ready = path.join(OUT, path.basename(file));
  fs.writeFileSync(ready, code);
  logFile.end();
  const { spawnSync } = await import('node:child_process');
  const ps = spawnSync('powershell.exe', ['-NoProfile', '-Command', `Get-Content -Raw -Encoding UTF8 -LiteralPath '${ready.replace(/'/g, "''")}' | Set-Clipboard`], { stdio: 'ignore' });
  const copied = ps.status === 0;
  console.log(copied ? c.g('\nThe script is on your clipboard.') : c.y(`\nCouldn't use the clipboard — open this file, select all, copy:\n  ${ready}`));
  const frame = WHERE === 'ghl' ? 'page-builder.leadconnectorhq.com' : 'top';
  const where = WHERE === 'ghl' ? 'the website open in the GHL builder (any page)' : WHERE === 'gsc' ? `Search Console with ${process.env.GSC_SITE || 'the right property'} open` : `${SITE || 'the live site'} open`;
  console.log(`In YOUR Chrome window: ${where} → F12 → Console → frame dropdown "${frame}" → Ctrl+V → Enter.`);
  if (dryNow) console.log(dryNow === 'true' ? c.d('It is a DRY RUN (changes nothing). For the real run:  add --real') : c.y('It is the REAL RUN (DRY_RUN = false).'));
  console.log(c.d(`Copy kept in ${path.relative(HERE, ready)}. Pasted by hand, the Console output isn't saved automatically — the script's own backup commands (e.g. copy(chbBatchBackup)) still work.`));
  rl.close(); process.exit(copied ? 0 : 1);
}

// ── a frame reached over the raw DevTools protocol (GHL builder iframe) ──
async function rawTarget(t, parent) {
  const sess = await cdpConnect(t.webSocketDebuggerUrl);
  const par = parent?.webSocketDebuggerUrl ? await cdpConnect(parent.webSocketDebuggerUrl).catch(() => null) : null;
  await sess.send('Runtime.enable');
  for (const x of [sess, par].filter(Boolean)) {
    await x.send('Page.enable').catch(() => {});
    x.on('Page.javascriptDialogOpening', (p) => onDialog({ type: p.type, message: p.message,
      accept: (text) => x.send('Page.handleJavaScriptDialog', { accept: true, ...(text != null ? { promptText: text } : {}) }),
      dismiss: () => x.send('Page.handleJavaScriptDialog', { accept: false }) }));
  }
  sess.on('Runtime.consoleAPICalled', async (p) => {
    const vals = await Promise.all((p.args || []).map((a) => remoteValue(sess, a)));
    onConsole({ type: p.type === 'warning' ? 'warning' : p.type, vals, text: vals.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join(' '), url: p.stackTrace?.callFrames?.[0]?.url || '' });
  });
  sess.on('Runtime.exceptionThrown', (p) => out(c.r('[page error] ' + (p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '').split('\n')[0])));
  const evaluate = async (x, arg) => {
    const expression = typeof x === 'function' ? `(${x})(${arg === undefined ? '' : JSON.stringify(arg)})` : x;
    const r = await sess.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result?.value;
  };
  return { __raw: true, evaluate,
    screenshot: async ({ path: file }) => { if (!par) return; const r = await par.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); },
    title: async () => parent?.title || '' };
}

// ── browser + target ──
let browser, page, target, own = false;
async function cdp() {
  try { return await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`); }
  catch { die(`The toolkit Chrome is not open (port ${PORT}). Run  .\\seo chrome  — log in to ${WHERE === 'ghl' ? 'GHL' : 'Google Search Console'} in that window — then run this again.`); }
}
const allPages = () => browser.contexts().flatMap((x) => x.pages());
const TAB = opt('--tab');

if (WHERE === 'live') {
  if (!SITE && !TAB) die('No SITE in the project file.');
  own = true;
  const show = flag('--show');
  const launch = (o) => chromium.launch({ headless: !show, ...o });
  browser = await (process.env.CHROME_PATH ? launch({ executablePath: process.env.CHROME_PATH }) : launch({ channel: 'chrome' }).catch(() => launch({})));
  page = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  const url = TAB && /^https?:/.test(TAB) ? TAB : SITE + '/';
  out(c.d(`Opening ${url}`));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => die(`Couldn't open ${url}: ${String(e.message).split('\n')[0]}`));
  await page.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
  target = page.mainFrame();
} else {
  // GHL is reached directly (no Playwright attached: it would auto-close the script's confirm boxes)
  if (WHERE === 'gsc') browser = await cdp();
  else await cdpTargets(PORT).catch(() => die(`The toolkit Chrome is not open (port ${PORT}). Run  .\\seo chrome  — log in to GHL in that window — then run this again.`));
  if (WHERE === 'gsc') {
    const prop = process.env.GSC_SITE || '';
    const want = `https://search.google.com/search-console?resource_id=${encodeURIComponent(prop)}`;
    page = allPages().find((p) => (TAB ? p.url().includes(TAB) : /search\.google\.com\/search-console/.test(p.url())));
    if (!page) { page = await browser.contexts()[0].newPage(); out(c.d(`Opening Search Console (${prop})`)); await page.goto(want, { waitUntil: 'domcontentloaded' }); }
    else if (!TAB && prop && !decodeURIComponent(new URL(page.url()).searchParams.get('resource_id') || '').includes(prop.replace(/^sc-domain:/, ''))) {
      out(c.d(`Switching Search Console to ${prop}`)); await page.goto(want, { waitUntil: 'domcontentloaded' });
    }
    for (let i = 0; /accounts\.google\.com/.test(page.url()) && i < 3; i++) { await page.bringToFront(); await ask(c.y('Log in to Google in the toolkit Chrome window, then press Enter here… ')); await page.waitForLoadState('domcontentloaded').catch(() => {}); }
    await page.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
    target = page.mainFrame();
  } else { // ghl — the editor iframe is its own debug target; talk to it directly
    let t, list = [];
    for (let i = 0; i < 4 && !t; i++) {
      list = await cdpTargets(PORT).catch(() => []);
      const frames = list.filter((x) => x.type === 'iframe' && /page-builder\.leadconnectorhq\.com/.test(x.url));
      const pick = TAB ? frames.filter((f) => { const par = list.find((x) => x.id === f.parentId); return (par?.url || '').includes(TAB) || f.url.includes(TAB); }) : frames;
      if (pick.length > 1) out(c.y(`${pick.length} GHL builder tabs are open — using the first. Close the others (or use --tab <part of its address>).`));
      t = pick[0];
      if (!t) await ask(c.y('Open the website in the GHL builder (any page) in the toolkit Chrome, then press Enter here… '));
    }
    if (!t) die('No GHL builder found in the toolkit Chrome.');
    const parent = list.find((x) => x.id === t.parentId) || list.find((x) => x.type === 'page' && /leadconnectorhq|gohighlevel|msgsndr/i.test(x.url));
    out(c.d(`GHL builder tab: ${parent?.title || parent?.url || t.url}`));
    target = await rawTarget(t, parent);
    page = target;
  }
  await page.bringToFront?.().catch(() => {});
}

// ── what the script prints / asks ──
const NOISE = /disconnected port object|MaxListenersExceeded|ObjectMultiplex|Download the React DevTools/i;
async function onConsole({ type, vals, text, url }) {
  try {
    if (/^chrome-extension:/.test(url || '') || NOISE.test(text)) return;
    if (type === 'table' && vals[0] && typeof vals[0] === 'object') {
      const rows = Array.isArray(vals[0]) ? vals[0] : Object.values(vals[0]);
      const cols = [...new Set(rows.flatMap((r) => (r && typeof r === 'object' ? Object.keys(r) : ['value'])))];
      out(cols.join(' | '));
      for (const r of rows) out(cols.map((k) => (r && typeof r === 'object' ? String(r[k] ?? '') : String(r))).join(' | '));
      return;
    }
    if (typeof vals[0] === 'string' && vals[0].includes('%c')) { const n = (vals[0].match(/%c/g) || []).length; text = [vals[0].replace(/%c/g, ''), ...vals.slice(1 + n).map((v) => (typeof v === 'string' ? v : JSON.stringify(v)))].join(' '); }
    out((type === 'error' ? c.r : type === 'warning' ? c.y : (x) => x)(text));
  } catch {}
}
let dialogBusy = false;
async function onDialog({ type, message, accept, dismiss }) {
  if (dialogBusy) return; dialogBusy = true;
  try {
    out(c.b(`\n── the script asks (${type}) ──\n`) + message);
    if (type === 'alert') { await ask('Press Enter… '); return await accept().catch(() => {}); }
    if (type === 'prompt') { const a = await ask('Answer (empty = cancel): '); out('→ ' + (a || '(cancelled)')); return a ? await accept(a).catch(() => {}) : await dismiss().catch(() => {}); }
    const a = (await ask('OK? (y/N) ')).trim().toLowerCase(), yes = a === 'y' || a === 'yes';
    out(yes ? '→ OK' : '→ Cancel');
    return yes ? await accept().catch(() => {}) : await dismiss().catch(() => {});
  } finally { dialogBusy = false; }
}
if (page.on && !page.__raw) {
  page.on('console', async (msg) => onConsole({ type: msg.type(), vals: await Promise.all(msg.args().map((a) => a.jsonValue().catch(() => undefined))), text: msg.text(), url: msg.location()?.url }));
  page.on('pageerror', (e) => out(c.r('[page error] ' + e.message)));
  page.on('dialog', (d) => onDialog({ type: d.type(), message: d.message(), accept: (t) => d.accept(t), dismiss: () => d.dismiss() }));
}

// Ctrl+C → press the script's own Stop button (the gold bar), second Ctrl+C quits
let stops = 0;
if (!process.stdin.isTTY) process.on('SIGINT', () => rl.emit('SIGINT'));
rl.on('SIGINT', async () => {
  if (++stops > 1) { out(c.r('Quit.')); process.exit(130); }
  out(c.y('\nPressing the script\'s Stop button… (Ctrl+C again to quit at once)'));
  await target.evaluate(() => {
    const b = [...document.querySelectorAll('[id^="chb"] button, button[id^="chb"]')].find((x) => /stop/i.test(x.textContent || ''));
    if (!b) return false; const r = b.getBoundingClientRect(), o = { bubbles: true, cancelable: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((t) => b.dispatchEvent(new MouseEvent(t, o))); return true;
  }).catch(() => false);
});

// ── run ──
const t0 = Date.now();
out(c.d('Running… (the gold bar in the page shows progress)\n'));
let result, failed = null;
// copy() only exists when you type in DevTools — give scripts that call it a stand-in that keeps the text
await target.evaluate(() => {
  if (typeof window.copy !== 'function') window.copy = (v) => { const t = typeof v === 'string' ? v : JSON.stringify(v, null, 1); (window.chbCopied = window.chbCopied || []).push(t); console.log('[copy(): kept by the runner, saved as copied-' + window.chbCopied.length + '.txt]'); };
}).catch(() => {});
try { result = await target.evaluate(code); }
catch (e) { failed = e; out(c.r('The script stopped with an error: ' + String(e.message || e).split('\n')[0])); }
// recorder-type scripts (they return at once and keep listening)
const live = await target.evaluate(() => ['chbWatchStop', 'chbRecDone'].find((k) => typeof window[k] === 'function') || '').catch(() => '');
if (!failed && live) {
  await ask(c.y(`\nRecording — do your clicks in Chrome, then press Enter here to stop (${live}())… `));
  await target.evaluate((k) => window[k](), live).catch(() => {});
  await new Promise((r) => setTimeout(r, 1500));
}

// ── save what the script kept ──
const saved = await target.evaluate(() => {
  const globals = {};
  for (const k of Object.keys(window)) if (/^chb/i.test(k) && typeof window[k] !== 'function' && !(window[k] instanceof Node)) {
    try { globals[k] = JSON.parse(JSON.stringify(window[k])); } catch {}
  }
  const ls = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^chb/i.test(k)) ls[k] = localStorage.getItem(k); } } catch {}
  const els = [...document.querySelectorAll('[id^="chb"]')].filter((e) => e.tagName !== 'BUTTON');
  const bar = ((els.find((e) => /msg/i.test(e.id)) || els.sort((a, b) => (b.innerText || '').length - (a.innerText || '').length)[0])?.innerText || '').trim();
  return { page: location.href, at: new Date().toISOString(), globals, localStorage: ls, lastMessage: bar };
}).catch((e) => ({ error: String(e.message || e) }));
fs.writeFileSync(path.join(OUT, 'saved.json'), JSON.stringify(saved, null, 2));
const reportText = saved?.globals && Object.values(saved.globals).find((v) => v && typeof v.text === 'string')?.text;
if (reportText) fs.writeFileSync(path.join(OUT, 'report.txt'), reportText);
(saved?.globals?.chbCopied || []).forEach((t, i) => fs.writeFileSync(path.join(OUT, `copied-${i + 1}.txt`), String(t)));
await Promise.race([Promise.resolve().then(() => page.screenshot({ path: path.join(OUT, 'end.png') })).catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
logFile.end();

const secs = Math.round((Date.now() - t0) / 1000);
console.log('\n' + c.b('Finished') + ` in ${secs >= 60 ? Math.floor(secs / 60) + ' min ' : ''}${secs % 60} s.` + (saved?.lastMessage ? `  Last message: ${saved.lastMessage.replace(/\s+/g, ' ').slice(0, 200)}` : ''));
const keptG = Object.keys(saved?.globals || {}), keptL = Object.keys(saved?.localStorage || {});
console.log(c.d(`Saved in ${path.relative(HERE, OUT)}: console.txt${reportText ? ' · report.txt' : ''} · saved.json (${keptG.length} backup/report object(s), ${keptL.length} localStorage item(s)) · end.png`));
if (result !== undefined && result !== null && typeof result !== 'object') console.log(c.d('Script returned: ' + String(result).slice(0, 200)));
rl.close();
if (own) await browser.close().catch(() => {});
process.exit(failed ? 1 : 0); // the toolkit Chrome stays open
