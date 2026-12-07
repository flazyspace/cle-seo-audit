#!/usr/bin/env node
/* GHL LAYOUT MAP — read-only. Opens a visible Chrome, you log in to GHL and click around normally;
   each time you press Enter in this window it records the screen layout (buttons, labels, fields,
   frames, URL) + a screenshot. It never clicks, types or saves anything in GHL.
   Field VALUES are not recorded (only labels/placeholders and length), so no data or tokens are saved.

   Run (in the cle-seo-audit folder):  node ghl-map.mjs
   The GHL login is kept in the folder "ghl-profile" so the later robot doesn't need it again.
   Output: ghl-map/  →  zip that folder and send it. */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

const OUT = path.resolve('ghl-map'); fs.mkdirSync(OUT, { recursive: true });
const STEPS = [
  'Log in to GHL, open Sites → Websites → "Cle Home buyers" (the page list). Then press Enter.',
  'Click Edit on "sell house as is cleveland" and wait until the builder has fully loaded. Press Enter.',
  'Open the page Settings and the SEO panel (where Title / Description are). Press Enter.',
  'Scroll that panel down to "Custom meta tags" (and canonical / head code if you see them). Press Enter.',
  'Close the panel. Click the HEADER section of the page once (so it is selected). Press Enter.',
  'Open that header code block for editing (the code editor), as if you were going to change it. Press Enter.',
  'Close the editor WITHOUT saving. Click the FOOTER code block and open its editor. Press Enter.',
  'Close it WITHOUT saving. Point at the Save and Publish buttons (no clicks needed). Press Enter to finish.'
];

const ctx = await chromium.launchPersistentContext(path.resolve('ghl-profile'), {
  headless: false, channel: process.env.BROWSER_CHANNEL || 'chrome', viewport: null, args: ['--start-maximized']
}).catch(async () => chromium.launchPersistentContext(path.resolve('ghl-profile'), { headless: false, viewport: null }));
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('https://app.gohighlevel.com/').catch(() => {});
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

async function snapFrame(f) {
  return f.evaluate(() => {
    const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const box = el => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
    const short = s => (s || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const attrs = el => ({ id: el.id || undefined, cls: (typeof el.className === 'string' ? el.className : '').slice(0, 120) || undefined,
      testid: el.getAttribute('data-testid') || el.getAttribute('data-test') || el.getAttribute('data-qa') || undefined,
      aria: el.getAttribute('aria-label') || undefined, role: el.getAttribute('role') || undefined, title: el.getAttribute('title') || undefined });
    const buttons = [...document.querySelectorAll('button, [role="button"], a[href], [role="tab"], [role="menuitem"], [class*="btn"]')].filter(vis).slice(0, 400)
      .map(el => ({ tag: el.tagName.toLowerCase(), text: short(el.innerText), ...attrs(el), box: box(el) }));
    const fields = [...document.querySelectorAll('input, textarea, select, [contenteditable="true"], .monaco-editor, .cm-editor, .CodeMirror, .ace_editor')].filter(vis).slice(0, 200)
      .map(el => ({ tag: el.tagName.toLowerCase(), type: el.type || undefined, name: el.name || undefined, placeholder: el.placeholder || undefined,
        valueLength: (el.value || el.innerText || '').length, ...attrs(el), box: box(el),
        nearLabel: short((el.closest('label') || el.parentElement?.closest('div'))?.querySelector('label, span, p')?.innerText) }));
    const labels = [...document.querySelectorAll('label, h1, h2, h3, h4, h5, h6, legend, [class*="title"], [class*="label"], [class*="header"]')].filter(vis)
      .map(el => short(el.innerText)).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 300);
    const iframes = [...document.querySelectorAll('iframe')].map(f => ({ src: (f.src || '').slice(0, 160), id: f.id || undefined, name: f.name || undefined, box: box(f) }));
    return { url: location.href.replace(/([?&](token|key|auth|code)=)[^&]+/gi, '$1REDACTED'), title: document.title, buttons, fields, labels, iframes };
  }).catch(e => ({ error: String(e.message || e) }));
}

for (let i = 0; i < STEPS.length; i++) {
  await rl.question(`\nStep ${i + 1}/${STEPS.length}: ${STEPS[i]}\n> `);
  const frames = [];
  for (const f of page.frames()) frames.push({ frameUrl: f.url().slice(0, 160), name: f.name(), data: await snapFrame(f) });
  fs.writeFileSync(path.join(OUT, `step-${i + 1}.json`), JSON.stringify({ step: STEPS[i], at: new Date().toISOString(), frames }, null, 2));
  await page.screenshot({ path: path.join(OUT, `step-${i + 1}.png`) }).catch(() => {});
  console.log(`  saved step-${i + 1} (${frames.length} frames)`);
}
rl.close(); await ctx.close();
console.log(`\nDone. Zip the folder ${OUT} and send it. (The ghl-profile folder holds your GHL login: never send that one.)`);
