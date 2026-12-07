/* claude-seo-run.mjs — v1.0 · SEO toolkit (any project) · runs 4 checks from claude-seo WITHOUT Claude Code
   The Python scripts in vendor/claude-seo/ come unchanged from github.com/AgriciDaniel/claude-seo (MIT licence,
   commit 468ed5b, Nov 15 2026). This file only runs them for every page in your sitemap and writes plain reports.
   Nothing is installed into Claude; their data stays in this folder (data/claude-seo/).

   COMMANDS (PowerShell, in the toolkit folder)
     .\seo setup-python                 once: makes .venv-cs\ and installs 4 small Python packages
     .\seo drift-save <project>         saves every page's SEO state (title, description, canonical,
                                        headings, schema, status). Run BEFORE a GHL script.
     .\seo drift-check <project>        compares every page with what drift-save saved. Run AFTER a GHL
                                        script: shows exactly what changed (schema changed, title gone …)
     .\seo ai-check <project>           can AI search engines read the site? robots.txt rules for AI crawlers,
                                        content without JavaScript, llms.txt, 404s
     .\seo content-check <project>      every page scored for filler, AI-sounding phrases and repetition
                                        (Google's "scaled content" risk) — lowest first
   Options:  --urls /a,/b   only these pages        --cwv   drift-save/check also store Core Web Vitals (slower)
   Reports:  reports/<project>/<command>-<date>/report.txt  (+ results.json)
*/
import { spawn } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const imp = (f) => import(pathToFileURL(path.join(HERE, 'lib', f)).href);
const { loadEnv, reportDir } = await imp('env.mjs');
const { readSitemap, getText } = await imp('net.mjs');
const c = { b: (s) => `\x1b[1m${s}\x1b[0m`, g: (s) => `\x1b[32m${s}\x1b[0m`, y: (s) => `\x1b[33m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m` };

const CMD = process.argv[2];
const CMDS = ['drift-save', 'drift-check', 'ai-check', 'content-check'];
if (!CMDS.includes(CMD)) { console.log(`Use: node claude-seo-run.mjs <${CMDS.join('|')}> --project <name>`); process.exit(1); }
const envFile = loadEnv(HERE);
if (!process.env.SITE) { console.log(c.r('No SITE set.') + ' Run with --project <name>.'); process.exit(1); }
const SITE = process.env.SITE.replace(/\/+$/, '');
const args = process.argv.slice(3);
const ONLY = (() => { const i = args.indexOf('--urls'); return i >= 0 && args[i + 1] ? args[i + 1].split(',').map((s) => s.trim()).filter(Boolean) : null; })();
const CWV = args.includes('--cwv');
const today = new Date().toISOString().slice(0, 10);
const pathOf = (u) => { try { return new URL(u).pathname.replace(/\/+$/, '') || '/'; } catch { return u; } };
const VENDOR = path.join(HERE, 'vendor', 'claude-seo');

// ── Python: the toolkit's own .venv-cs first, then the system one ──
const venvPy = process.platform === 'win32' ? path.join(HERE, '.venv-cs', 'Scripts', 'python.exe') : path.join(HERE, '.venv-cs', 'bin', 'python');
const PY = process.env.CS_PYTHON ? [process.env.CS_PYTHON] : existsSync(venvPy) ? [venvPy] : process.platform === 'win32' ? ['py', '-3'] : ['python3'];
// keep claude-seo's files (drift database, settings) inside the toolkit, not in your user folder
const DATA = path.join(HERE, 'data', 'claude-seo');
mkdirSync(path.join(DATA, 'home'), { recursive: true });
const ENV = {
  ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8',
  HOME: path.join(DATA, 'home'), USERPROFILE: path.join(DATA, 'home'), // drift database → data/claude-seo/home/.cache/claude-seo/drift
  CLAUDE_SEO_PROFILE_DIR: path.join(DATA, 'profile'),
};
// a local test site (http://127.0.0.1:port) has to be allowed explicitly — their safety check blocks private addresses
try { const u = new URL(SITE); if (/^(127\.|localhost$)/.test(u.hostname)) ENV.CLAUDE_SEO_LOCAL_TARGETS = u.host; } catch {}

