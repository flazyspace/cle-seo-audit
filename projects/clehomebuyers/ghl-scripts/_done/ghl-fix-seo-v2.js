/* ghl-fix-seo-v2.js — v2 (Nov 17, 2026) · SEO settings + schema email, ALL 3 websites
   The SEO items the full-site check still lists, in the page SEO settings (and, for
   the email, in the code block). Run it ONCE IN EACH WEBSITE — it finds which of
   these pages are in the website that's open and skips the rest:

     Cleveland City Pages:  Tremont   — shorter title, new description, share image
                            Ohio City — title 62 → 59 chars, real description (was = title)
                            Brooklyn, Parma — schema email sclemente0109 → theclehomebuyers
     Marketing Hub:         Fastest-Growing — title 65 → 59 chars
                            Market Trends, How Long — schema email (as above)
     Cle Home buyers:       Cash vs Traditional — share image (og:image was missing)

   og:title / og:description / twitter:* that still hold the OLD text follow the new text.
   Each page's canonical is checked first — if it isn't the expected address the page
   is skipped (wrong page = no change).

   SAM: titles + descriptions only change with SAM_TEXT_APPROVED = true; the schema
   email only with SAM_EMAIL_APPROVED = true. Share images need no approval.
   Safe to run again: it only changes what is still different.

   SAFE: DRY_RUN = true first (changes nothing) → send me the output. Real run: backup
   of every old value + old code block, then Save + Publish (8–10 s pauses).
   HOW TO RUN: the website open in the builder (any page), SEO panel closed → F12 →
   Console → frame "page-builder.leadconnectorhq.com" → paste → Enter.
   Then the next website. AFTER: cle-seo-check-full.js on the live site.
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const DRY_RUN = true;
  const SAM_TEXT_APPROVED = false;  // ← true once Sam OKs the titles + descriptions below
  const SAM_EMAIL_APPROVED = false; // ← true once Sam says the schema email should be theclehomebuyers@gmail.com
  const PUBLISH = true;
  const PAUSE_AFTER_SAVE = [8000, 10000];
  const PAUSE_AFTER_PUBLISH = [8000, 10000];
  const BUTTONS = {
    save: { id: "pg-website-builder__btn--save", tag: "button", text: "", inTopBar: true },
    publish: { id: "pg-website-builder__btn--publish", tag: "button", text: "Publish", inTopBar: true },
  };
  const PUBLISHED_TOAST = /page published successfully/i;
  const SITE = "https://clehomebuyers.com";
  const W = (id, name) => `https://files.leadconnectorhq.com/file/${id}/${name}`;
  const EMAIL_FIX = { find: /sclemente0109@gmail\.com/g, to: "theclehomebuyers@gmail.com", what: "schema email → theclehomebuyers@gmail.com", sam: "email" };

  const TASKS = [
    { key: "Tremont", match: /tremont/i, url: SITE + "/sell-house-fast-tremont", meta: [
      { key: "title", sam: "text", to: "Sell Your House Fast in Tremont, Cleveland | CLE Home Buyers", tags: ["og:title", "twitter:title"] },
      { key: "description", sam: "text", to: "Get a fair cash offer for your Tremont, Cleveland home in 24 hours. No repairs, no fees or commissions — close in 7–21 days on your schedule.", tags: ["og:description", "twitter:description"] },
      { key: "imageUrl", onlyIfEmpty: true, to: W("6afad1347c3b573a62792eb7", "tremont-street-evening.webp") },
    ] },
    { key: "Ohio City", match: /ohio[\s-]*city/i, url: SITE + "/sell-home-fast-in-ohio-city", meta: [
      { key: "title", sam: "text", to: "Sell Your Ohio City, Cleveland House Fast | CLE Home Buyers", tags: ["og:title", "twitter:title"] },
      { key: "description", sam: "text", to: "Sell your Ohio City, Cleveland house fast for cash. Fair offer in 24 hours, no repairs or commissions, and close in 7–21 days.", tags: ["og:description", "twitter:description"] },
    ] },
    { key: "Brooklyn", match: /brooklyn/i, url: SITE + "/sell-home-fast-brooklyn", code: [EMAIL_FIX] },
    { key: "Parma", match: /parma/i, url: SITE + "/sell-home-fast-parma", code: [EMAIL_FIX] },
    { key: "Fastest-Growing", match: /neighbou?rhoods?.*grow/i, url: SITE + "/cleveland-neighborhoods-growing-fastest", meta: [
      { key: "title", sam: "text", to: "Cleveland's Fastest-Growing Neighborhoods | CLE Home Buyers", tags: ["og:title", "twitter:title"] },
    ] },
    { key: "Market Trends", match: /market\s*trends/i, url: SITE + "/cleveland-housing-market-trends-2026", code: [EMAIL_FIX] },
    { key: "How Long", match: /how\s*long/i, url: SITE + "/how-long-do-homes-take-to-sell-in-cleveland", code: [EMAIL_FIX] },
    { key: "Cash vs Traditional", match: /cash/i, url: SITE + "/cash-vs-traditional-sale", meta: [
      { key: "imageUrl", onlyIfEmpty: true, to: W("6afad1407c3b573a6279308c", "cleveland-neighborhood-homes.webp") },
    ] },
  ];
  // ───────────────────────────────────────────────────────────────────────────

  const KEY = "chbFixSeo2-v1";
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




  // ═════════ SEO settings = builderStore.latestVersion.meta (proven Nov 16) ═════════
  const pinia = () => { let p = null; document.querySelectorAll("*").forEach((n) => { const s = n.__vue_app__?.config?.globalProperties?.$pinia?.state?.value; if (!p && s) p = s; }); return p; };
  const metaObj = () => pinia()?.builderStore?.latestVersion?.meta || null;
  const clone = (x) => JSON.parse(JSON.stringify(x ?? null));
  const show = (v) => { const s = typeof v === "string" ? v : JSON.stringify(v); return s == null ? String(s) : (s.length > 110 ? s.slice(0, 110) + "…" : s); };
  const isEmpty = (v) => v == null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);
  const nameKey = (item) => item && Object.keys(item).find((k) => k !== "content" && typeof item[k] === "string" && /^(og|twitter|article):/i.test(item[k]));
  const nurl = (u) => String(u || "").trim().toLowerCase().replace(/\/+$/, "");
  const approved = (sam) => !sam || (sam === "text" && SAM_TEXT_APPROVED) || (sam === "email" && SAM_EMAIL_APPROVED);

  // ═══════════════════════════════ RUN ═══════════════════════════════
  const backup = JSON.parse(localStorage.getItem(KEY + ":backup") || "{}");
  const report = [];
  const line = (page, what, before, after, result) => { report.push({ page, what, before: show(before), after: show(after), result }); console.log(`[${page}] ${what} — ${result}`); };
  let stoppedAt = null;

  if (!pinia()) { bar.remove(); return console.warn('Builder store not found. In the Console frame dropdown pick "page-builder.leadconnectorhq.com", then run again.'); }
  say("Reading this website's page list…");
  const names = await listPages();
  if (!names?.length) { say("Couldn't open the page list. Stopped — nothing changed."); return; }
  console.log("Pages in this website:", names);
  const todo = [];
  for (const t of TASKS) {
    const hits = names.filter((n) => t.match.test(n));
    if (hits.length > 1) { stoppedAt = `"${t.key}": ${hits.length} pages match (${hits.join(", ")}) — tell me which one`; break; }
    if (hits.length === 1) todo.push({ ...t, name: hits[0] });
  }
  if (!stoppedAt && !todo.length) stoppedAt = "none of the pages to fix are in this website";
  if (!stoppedAt) console.log("Pages to fix in this website:", todo.map((t) => `${t.key} → "${t.name}"`));
  if (!stoppedAt && !DRY_RUN && !confirm(`REAL RUN — SEO fixes + SAVE + PUBLISH:\n\n${todo.map((t) => "• " + t.name).join("\n")}\n\nSam's titles/descriptions: ${SAM_TEXT_APPROVED ? "YES" : "no"}\nSchema email: ${SAM_EMAIL_APPROVED ? "YES" : "no"}\n\nGo?`)) { bar.remove(); return console.log("Cancelled — nothing changed."); }

  let changedPages = 0;
  for (const [i, p] of todo.entries()) {
    if (stoppedAt) break;
    if (stopAsked) { stoppedAt = "you pressed Stop"; break; }
    say(`${DRY_RUN ? "DRY RUN · " : ""}${i + 1}/${todo.length}: <b>${p.name}</b> — opening…`);
    const sw = await switchTo(p.name);
    if (sw === "unsaved-box") { stoppedAt = `"${p.name}": the builder asked about UNSAVED changes — stopped`; break; }
    if (!sw) { stoppedAt = `couldn't open "${p.name}"`; break; }
    await wait(1500);
    const meta = metaObj();
    if (!meta) { stoppedAt = `"${p.name}": SEO settings (builderStore.latestVersion.meta) not found`; break; }

    // is this really the page? (its canonical must be the expected address, if it has one)
    const canon = (meta.canonicalMeta || [])[0]?.content;
    if (canon && nurl(canon) !== nurl(p.url)) { line(p.name, "check", canon, p.url, "SKIPPED — its canonical is a different address, so this is not the page"); continue; }

    const set = []; // { key, before, after, what }
    let cm = clone(meta.customMeta || []), cmChanged = [];
    for (const m of p.meta || []) {
      const before = meta[m.key];
      if (m.onlyIfEmpty && !isEmpty(before)) { line(p.name, m.key, before, "", "already set — left as is"); continue; }
      if (String(before ?? "").trim() === m.to.trim()) { line(p.name, m.key, before, "", "already correct"); continue; }
      if (!approved(m.sam)) { line(p.name, m.key, before, m.to, "waiting for Sam — set SAM_TEXT_APPROVED = true"); continue; }
      set.push({ key: m.key, before, after: m.to, what: m.key });
      for (const it of cm) { const k = nameKey(it); if (k && (m.tags || []).includes(it[k]) && String(it.content || "").trim() === String(before || "").trim()) { it.content = m.to; cmChanged.push(it[k]); } }
    }
    if (cmChanged.length) set.push({ key: "customMeta", before: meta.customMeta, after: cm, what: `share tags follow the new text (${cmChanged.join(", ")})` });

    const blocks = new Map();
    for (const e of codeEls()) {
      const before = codeOf(e); let out = before; const notes = [];
      for (const c of p.code || []) {
        const n = (out.match(c.find) || []).length;
        if (!n) continue;
        if (!approved(c.sam)) { notes.push(`${c.what} ×${n} — waiting for Sam (SAM_EMAIL_APPROVED)`); continue; }
        out = out.replace(c.find, c.to); notes.push(`${c.what} ×${n}`);
      }
      if (out !== before) blocks.set(e.id, { before, out });
      if (notes.length) line(p.name, "code " + e.id, "", "", (out !== before && DRY_RUN ? "would change: " : "") + notes.join(" · "));
    }
    if ((p.code || []).length && !codeEls().some((e) => (p.code || []).some((c) => new RegExp(c.find.source).test(codeOf(e))))) line(p.name, "code", "", "", "schema email already fixed (or not on this page)");

    for (const s of set) line(p.name, s.what, s.before, s.after, DRY_RUN ? "would change" : "…");
    if (!set.length && !blocks.size) { line(p.name, "page", "", "", "nothing to change"); continue; }
    if (DRY_RUN) continue;

    // REAL: back up, change, save + publish
    backup[p.name] = { at: new Date().toISOString(), settings: set.map((s) => ({ key: s.key, before: s.before })), code: Object.fromEntries([...blocks].map(([id, b]) => [id, b.before])) };
    try { localStorage.setItem(KEY + ":backup", JSON.stringify(backup)); } catch {}
    window.chbSeo2Backup = backup;
    for (const s of set) meta[s.key] = clone(s.after);
    if (!set.every((s) => JSON.stringify(meta[s.key]) === JSON.stringify(s.after))) { stoppedAt = `"${p.name}": a setting didn't take — reload the builder (nothing saved)`; break; }
    let bad = null;
    for (const [id, b] of blocks) {
      say(`${i + 1}/${todo.length}: <b>${p.name}</b> — writing ${id}…`);
      const r = await writeBlock(id, b.out);
      if (r !== "OK") { bad = `${id}: ${r}`; break; }
    }
    if (bad) { stoppedAt = `"${p.name}" — ${bad}. NOT saved: reload the builder to drop the half-done edit`; break; }
    pauseLabel = `${i + 1}/${todo.length}: <b>${p.name}</b>`;
    say(`${pauseLabel} — saving${PUBLISH ? " + publishing" : ""}…`);
    const sp = await saveAndPublish();
    line(p.name, "save + publish", "", "", sp);
    if (!/^saved( \+ published)?$/.test(sp)) { stoppedAt = `"${p.name}" — ${sp}`; break; }
    changedPages++;
  }

  console.table(report);
  if (!DRY_RUN && changedPages) console.log("%cBACKUP kept in this browser. To copy it:  copy(chbSeo2Backup)", "font-weight:bold;color:#b91c1c");
  say(stoppedAt ? `<b>Stopped:</b> ${stoppedAt}.`
    : DRY_RUN ? `<b>DRY RUN finished</b> (${todo.length} page(s) here). Nothing changed. Send me the Console output.`
              : `<b>Finished.</b> ${changedPages} page(s) saved + published. Next website — or cle-seo-check-full.js on the live site.`);
  stopBtn.textContent = "Close";
  onStop = () => { window.__chbAllOff?.(); bar.remove(); };
})();
