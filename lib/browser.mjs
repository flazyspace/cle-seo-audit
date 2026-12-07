// Browser mode: real Chrome (Playwright), desktop + phone. Opens every page, scrolls it, clicks every
// button / CTA / in-page link / menu, and records what each click actually does.
// Safety: never types into or submits forms, never clicks tel:/mailto:/external links, never clicks inside iframes.
import fs from 'node:fs';
import path from 'node:path';

const DEVICES = [
  { name: 'desktop', viewport: { width: 1366, height: 900 }, isMobile: false, hasTouch: false,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36' },
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }
];
const CLICKABLE = 'button, [role="button"], a[href^="#"], a[href^="javascript"], [onclick], summary, [data-hub-valuation], [class*="open-modal"]';
const POPUP = '[role="dialog"], dialog[open], [aria-modal="true"], [class*="modal"]:not([class*="modal-bg"]):not([class*="modal-close"]):not([class*="open-modal"])';
const HAMBURGER = '#chb-hamburger, .chb-hamburger, [aria-controls][aria-label*="menu" i], button[aria-label*="menu" i]';

export async function runBrowser(urls, { outDir, shots = false, host, phoneDigits, log = console.log, maxClicks = 60 }) {
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch { try { ({ chromium } = await import('playwright-core')); } catch { throw new Error('Playwright not installed. Run: npm install && npx playwright install chromium'); } }
  const shotDir = path.join(outDir, 'screenshots'); fs.mkdirSync(shotDir, { recursive: true });
  let browser;
  const channel = process.env.BROWSER_CHANNEL || 'chrome';
  try { browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel }); log(`browser: using ${process.env.CHROME_PATH || 'installed ' + channel}`); }
  catch { browser = await chromium.launch(); log('browser: installed Chrome not found, using Playwright Chromium'); }
  const results = [];
  try {
    for (const dev of DEVICES) {
      const ctx = await browser.newContext({ viewport: dev.viewport, isMobile: dev.isMobile, hasTouch: dev.hasTouch, userAgent: dev.userAgent });
      for (const url of urls) {
        log(`browser ${dev.name}`, url);
        let done = null, lastErr = null;
        for (let attempt = 1; attempt <= 3 && !done; attempt++) {
          try { done = await checkPage(ctx, url, dev, { shotDir, shots, host, phoneDigits, maxClicks }); }
          catch (e) { lastErr = String(e.message || e);
            if (/ERR_CONNECTION|ERR_TIMED_OUT|Timeout|ERR_HTTP2|ERR_EMPTY|ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED|ERR_NAME_NOT_RESOLVED/i.test(lastErr) && attempt < 3) { log(`  connection refused, waiting ${attempt * 20}s and retrying`); await new Promise(r => setTimeout(r, attempt * 20000)); }
            else break; }
        }
        results.push(done || { url, device: dev.name, fatal: lastErr });
        const recent = results.slice(-3);
        if (recent.length === 3 && recent.every(r => r.fatal)) {
          log(`browser: 3 pages in a row failed (${String(lastErr).split('\n')[0].slice(0, 90)}); stopping browser mode so the rest of the audit can finish`);
          results.push({ fatal: 'Browser mode stopped early: ' + String(lastErr).split('\n')[0] });
          await ctx.close(); return results;
        }
        await new Promise(r => setTimeout(r, Number(process.env.BROWSER_DELAY_MS || 3000)));
      }
      await ctx.close();
    }
  } finally { await browser.close(); }
  return results;
}

const slug = (u, dev, extra = '') => (new URL(u).pathname.replace(/\W+/g, '_').replace(/^_|_$/g, '') || 'home') + `_${dev}${extra}.png`;

async function openPage(ctx, url, rec) {
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') rec.consoleErrors.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => rec.pageErrors.push(String(e.message || e).slice(0, 300)));
  page.on('requestfailed', r => rec.failedRequests.push({ url: r.url().slice(0, 300), error: r.failure()?.errorText || 'failed', type: r.resourceType() }));
  page.on('response', r => { const s = r.status(); if (s >= 400) rec.failedRequests.push({ url: r.url().slice(0, 300), status: s, type: r.request().resourceType() }); });
  const t0 = Date.now();
  const resp = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  rec.status = resp?.status() ?? null; rec.loadMs = Date.now() - t0;
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  return page;
}