function py(script, scriptArgs, timeoutMs = 180000) {
  return new Promise((resolve) => {
    const [exe, ...pre] = PY;
    let out = '', err = '', done = false;
    const p = spawn(exe, [...pre, path.join(VENDOR, script), ...scriptArgs], { cwd: VENDOR, env: ENV, windowsHide: true });
    const t = setTimeout(() => { if (!done) { p.kill(); err += '\n(timed out)'; } }, timeoutMs);
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
    p.on('error', (e) => { done = true; clearTimeout(t); resolve({ code: -1, out, err: e.message, missing: e.code === 'ENOENT' }); });
    p.on('close', (code) => { done = true; clearTimeout(t); resolve({ code, out, err }); });
  });
}
const json = (s) => { try { return JSON.parse(s); } catch { const i = s.indexOf('{'); try { return i >= 0 ? JSON.parse(s.slice(i)) : null; } catch { return null; } } };
// their messages point to Claude Code commands ("Validate with /seo schema.") — drop those for this toolkit
const clean = (m) => String(m || '').replace(/\s*(?:Validate|Run|Use|Check|See)[^.]*\/seo [a-z-]+[^.]*\./gi, '').trim();

// check Python before doing anything
const ver = await py('content_quality.py', ['--help'], 30000);
if (ver.missing || (ver.code !== 0 && /No module named|not recognized|cannot find/i.test(ver.err))) {
  console.log(c.r('Python or its packages are missing.') + ' Run once:  ' + c.b('.\\seo setup-python') + '   (needs Python 3.10+ from python.org — tick "Add to PATH")');
  if (ver.err) console.log(c.d(ver.err.split('\n').slice(-3).join('\n')));
  process.exit(1);
}

console.log(c.b(`${CMD} — ${process.env.PROJECT} (${SITE}) — ${today}`) + c.d(`   [checks from claude-seo, run locally]`));
console.log(c.d(`Settings from: ${envFile || 'environment'} · Python: ${PY.join(' ')}`));

// ── pages ──
let pages = [];
if (CMD !== 'ai-check') {
  try { pages = (await readSitemap(SITE + '/sitemap.xml', { site: SITE })).map((p) => p.url); }
  catch (e) { console.log(c.r("Couldn't read the sitemap: " + e.message)); process.exit(1); }
  if (ONLY) pages = pages.filter((u) => ONLY.some((o) => pathOf(u) === (o.startsWith('/') ? o : '/' + o).replace(/\/+$/, '') || (o === '/' && pathOf(u) === '/')));
  console.log(`${pages.length} page(s)`);
}
const OUT = reportDir(HERE, `${CMD}-${today}`);
const L = [];
const line = (s = '') => L.push(s);
const results = [];
const step = (i, n, u) => process.stdout.write(`\r  ${i}/${n} ${pathOf(u).slice(0, 60).padEnd(60)}`);

if (CMD === 'drift-save') {
  line(`DRIFT BASELINE SAVED — ${SITE} — ${new Date().toISOString()}`);
  line('Every page\'s title, description, canonical, headings, schema and status are stored. After your next change, run  .\\seo drift-check ' + process.env.PROJECT);
  line('');
  for (const [i, u] of pages.entries()) {
    step(i + 1, pages.length, u);
    const r = await py('drift_baseline.py', [u, ...(CWV ? [] : ['--skip-cwv'])]);
    const j = json(r.out);
    results.push({ url: u, ok: j?.status === 'ok', result: j, error: j?.error || (r.code ? r.err.trim().split('\n').pop() : null) });
    const s = j?.summary || {};
    line(j?.status === 'ok' ? `  ✓ ${pathOf(u)}  — "${s.title || ''}" · H1 ${s.h1 ? '✓' : '✗'} · ${s.h2_count ?? 0} H2 · ${s.schema_count ?? 0} schema block(s) · HTTP ${s.status_code}` : `  ✗ ${pathOf(u)}  — ${j?.error || r.err.trim().split('\n').pop()}`);
  }
  console.log('');
  const ok = results.filter((x) => x.ok).length;
  console.log(ok === pages.length ? c.g(`✓ saved ${ok} page(s)`) : c.y(`saved ${ok} of ${pages.length} — see the report for the others`));
}

