/* ghl-fix-city-pages.js — v1 (Nov 16, 2026) · Cleveland City Pages website
   ONE script for everything the full-site check found on the city pages:

     TREMONT    — its SEO settings are EMPTY (no title, description, canonical, share
                  tags in <head>; only in the code block). Copies the page's OWN title,
                  description and og/twitter tags from its code block into the SEO
                  settings, and adds the canonical …/sell-house-fast-tremont.
     OHIO CITY  — 3 broken images (404, incl. the hero background) → existing WebPs;
                  code-block canonical "/sell-home-fast-ohio-city" → "-in-ohio-city".
     BROOK PARK — 3 broken images (404, incl. the hero background) → existing WebPs.
     BROOKLYN   — email link "theclehomebuyers@gmail.comm" → ".com".
     (LAKEWOOD is only READ, to learn how this builder stores SEO tags. Parma: nothing.)

   NEW TEXT (Sam): NEW_TEXT_APPROVED = false → Tremont gets its own existing title +
   description (already on the page); Ohio City's description is left alone.
   Set it to true once Sam OKs the shorter texts below.

   SAFE: DRY_RUN = true first (shows every change, changes nothing) — send me the
   output. Real run: backup of every old value + old code block, then Save + Publish
   per page (recorded buttons, 8–10 s pauses). Stops at the first problem.

   HOW TO RUN: Cleveland City Pages website open in the builder (any page), SEO
   panel closed → F12 → Console → frame "page-builder.leadconnectorhq.com" → paste → Enter.
   AFTER: run cle-seo-check-full.js on the live site.
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const DRY_RUN = true;
  const NEW_TEXT_APPROVED = false; // ← true only after Sam approves the 3 texts in NEW_TEXT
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

  const NEW_TEXT = {
    tremontTitle: "Sell Your House Fast in Tremont, Cleveland | CLE Home Buyers",
    tremontDesc: "Get a fair cash offer for your Tremont, Cleveland home in 24 hours. No repairs, no fees or commissions — close in 7–21 days on your schedule.",
    ohioCityDesc: "Sell your Ohio City, Cleveland house fast for cash. Fair offer in 24 hours, no repairs or commissions, and close in 7–21 days.",
  };

  // which page is which — matched against the builder's page list (exactly 1 match each)
  const PAGES = [
    { key: "lakewood", match: /lakewood/i, role: "reference" },
    {
      key: "tremont", match: /tremont/i, url: SITE + "/sell-house-fast-tremont",
      fillSettingsFromCode: true,
    },
    {
      key: "ohioCity", match: /ohio[\s-]*city/i, url: SITE + "/sell-home-fast-in-ohio-city",
      code: [
        { find: /https:\/\/clehomebuyers\.com\/sell-home-fast-ohio-city(?=["'<\s])/g, to: SITE + "/sell-home-fast-in-ohio-city", what: "code-block canonical/og:url → -in-ohio-city" },
      ],
      swaps: {
        "69dd7ca87b4e4b9d8144b81f": W("6afad1387c3b573a62792f47", "ohio-city-aerial-cleveland-skyline.webp"), // hero background (404)
        "69dd7ca8caf24b3e3afb7f9d": W("6afad137893246071fbad999", "cleveland-district-evening-dining.webp"), // (404)
        "69dd7ca8b7e932cd4a3caf07": W("6afad135fdf6b54fd7667e4c", "cleveland-neighborhood-street-evening.webp"), // (404)
      },
      newDescription: "ohioCityDesc",
    },
    {
      key: "brookPark", match: /brook[\s-]*park/i, url: SITE + "/sell-home-fast-brook-park",
      swaps: {
        "69dd7ca7caf24b0700fb7f9c": W("6afad13a7c3b573a62792fd9", "brook-park-residential-street.webp"), // hero background (404)
        "69dd7ca7e34cc21ee97f26bc": W("6afad13b7c3b573a62793013", "brook-park-home-interior.webp"), // (404)
        "69dd7ca7e34cc22ecd7f26bd": W("6afad1407c3b573a6279308c", "cleveland-neighborhood-homes.webp"), // (404)
      },
    },
    {
      key: "brooklyn", match: /brooklyn/i, url: SITE + "/sell-home-fast-brooklyn",
      code: [{ find: /theclehomebuyers@gmail\.comm\b/g, to: "theclehomebuyers@gmail.com", what: "email typo .comm → .com" }],
    },
  ];
  // ───────────────────────────────────────────────────────────────────────────

  const KEY = "chbFixCity-v1";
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



  // ═════════ the page's SEO settings: builderStore.latestVersion.meta (found by the dry run on Nov 16) ═════════
  const pinia = () => { let p = null; document.querySelectorAll("*").forEach((n) => { const s = n.__vue_app__?.config?.globalProperties?.$pinia?.state?.value; if (!p && s) p = s; }); return p; };
  const metaObj = () => pinia()?.builderStore?.latestVersion?.meta || null;
  const clone = (x) => JSON.parse(JSON.stringify(x ?? null));
  const show = (v) => { const s = typeof v === "string" ? v : JSON.stringify(v); return s == null ? String(s) : (s.length > 120 ? s.slice(0, 120) + "…" : s); };
  const isEmpty = (v) => v == null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);
  // which field of a customMeta item holds the tag name ("og:type" …)
  const nameKey = (item) => item && Object.keys(item).find((k) => k !== "content" && typeof item[k] === "string" && /^(og|twitter|article):/i.test(item[k]));
  const tagsOfCode = (code) => {
    const d = new DOMParser().parseFromString(code, "text/html");
    const get = (sel) => d.querySelector(sel)?.getAttribute("content")?.trim() || "";
    const tags = {};
    d.querySelectorAll('meta[property^="og:"], meta[name^="og:"], meta[property^="twitter:"], meta[name^="twitter:"]').forEach((m) => { const k = m.getAttribute("property") || m.getAttribute("name"); const v = (m.getAttribute("content") || "").trim(); if (v && !(k in tags)) tags[k] = v; });
    return { title: (d.querySelector("title")?.textContent || "").trim(), description: get('meta[name="description"]'), canonical: d.querySelector('link[rel="canonical"]')?.getAttribute("href") || "", tags };
  };
  const swapRe = (id) => new RegExp(`https?:\\/\\/[^"'\\s()<>]*?${id}\\.(?:png|jpe?g|svg)`, "gi");

  // ═══════════════════════════════ RUN ═══════════════════════════════
  const progress = JSON.parse(localStorage.getItem(KEY) || "{}");
  const backup = JSON.parse(localStorage.getItem(KEY + ":backup") || "{}");
  const report = [];
  const line = (page, what, before, after, result) => { report.push({ page, what, before: show(before), after: show(after), result }); console.log(`[${page}] ${what} — ${result}`); };
  let stoppedAt = null, ref = null;

  if (!pinia()) { bar.remove(); return console.warn('Builder store not found. In the Console frame dropdown pick "page-builder.leadconnectorhq.com", then run again.'); }
  say("Reading this website's page list…");
  const names = await listPages();
  if (!names?.length) { say("Couldn't open the page list. Stopped — nothing changed."); return; }
  console.log("Pages in this website:", names);
  for (const p of PAGES) {
    const hits = names.filter((n) => p.match.test(n));
    if (hits.length !== 1) { stoppedAt = `"${p.key}": ${hits.length} pages match ${p.match} (${hits.join(", ") || "none"}) — is the Cleveland City Pages website open?`; break; }
    p.name = hits[0];
  }
  if (!stoppedAt && !DRY_RUN && !confirm(`REAL RUN on the city pages — changes + SAVE + PUBLISH:\n\n${PAGES.filter((p) => p.role !== "reference").map((p) => "• " + p.name).join("\n")}\n\nNew Sam text: ${NEW_TEXT_APPROVED ? "YES" : "no (pages keep their own text)"}\n\nGo?`)) { bar.remove(); return console.log("Cancelled — nothing changed."); }

  for (const [i, p] of PAGES.entries()) {
    if (stoppedAt) break;
    if (stopAsked) { stoppedAt = "you pressed Stop"; break; }
    if (!DRY_RUN && progress[p.name] === "done") { line(p.name, "page", "", "", "done in an earlier run — skipped"); continue; }
    say(`${DRY_RUN ? "DRY RUN · " : ""}${i + 1}/${PAGES.length}: <b>${p.name}</b> — opening…`);
    const sw = await switchTo(p.name);
    if (sw === "unsaved-box") { stoppedAt = `"${p.name}": the builder asked about UNSAVED changes — stopped`; break; }
    if (!sw) { stoppedAt = `couldn't open "${p.name}"`; break; }
    await wait(1500);
    const meta = metaObj();
    if (!meta) { stoppedAt = `"${p.name}": SEO settings (builderStore.latestVersion.meta) not found`; break; }
    console.log(`[${p.name}] SEO settings now:`, Object.fromEntries(Object.entries(meta).map(([k, v]) => [k, show(v)])));

    if (p.role === "reference") {
      ref = { canon: clone(meta.canonicalMeta?.[0] ?? null), item: clone((meta.customMeta || []).find(nameKey) ?? null), hasDescription: "description" in meta };
      line(p.name, "reference (read only)", "", "", `canonical item ${show(ref.canon)} · tag item ${show(ref.item)} · description field: ${ref.hasDescription ? "yes" : "NO"}`);
      continue;
    }

    const set = []; // { obj, key, before, after, what }
    const blocks = new Map(); // id -> new code
    const els = codeEls();

    // ── Tremont: settings from its own code block ──
    if (p.fillSettingsFromCode) {
      const src = els.map((e) => tagsOfCode(codeOf(e))).find((t) => t.title || t.description) || { title: "", description: "", tags: {} };
      const title = NEW_TEXT_APPROVED ? NEW_TEXT.tremontTitle : src.title;
      const desc = NEW_TEXT_APPROVED ? NEW_TEXT.tremontDesc : src.description;
      if (!title || !desc) { stoppedAt = `"${p.name}": couldn't read its own title/description from the code block`; line(p.name, "read code block", "", "", "STOPPED"); break; }
      if (isEmpty(meta.title)) set.push({ obj: meta, key: "title", before: meta.title, after: title, what: "SEO title" });
      if ("description" in meta || ref?.hasDescription) { if (isEmpty(meta.description)) set.push({ obj: meta, key: "description", before: meta.description, after: desc, what: "meta description" }); }
      else line(p.name, "meta description", "", "", "no description field in this builder's settings — add it by hand in the SEO panel");
      if (isEmpty(meta.canonicalMeta)) {
        const item = ref?.canon && typeof ref.canon === "object" ? { ...clone(ref.canon), content: p.url } : { content: p.url };
        set.push({ obj: meta, key: "canonicalMeta", before: meta.canonicalMeta, after: [item], what: "canonical" });
      }
      // share tags: the code block's own og/twitter tags (+ correct og:url), title/description as above
      const tpl = (meta.customMeta || []).find(nameKey) || ref?.item;
      const nk = tpl && nameKey(tpl);
      if (!nk) line(p.name, "share tags", "", "", "couldn't learn how tags are stored — skipped (title/description/canonical still done)");
      else {
        const want = { ...src.tags, "og:title": title, "og:description": desc, "og:url": p.url, "twitter:card": src.tags["twitter:card"] || "summary_large_image", "twitter:title": title, "twitter:description": desc };
        const have = new Set((meta.customMeta || []).map((it) => it?.[nameKey(it) || nk]));
        const add = Object.entries(want).filter(([k, v]) => v && !have.has(k) && !/^(og|twitter):type$/i.test(k)).map(([k, v]) => ({ ...clone(tpl), [nk]: k, content: v }));
        if (add.length) set.push({ obj: meta, key: "customMeta", before: meta.customMeta, after: [...clone(meta.customMeta || []), ...add], what: `share tags +${add.length} (${add.map((a) => a[nk]).join(", ")})` });
      }
    }

    // ── new description (Sam) ──
    if (p.newDescription) {
      if (!NEW_TEXT_APPROVED) line(p.name, "meta description", meta.description, NEW_TEXT[p.newDescription], "waiting for Sam — left as is (set NEW_TEXT_APPROVED = true)");
      else {
        const old = String(meta.description || "");
        set.push({ obj: meta, key: "description", before: old, after: NEW_TEXT[p.newDescription], what: "meta description (Sam's text)" });
        const cm = clone(meta.customMeta || []); let n = 0;
        cm.forEach((it) => { const k = nameKey(it); if (k && /description$/i.test(it[k]) && (it.content || "").trim() === old.trim()) { it.content = NEW_TEXT[p.newDescription]; n++; } });
        if (n) set.push({ obj: meta, key: "customMeta", before: meta.customMeta, after: cm, what: `og/twitter description ×${n}` });
      }
    }

    // ── code blocks: fixes + broken-image swaps ──
    for (const e of els) {
      const before = codeOf(e); let out = before; const notes = [];
      for (const c of p.code || []) { const n = (out.match(c.find) || []).length; if (n) { out = out.replace(c.find, c.to); notes.push(`${c.what} ×${n}`); } }
      for (const [id, url] of Object.entries(p.swaps || {})) { const n = (out.match(swapRe(id)) || []).length; if (n) { out = out.replace(swapRe(id), url); notes.push(`${id.slice(0, 8)}… → ${url.split("/").pop()} ×${n}`); } }
      if (out !== before) { blocks.set(e.id, { before, out }); line(p.name, "code " + e.id, "", "", (DRY_RUN ? "would change: " : "") + notes.join(" · ")); }
    }
    const expectedSwaps = Object.keys(p.swaps || {}).filter((id) => !els.some((e) => blocks.get(e.id)?.out?.includes?.(p.swaps[id])));
    if (expectedSwaps.length) line(p.name, "broken images", "", "", `not found in any code block (already fixed?): ${expectedSwaps.join(", ")}`);

    for (const s of set) line(p.name, s.what, s.before, s.after, DRY_RUN ? "would change" : "…");
    if (!set.length && !blocks.size) { line(p.name, "page", "", "", "nothing to change"); if (!DRY_RUN) { progress[p.name] = "done"; localStorage.setItem(KEY, JSON.stringify(progress)); } continue; }
    if (DRY_RUN) continue;

    // REAL: back up, change, save + publish
    backup[p.name] = { settings: set.map((s) => ({ key: s.key, before: s.before })), code: Object.fromEntries([...blocks].map(([id, b]) => [id, b.before])) };
    try { localStorage.setItem(KEY + ":backup", JSON.stringify(backup)); } catch {}
    window.chbCityBackup = backup;
    for (const s of set) s.obj[s.key] = clone(s.after);
    if (!set.every((s) => JSON.stringify(s.obj[s.key]) === JSON.stringify(s.after))) { stoppedAt = `"${p.name}": a setting didn't take — reload the builder (nothing saved)`; break; }
    let bad = null;
    for (const [id, b] of blocks) {
      say(`${i + 1}/${PAGES.length}: <b>${p.name}</b> — writing ${id}…`);
      const r = await writeBlock(id, b.out);
      if (r !== "OK") { bad = `${id}: ${r}`; break; }
    }
    if (bad) { stoppedAt = `"${p.name}" — ${bad}. NOT saved: reload the builder to drop the half-done edit`; break; }
    pauseLabel = `${i + 1}/${PAGES.length}: <b>${p.name}</b>`;
    say(`${pauseLabel} — saving${PUBLISH ? " + publishing" : ""}…`);
    const sp = await saveAndPublish();
    line(p.name, "save + publish", "", "", sp);
    if (!/^saved( \+ published)?$/.test(sp)) { stoppedAt = `"${p.name}" — ${sp}`; break; }
    progress[p.name] = "done"; localStorage.setItem(KEY, JSON.stringify(progress));
  }

  console.table(report);
  if (!DRY_RUN && Object.keys(backup).length) console.log("%cBACKUP kept in this browser. To copy it:  copy(chbCityBackup)", "font-weight:bold;color:#b91c1c");
  say(stoppedAt ? `<b>Stopped:</b> ${stoppedAt}.`
    : DRY_RUN ? `<b>DRY RUN finished.</b> Nothing changed. Send me the Console output.`
              : `<b>Finished.</b> Saved + published. Now run cle-seo-check-full.js on the live site.`);
  stopBtn.textContent = "Close";
  onStop = () => { window.__chbAllOff?.(); bar.remove(); };
})();
