// Google Search Console (read-only) with a service account. No extra packages: signs the JWT with node:crypto.
import crypto from 'node:crypto';
import fs from 'node:fs';
const b64u = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

export async function googleToken(saFile, scopes) {
  const sa = JSON.parse(fs.readFileSync(saFile, 'utf8'));
  const tokenUrl = process.env.OAUTH_TOKEN_URL || sa.token_uri || 'https://oauth2.googleapis.com/token';
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({ iss: sa.client_email, scope: scopes.join(' '), aud: tokenUrl, iat: now, exp: now + 3600 }));
  const sig = b64u(crypto.sign('RSA-SHA256', Buffer.from(`${head}.${claim}`), sa.private_key));
  const res = await fetch(tokenUrl, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }) });
  const j = await res.json();
  if (!j.access_token) throw new Error('Google token failed: ' + JSON.stringify(j));
  return { token: j.access_token, email: sa.client_email };
}

export function gscClient(token, site) {
  const base = (process.env.GSC_API_BASE || 'https://searchconsole.googleapis.com').replace(/\/$/, '');
  const enc = encodeURIComponent(site);
  const call = async (method, p, body) => {
    const res = await fetch(base + p, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${res.status} ${p}: ${j.error?.message || JSON.stringify(j).slice(0, 300)}`);
    return j;
  };
  return {
    sitemaps: () => call('GET', `/webmasters/v3/sites/${enc}/sitemaps`),
    async searchAnalytics(startDate, endDate, dimensions) {
      const rows = []; let startRow = 0;
      for (;;) {
        const j = await call('POST', `/webmasters/v3/sites/${enc}/searchAnalytics/query`, { startDate, endDate, dimensions, rowLimit: 25000, startRow, dataState: 'all' });
        rows.push(...(j.rows || [])); if (!j.rows || j.rows.length < 25000) break; startRow += 25000;
      }
      return rows.map(r => ({ ...Object.fromEntries(dimensions.map((d, i) => [d, r.keys[i]])), clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }));
    },
    inspect: url => call('POST', '/v1/urlInspection/index:inspect', { inspectionUrl: url, siteUrl: site, languageCode: 'en-US' })
  };
}

/* ---------- Option 2: sign in with your own Google account (no service-account key) ----------
   Uses an OAuth "Desktop app" client. First run opens a Google sign-in page; the token is saved in
   gsc-token.json next to the script and refreshed automatically on later runs. Read-only scope. */
import http from 'node:http';
import { exec } from 'node:child_process';

function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

export async function googleUserToken(clientFile, tokenFile, scopes) {
  const raw = JSON.parse(fs.readFileSync(clientFile, 'utf8'));
  const c = raw.installed || raw.web || raw;
  const tokenUrl = process.env.OAUTH_TOKEN_URL || c.token_uri || 'https://oauth2.googleapis.com/token';
  const authUrl = c.auth_uri || 'https://accounts.google.com/o/oauth2/v2/auth';
  const post = async params => {
    const res = await fetch(tokenUrl, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params) });
    const j = await res.json(); if (!j.access_token) throw new Error('Google sign-in failed: ' + (j.error_description || j.error || JSON.stringify(j)));
    return j;
  };

  // 1. saved refresh token?
  if (fs.existsSync(tokenFile)) {
    const saved = JSON.parse(fs.readFileSync(tokenFile, 'utf8'));
    if (saved.refresh_token) {
      try {
        const j = await post({ client_id: c.client_id, client_secret: c.client_secret || '', refresh_token: saved.refresh_token, grant_type: 'refresh_token' });
        return { token: j.access_token, email: saved.email || 'your Google account' };
      } catch (e) { console.log('Saved Google sign-in no longer works, signing in again:', e.message); }
    }
  }

  // 2. one-time browser sign-in (loopback redirect + PKCE)
  const verifier = b64u(crypto.randomBytes(48));
  const challenge = b64u(crypto.createHash('sha256').update(verifier).digest());
  const state = b64u(crypto.randomBytes(16));
  const { code, redirectUri } = await new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname !== '/callback') { res.writeHead(404); return res.end(); }
      const ok = u.searchParams.get('code') && u.searchParams.get('state') === state;
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(ok ? '<h2>Signed in. You can close this tab and go back to the audit.</h2>' : '<h2>Sign-in failed or was cancelled.</h2>');
      srv.close();
      ok ? resolve({ code: u.searchParams.get('code'), redirectUri }) : reject(new Error('Google sign-in cancelled: ' + (u.searchParams.get('error') || 'state mismatch')));
    });
    let redirectUri;
    srv.listen(0, '127.0.0.1', () => {
      redirectUri = `http://127.0.0.1:${srv.address().port}/callback`;
      const url = `${authUrl}?` + new URLSearchParams({ client_id: c.client_id, redirect_uri: redirectUri, response_type: 'code', scope: scopes.join(' '),
        access_type: 'offline', prompt: 'consent', code_challenge: challenge, code_challenge_method: 'S256', state });
      console.log('\nOpen this link to sign in to Google (read-only Search Console access):\n' + url + '\n');
      openBrowser(url);
    });
    setTimeout(() => { srv.close(); reject(new Error('Google sign-in timed out after 5 minutes')); }, 300000).unref();
  });
  const j = await post({ client_id: c.client_id, client_secret: c.client_secret || '', code, code_verifier: verifier, redirect_uri: redirectUri, grant_type: 'authorization_code' });
  let email = null;
  if (j.id_token) { try { email = JSON.parse(Buffer.from(j.id_token.split('.')[1], 'base64').toString()).email; } catch {} }
  fs.writeFileSync(tokenFile, JSON.stringify({ refresh_token: j.refresh_token, email, saved: new Date().toISOString() }, null, 2));
  return { token: j.access_token, email: email || 'your Google account' };
}
