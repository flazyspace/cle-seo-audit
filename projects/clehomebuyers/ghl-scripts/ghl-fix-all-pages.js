/* ghl-fix-all-pages.js — v6 (Nov 16: 8–10 s pause after every Save and every Publish; pages that use a
   shared header changed in this run are republished too; page switching v5; recorded buttons)
   GHL website builder: goes through EVERY page of the website that is open, and on
   each page swaps the old heavy images for the WebP ones (+ the logo), adds lazy
   loading, then SAVES and PUBLISHES that page, and moves on to the next one.

   One run = one website (the builder's page list only shows the open website's
   pages). So run it once in "Cleveland City Pages", once in "Marketing Hub", etc.
   Pages with nothing to change are skipped — they are not saved or published.

   SAFE:
     • DRY_RUN = true (default): visits every page and SHOWS what it would change.
       Edits nothing, saves nothing, publishes nothing.
     • Real run: before editing a page, that page's original code is kept in this
       browser (localStorage) AND all of it is copied to your clipboard at the end.
     • Stops at the FIRST problem (a block that didn't take, a page it couldn't
       open, a Save/Publish it couldn't find) — so at most one page needs a look.
     • A gold bar shows progress and has a Stop button.
     • Resumes: pages already finished in an earlier run are skipped.

   HOW TO RUN: open any page of the website in the builder → F12 → Console →
   frame dropdown: "page-builder.leadconnectorhq.com" → paste → Enter.
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const DRY_RUN = true; // ← run once as true, read the report, then set false and run again
  const PUBLISH = true; // false = save only
  // Pause after EVERY Save and EVERY Publish (random between the two, in ms),
  // on top of waiting for GHL to finish — so nothing is rushed.
  const PAUSE_AFTER_SAVE = [8000, 10000];
  const PAUSE_AFTER_PUBLISH = [8000, 10000];
  // A shared (global) header is edited once, on the first page that uses it. With
  // this on, every LATER page that uses a block changed in this run is also saved
  // + published (no edit), so its live version gets the new logo too.
  const REPUBLISH_SHARED = true;

  // Only these pages (their names in the page list); [] = every page of this website.
  const ONLY_PAGES = [];

  // RECORDED in your builder (Nov 16) — the Save button is an icon with no text,
  // so it is found by its id. Publish shows "Page published successfully".
  const BUTTONS = {
    save: { id: "pg-website-builder__btn--save", tag: "button", text: "", inTopBar: true },
    publish: { id: "pg-website-builder__btn--publish", tag: "button", text: "Publish", inTopBar: true },
  };
  const PUBLISHED_TOAST = /page published successfully/i;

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
    // the logo (also on the homepage list): 487 KB .svg → 24 KB WebP; never lazy
    "69d819399c84d38e9e8898e3": "https://files.leadconnectorhq.com/file/6afac4ea77a01e4622217091/cle-logo-1.webp",
    // the three homepage photos, in case other pages use them too
    "69de5edd3d447256447f219d": "https://files.leadconnectorhq.com/file/6afac4ea77a01e462221709c/cleveland-housing-market-street.webp",
    "6a05da407c1db48cb054c05f": "https://files.leadconnectorhq.com/file/6afac4eaa30b968e3fbea32a/cle-home-buyers-team.webp",
    "69de8f5c3d447256448c99d2": "https://files.leadconnectorhq.com/file/6afac4ea893246071fb95847/cleveland-aerial-neighborhoods.webp",
  };
  const LOGO_IDS = ["69d819399c84d38e9e8898e3"];
  const LAZY = true;
  // ───────────────────────────────────────────────────────────────────────────

  const KEY = "chbFixAllPages-v1";
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).display !== "none");
  const press = (el) => ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((t) => el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })));
  const txt = (el) => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  const clickables = () => [...document.querySelectorAll('button, [role=button], a, [role=option], [role=menuitem], li, input[type=button], input[type=submit]')].filter((el) => visible(el) && !el.closest("#chbAllBar"));
  const until = async (fn, ms = 15000, step = 300) => { const t = Date.now(); while (Date.now() - t < ms) { const v = fn(); if (v) return v; await wait(step); } return null; };
  const setNative = (el, v) => { const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value").set.call(el, v); ["input", "change", "keyup"].forEach((t) => el.dispatchEvent(new Event(t, { bubbles: true }))); };
  const norm = (t) => (t || "").toLowerCase().replace(/…|\.\.\./g, "").replace(/[\s_]+/g, "-").trim();

  // ── gold bar with Stop ──
  document.getElementById("chbAllBar")?.remove();
  const bar = document.createElement("div");
  bar.id = "chbAllBar";
  bar.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#14110b;color:#fff;border:2px solid #C8A44A;border-radius:12px;padding:10px 14px;font:13px/1.45 Arial,sans-serif;max-width:640px;box-shadow:0 10px 30px rgba(0,0,0,.4);display:flex;gap:12px;align-items:center";
  bar.innerHTML = '<div id="chbAllMsg" style="flex:1"></div><button id="chbAllStop" style="padding:6px 12px;border-radius:8px;border:0;background:#5a1d1d;color:#fff;font-weight:700;cursor:pointer">Stop</button>';
  document.body.appendChild(bar);
  let stopAsked = false;
  // the Stop/Close button is found by POSITION at the window (like the recorder v2),
  // so it still works while a GHL confirm box covers the page or swallows clicks
  let onStop = () => { stopAsked = true; say("Stopping after this step…"); };
  const stopBtn = bar.querySelector("#chbAllStop");
  const onPointer = (e) => {
    const r = stopBtn.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.type === "click") onStop();
  };
  const PT = ["pointerdown", "mousedown", "pointerup", "mouseup", "click"];
  window.__chbAllOff?.();
  PT.forEach((t) => window.addEventListener(t, onPointer, true));
  window.__chbAllOff = () => PT.forEach((t) => window.removeEventListener(t, onPointer, true));
  const say = (html) => { bar.querySelector("#chbAllMsg").innerHTML = html; };

  // ── the builder's store (proven: hub insert, header swap, homepage images) ──
  const getStore = () => { let s = null; document.querySelectorAll("*").forEach((n) => { const st = n.__vue_app__?.config?.globalProperties?.$pinia?.state?.value; if (!s && st) for (const k of Object.keys(st)) if (Array.isArray(st[k]?.elements)) { s = st[k]; break; } }); return s; };
  if (!getStore()) { bar.remove(); return console.warn('Builder store not found. In the Console frame dropdown pick "page-builder.leadconnectorhq.com", then run again.'); }
  const codeEls = () => (getStore()?.elements || []).filter((e) => e && typeof e.id === "string" && e.id.startsWith("custom-code-"));
  const codeOf = (e) => String(e?.extra?.customCode?.value?.rawCustomCode ?? "");

  // ── which page is open / switching pages (proven in the header-swap robot) ──
  const pageNameEl = () => [...document.querySelectorAll("#hl-builder-secondary-action-bar-v2 .page-name-container, .page-name-container")].find(visible);
  const currentPage = () => { const pn = pageNameEl(); return pn ? norm(txt(pn)) : null; };
  const pageItems = () => [...document.querySelectorAll('button[id^="hl-page-item-"]')].filter(visible);
  const searchBox = () => [...document.querySelectorAll("#pages-search-input input, .pages-popover input")].find(visible);
  const listOpen = () => pageItems().length > 0 || !!searchBox();
  const dbg = (...a) => console.log("%c[switch]", "color:#9A7220;font-weight:bold", ...a);
  const bare = (t) => (t || "").replace(/(…|\.\.\.)\s*$/, "").trim(); // "…Value in Cleve..." → "…Value in Cleve"
  // 🔴 v5 — ONE click, then check. v4 clicked twice (press + .click()), which opens
  // and immediately closes a list that opens on click; and it clicked even when
  // the list was already open (that CLOSES it).
  async function openList() {
    if (listOpen()) return true;
    const pn = pageNameEl(); if (!pn) { dbg("no page name in the top bar"); return false; }
    const target = pn.closest(".cursor-pointer") || pn;
    for (const how of ["press", "click", "press-name"]) {
      if (how === "press") press(target); else if (how === "click") target.click(); else press(pn);
      if (await until(listOpen, 2500, 150)) { dbg(`page list opened (${how})`); return true; }
    }
    dbg("the page list didn't open");
    return false;
  }
  async function closeList() {
    if (!listOpen()) return;
    const sb = searchBox();
    [sb, document.activeElement, document.body].filter(Boolean).forEach((el) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true })));
    if (await until(() => !listOpen(), 1200, 150)) return;
    const pn = pageNameEl(); if (pn) press(pn.closest(".cursor-pointer") || pn); // toggle it shut
    await until(() => !listOpen(), 1500, 150);
  }
  async function listPages() {
    if (!(await openList())) return null;
    await wait(600);
    const names = [...new Set(pageItems().map((b) => txt(b)).filter(Boolean))];
    await closeList();
    return names;
  }
  // 🔴 v5 — SAME PAGE only if the names match EXACTLY. A shorter match is allowed
  // only when GHL cut a name off ("…in Cleve...") and the visible part is long:
  // "sell home fast brook park" must never pass for "sell home fast brooklyn".
  const cut = (t) => /(…|\.\.\.)\s*$/.test(t || "");
  const samePage = (shown, full) => {
    const a = norm(bare(shown)), b = norm(bare(full));
    if (!a || !b) return false;
    if (a === b) return true;
    if (!cut(shown) && !cut(full)) return false;
    const [short, long] = a.length <= b.length ? [a, b] : [b, a];
    return short.length >= 20 && long.startsWith(short);
  };
  const currentPageRaw = () => { const pn = pageNameEl(); return pn ? txt(pn) : ""; };
  async function switchTo(name) {
    const isOpen = () => samePage(currentPageRaw(), name);
    if (isOpen()) return "already open";
    if (!(await openList())) return null;
    const match = () => pageItems().find((b) => samePage(txt(b), name));
    const sb = searchBox();
    if (sb) { sb.focus(); setNative(sb, bare(name)); await wait(900); }
    let opt = await until(match, 4000);
    if (!opt && sb) { dbg(`search for "${bare(name)}" found nothing — scanning the whole list`); setNative(sb, ""); await wait(900); opt = await until(match, 4000); }
    if (!opt) { dbg(`"${name}" not in the list; visible:`, pageItems().map((b) => txt(b))); await closeList(); return null; }
    dbg(`opening "${txt(opt)}"`);
    press(opt);
    // an "unsaved changes" box only appears if something is unsaved — that should never happen here
    const leave = await until(() => clickables().find((b) => /^(save( and| &)? (continue|leave)|discard|leave|yes)$/i.test(txt(b))), 1500);
    if (leave) return "unsaved-box";
    if (await until(isOpen, 25000, 500)) { await wait(2500); return "switched"; }
    dbg(`clicked "${txt(opt)}" but the top bar still shows "${currentPage()}"`);
    return null;
  }

  // ── the code editor (proven: CodeMirror in your builder) ──
  function setEditor(code) {
    const cm5 = [...document.querySelectorAll(".CodeMirror")].filter(visible).pop();
    if (cm5 && cm5.CodeMirror) { cm5.CodeMirror.setValue(code); return "CodeMirror"; }
    const cm6 = [...document.querySelectorAll(".cm-content")].filter(visible).pop();
    const view = cm6 && (cm6.cmView?.view || cm6.cmView?.rootView?.view);
    if (view) { view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } }); return "CodeMirror6"; }
    const ta = [...document.querySelectorAll("textarea")].filter(visible).pop();
    if (ta) { setNative(ta, code); return "textarea"; }
    return null;
  }
  async function writeBlock(id, newCode) {
    const node = document.getElementById(id); if (!node) return "block not on screen";
    node.scrollIntoView({ block: "center" }); await wait(400); press(node); await wait(700);
    const open = clickables().find((b) => /^open code editor$/i.test(txt(b)));
    if (!open) return 'no "Open Code Editor" button';
    press(open); await wait(1000);
    const kind = setEditor(newCode); if (!kind) return "editor not found (nothing written)";
    await wait(300);
    const save = clickables().filter((b) => /^(save|done|apply|update|ok)$/i.test(txt(b)) && b.getBoundingClientRect().top > 80).pop();
    if (!save) return "no Save button in the code editor";
    press(save); await wait(1000);
    const now = codeEls().find((e) => e.id === id);
    return codeOf(now) === newCode ? "OK" : "didn't take — check this block";
  }

  // ── Save / Publish: the recorded buttons, else by text in the top bar ──
  const topBar = () => clickables().filter((b) => { const r = b.getBoundingClientRect(); return r.top < 80 && r.height < 60; });
  const findRecorded = (d) => {
    if (!d) return null;
    if (d.id) { const byId = document.getElementById(d.id); if (byId && visible(byId)) return byId; }
    let best = null, bestScore = 0;
    for (const el of clickables()) {
      let s = 0;
      if (d.id && el.id === d.id) s += 6;
      if (d.dataTestid && (el.getAttribute("data-testid") || el.getAttribute("data-test")) === d.dataTestid) s += 6;
      if (d.text && txt(el) === d.text) s += 3;
      if (d.aria && el.getAttribute("aria-label") === d.aria) s += 3;
      if (el.tagName.toLowerCase() === d.tag) s += 1;
      const cls = typeof el.className === "string" ? el.className.split(/\s+/) : [];
      s += Math.min(3, (d.classes || []).filter((c) => cls.includes(c)).length);
      if (d.inTopBar && el.getBoundingClientRect().top < 80) s += 1;
      if (s > bestScore) { best = el; bestScore = s; }
    }
    return bestScore >= 4 ? best : null;
  };
  async function clickStep(recorded, textRe, where) {
    const el = (await until(() => findRecorded(recorded), recorded ? 6000 : 1)) ||
      (textRe && (await until(() => (where === "top" ? topBar() : clickables()).filter((b) => textRe.test(txt(b))).sort((a, b) => b.getBoundingClientRect().left - a.getBoundingClientRect().left)[0], 6000)));
    if (!el) return null;
    press(el); return el;
  }
  // 🔴 v3 — GHL shows no confirm box: Save / Publish just take a few seconds.
  // Wait until the button is itself again (not disabled / busy / spinning /
  // "Saving…") AND no full-screen loading layer is up — at least 2 s, at most 45 s.
  const busy = (el) => {
    if (!el || !el.isConnected) return false;
    if (el.disabled || el.getAttribute("aria-busy") === "true" || el.getAttribute("aria-disabled") === "true") return true;
    if (/ing(…|\.\.\.)?$/i.test(txt(el))) return true; // "Saving…", "Publishing"
    if (el.querySelector('[class*="spin"], [class*="loading"], [class*="loader"], svg[class*="animate"]')) return true;
    return false;
  };
  const loadingLayer = () => [...document.querySelectorAll('[class*="loading"], [class*="loader"], [class*="overlay"], [class*="spinner"]')]
    .some((n) => { if (!visible(n) || n.closest("#chbAllBar")) return false; const r = n.getBoundingClientRect(); return r.width > innerWidth * 0.6 && r.height > innerHeight * 0.6; });
  async function settle(el, label) {
    await wait(2000);
    const ok = await until(() => !busy(el) && !loadingLayer(), 45000, 400);
    if (!ok) return `${label} still busy after 45 s`;
    await wait(800);
    return null;
  }
  const publishedToasts = () => [...document.querySelectorAll("body *")]
    .filter((n) => n.childElementCount === 0 && PUBLISHED_TOAST.test(n.textContent || "") && !n.closest("#chbAllBar")).length;
  let pauseLabel = "";
  async function pause([min, max], what) {
    const ms = min + Math.round(Math.random() * Math.max(0, max - min));
    const end = Date.now() + ms;
    while (Date.now() < end) {
      say(`${pauseLabel} — ${what}, waiting ${Math.ceil((end - Date.now()) / 1000)} s…`);
      await wait(Math.min(500, end - Date.now()));
    }
  }
  async function saveAndPublish() {
    const save = await clickStep(BUTTONS?.save, /^save$/i, "top");
    if (!save) return "Save button not found";
    const s1 = await settle(save, "Save"); if (s1) return s1;
    await pause(PAUSE_AFTER_SAVE, "saved");
    if (!PUBLISH) return "saved";
    const toastsBefore = publishedToasts();
    const pub = await clickStep(BUTTONS?.publish, /^publish$/i, "top");
    if (!pub) return "saved · Publish button not found";
    // proof it published: a NEW "Page published successfully" (they pile up, so count them)
    const confirmed = await until(() => publishedToasts() > toastsBefore, 45000, 400);
    if (!confirmed) return "saved · published? — no \"Page published successfully\" within 45 s";
    const s2 = await settle(pub, "Publish"); if (s2) return "saved · " + s2;
    await pause(PAUSE_AFTER_PUBLISH, "published");
    return "saved + published";
  }

  // ── what changes in one page's code ──
  const swaps = Object.entries(SWAPS).filter(([, u]) => /^https:\/\/\S+$/i.test(u || ""));
  const logoMarks = [...LOGO_IDS, ...LOGO_IDS.map((id) => SWAPS[id]).filter(Boolean)];
  function planPage() {
    let firstImgSeen = false; // per PAGE: the first non-logo image keeps its loading as is
    const plan = [];
    for (const e of codeEls()) {
      const code = codeOf(e); let out = code; const notes = [];
      for (const [id, url] of swaps) {
        const re = new RegExp(`https?:\\/\\/[^"'\\s()<>]*?${id}\\.(?:png|jpe?g|svg)`, "gi");
        const n = (out.match(re) || []).length;
        if (n) { out = out.replace(re, url); notes.push(`${id.slice(0, 8)}…×${n}`); }
      }
      if (LAZY) {
        let lazied = 0;
        out = out.replace(/<img\b([^>]*)>/gi, (tag, attrs) => {
          if (/class\s*=\s*["'][^"']*logo/i.test(attrs) || logoMarks.some((m) => attrs.includes(m))) return tag;
          if (!firstImgSeen) { firstImgSeen = true; return tag; }
          const add = [];
          if (!/\bloading\s*=/i.test(attrs)) add.push('loading="lazy"');
          if (!/\bdecoding\s*=/i.test(attrs)) add.push('decoding="async"');
          if (!add.length) return tag;
          lazied++;
          return `<img ${add.join(" ")}${/^\s/.test(attrs) ? "" : " "}${attrs}>`;
        });
        if (lazied) notes.push(`lazy×${lazied}`);
      }
      if (out !== code) plan.push({ id: e.id, before: code, out, notes: notes.join(" ") });
    }
    return plan;
  }

  // ═══════════════════════════════ RUN ═══════════════════════════════
  const progress = JSON.parse(localStorage.getItem(KEY) || "{}"); // { pageName: "done" }
  const report = [];
  const backupAll = {};
  const done = (page, result, extra = {}) => { report.push({ page, result, ...extra }); console.log(`[${page}] ${result}`); };

  say("Reading this website's page list…");
  const all = await listPages();
  if (!all || !all.length) { say("Couldn't open the page list (the page name in the top bar). Stopped — nothing changed."); return; }
  const pages = ONLY_PAGES.length ? all.filter((n) => ONLY_PAGES.some((w) => norm(w) === norm(n))) : all;
  console.log(`${pages.length} page(s):`, pages);
  if (!DRY_RUN && !confirm(`REAL RUN on ${pages.length} page(s) of this website:\n\n${pages.join("\n")}\n\nPages with nothing to change are skipped. Each changed page is saved${PUBLISH ? " and PUBLISHED" : ""}.\n\nGo?`)) { bar.remove(); return console.log("Cancelled — nothing changed."); }

  let stoppedAt = null;
  const changedThisRun = new Set(); // block ids written (real run) — shared headers
  const seenBlockIds = new Set(); // dry run: blocks already counted on an earlier page (global sections)
  for (const [i, page] of pages.entries()) {
    if (stopAsked) { stoppedAt = "you pressed Stop"; break; }
    if (!DRY_RUN && progress[page] === "done") { done(page, "done in an earlier run — skipped"); continue; }
    say(`${DRY_RUN ? "DRY RUN · " : ""}Page ${i + 1}/${pages.length}: <b>${page}</b> — opening…`);
    const sw = await switchTo(page);
    if (sw === "unsaved-box") { stoppedAt = `"${page}": the builder asked about UNSAVED changes on the page before — stopped so nothing is lost or saved by mistake`; break; }
    if (!sw) { stoppedAt = `couldn't open "${page}"`; break; }
    await wait(800);
    const plan = planPage();
    if (!plan.length) {
      const shared = codeEls().map((e) => e.id).filter((id) => changedThisRun.has(id));
      if (!DRY_RUN && REPUBLISH_SHARED && shared.length) {
        pauseLabel = `Page ${i + 1}/${pages.length}: <b>${page}</b>`;
        say(`${pauseLabel} — uses the changed shared header — saving${PUBLISH ? " + publishing" : ""} (no edit)…`);
        const sp = await saveAndPublish();
        done(page, `republished — uses shared ${shared.join(", ")} (no edit): ${sp}`);
        if (!/^saved( \+ published)?$/.test(sp)) { stoppedAt = `"${page}" — ${sp}`; break; }
      } else done(page, "nothing to change");
      if (!DRY_RUN) { progress[page] = "done"; localStorage.setItem(KEY, JSON.stringify(progress)); }
      continue;
    }
    const summary = plan.map((p) => `${p.id}: ${p.notes}`).join(" | ");
    if (DRY_RUN) {
      // a GLOBAL section (the header) shows up on every page in a dry run, because
      // nothing is saved; in the real run it is fixed on the first page only.
      const shared = plan.filter((p) => seenBlockIds.has(p.id)).map((p) => p.id);
      plan.forEach((p) => seenBlockIds.add(p.id));
      done(page, `would change ${plan.length} block(s)` + (shared.length === plan.length ? ` — only shared blocks (edited on an earlier page; ${REPUBLISH_SHARED ? "this page is then republished, no edit" : "not republished"})` : ""), { changes: summary });
      for (const p of plan) {
        const before = new Set(p.before.split("\n").map((l) => l.trim()));
        console.groupCollapsed(`  ${page} · ${p.id} — ${p.notes}  (new lines)`);
        p.out.split("\n").map((l) => l.trim()).filter((l) => l && !before.has(l)).forEach((l) => console.log(l.length > 200 ? l.slice(0, 200) + " …" : l));
        console.groupEnd();
      }
      continue;
    }
    // REAL: back up this page first, then edit block by block
    backupAll[page] = Object.fromEntries(plan.map((p) => [p.id, p.before]));
    try { localStorage.setItem(`${KEY}:backup:${page}`, JSON.stringify(backupAll[page])); } catch {}
    let bad = null;
    for (const p of plan) {
      say(`Page ${i + 1}/${pages.length}: <b>${page}</b> — writing ${p.id}…`);
      const r = await writeBlock(p.id, p.out);
      if (r !== "OK") { bad = `${p.id}: ${r}`; break; }
      changedThisRun.add(p.id);
    }
    if (bad) { done(page, "STOPPED — not saved", { problem: bad }); stoppedAt = `"${page}" — ${bad}. The page was NOT saved: reload the builder to drop the half-done edit`; break; }
    pauseLabel = `Page ${i + 1}/${pages.length}: <b>${page}</b>`;
    say(`${pauseLabel} — saving${PUBLISH ? " + publishing" : ""}…`);
    const sp = await saveAndPublish();
    done(page, sp, { changes: summary });
    if (!/^saved( \+ published)?$/.test(sp)) { stoppedAt = `"${page}" — ${sp}`; break; }
    progress[page] = "done"; localStorage.setItem(KEY, JSON.stringify(progress));
  }

  console.table(report);
  if (!DRY_RUN && Object.keys(backupAll).length) {
    // copy() only exists while a pasted script first runs — not after it has waited,
    // so the backup is kept in this browser and handed to you as one command.
    window.chbBackup = backupAll;
    try { localStorage.setItem(`${KEY}:backup:all`, JSON.stringify(backupAll)); } catch {}
    console.log("%cBACKUP kept in this browser. To copy it, type this in the Console and press Enter:%c  copy(chbBackup)", "font-weight:bold;color:#b91c1c", "font-weight:bold;font-family:monospace");
  }
  const changed = report.filter((r) => /would change|saved/.test(r.result) && !/only shared blocks|republished/.test(r.result)).length;
  const republished = report.filter((r) => /^republished/.test(r.result) || /only shared blocks.*then republished/.test(r.result)).length;
  say(stoppedAt
    ? `<b>Stopped:</b> ${stoppedAt}.<br>${report.length} page(s) handled before that — see the Console table.`
    : `<b>${DRY_RUN ? "DRY RUN finished" : "Finished"}.</b> ${changed} page(s) ${DRY_RUN ? "would change" : "changed"} · ${republished} ${DRY_RUN ? "would be" : ""} republished for the shared header · ${report.length - changed - republished} with nothing to change. ${DRY_RUN ? "Set DRY_RUN = false to do it." : ""}`);
  stopBtn.textContent = "Close";
  onStop = () => { window.__chbAllOff?.(); bar.remove(); };
})();