async function settle(page) {
  // scroll through the whole page so lazy images and scroll-triggered code run, then back to top
  await page.evaluate(async () => {
    const step = Math.max(400, innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(700);
}

async function tagClickables(page) {
  return page.evaluate(({ CLICKABLE, POPUP }) => {
    const out = []; let i = 0;
    const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      let o = 1; for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); o *= Number(cs.opacity); if (cs.pointerEvents === 'none' || cs.visibility === 'hidden' || cs.display === 'none') return false; }
      return r.width > 2 && r.height > 2 && o > 0.05 && r.right > 0 && r.left < innerWidth; };
    for (const el of document.querySelectorAll(CLICKABLE)) {
      if (el.closest('form') || el.closest('iframe')) continue;                       // never touch forms
      if (el.matches('[type="submit"]')) continue;
      if (el.closest(POPUP) && !el.matches('[class*="open-modal"]')) continue;      // popup internals tested separately
      const href = el.getAttribute('href') || '';
      if (/^(tel:|mailto:|https?:)/i.test(href)) continue;
      const inMobileMenu = !!el.closest('#chb-mobile-menu, .chb-mobile-menu');
      const isHamburger = el.matches('#chb-hamburger, .chb-hamburger');
      el.setAttribute('data-audit-id', String(i));
      out.push({ id: i++, tag: el.tagName.toLowerCase(), text: (el.innerText || el.getAttribute('aria-label') || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 80),
        href, cls: (el.className && el.className.baseVal === undefined ? el.className : '').toString().slice(0, 80), visible: vis(el), inMobileMenu, isHamburger });
    }
    return out;
  }, { CLICKABLE, POPUP });
}

async function popupState(page) {
  return page.evaluate(POPUP => {
    const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      return r.width > 150 && r.height > 150 && r.right > 20 && r.left < innerWidth - 20 && r.bottom > 20 && r.top < innerHeight - 20 &&
        s.visibility !== 'hidden' && s.display !== 'none' && !el.hidden && Number(s.opacity) > 0.05 && el.getAttribute('aria-hidden') !== 'true' &&
        !el.matches('.chb-mobile-menu, #chb-mobile-menu'); };
    const open = [...document.querySelectorAll(POPUP)].filter(vis);
    const p = open[0];
    const iframe = p ? p.querySelector('iframe') : null;
    document.querySelectorAll('[data-audit-iframe]').forEach(f => f.removeAttribute('data-audit-iframe'));
    if (iframe) iframe.setAttribute('data-audit-iframe', '1');
    return { count: open.length, id: p ? (p.id || p.className.toString().slice(0, 60)) : null, iframeSrc: iframe ? iframe.src : null,
      closeSel: p && p.querySelector('[aria-label*="close" i], [class*="close"], [data-inner-modal-close], [data-modal-close]') ? true : false };
  }, POPUP);
}

async function snapshot(page) {
  return page.evaluate(() => {
    let sx = 0; for (const e of document.querySelectorAll('body *')) if (e.scrollWidth > e.clientWidth + 2 && e.scrollLeft) sx += Math.round(e.scrollLeft);
    return { url: location.href, y: Math.round(scrollY), sx, details: document.querySelectorAll('details[open]').length,
      expanded: [...document.querySelectorAll('[aria-expanded="true"]')].length, menuOpen: !!document.querySelector('.chb-menu-open, .chb-menu-visible') };
  });
}
async function watchChanges(page, id) {
  await page.evaluate(id => {
    const el = document.querySelector(`[data-audit-id="${id}"]`); const scope = (el && (el.closest('section, article, main, [class*="wrap"]') || el.parentElement)) || document.body;
    window.__auditHits = 0; if (window.__auditObs) window.__auditObs.disconnect();
    window.__auditObs = new MutationObserver(ms => { for (const m of ms) if (!(m.type === 'attributes' && m.attributeName === 'data-audit-id') && scope.contains(m.target)) window.__auditHits++; });
    window.__auditObs.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  }, id);
}
const changes = page => page.evaluate(() => { const n = window.__auditHits || 0; if (window.__auditObs) window.__auditObs.disconnect(); return n; });

async function closePopup(page) {
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  if ((await popupState(page)).count === 0) return 'Esc';
  const btn = page.locator('[aria-label*="close" i]:visible, [data-inner-modal-close]:visible, [class*="modal-close"]:visible').first();
  if (await btn.count()) { await btn.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(400); if ((await popupState(page)).count === 0) return 'close button'; }
  return null;
}