if (CMD === 'drift-check') {
  line(`DRIFT CHECK — ${SITE} — ${new Date().toISOString()}`);
  line('Each page compared with its last drift-save. CRITICAL = fix now, WARNING = check it was intended, INFO = just changed.');
  line('');
  const tally = { CRITICAL: 0, WARNING: 0, INFO: 0 };
  for (const [i, u] of pages.entries()) {
    step(i + 1, pages.length, u);
    const r = await py('drift_compare.py', [u, ...(CWV ? [] : ['--skip-cwv'])]);
    const j = json(r.out);
    if (!j || j.error || j.status === 'error') {
      const msg = j?.error || r.err.trim().split('\n').pop() || 'no answer';
      results.push({ url: u, error: msg });
      line(`  ? ${pathOf(u)}  — ${/no baseline/i.test(msg) ? 'no saved state yet (run drift-save first)' : msg}`);
      continue;
    }
    const f = (j.triggered_findings || []).map((x) => ({ severity: x.severity, rule: x.rule, message: clean(x.message), old: x.old_value, now: x.new_value }));
    for (const x of f) tally[x.severity] = (tally[x.severity] || 0) + 1;
    results.push({ url: u, baseline: j.baseline_timestamp, findings: f });
    if (!f.length) { line(`  = ${pathOf(u)}  — no change`); continue; }
    line(`  ${f.some((x) => x.severity === 'CRITICAL') ? '!!' : f.some((x) => x.severity === 'WARNING') ? ' !' : ' ·'} ${pathOf(u)}  (saved ${String(j.baseline_timestamp || '').slice(0, 16).replace('T', ' ')})`);
    for (const x of f) line(`      ${x.severity.padEnd(8)} ${x.rule}: ${x.message}${x.old != null && !/^[0-9a-f]{8,}\.{0,3}$/.test(String(x.old)) ? `  [was: ${String(x.old).slice(0, 90)} → now: ${String(x.now).slice(0, 90)}]` : ''}`);
  }
  console.log('');
  line(''); line(`Totals: CRITICAL ${tally.CRITICAL} · WARNING ${tally.WARNING} · INFO ${tally.INFO}`);
  console.log(`${tally.CRITICAL ? c.r('CRITICAL ' + tally.CRITICAL) : c.g('CRITICAL 0')} · ${tally.WARNING ? c.y('WARNING ' + tally.WARNING) : 'WARNING 0'} · INFO ${tally.INFO}`);
  console.log(c.d('After you have checked the changes, run drift-save again so the next check starts from today.'));
}

if (CMD === 'ai-check') {
  const r = await py('agentic_check.py', [SITE + '/', '--json'], 300000);
  const j = json(r.out);
  if (!j) { console.log(c.r('The check did not finish: ') + r.err.trim().split('\n').slice(-3).join(' ')); process.exit(1); }
  results.push(j);
  const GHL_NOTES = { 'llms-txt': 'GoHighLevel cannot serve a file at /llms.txt — skip unless the domain moves behind Cloudflare.', 'markdown-delivery': 'Not possible on GoHighLevel — skip.', 'content-signal': 'robots.txt on GoHighLevel: check Settings → SEO for a robots.txt editor before planning this (optional).' };
  line(`AI SEARCH READINESS — ${SITE} — ${j.checked_at || new Date().toISOString()}`);
  line('Can ChatGPT, Perplexity, Google AI and other AI crawlers reach and read the site? (P0 = most important)');
  line('');
  const order = { fail: 0, warn: 1, info: 2, pass: 3, na: 4 };
  for (const x of [...(j.checks || [])].sort((a, b) => a.priority.localeCompare(b.priority) || (order[a.status] ?? 5) - (order[b.status] ?? 5))) {
    if (x.status === 'na') continue;
    const mark = { pass: '✓', fail: '✗', warn: '!', info: '·' }[x.status] || '?';
    line(`  ${mark} ${x.priority} ${x.title}  [${x.status}]`);
    if (x.status !== 'pass' && x.fix) line(`      ${clean(x.fix)}`);
    if (GHL_NOTES[x.id] && x.status !== 'pass') line(`      GHL: ${GHL_NOTES[x.id]}`);
  }
  const words = j.data?.page?.words_without_js;
  if (words != null) { line(''); line(`Homepage words readable without JavaScript: ${words} (AI crawlers mostly don't run JavaScript)`); }
  const s = j.summary || {};
  console.log(Object.entries(s).map(([p, v]) => `${p}: ${Object.entries(v).map(([k, n]) => `${n} ${k}`).join(', ')}`).join(' · '));
}

