/* ghl-fix-page-images.js — v2 (Nov 16: + the logo, for the inner-pages header)
   GHL page builder: swap the old heavy images for the WebP versions on THIS page.
   Run it on each page that uses them (one script for all pages: it only
   changes the images that are actually on the page it runs on).

   Per code block:
     1. Swaps old image files for the WebP ones (SWAPS below — filled in for you).
     2. Adds loading="lazy" decoding="async" to <img> tags that lack them —
        EXCEPT logos, and EXCEPT the first image on the page (it may be at the
        top of the screen, where lazy loading would slow it down).

   SAFE BY DEFAULT: DRY_RUN first · a backup of every block to your clipboard
   before editing · one block at a time through "Open Code Editor" → Save ·
   it never clicks the page's Save / Publish.

   HOW TO RUN: the page in the builder → F12 → Console → frame dropdown:
   "page-builder.leadconnectorhq.com" → paste → Enter.
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const DRY_RUN = true; // ← run once as true, read the table, then set false and run again

  // old file ID → new GHL Media URL (written by upload-cle-images.mjs)
  const SWAPS = {
    "69dd577f4753e162cce5eb8b": "https://files.leadconnectorhq.com/file/6afad1347c3b573a62792eb7/tremont-street-evening.webp",
    "69dd577fef1dbfe76e11d958": "https://files.leadconnectorhq.com/file/6afad135fdf6b54fd7667e4c/cleveland-neighborhood-street-evening.webp",
    "69dd5c76e34cc263fb7d0898": "https://files.leadconnectorhq.com/file/6afad137893246071fbad999/cleveland-district-evening-dining.webp",
    "69dd5cede68d42fa04afc74f": "https://files.leadconnectorhq.com/file/6afad1387c3b573a62792f47/ohio-city-aerial-cleveland-skyline.webp",
    "69dd6276e34cc263fb7e6632": "https://files.leadconnectorhq.com/file/6afad13a7c3b573a62792fd9/brook-park-residential-street.webp",
    "69dd6288caf24b80a0fad9ae": "https://files.leadconnectorhq.com/file/6afad13b7c3b573a62793013/brook-park-home-interior.webp",
    "69dd65524753e162cce95e39": "https://files.leadconnectorhq.com/file/6afad13cfdf6b54fd7667ef0/lakewood-sidewalk-cafes.webp",
    "69dd6552caf24b80a0fb6fc2": "https://files.leadconnectorhq.com/file/6afad13d893246071fbada61/lakewood-home-interior.webp",
    "69dd6552e34cc263fb7f032d": "https://files.leadconnectorhq.com/file/6afad13e77a01e462222f61f/lakewood-tree-lined-street.webp",
    "69de654bd8d5f6ae83700390": "https://files.leadconnectorhq.com/file/6afad13ffdf6b54fd7667f40/homeowner-researching-home-sale.webp",
    "69de65d13d4472564481218b": "https://files.leadconnectorhq.com/file/6afad1407c3b573a6279308c/cleveland-neighborhood-homes.webp",
    "69de6ae6acf21ea88ad8ee6b": "https://files.leadconnectorhq.com/file/6afad141fdf6b54fd7667f78/stressed-seller-for-sale-sign.webp",
    "69de6ae6d8d5f6ae8371ab37": "https://files.leadconnectorhq.com/file/6afad143fdf6b54fd7667fe1/for-sale-sign-front-steps.webp",
    "69de8f5c3d447256448c99c8": "https://files.leadconnectorhq.com/file/6afad144a30b968e3fc01adc/two-cleveland-homes-comparison.webp",
    // v2 — the 487 KB logo → the 24 KB WebP. In the inner-pages header (a global
    // section), so the first page you run this on fixes it on every inner page.
    "69d819399c84d38e9e8898e3": "https://files.leadconnectorhq.com/file/6afac4ea77a01e4622217091/cle-logo-1.webp"
  };

  const LOGO_IDS = ["69d819399c84d38e9e8898e3"];
  const LAZY = true; // set false to only swap files
  // ───────────────────────────────────────────────────────────────────────────

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
  const btnByText = (re) =>
    [...document.querySelectorAll("button, [role=button], a")].filter(visible).find((b) => re.test(b.textContent.trim()));
  const press = (el) =>
    ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((t) =>
      el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })));

  // ── the builder's own store: where each block's code really lives ──
  let store = null;
  document.querySelectorAll("*").forEach((n) => {
    const st = n.__vue_app__?.config?.globalProperties?.$pinia?.state?.value;
    if (!store && st) for (const k of Object.keys(st)) if (Array.isArray(st[k]?.elements)) { store = st[k]; break; }
  });
  if (!store) return console.warn('Builder store not found. In the Console frame dropdown pick "page-builder.leadconnectorhq.com", then run again.');
  const codeOf = (id) => {
    const el = store.elements.find((e) => e && e.id === id);
    return el ? String(el.extra?.customCode?.value?.rawCustomCode ?? "") : null;
  };

  const swaps = Object.entries(SWAPS).filter(([, url]) => /^https:\/\/\S+$/i.test(url || ""));

  // ── what to change in one block's code ──
  // `firstImg` is shared across blocks: the first non-logo <img> on the PAGE
  // keeps its loading as it is (it may be the image at the top).
  let firstImgSeen = false;
  function transform(code) {
    const notes = [];
    let out = code;
    for (const [id, url] of swaps) {
      const re = new RegExp(`https?:\\/\\/[^"'\\s()<>]*?${id}\\.(?:png|jpe?g|svg)`, "gi"); // svg: the logo
      const n = (out.match(re) || []).length;
      if (n) { out = out.replace(re, url); notes.push(`swapped ${id.slice(0, 8)}… ×${n}`); }
    }
    if (LAZY) {
      let lazied = 0, keptFirst = false;
      out = out.replace(/<img\b([^>]*)>/gi, (tag, attrs) => {
        // a logo is a logo before AND after its swap — never lazy, never "first image"
        if (/class\s*=\s*["'][^"']*logo/i.test(attrs) || [...LOGO_IDS, ...LOGO_IDS.map((id) => SWAPS[id]).filter(Boolean)].some((m) => attrs.includes(m))) return tag;
        if (!firstImgSeen) { firstImgSeen = true; keptFirst = true; return tag; }
        const add = [];
        if (!/\bloading\s*=/i.test(attrs)) add.push('loading="lazy"');
        if (!/\bdecoding\s*=/i.test(attrs)) add.push('decoding="async"');
        if (!add.length) return tag;
        lazied++;
        return `<img ${add.join(" ")}${/^\s/.test(attrs) ? "" : " "}${attrs}>`;
      });
      if (lazied) notes.push(`lazy on ${lazied} <img>`);
      if (keptFirst) notes.push("first image on the page left as is");
    }
    return { out, notes };
  }

  // ── read every code block on the page ──
  const ids = [...document.querySelectorAll('[id^="custom-code-"]')].map((n) => n.id);
  const plan = [];
  const backup = {};
  for (const id of ids) {
    const code = codeOf(id);
    if (code == null) continue;
    backup[id] = code;
    const { out, notes } = transform(code);
    plan.push({ id, changes: notes.join(" · ") || "—", willEdit: out !== code, out });
  }
  console.log(`%c${ids.length} code blocks on this page`, "font-weight:bold");
  console.table(plan.map(({ id, changes, willEdit }) => ({ block: id, willEdit, changes })));
  if (!swaps.length) console.log("No swaps filled in (lazy loading is still done).");
  const todo = plan.filter((p) => p.willEdit);
  if (!todo.length) return console.log("Nothing to change.");
  for (const p of todo) {
    const before = new Set(backup[p.id].split("\n").map((l) => l.trim()));
    const changed = p.out.split("\n").map((l) => l.trim()).filter((l) => l && !before.has(l));
    console.groupCollapsed(`${p.id} — ${p.changes}  (click to see the new lines)`);
    changed.forEach((l) => console.log(l.length > 220 ? l.slice(0, 220) + " …" : l));
    console.groupEnd();
  }
  if (DRY_RUN) return console.log(`%cDRY RUN — nothing edited. ${todo.length} block(s) would change. Set DRY_RUN = false and run again.`, "color:#b45309;font-weight:bold");

  copy(JSON.stringify(backup, null, 1));
  console.log("%cBACKUP of every code block copied to your clipboard — paste it into a text file NOW, then continue.", "color:#b91c1c;font-weight:bold");
  if (!confirm(`Backup copied to the clipboard (paste it somewhere safe first).\n\nEdit ${todo.length} code block(s) now?`)) return console.log("Stopped — nothing edited.");

  // ── one block at a time, through the editor ──
  function setEditor(code) {
    const cm5 = [...document.querySelectorAll(".CodeMirror")].filter(visible).pop();
    if (cm5 && cm5.CodeMirror) { cm5.CodeMirror.setValue(code); return "CodeMirror"; }
    const cm6 = [...document.querySelectorAll(".cm-content")].filter(visible).pop();
    const view = cm6 && (cm6.cmView?.view || cm6.cmView?.rootView?.view);
    if (view) { view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } }); return "CodeMirror6"; }
    if (window.monaco?.editor) {
      const eds = window.monaco.editor.getEditors ? window.monaco.editor.getEditors() : [];
      const ed = eds.filter((e) => visible(e.getDomNode && e.getDomNode())).pop();
      if (ed) { ed.setValue(code); return "Monaco"; }
      const m = window.monaco.editor.getModels().pop(); if (m) { m.setValue(code); return "Monaco model"; }
    }
    const ace = [...document.querySelectorAll(".ace_editor")].filter(visible).pop();
    if (ace && window.ace) { window.ace.edit(ace).setValue(code, -1); return "Ace"; }
    const ta = [...document.querySelectorAll("textarea")].filter(visible).pop();
    if (ta) {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(ta, code);
      ["input", "change"].forEach((t) => ta.dispatchEvent(new Event(t, { bubbles: true })));
      return "textarea";
    }
    return null;
  }

  const report = [];
  for (const p of todo) {
    const node = document.getElementById(p.id);
    if (!node) { report.push({ block: p.id, result: "not on the page any more — skipped" }); continue; }
    node.scrollIntoView({ block: "center" }); await wait(400);
    press(node); await wait(700);
    const open = btnByText(/^open code editor$/i);
    if (!open) { report.push({ block: p.id, result: 'no "Open Code Editor" button — STOPPED' }); break; }
    press(open); await wait(1000);
    const kind = setEditor(p.out);
    if (!kind) { report.push({ block: p.id, result: "editor not found — STOPPED (nothing written)" }); break; }
    await wait(300);
    const save = btnByText(/^(save|done|apply|update|ok)$/i);
    if (!save) { report.push({ block: p.id, editor: kind, result: "no Save button in the editor — STOPPED" }); break; }
    press(save); await wait(1000);
    const ok = codeOf(p.id) === p.out;
    report.push({ block: p.id, editor: kind, changes: p.changes, result: ok ? "OK" : "⚠ CHECK THIS BLOCK" });
    if (!ok) break; // stop at the first surprise, so at most one block needs a look
  }
  console.table(report);
  console.log("%cNow: preview the page, then click Save (and Publish) yourself.", "font-weight:bold");
  console.log("Something wrong? The backup on your clipboard has every block's original code by block id.");
})();
