/* ghl-fix-homepage-images.js — v2 (URLs filled in, Nov 16)
   GHL page builder (homepage): fix the images inside the page's Custom Code blocks.

   It does, per code block:
     1. <img> tags (not logos): adds loading="lazy" decoding="async" if missing
        (an attribute that is already there is left as it is).
     2. Swaps old image files for the new WebP ones (SWAPS below).
     3. The hero block (the one with .chb-img): adds the phone rule and the two
        preload lines, so phones get hero-house-phone.webp and the hero starts
        downloading first (PHONE_URL below).

   SAFE BY DEFAULT:
     • DRY_RUN = true → shows what it WOULD change, edits nothing. Run it like that first.
     • Before any edit it copies a BACKUP of every code block to your clipboard —
       paste it into a text file and keep it until you have checked the page.
     • It only opens blocks that actually change, one at a time, through
       "Open Code Editor" → write → Save, like a person would, and checks each one.
     • It never clicks the page's Save / Publish. You do that after checking.

   HOW TO RUN:
     Homepage open in the builder → F12 → Console → the frame dropdown at the top
     of the Console: pick "page-builder.leadconnectorhq.com" → paste → Enter.
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const DRY_RUN = true; // ← run once as true, read the table, then set false and run again

  // The hero-house-phone.webp URL from GHL Media. Leave "" to skip the hero part.
  const PHONE_URL = "https://files.leadconnectorhq.com/file/6afac4ea77a01e46222170a0/hero-house-phone-1.webp";

  // old file ID  →  new GHL Media URL. Leave a URL as "" to skip that swap.
  const SWAPS = {
    "69de5edd3d447256447f219d": "https://files.leadconnectorhq.com/file/6afac4ea77a01e462221709c/cleveland-housing-market-street.webp", // market photo 3.35 MB → cleveland-housing-market-street.webp
    "6a05da407c1db48cb054c05f": "https://files.leadconnectorhq.com/file/6afac4eaa30b968e3fbea32a/cle-home-buyers-team.webp", // team photo 1 MB      → cle-home-buyers-team.webp
    "69de8f5c3d447256448c99d2": "https://files.leadconnectorhq.com/file/6afac4ea893246071fb95847/cleveland-aerial-neighborhoods.webp", // aerial 0.5 MB        → cleveland-aerial-neighborhoods.webp
    "69d819399c84d38e9e8898e3": "https://files.leadconnectorhq.com/file/6afac4ea77a01e4622217091/cle-logo-1.webp", // LOGO 487 KB .svg     → cle-logo.webp (24 KB). Logos are swapped
                                    //   but never made lazy — they are at the top of the page.
  };

  // Images that are never made lazy (the logo is at the top of every page).
  const LOGO_IDS = ["69d819399c84d38e9e8898e3"];

  // v2 — images that MUST be lazy even if their tag says loading="eager" (and
  // lose fetchpriority="high"): far below the hero, they only compete with it.
  // Matched by old ID or new file name.
  const FORCE_LAZY = ["69de5edd3d447256447f219d", "cleveland-housing-market-street.webp"];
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

  const phoneOk = /^https:\/\/\S+\.webp$/i.test(PHONE_URL);
  const swaps = Object.entries(SWAPS).filter(([, url]) => /^https:\/\/\S+$/i.test(url || ""));

  // ── what to change in one block's code ──
  function transform(code) {
    const notes = [];
    let out = code;

    // 1) swaps (any host / folder before the ID, png/jpg/jpeg/svg after it)
    for (const [id, url] of swaps) {
      const re = new RegExp(`https?:\\/\\/[^"'\\s()<>]*?${id}\\.(?:png|jpe?g|svg)`, "gi");
      const n = (out.match(re) || []).length;
      if (n) { out = out.replace(re, url); notes.push(`swapped ${id.slice(0, 8)}… ×${n}`); }
    }

    // 2) lazy + async on every non-logo <img> (an attribute already there is kept)
    let lazied = 0;
    // a logo is a logo before AND after its swap (v2: the new URL counts too)
    const logoMarks = [...LOGO_IDS, ...LOGO_IDS.map((id) => SWAPS[id]).filter(Boolean)];
    let forced = 0;
    out = out.replace(/<img\b([^>]*)>/gi, (tag, attrs) => {
      const isLogo = /class\s*=\s*["'][^"']*logo/i.test(attrs) || logoMarks.some((m) => attrs.includes(m));
      if (isLogo) return tag;
      if (FORCE_LAZY.some((m) => attrs.includes(m))) {
        const before = attrs;
        attrs = attrs
          .replace(/\bloading\s*=\s*(["'])(?!lazy\1)[^"']*\1/i, 'loading="lazy"')
          .replace(/\s*\bfetchpriority\s*=\s*(["'])high\1/i, "");
        if (attrs !== before) forced++;
        tag = `<img${attrs}>`;
      }
      const add = [];
      if (!/\bloading\s*=/i.test(attrs)) add.push('loading="lazy"');
      if (!/\bdecoding\s*=/i.test(attrs)) add.push('decoding="async"');
      if (!add.length) return tag;
      lazied++;
      return `<img ${add.join(" ")}${/^\s/.test(attrs) ? "" : " "}${attrs}>`;
    });
    if (lazied) notes.push(`lazy on ${lazied} <img>`);
    if (forced) notes.push(`eager → lazy on ${forced} <img>`);

    // 3) the hero block: phone rule + preloads (only once — skipped if already there)
    if (phoneOk && /\.chb-img\b/.test(out) && !out.includes(PHONE_URL)) {
      const desk = (out.match(/\.chb-img[^{}]*\{[^}]*background-image\s*:\s*url\(\s*['"]?([^'")\s]+)/i) || [])[1];
      if (!desk) notes.push("⚠ hero: .chb-img found but not its background URL — hero part skipped");
      else {
        const rule = `\n@media (max-width: 800px) {\n  .chb-img { background-image: url('${PHONE_URL}') !important; }\n}\n`;
        const last = out.lastIndexOf("</style>");
        if (last === -1) notes.push("⚠ hero: no </style> in this block — hero part skipped");
        else {
          out = out.slice(0, last) + rule + out.slice(last);
          const pre =
            `<link rel="preload" as="image" href="${PHONE_URL}" media="(max-width: 800px)" fetchpriority="high">\n` +
            `<link rel="preload" as="image" href="${desk}" media="(min-width: 801px)" fetchpriority="high">\n`;
          out = pre + out;
          notes.push(`hero: phone rule + 2 preloads (desktop = ${desk.split("/").pop()})`);
        }
      }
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
  if (!phoneOk) console.log("Hero part skipped: PHONE_URL is not filled in.");
  if (!swaps.length) console.log("No swaps: none of the SWAPS URLs are filled in (lazy loading is still done).");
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
