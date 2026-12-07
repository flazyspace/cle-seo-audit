// Network helpers for the SEO toolkit (v2.4).
//   why(e)              turns Node's bare "fetch failed" into the real reason (DNS, blocked, certificate …)
//   retry(fn, tries)    runs fn again after a short pause when the network hiccups
//   getText(url)        GET with a timeout, retries and a clear error
//   readSitemap(url)    every page in a sitemap (follows sitemap indexes), skips entries that are not pages

const CODES = {
  ENOTFOUND: 'the website name could not be looked up (DNS). Check the internet connection, VPN or the SITE line in projects/<name>.env',
  EAI_AGAIN: 'DNS lookup timed out — the internet connection or VPN dropped for a moment',
  ECONNREFUSED: 'the connection was refused — a firewall, VPN or antivirus is blocking it',
  ECONNRESET: 'the connection was cut off — usually a VPN, antivirus web shield or an unstable connection',
  ETIMEDOUT: 'the connection timed out — slow connection, VPN or firewall',
  UND_ERR_CONNECT_TIMEOUT: 'the connection timed out — slow connection, VPN or firewall',
  UND_ERR_SOCKET: 'the connection was cut off — VPN, antivirus web shield or an unstable connection',
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'the secure (HTTPS) certificate could not be checked — an antivirus "HTTPS scanning" or company proxy is in the way',
  SELF_SIGNED_CERT_IN_CHAIN: 'an antivirus "HTTPS scanning" or company proxy replaced the website certificate — turn HTTPS scanning off, or set NODE_EXTRA_CA_CERTS',
  DEPTH_ZERO_SELF_SIGNED_CERT: 'an antivirus "HTTPS scanning" or company proxy replaced the website certificate',
  CERT_HAS_EXPIRED: 'the website certificate looks expired — check the PC clock and date',
};

/** A human reason for a network error (Node's fetch hides it in e.cause). */
export function why(e) {
  if (!e) return 'unknown error';
  const cause = e.cause || {};
  const code = cause.code || e.code || (cause.cause && cause.cause.code);
  if (e.name === 'TimeoutError' || e.name === 'AbortError') return 'no answer within the time limit (slow connection, VPN or firewall)';
  if (code && CODES[code]) return `${CODES[code]} [${code}]`;
  if (code) return `${e.message} [${code}${cause.message ? ': ' + cause.message : ''}]`;
  if (cause.message) return `${e.message}: ${cause.message}`;
  return e.message || String(e);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Run fn up to `tries` times; HTTP errors (e.status set) are not retried, only network problems. */
export async function retry(fn, tries = 3, pauseMs = 2500) {
  let last;
  for (let i = 1; i <= tries; i++) {
    try { return await fn(i); }
    catch (e) {
      last = e;
      if (e.status) throw e; // a real HTTP answer (404, 403 …): trying again won't change it
      if (i < tries) await wait(pauseMs * i);
    }
  }
  throw last;
}

/** GET a URL as text, with timeout + retries. Throws an Error whose message says WHY it failed. */
export async function getText(url, { ua = 'seo-toolkit/2.4 (+site owner check)', timeout = 30000, tries = 3, headers = {} } = {}) {
  return retry(async () => {
    let r;
    try { r = await fetch(url, { headers: { 'user-agent': ua, ...headers }, redirect: 'follow', signal: AbortSignal.timeout(timeout) }); }
    catch (e) { const er = new Error(`${url} → ${why(e)}`); er.cause = e; throw er; }
    const text = await r.text();
    if (!r.ok) { const er = new Error(`${url} → HTTP ${r.status}`); er.status = r.status; throw er; }
    return text;
  }, tries);
}

const norm = (u) => String(u || '').trim().toLowerCase().replace(/\/+$/, '');

/** Pages in a sitemap: [{ url, lastmod }]. Skips GHL's own "//sitemap.xml" entry and any .xml/.txt/.json file. */
export async function readSitemap(url, { site = null, depth = 0 } = {}) {
  const xml = await getText(url);
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, '&'));
  if (/<sitemapindex/i.test(xml) && depth < 2) {
    const out = [];
    for (const l of locs) out.push(...(await readSitemap(l, { site, depth: depth + 1 })));
    return out;
  }
  const lastmods = {};
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const loc = m[1].match(/<loc>\s*([^<\s]+)/i)?.[1], lm = m[1].match(/<lastmod>\s*([^<\s]+)/i)?.[1];
    if (loc && !lastmods[norm(loc)]) lastmods[norm(loc)] = lm || '';
  }
  const seen = new Set();
  return locs
    .filter((u) => { try { const p = new URL(u).pathname; return !/\.(xml|txt|json)$/i.test(p) && !/\/\//.test(p); } catch { return false; } })
    .filter((u) => !site || norm(new URL(u).origin) === norm(new URL(site).origin))
    .filter((u) => { const k = norm(u); if (seen.has(k)) return false; seen.add(k); return true; })
    .map((u) => ({ url: u, lastmod: lastmods[norm(u)] || '' }));
}