async function checkPage(ctx, url, dev, { shotDir, shots, host, phoneDigits, maxClicks }) {
  const rec = { url, device: dev.name, status: null, loadMs: null, consoleErrors: [], pageErrors: [], failedRequests: [], clicks: [], links: {}, layout: {} };
  let page = await openPage(ctx, url, rec);
  await settle(page);

  // layout + rendered images + phone/email links
  Object.assign(rec.layout, await page.evaluate(vw => ({
    horizontalOverflowPx: Math.max(0, document.documentElement.scrollWidth - vw),
    pageHeight: document.documentElement.scrollHeight,
    brokenImages: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.src).map(i => i.src).slice(0, 20),
    wideElements: [...document.querySelectorAll('body *')].filter(e => { if (document.documentElement.scrollWidth <= vw + 4 || e.getBoundingClientRect().right <= vw + 4) return false; for (let a = e; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).position === 'fixed') return false; return true; }).slice(0, 5).map(e => e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).split(' ')[0] : ''))
  }), dev.viewport.width));
  rec.links = await page.evaluate(() => ({
    tel: [...document.querySelectorAll('a[href^="tel:"]')].map(a => a.getAttribute('href')),
    mailto: [...document.querySelectorAll('a[href^="mailto:"]')].map(a => a.getAttribute('href')),
    blankTargets: [...document.querySelectorAll('a[target="_blank"]')].filter(a => !/noopener|noreferrer/.test(a.rel)).map(a => a.href).slice(0, 20)
  }));
  rec.links.badTel = [...new Set(rec.links.tel.filter(t => !t.replace(/\D/g, '').endsWith(phoneDigits)))];
  if (shots) await page.screenshot({ path: path.join(shotDir, slug(url, dev.name)), fullPage: true }).catch(() => {});

  // click everything
  let items = await tagClickables(page); rec.clickableCount = items.length;
  const tested = items.slice(0, maxClicks);
  for (const it of tested) {
    const r = { text: it.text, tag: it.tag, href: it.href, where: it.inMobileMenu ? 'mobile menu' : it.isHamburger ? 'menu button' : 'page' };
    try {
      // fresh state for every click
      const st = await snapshot(page);
      if (st.url.split('#')[0] !== url.split('#')[0] || (await popupState(page)).count || st.menuOpen) {
        await page.close(); page = await openPage(ctx, url, { consoleErrors: [], pageErrors: [], failedRequests: [] }); await page.waitForTimeout(600); await tagClickables(page);
      }
      if (it.inMobileMenu) { // open the menu first (only where the menu button is visible)
        const hb = page.locator(HAMBURGER).first();
        if (await hb.count() && await hb.isVisible()) {
          const ok = await hb.click({ timeout: 4000 }).then(() => true).catch(() => false);
          if (!ok) { r.outcome = 'ERROR'; r.problem = 'menu button could not be clicked (covered by another element?)'; rec.clicks.push(r); continue; }
          await page.waitForTimeout(500);
        }
        else { r.outcome = 'HIDDEN'; r.detail = `mobile menu not used on ${dev.name}`; rec.clicks.push(r); continue; }
      }
      const loc = page.locator(`[data-audit-id="${it.id}"]`);
      if (!(await loc.count())) { r.outcome = 'SKIP'; r.detail = 'element not found after reload'; rec.clicks.push(r); continue; }
      const onScreen = await loc.evaluate(el => { const r = el.getBoundingClientRect(); let o = 1;
        for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); o *= Number(cs.opacity); if (cs.pointerEvents === 'none' || cs.visibility === 'hidden' || cs.display === 'none') return false; }
        return r.width > 2 && r.height > 2 && o > 0.05 && r.right > 0 && r.left < innerWidth; });
      if (!onScreen) { r.outcome = 'HIDDEN'; r.detail = `not visible on ${dev.name}`; rec.clicks.push(r); continue; }
      await loc.scrollIntoViewIfNeeded().catch(() => {});
      if ((await loc.getAttribute('aria-selected')) === 'true' || (await loc.getAttribute('aria-current')) === 'true' || (await loc.getAttribute('aria-current')) === 'page') { r.outcome = 'ALREADY ACTIVE'; r.detail = 'this tab/slide is already the selected one'; rec.clicks.push(r); continue; }
      if (await loc.isDisabled().catch(() => false) || (await loc.getAttribute('aria-disabled')) === 'true') { r.outcome = 'DISABLED'; r.detail = 'disabled at this point (e.g. "previous" on the first slide)'; rec.clicks.push(r); continue; }
      const before = await snapshot(page);
      await watchChanges(page, it.id);
      const reqs = []; const onResp = resp => reqs.push({ url: resp.url(), status: resp.status() }); page.on('response', onResp);
      let navigated = false; page.once('framenavigated', f => { if (f === page.mainFrame()) navigated = true; });
      await loc.click({ timeout: 4000 });
      await page.waitForTimeout(1100);
      const mutated = await changes(page);
      const after = await snapshot(page); const pop = await popupState(page);
      page.off('response', onResp);
      let formState = null;
      if (pop.count && pop.iframeSrc) {
        try {
          const h = await page.$('[data-audit-iframe]'); const fr = h && await h.contentFrame();
          if (!fr) formState = 'iframe has no content';
          else { await fr.waitForSelector('input, textarea, select', { timeout: 10000 }); formState = 'loaded'; }
        } catch { formState = 'no form fields after 10s'; }
      }
      const hashTarget = it.href && it.href.length > 1 && it.href.startsWith('#') ? await page.locator(`[id="${decodeURIComponent(it.href.slice(1))}"]`).count() : null;
      if (hashTarget === 0) {
        r.outcome = 'BROKEN ANCHOR'; r.problem = `jumps to ${it.href}, but nothing on this page has id="${it.href.slice(1)}"`;
      } else if (pop.count) {
        r.outcome = 'OPENS POPUP'; r.detail = pop.id || '';
        if (pop.iframeSrc) { r.popupForm = pop.iframeSrc.slice(0, 120); r.popupFormStatus = formState; }
        r.closesWith = await closePopup(page); if (!r.closesWith) r.problem = 'popup does not close (Esc / close button)';
      } else if (after.url.split('#')[0] !== before.url.split('#')[0]) {
        r.outcome = 'NAVIGATES'; r.detail = after.url;
      } else if (after.url !== before.url || Math.abs(after.y - before.y) > 40) {
        r.outcome = 'SCROLLS'; r.detail = `${before.y} → ${after.y}px${it.href ? ' (' + it.href + ')' : ''}`;
      } else if (after.details !== before.details || after.expanded !== before.expanded || after.menuOpen !== before.menuOpen) {
        r.outcome = 'TOGGLES'; r.detail = after.menuOpen !== before.menuOpen ? (after.menuOpen ? 'menu opened' : 'menu closed') : 'accordion/expand';
        if (it.isHamburger && after.menuOpen) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); r.closesWith = (await snapshot(page)).menuOpen ? null : 'Esc'; }
      } else if (Math.abs(after.sx - before.sx) > 20) {
        r.outcome = 'SLIDES'; r.detail = 'carousel/strip scrolled sideways';
      } else if (mutated > 0) {
        r.outcome = 'CHANGES CONTENT'; r.detail = `${mutated} change(s) in this section (tab, slider, accordion or map)`;
      } else if (navigated) {
        r.outcome = 'NAVIGATES'; r.detail = after.url;
      } else {
        r.outcome = 'NO VISIBLE EFFECT'; r.problem = 'click did nothing visible (no popup, scroll, navigation or toggle)';
        if (it.href && it.href.startsWith('#')) r.detail = `target ${it.href} ${await page.locator(it.href.length > 1 ? `[id="${it.href.slice(1)}"]` : 'html').count() ? 'exists' : 'MISSING on page'}`;
        if (shots) await page.screenshot({ path: path.join(shotDir, slug(url, dev.name, `_noeffect_${it.id}`)) }).catch(() => {});
      }
    } catch (e) {
      r.outcome = 'ERROR'; r.problem = String(e.message || e).split('\n')[0].slice(0, 200);
    }
    rec.clicks.push(r);
  }
  if (items.length > maxClicks) rec.untested = items.length - maxClicks;
  await page.close();
  rec.failedRequests = rec.failedRequests.filter((x, i, a) => a.findIndex(y => y.url === x.url) === i).map(x => ({ ...x, sameHost: (() => { try { return new URL(x.url).host === host; } catch { return false; } })() }));
  return rec;
}
