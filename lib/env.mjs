// Settings loader for the SEO toolkit (one folder, many projects).
//   keys.env                 shared keys for ALL projects (PSI_KEY, BING_API_KEY, GSC_OAUTH_CLIENT_FILE …)
//   projects/<name>.env      one file per website (SITE, GSC_SITE, BING_SITE, business name/phone …)
// Pick the project with  --project <name>  (or -p <name>); if there is only one project file it is used.
// Order: real environment variables  >  projects/<name>.env  >  keys.env  (first value set wins).
// Old setups still work: an audit.env next to the scripts is read like keys.env.
import fs from 'node:fs';
import path from 'node:path';

// site settings belong in projects/<name>.env — if an old audit.env (used as keys.env) still has them, ignore them
const SITE_ONLY = new Set(['SITE', 'SITEMAP', 'GSC_SITE', 'GSC_PROPERTY', 'BING_SITE', 'BING_SITE_URL', 'BRAND', 'PRIORITY_PAGES', 'CHANGED_SINCE', 'PSI_PAGES']);
function readInto(file, skipSite = false) {
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (line.trim().startsWith('#')) continue;
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || (skipSite && SITE_ONLY.has(m[1]))) continue;
    let v = m[2]; if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined && v !== '') process.env[m[1]] = v;
  }
}

export function listProjects(dir) {
  const pd = path.join(dir, 'projects');
  return fs.existsSync(pd) ? fs.readdirSync(pd).filter((f) => f.endsWith('.env') && !f.startsWith('_')).map((f) => f.slice(0, -4)).sort() : [];
}

/** Loads settings; returns a short description of what was loaded. Exits with a clear message if the project is unknown. */
export function loadEnv(dir) {
  const argv = process.argv.slice(2);
  const i = argv.findIndex((a) => a === '--project' || a === '-p');
  const eq = argv.find((a) => a.startsWith('--project='));
  let name = (i >= 0 ? argv[i + 1] : eq ? eq.split('=')[1] : process.env.PROJECT) || '';
  // remove the flag so the scripts' own option parsing never sees it
  if (i >= 0) process.argv.splice(i + 2, 2); else if (eq) process.argv.splice(process.argv.indexOf(eq), 1);
  const projects = listProjects(dir);
  if (!name && projects.length === 1) name = projects[0];
  const loaded = [];
  if (name) {
    const f = path.join(dir, 'projects', name + '.env');
    if (!fs.existsSync(f)) {
      console.log(`\x1b[31mNo project "${name}".\x1b[0m Projects: ${projects.join(', ') || '(none yet: copy projects/_template.env to projects/<name>.env)'}`);
      process.exit(1);
    }
    readInto(f); loaded.push(`projects/${name}.env`);
    process.env.PROJECT = name;
  } else if (projects.length > 1) {
    console.log(`\x1b[33mSeveral projects found — add  --project <name>\x1b[0m  (${projects.join(', ')})`);
    process.exit(1);
  }
  const keys = ['keys.env', 'keys.env.txt', 'audit.env', 'audit.env.txt'].map((n) => path.join(dir, n)).find((x) => fs.existsSync(x));
  if (keys) { readInto(keys, !!name); loaded.push(path.basename(keys)); }
  if (!process.env.PROJECT) process.env.PROJECT = (() => { try { return new URL(process.env.SITE).hostname.replace(/^www\./, '').split('.')[0]; } catch { return 'site'; } })();
  return loaded.length ? loaded.join(' + ') : null;
}

/** reports/<project>/<sub> — created if missing */
export function reportDir(dir, sub = '') {
  const d = path.join(dir, 'reports', process.env.PROJECT || 'site', sub);
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export const list = (v, fallback = []) => (v == null || v === '' ? fallback : String(v).split(',').map((s) => s.trim()).filter(Boolean));