if (CMD === 'content-check') {
  const tmp = path.join(os.tmpdir(), `seo-cc-${process.pid}`); mkdirSync(tmp, { recursive: true });
  for (const [i, u] of pages.entries()) {
    step(i + 1, pages.length, u);
    let html;
    try { html = await getText(u, { tries: 2 }); } catch (e) { results.push({ url: u, error: e.message }); continue; }
    // score the page's own content, not the menu/footer every page shares
    const main = html.replace(/<header\b[\s\S]*?<\/header>/gi, ' ').replace(/<footer\b[\s\S]*?<\/footer>/gi, ' ').replace(/<nav\b[\s\S]*?<\/nav>/gi, ' ');
    const f = path.join(tmp, `p${i}.html`); writeFileSync(f, main, 'utf8');
    const r = await py('content_quality.py', [f, '--json', '--threshold', '0']);
    const j = json(r.out);
    results.push(j ? { url: u, ...j } : { url: u, error: r.err.trim().split('\n').pop() });
  }
  rmSync(tmp, { recursive: true, force: true });
  console.log('');
  line(`CONTENT QUALITY — ${SITE} — ${new Date().toISOString()}`);
  line('Scored against Google\'s rater rules for low-value / mass-produced content. 0–100, higher is better; under 60 = look at it.');
  line('filler = empty phrases · AI = typical AI wording · repeat = the same sentences again and again · density = real information per word');
  line('');
  const ok = results.filter((x) => !x.error).sort((a, b) => (a.overall_quality ?? 0) - (b.overall_quality ?? 0));
  for (const x of ok) {
    line(`  ${String(x.overall_quality ?? '?').padStart(3)}  ${pathOf(x.url).padEnd(48)} filler ${x.filler_score ?? '?'} · AI ${x.ai_pattern_score ?? '?'} · repeat ${x.repetition_score ?? '?'} · density ${x.information_density ?? '?'}${x.flags?.length ? '  [' + x.flags.join(', ') + ']' : ''}`);
    const ex = [...(x.matches?.ai_patterns || []), ...(x.matches?.filler || [])].slice(0, 4);
    if (ex.length && (x.overall_quality ?? 100) < 75) line(`        e.g. ${ex.map((m) => `"${typeof m === 'string' ? m : m.text || m.phrase || JSON.stringify(m)}"`).join(' · ')}`);
  }
  for (const x of results.filter((x) => x.error)) line(`    ?  ${pathOf(x.url)}  — ${x.error}`);
  const low = ok.filter((x) => (x.overall_quality ?? 100) < 60).length;
  console.log(low ? c.y(`${low} page(s) under 60 — listed first in the report`) : c.g('No page under 60'));
}

writeFileSync(path.join(OUT, 'report.txt'), '\ufeff' + L.join('\r\n'), 'utf8');
writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ site: SITE, command: CMD, at: new Date().toISOString(), results }, null, 2));
console.log(`Report: ${path.relative(HERE, path.join(OUT, 'report.txt'))}`);
