/* ghl-fix-seo-settings.js — v1 (Nov 16, 2026)
   Fixes the Marketing Hub SEO problems the checker (cle-seo-check.js v3) found:

     1. "Cleveland Housing Market Trends" — SEO settings: canonical + og:url say
        "…/cleveland-housing-MARKETING-trends-2026" (typo)  →  "…-market-trends-2026"
        + its code block: "/market-hub" (WebPage schema, canonical, og:url) → the real
        address, and the email link "mailto: theclehomebuyers…" (space) → fixed.
     2. "How Long Do Homes Take to Sell…" — SEO settings: canonical is MISSING → added.
     3. "Which Cleveland Neighborhoods Are Growing…" — SEO settings:
        article:modified_time "-05-08T00:00:00+00:00" → "2026-05-08T00:00:00+00:00".

   The SEO settings live in the builder's memory (its store). This script finds the
   exact values there, changes only those, then SAVES + PUBLISHES the page (same
   recorded buttons and 8–10 s pauses as ghl-fix-all-pages.js v6).

   SAFE:
     • DRY_RUN = true (default): opens each page and SHOWS where it found every value
       and what it would change. Changes nothing. Send me that Console output first.
     • Real run: every old value + the old code block is backed up in this browser
       (localStorage "chbFixSeo-v1:backup", and window.chbSeoBackup) before a change.
     • Adds the missing canonical ONLY into empty canonical fields that belong to that
       page (next to its own SEO title) — never another page's. If none, it stops.
     • Stops at the first problem. Gold bar with Stop.

   BEFORE: close the SEO side panel in the builder (so it doesn't hold old values).
   HOW TO RUN: Marketing Hub website open in the builder (any page) → F12 → Console →
   frame dropdown "page-builder.leadconnectorhq.com" → paste → Enter.
   AFTER the real run: run cle-seo-check.js on the live site to confirm.
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const DRY_RUN = true; // ← run as true first, send me the output, then set false
  const PUBLISH = true;
  const PAUSE_AFTER_SAVE = [8000, 10000];
  const PAUSE_AFTER_PUBLISH = [8000, 10000];
  const BUTTONS = {
    save: { id: "pg-website-builder__btn--save", tag: "button", text: "", inTopBar: true },
    publish: { id: "pg-website-builder__btn--publish", tag: "button", text: "Publish", inTopBar: true },
  };
  const PUBLISHED_TOAST = /page published successfully/i;
  const SITE = "https://clehomebuyers.com";

  const TASKS = [
    {
      page: "Cleveland Housing Market Trends",
      title: "Cleveland Housing Market Trends 2026 | CLE Home Buyers", // the page's SEO title (finds its settings)
      settings: [{ contains: "cleveland-housing-marketing-trends-2026", from: "cleveland-housing-marketing-trends-2026", to: "cleveland-housing-market-trends-2026" }],
      code: {
        block: "custom-code-aP991vNG3L",
        edits: [
          { find: /https:\/\/clehomebuyers\.com\/market-hub(?=["'<\s])/g, to: SITE + "/cleveland-housing-market-trends-2026", what: "/market-hub → real address (schema, canonical, og:url)" },
          { find: '<a href="mailto: theclehomebuyers@gmail.com"> theclehomebuyers@gmail.com</a>', to: '<a href="mailto:theclehomebuyers@gmail.com">theclehomebuyers@gmail.com</a>', what: "email link without the space" },
        ],
      },
    },
    {
      page: "How Long Do Homes Take to Sell in Clevel...",
      title: "How Long Do Homes Take to Sell in Cleveland? (2026 Guide)",
      addCanonical: SITE + "/how-long-do-homes-take-to-sell-in-cleveland",
    },
    {
      page: "Which Cleveland Neighborhoods Are Growin...",
      title: "Cleveland Neighborhoods Growing Fastest in 2026 | CLE Home Buyers",
      settings: [{ equals: "-05-08T00:00:00+00:00", to: "2026-05-08T00:00:00+00:00" }],
    },
  ];
  // ───────────────────────────────────────────────────────────────────────────

  const KEY = "chbFixSeo-v1";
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


  // ═════════ the builder's memory: every Vue store on the page (pinia + vuex) ═════════
  const roots = () => {
    const out = [];
    document.querySelectorAll("*").forEach((n) => {
      const gp = n.__vue_app__?.config?.globalProperties; if (!gp) return;
      const p = gp.$pinia?.state?.value; if (p && !out.some((r) => r.obj === p)) out.push({ name: "pinia", obj: p });
      const v = gp.$store?.state; if (v && !out.some((r) => r.obj === v)) out.push({ name: "vuex", obj: v });
    });
    return out;
  };
  const SKIP_KEY = /^(elements|__v_.*|dep|_rawValue)$/;
  // copies the builder keeps to compare against / undo — never changed
  const SNAPSHOT = /original|initial|backup|snapshot|previous|history|undo|redo|cache/i;
  function walk(visit) {
    const seen = new WeakSet(); let count = 0;
    const go = (obj, path, depth) => {
      if (!obj || typeof obj !== "object" || seen.has(obj) || depth > 14 || ++count > 400000) return;
      if (obj instanceof Node || obj === window) return;
      seen.add(obj);
      let keys; try { keys = Object.keys(obj); } catch { return; }
      for (const k of keys) {
        if (SKIP_KEY.test(k)) continue;
        let v; try { v = obj[k]; } catch { continue; }
        const p = path.concat(k);
        visit(obj, k, v, p);
        if (v && typeof v === "object") go(v, p, depth + 1);
      }
    };
    for (const r of roots()) go(r.obj, [r.name], 0);
  }
  const hitsWhere = (test) => { const h = []; walk((o, k, v, p) => { if (test(k, v, p)) h.push({ o, k, v, p, path: p.join(".") }); }); return h; };
  const isSnap = (h) => SNAPSHOT.test(h.path);
  const common = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
  // a value "belongs to this page" if it sits next to the page's own SEO title
  // …same object as the title (or a sibling object of it), and NEVER a different item of a list
  // (pages.1.* vs pages.2.* are two different pages)
  const nearTitle = (h, titleHits) => titleHits.some((t) => {
    const c = common(h.p, t.p);
    if (c < Math.max(1, t.p.length - 2)) return false;
    const a = h.p[c], b = t.p[c];
    return !(/^\d+$/.test(a ?? "") && /^\d+$/.test(b ?? ""));
  });
  const clone = (x) => JSON.parse(JSON.stringify(x ?? null));
  const show = (v) => typeof v === "string" ? JSON.stringify(v.length > 110 ? v.slice(0, 110) + "…" : v) : JSON.stringify(v)?.slice(0, 110);

  // ═══════════════════════════════ RUN ═══════════════════════════════
  const progress = JSON.parse(localStorage.getItem(KEY) || "{}");
  const backup = JSON.parse(localStorage.getItem(KEY + ":backup") || "{}");
  const report = [];
  let canonTemplate = null; // learned on a page that HAS a canonical: { key, shape }
  let stoppedAt = null;
  const line = (page, what, where, before, after, result) => { report.push({ page, what, where, before, after, result }); console.log(`[${page}] ${what} — ${result}${where ? "  @ " + where : ""}`); };

  if (!roots().length) { bar.remove(); return console.warn('Builder store not found. In the Console frame dropdown pick "page-builder.leadconnectorhq.com", then run again.'); }
  if (!DRY_RUN && !confirm(`REAL RUN — changes SEO settings on ${TASKS.length} page(s) and SAVES + PUBLISHES them:\n\n${TASKS.map((t) => "• " + t.page).join("\n")}\n\nGo?`)) { bar.remove(); return console.log("Cancelled — nothing changed."); }

  for (const [i, t] of TASKS.entries()) {
    if (stopAsked) { stoppedAt = "you pressed Stop"; break; }
    if (!DRY_RUN && progress[t.page] === "done") { line(t.page, "page", "", "", "", "done in an earlier run — skipped"); continue; }
    say(`${DRY_RUN ? "DRY RUN · " : ""}Page ${i + 1}/${TASKS.length}: <b>${t.page}</b> — opening…`);
    const sw = await switchTo(t.page);
    if (sw === "unsaved-box") { stoppedAt = `"${t.page}": the builder asked about UNSAVED changes — stopped`; break; }
    if (!sw) { stoppedAt = `couldn't open "${t.page}"`; break; }
    await wait(1500);

    const titleHits = hitsWhere((k, v) => typeof v === "string" && v.trim() === t.title).filter((h) => !isSnap(h));
    console.log(`[${t.page}] SEO title found at:`, titleHits.map((h) => h.path));
    const changes = []; // { h, before, after, what }

    // learn how this builder stores the canonical (from any page that has one)
    const canonNow = hitsWhere((k, v, p) => /canonical/i.test(p.join(".")) && typeof v === "string" && /^https?:\/\//.test(v)).filter((h) => !isSnap(h));
    if (canonNow.length && !canonTemplate) {
      const h = canonNow[0], idx = h.p.findIndex((s) => /canonical/i.test(s));
      let holder = null, key = h.p[idx];
      walk((o, k, v, p) => { if (!holder && p.join(".") === h.p.slice(0, idx + 1).join(".")) holder = v; });
      canonTemplate = { key, shape: clone(holder), url: h.v, foundAt: h.path };
      console.log(`[${t.page}] canonical is stored as "${key}":`, canonTemplate.shape);
    }

    // 1 · plain value fixes in the SEO settings
    for (const s of t.settings || []) {
      const hits = hitsWhere((k, v) => typeof v === "string" && (s.equals != null ? v.trim() === s.equals : v.includes(s.contains)));
      const live = hits.filter((h) => !isSnap(h)), snaps = hits.filter(isSnap);
      if (!live.length) { line(t.page, s.equals ? `value "${s.equals}"` : `text "${s.contains}"`, "", "", "", "NOT FOUND in the builder — nothing to change here (check the SEO panel by hand)"); continue; }
      for (const h of live) changes.push({ h, before: h.v, after: s.equals != null ? s.to : h.v.split(s.from).join(s.to), what: "SEO setting" });
      if (snaps.length) console.log(`[${t.page}] (left alone — builder's own copies: ${snaps.map((x) => x.path).join(", ")})`);
    }

    // 2 · add a missing canonical
        if (t.addCanonical) {
      if (!canonTemplate) { stoppedAt = `"${t.page}": couldn't learn how canonicals are stored (no page with a canonical seen first) — add it by hand in the SEO panel`; line(t.page, "add canonical", "", "", t.addCanonical, "STOPPED — " + stoppedAt); break; }
      const already = hitsWhere((k, v) => typeof v === "string" && v.replace(/\/+$/, "") === t.addCanonical).filter((h) => !isSnap(h) && /canonical/i.test(h.path));
      if (already.length) line(t.page, "add canonical", already[0].path, "", t.addCanonical, "already there — nothing to do");
      else {
        const slots = hitsWhere((k) => k === canonTemplate.key).filter((h) => !isSnap(h));
        const empty = (v) => v == null || v === "" || (Array.isArray(v) && v.length === 0);
        const mine = slots.filter((h) => empty(h.v) && nearTitle(h, titleHits));
        console.log(`[${t.page}] "${canonTemplate.key}" fields:`, slots.map((h) => `${h.path} = ${show(h.v)}${nearTitle(h, titleHits) ? "  ← next to this page's title" : ""}`));
        if (!titleHits.length) { stoppedAt = `"${t.page}": its SEO title wasn't found in the builder, so the script can't be sure which canonical field is this page's — add it by hand`; line(t.page, "add canonical", "", "", t.addCanonical, "STOPPED"); break; }
        if (!mine.length) { stoppedAt = `"${t.page}": no empty canonical field found next to this page's title — add it by hand in the SEO panel`; line(t.page, "add canonical", "", "", t.addCanonical, "STOPPED"); break; }
        let value;
        const sh = canonTemplate.shape;
        if (typeof sh === "string" || sh == null) value = t.addCanonical;
        else if (Array.isArray(sh)) {
          const item = sh[0];
          value = [typeof item === "string" || item == null ? t.addCanonical : JSON.parse(JSON.stringify(item).split(JSON.stringify(canonTemplate.url).slice(1, -1)).join(t.addCanonical))];
        } else value = JSON.parse(JSON.stringify(sh).split(JSON.stringify(canonTemplate.url).slice(1, -1)).join(t.addCanonical));
        // every empty slot next to THIS page's title (the open page + the builder's list copy, if any)
        for (const slot of mine) changes.push({ h: slot, before: slot.v, after: value, what: "add canonical" });
      }
    }

    // 3 · code block edits
    let codePlan = null;
    if (t.code) {
      const el = codeEls().find((e) => e.id === t.code.block);
      if (!el) { stoppedAt = `"${t.page}": code block ${t.code.block} not on this page`; line(t.page, "code block", t.code.block, "", "", "STOPPED — not found"); break; }
      const before = codeOf(el); let out = before; const notes = [];
      for (const e of t.code.edits) {
        const n = typeof e.find === "string" ? out.split(e.find).length - 1 : (out.match(e.find) || []).length;
        if (n) { out = typeof e.find === "string" ? out.split(e.find).join(e.to) : out.replace(e.find, e.to); notes.push(`${e.what} ×${n}`); }
        else notes.push(`${e.what} — not found (already fixed?)`);
      }
      if (out !== before) codePlan = { id: el.id, before, out, notes };
      line(t.page, "code block " + t.code.block, "", "", "", notes.join(" · "));
    }

    for (const c of changes) line(t.page, c.what, c.h.path, show(c.before), show(c.after), DRY_RUN ? "would change" : "…");
    if (!changes.length && !codePlan) { line(t.page, "page", "", "", "", "nothing to change"); if (!DRY_RUN) { progress[t.page] = "done"; localStorage.setItem(KEY, JSON.stringify(progress)); } continue; }
    if (DRY_RUN) continue;

    // REAL: back up, change, save + publish
    backup[t.page] = { settings: changes.map((c) => ({ path: c.h.path, before: c.before, after: c.after })), code: codePlan ? { [codePlan.id]: codePlan.before } : {} };
    try { localStorage.setItem(KEY + ":backup", JSON.stringify(backup)); } catch {}
    window.chbSeoBackup = backup;
    for (const c of changes) c.h.o[c.h.k] = clone(c.after);
    const check = changes.every((c) => JSON.stringify(c.h.o[c.h.k]) === JSON.stringify(c.after));
    if (!check) { stoppedAt = `"${t.page}": a setting didn't take — reload the builder (nothing saved)`; break; }
    if (codePlan) {
      say(`Page ${i + 1}/${TASKS.length}: <b>${t.page}</b> — writing ${codePlan.id}…`);
      const r = await writeBlock(codePlan.id, codePlan.out);
      if (r !== "OK") { stoppedAt = `"${t.page}" — ${codePlan.id}: ${r}. NOT saved: reload the builder to drop the half-done edit`; break; }
    }
    pauseLabel = `Page ${i + 1}/${TASKS.length}: <b>${t.page}</b>`;
    say(`${pauseLabel} — saving${PUBLISH ? " + publishing" : ""}…`);
    const sp = await saveAndPublish();
    line(t.page, "save + publish", "", "", "", sp);
    if (!/^saved( \+ published)?$/.test(sp)) { stoppedAt = `"${t.page}" — ${sp}`; break; }
    progress[t.page] = "done"; localStorage.setItem(KEY, JSON.stringify(progress));
  }

  console.table(report);
  if (!DRY_RUN && Object.keys(backup).length) console.log("%cBACKUP kept in this browser. To copy it:  copy(chbSeoBackup)", "font-weight:bold;color:#b91c1c");
  say(stoppedAt
    ? `<b>Stopped:</b> ${stoppedAt}.`
    : DRY_RUN ? `<b>DRY RUN finished.</b> Nothing changed. Send me the Console output (the table + the "found at" lines).`
              : `<b>Finished.</b> Saved + published. Now run cle-seo-check.js on the live site to confirm.`);
  stopBtn.textContent = "Close";
  onStop = () => { window.__chbAllOff?.(); bar.remove(); };
})();
