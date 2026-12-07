/* ghl-footer-schema.js — v2 (Dec 2, 2026) · CLE Home Buyers · schema lines + ONE visible footer line
   FOOTER SCHEMA: adds TWO lines to the business schema (JSON-LD) in the footer code block of every page:
     "disambiguatingDescription": "Cleveland, Ohio cash home buyer at clehomebuyers.com, phone (216) 777-4150, serving …"
     "hasMap": "https://maps.google.com/?cid=15034938462774861067"   (our own Google Maps listing)
   Why: Google's AI mixes this business with a similarly named company (Valley View, clehomebuyer.com).
   This states our own website, phone and service area. v2 also adds ONE visible footer line under the license disclosure:
     "CLE Home Buyers operates only at clehomebuyers.com and (216) 777-4150. We are not affiliated with any other business using a similar name."
   Visible on purpose: hidden text aimed at search engines breaks Google's spam rules.
   For every page of the open website:
     · only the footer code block (class chb-ft) that holds the "#business" schema is touched
     · the line goes right after the "description" line; a dated note goes at the top of the block
     · block already has the line                 → nothing to change
     · a shared footer changed on an earlier page → that page is only republished
     · Tremont / Ohio City (SOP-8 freeze)         → skipped (a shared footer still reaches them — schema only, log it)
   Built on ghl-logo-swap.js v1 (same page switching, backups, Save/Publish check).
   Backup of each changed block: localStorage chbFooterSchema-v1:backup:<page>; after a real run type  copy(chbBatchBackup)  in the Console.
   HOW TO RUN (website open in the GHL builder, any page, toolkit Chrome) — in EACH of the 3 websites:
     .\seo run clehomebuyers ghl-footer-schema            dry run (shows the block and the line it would add)
     .\seo run clehomebuyers ghl-footer-schema --real     real run (asks first, then saves + publishes)
   Then check all pages for "disambiguatingDescription" (PowerShell loop from the chat).
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const DRY_RUN = true;
  const TEST_FIRST = false; // not used for the footer schema (every page of the website)
  const TEST_PAGES = [/parma/, /service.?areas?/]; // matched against the page name in the builder's page list
  const OLD_LOGO = /(?:6afac4ea77a01e4622217091\/cle-logo-1\.webp|69d819399c84d38e9e8898e3\.svg)/i; // old 400px logo + the older SVG logo
  const NEW_LOGO = "https://files.leadconnectorhq.com/file/6b0ae0a0927691569c752bf8/cle-logo-200.webp";
  const NEW_W = 200, NEW_H = 146;
  const LAYOUT_RX = /class\s*=\s*["'][^"']*\b(chb-ft)\b/i; // footer code block only
  const BIZ_RX = /"@id"\s*:\s*"https:\/\/clehomebuyers\.com\/#business"/; // the block must hold the business schema
  const DISAMB = '"disambiguatingDescription": "Cleveland, Ohio cash home buyer at clehomebuyers.com, phone (216) 777-4150, serving Cleveland, Lakewood, Parma, Brook Park, Brooklyn and Cuyahoga County as a service-area business.",';
  const AFFIL = '<p class="chb-ft-disclosure">CLE Home Buyers operates only at clehomebuyers.com and (216) 777-4150. We are not affiliated with any other business using a similar name.</p>'; // visible, footer, under the license disclosure
  const HASMAP = '"hasMap": "https://maps.google.com/?cid=15034938462774861067",'; // OUR Google Maps listing (5.0★) — ties the site to the right map card
  const SNIPPET = ""; // not used by the logo swap
  const MARKER = ""; // not used by the logo swap
  const PUBLISH = true; // false = save only
  const FIX = { heavyJpgs: false, footerLogo: false, widthHeight: false, speed: false, autoLinks: false, relatedLinks: false, faq: false, moveRelated: false, faqExact: false }; // not used by the logo swap
  const MAX_LINKS_PER_TARGET = 5; // a target page gets at most this many new body links in the whole run (all 3 websites)
  const TODAY = new Date().toISOString().slice(0, 10);
  const FAQ_MODE = "show"; // "show" = add the missing Q&A to the page · "remove" = delete them from the schema
  const PAUSE_AFTER_SAVE = [8000, 10000];
  const PAUSE_AFTER_PUBLISH = [8000, 10000];
  const REPUBLISH_SHARED = true;
  const ONLY_PAGES = []; // page names as in the page list; [] = every page of this website
  const FAQ_MAX_ADD = 2; // more missing than this = the page words its FAQ differently → only listed, not added
  // SOP-8: titles changed Nov 17 → "do not change anything else on these pages for 28 days"
  const FREEZE = { "sell-house-fast-tremont": "2026-12-23", "sell-home-fast-in-ohio-city": "2026-12-23" }; // skipped through Dec 22
  // page NAME (as in the builder's page list) → address, when the address isn't in the page's code
  const NAME_HINTS = [
    [/how.?to.?sell/, "how-to-sell-house-cleveland"], [/what.?determines/, "what-determines-your-home-value-in-cleveland"],
    [/cash.?vs/, "cash-vs-traditional-sale"], [/market.?trends|housing.?market/, "cleveland-housing-market-trends-2026"],
    [/best.?time/, "best-time-to-sell-a-house-in-cleveland"], [/how.?long/, "how-long-do-homes-take-to-sell-in-cleveland"],
    [/growing|fastest/, "cleveland-neighborhoods-growing-fastest"], [/what.?affects/, "what-affects-home-value-in-cleveland"],
    [/tremont/, "sell-house-fast-tremont"], [/ohio.?city/, "sell-home-fast-in-ohio-city"], [/brook.?park/, "sell-home-fast-brook-park"],
    [/brooklyn/, "sell-home-fast-brooklyn"], [/parma/, "sell-home-fast-parma"], [/lakewood/, "sell-home-fast-lakewood"],
    [/educational/, "educational-resources"], [/service.?areas?/, "service-areas"],
  ];
  const BUTTONS = {
    save: { id: "pg-website-builder__btn--save", tag: "button", text: "", inTopBar: true },
    publish: { id: "pg-website-builder__btn--publish", tag: "button", text: "Publish", inTopBar: true },
  };
  const PUBLISHED_TOAST = /page published successfully/i;
  const SITE = "https://clehomebuyers.com";

  // 1 + 2: old file id → new URL ("" = skip). The 3 heavy ones are filled in by heavy-jpgs-to-webp.mjs.
  // @HEAVY-START
  const HEAVY = {
    "69dd6cf8ef1dbfe76e16e7e2": "https://files.leadconnectorhq.com/file/6afdba678b5100b36ad60f75/parma-house-for-sale.webp", // Parma 450 KB
    "69de8f5cd8d5f6ae837b9d3f": "https://files.leadconnectorhq.com/file/6afdba6aba77d4afb4cab034/what-affects-home-value-cleveland.webp", // What Affects 403 KB
    "69de6e943677cf2ce25fa5c3": "https://files.leadconnectorhq.com/file/6afdba6b0d373d43e0e6cf39/cleveland-fastest-growing-neighborhoods.webp", // Fastest-Growing 339 KB (also on the homepage)
    // v7: the 19 JPGs still on the site (Nov 20 check) — URLs filled in by  .\seo prep-images clehomebuyers --upload
    "69de6558e7237c4dd302964b": "", // How Long 240 KB (also on the homepage)
    "69de6564add632fcdc7d0d1e": "", // How Long 238 KB
    "69de654b3d4472564480fc82": "", // How Long 200 KB
    "69de6ae6add632fcdc7ea704": "", // Best Time 277 KB
    "69de6ae63d44725644829eb3": "", // Best Time 101 KB
    "69de6ae680b446d0fb6b1545": "", // Best Time background 146 KB (also on the homepage)
    "69de6e94190683601a19addb": "", // Fastest-Growing 196 KB
    "69de6e94b935a2d764b98fd9": "", // Fastest-Growing 144 KB
    "69de6e94d8d5f6ae8372c4f4": "", // Fastest-Growing 210 KB
    "69de8f5c9ef76eebec551c79": "", // What Affects 262 KB
    "69dd68fb4d9bbeebe6968cfb": "", // Brooklyn 251 KB
    "69dd698acaf24b80a0fc5413": "", // Brooklyn 182 KB
    "69dd68fbcaf24b80a0fc36fb": "", // Brooklyn 102 KB
    "69dd68fbe34cc263fb7fcfb2": "", // Brooklyn 201 KB
    "69dd68fb328c56e1a0470b67": "", // Brooklyn 121 KB
    "69dd68fb376904eac22f6d5b": "", // Brooklyn 284 KB
    "69dd68fb4d9bbeebe6968cfc": "", // Brooklyn background 48 KB (also on Service Areas)
    "69dd6cf84d9bbeebe69750f4": "", // Parma 160 KB
    "69dd6cf8328c56e1a047d236": "", // Parma background 60 KB (also on Service Areas)
  };
  // @HEAVY-END
  const FOOTER_LOGO = { "69c58d06146bc52984e0cf42": "https://files.leadconnectorhq.com/file/6afac4ea77a01e4622217091/cle-logo-1.webp" };
  const LOGO_IDS = ["69c58d06146bc52984e0cf42", "69d819399c84d38e9e8898e3", "6afac4ea77a01e4622217091"];

  // 4: who links to whom. Link text = the target page's own heading.
  const TITLES = {
    "sell-house-as-is-cleveland": "Sell Your House As-Is in Cleveland",
    "sell-house-needs-repairs-cleveland": "Sell a House That Needs Repairs in Cleveland",
    "sell-rental-property-cleveland": "Sell Your Cleveland Rental Property",
    "sell-house-during-divorce-cleveland": "Sell Your House During a Divorce in Cleveland",
    "sell-inherited-house-cleveland": "Sell an Inherited House in Cleveland",
    "sell-house-foreclosure-cleveland": "Sell a House in Foreclosure in Cleveland",
    "sell-probate-house-cleveland": "Sell a Probate House in Cleveland",
    "sell-vacant-house-cleveland": "Sell Your Vacant House in Cleveland",
    "cleveland-housing-market-trends-2026": "Cleveland Housing Market Trends 2026",
    "best-time-to-sell-a-house-in-cleveland": "Best Time to Sell a House in Cleveland",
    "how-long-do-homes-take-to-sell-in-cleveland": "How Long Homes Take to Sell in Cleveland",
    "what-affects-home-value-in-cleveland": "What Affects Home Value in Cleveland",
    "what-determines-your-home-value-in-cleveland": "What Determines Your Home Value in Cleveland",
    "cash-vs-traditional-sale": "Cash Offer vs. Traditional Sale",
    "how-to-sell-house-cleveland": "How to Sell a House in Cleveland",
    "cleveland-neighborhoods-growing-fastest": "Cleveland's Fastest-Growing Neighborhoods",
    "sell-house-fast-tremont": "Sell Your House Fast in Tremont",
    "sell-home-fast-in-ohio-city": "Sell Your Ohio City House Fast",
    "sell-home-fast-brooklyn": "Sell Your House Fast in Brooklyn, OH",
    "sell-home-fast-parma": "Sell Your House Fast in Parma",
    "sell-home-fast-lakewood": "Sell Your House Fast in Lakewood",
    "sell-home-fast-brook-park": "Sell Your House Fast in Brook Park",
    "educational-resources": "All Educational Resources",
    "service-areas": "All Areas We Buy In",
  };
  const SIT = ["sell-house-as-is-cleveland", "sell-house-needs-repairs-cleveland", "sell-rental-property-cleveland", "sell-house-during-divorce-cleveland",
    "sell-inherited-house-cleveland", "sell-house-foreclosure-cleveland", "sell-probate-house-cleveland", "sell-vacant-house-cleveland"];
  const GUIDES = ["cleveland-housing-market-trends-2026", "best-time-to-sell-a-house-in-cleveland", "how-long-do-homes-take-to-sell-in-cleveland", "what-affects-home-value-in-cleveland",
    "what-determines-your-home-value-in-cleveland", "cash-vs-traditional-sale", "how-to-sell-house-cleveland", "cleveland-neighborhoods-growing-fastest"];
  const CITIES = ["sell-house-fast-tremont", "sell-home-fast-in-ohio-city", "sell-home-fast-brooklyn", "sell-home-fast-parma", "sell-home-fast-lakewood", "sell-home-fast-brook-park"];
  const WEST = ["sell-home-fast-lakewood", "sell-home-fast-parma", "sell-home-fast-brooklyn", "sell-home-fast-brook-park"];
  const ring = (list, i, n) => Array.from({ length: n }, (_, k) => list[(i + 1 + k) % list.length]);
  const RELATED = {};
  SIT.forEach((p, i) => (RELATED[p] = { heading: "Related guides", links: [...ring(SIT, i, 3), WEST[(2 * i) % 4], WEST[(2 * i + 1) % 4], "cash-vs-traditional-sale"] }));
  GUIDES.forEach((p, i) => (RELATED[p] = { heading: "Related guides", links: [...ring(GUIDES, i, 3), "educational-resources"] }));
  RELATED["best-time-to-sell-a-house-in-cleveland"].links.unshift("cleveland-housing-market-trends-2026"); // trends ↔ best-time (SOP-6)
  // suburb pages: 3 other areas + 2 situation pages + the cash guide + all areas (SOP-7 step 3: links out to situation pages)
  CITIES.forEach((p, i) => (RELATED[p] = { heading: "Related pages", links: [...ring(CITIES, i, 3), SIT[(2 * i) % 8], SIT[(2 * i + 1) % 8], "cash-vs-traditional-sale", "service-areas"] }));
  // ───────────────────────────────────────────────────────────────────────────

  const KEY = "chbFooterSchema-v1"; // v7.1 key kept in v8: the dry-run link counter + done pages carry over // own progress + backups
  const SITE_HOST = String(SITE || "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/.*$/, "").toLowerCase();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).display !== "none");
  const press = (el) => ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((t) => el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })));
  const txt = (el) => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  const clickables = () => [...document.querySelectorAll('button, [role=button], a, [role=option], [role=menuitem], li, input[type=button], input[type=submit]')].filter((el) => visible(el) && !el.closest("#chbBatchBar"));
  const until = async (fn, ms = 15000, step = 300) => { const t = Date.now(); while (Date.now() - t < ms) { const v = fn(); if (v) return v; await wait(step); } return null; };
  const setNative = (el, v) => { const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value").set.call(el, v); ["input", "change", "keyup"].forEach((t) => el.dispatchEvent(new Event(t, { bubbles: true }))); };
  const norm = (t) => (t || "").toLowerCase().replace(/…|\.\.\./g, "").replace(/[\s_]+/g, "-").trim();

  // ── gold bar with Stop ──
  document.getElementById("chbBatchBar")?.remove();
  const bar = document.createElement("div");
  bar.id = "chbBatchBar";
  bar.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#14110b;color:#fff;border:2px solid #C8A44A;border-radius:12px;padding:10px 14px;font:13px/1.45 Arial,sans-serif;max-width:640px;box-shadow:0 10px 30px rgba(0,0,0,.4);display:flex;gap:12px;align-items:center";
  bar.innerHTML = '<div id="chbBatchMsg" style="flex:1"></div><button id="chbBatchStop" style="padding:6px 12px;border-radius:8px;border:0;background:#5a1d1d;color:#fff;font-weight:700;cursor:pointer">Stop</button>';
  document.body.appendChild(bar);
  let stopAsked = false;
  // the Stop/Close button is found by POSITION at the window (like the recorder v2),
  // so it still works while a GHL confirm box covers the page or swallows clicks
  let onStop = () => { stopAsked = true; say("Stopping after this step…"); };
  const stopBtn = bar.querySelector("#chbBatchStop");
  const onPointer = (e) => {
    const r = stopBtn.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.type === "click") onStop();
  };
  const PT = ["pointerdown", "mousedown", "pointerup", "mouseup", "click"];
  window.__chbBatchOff?.();
  PT.forEach((t) => window.addEventListener(t, onPointer, true));
  window.__chbBatchOff = () => PT.forEach((t) => window.removeEventListener(t, onPointer, true));
  const say = (html) => { bar.querySelector("#chbBatchMsg").innerHTML = html; };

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
  async function switchTo(name, retry = 1) {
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
    if (await until(isOpen, 60000, 500)) { await wait(2500); return "switched"; }
    dbg(`clicked "${txt(opt)}" but the top bar still shows "${currentPage()}"${retry ? " — trying once more" : ""}`);
    if (retry) return switchTo(name, retry - 1);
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
  // v6.1: the canvas only draws a block once it is near the screen — scroll down step by step to find it
  async function findBlockNode(id) {
    let node = document.getElementById(id);
    if (node) return node;
    const scrollers = [...document.querySelectorAll("div, main, section")].filter((el) => el.scrollHeight > el.clientHeight + 200 && /(auto|scroll)/.test(getComputedStyle(el).overflowY));
    for (let step = 0; step < 40 && !node; step++) {
      scrollers.forEach((s) => { s.scrollTop += Math.max(400, s.clientHeight * 0.8); });
      window.scrollBy(0, 600);
      await wait(400);
      node = document.getElementById(id);
    }
    return node || (await until(() => document.getElementById(id), 10000, 400));
  }
  async function writeBlock(id, newCode) {
    const node = await findBlockNode(id); if (!node) return "block not on screen";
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
    .some((n) => { if (!visible(n) || n.closest("#chbBatchBar")) return false; const r = n.getBoundingClientRect(); return r.width > innerWidth * 0.6 && r.height > innerHeight * 0.6; });
  async function settle(el, label) {
    await wait(2000);
    const ok = await until(() => !busy(el) && !loadingLayer(), 45000, 400);
    if (!ok) return `${label} still busy after 45 s`;
    await wait(800);
    return null;
  }
  const publishedToasts = () => [...document.querySelectorAll("body *")]
    .filter((n) => n.childElementCount === 0 && PUBLISHED_TOAST.test(n.textContent || "") && !n.closest("#chbBatchBar")).length;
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
    // v6.2.1: "Page published successfully" above is the proof — a Publish button that stays busy afterwards no longer stops the run
    const s2 = await settle(pub, "Publish");
    if (s2) console.log(`  note: ${s2} — but "Page published successfully" was shown, so the run goes on`);
    await pause(PAUSE_AFTER_PUBLISH, "published");
    return "saved + published";
  }

  // ── 1–5: what changes on the open page ──
  const SWAPS = { ...(FIX.heavyJpgs ? HEAVY : {}), ...(FIX.footerLogo ? FOOTER_LOGO : {}) };
  const swaps = Object.entries(SWAPS).filter(([, u]) => /^https:\/\/\S+$/i.test(u || ""));
  const skippedHeavy = FIX.heavyJpgs ? Object.entries(HEAVY).filter(([, u]) => !u).map(([id]) => id) : [];
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const flat = (s) => String(s || "").toLowerCase().replace(/&[a-z#0-9]+;/g, " ").replace(/<[^>]*>/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  const stripLayout = (code) => code.replace(/<header\b[\s\S]*?<\/header>/gi, " ").replace(/<footer\b[\s\S]*?<\/footer>/gi, " ").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
  const words = (code) => flat(stripLayout(code)).split(" ").filter(Boolean).length;
  // a header/footer block = little real content once its <header>/<footer> part is left out
  const isLayoutBlock = (code) => /<header\b|<footer\b|chb-ft\b|chb-header\b/i.test(code) && words(code) < 80;
  // add at the end of the block — but before its footer, if the footer is in the same block
  // v4: which quote/article/figure/aside is still open at position `at` (a <footer> inside one of these is NOT the page footer)
  const openTags = (code, at) => ["blockquote", "article", "figure", "aside"].filter((t) => { const pre = code.slice(0, at); return (pre.match(new RegExp(`<${t}\\b`, "gi")) || []).length > (pre.match(new RegExp(`</${t}>`, "gi")) || []).length; });
  // v4: where a box goes — before </main>, else before a page-level <footer>, else at the end
  const placeAt = (code) => { const m = code.toLowerCase().lastIndexOf("</main>"); if (m >= 0) return m; for (const f of code.matchAll(/<footer\b/gi)) if (!openTags(code, f.index).length) return f.index; return code.length; };
  const appendTo = (b, html) => { const i = placeAt(b.out); b.out = b.out.slice(0, i) + html + "\n" + b.out.slice(i); };
  const RELATED_RX = /\n?<!-- chb-related \(Nov 18\)[\s\S]*?<\/nav>\n?/;
  // ─── v7: body links from words already on the page (SOP-1 step 5 / SOP-7 step 3 / SOP-9 step 4) ───
  // Target page → phrases that, where they already appear in a paragraph or list item, become a link to it.
  // No new words are added to any page. Order = most-needed first.
  const LINK_WORDS = [
    ["sell-probate-house-cleveland", ["probate house", "probate property", "probate court", "probate"]],
    ["sell-house-during-divorce-cleveland", ["during a divorce", "going through a divorce", "divorce"]],
    ["sell-vacant-house-cleveland", ["vacant house", "vacant home", "vacant property", "sits vacant", "vacant"]],
    ["sell-house-as-is-cleveland", ["sell as-is", "sell your house as-is", "as-is sale", "as-is"]],
    ["best-time-to-sell-a-house-in-cleveland", ["best time to sell", "time of year to sell", "seasonality"]],
    ["what-affects-home-value-in-cleveland", ["affects home value", "affect your home's value", "affects your home's value", "what affects"]],
    ["how-to-sell-house-cleveland", ["how to sell a house in cleveland", "how to sell your house", "how to sell"]],
    ["what-determines-your-home-value-in-cleveland", ["determines your home value", "determines home value", "determine your home's value", "comparable sales"]],
    ["cash-vs-traditional-sale", ["cash vs. traditional", "cash vs traditional", "traditional sale", "listing with an agent", "list with an agent"]],
    ["service-areas", ["areas we serve", "neighborhoods we serve", "areas we buy in", "where we buy"]],
  ];
  const LINKS_PER_PAGE = 3;             // at most this many new body links on one page
  const LINK_OK_IN = new Set(["p", "li"]); // only inside a paragraph or a list item
  const LINK_NOT_IN = new Set(["a", "button", "summary", "details", "label", "h1", "h2", "h3", "h4", "h5", "h6", "title", "script", "style",
    "nav", "header", "footer", "blockquote", "figure", "figcaption", "select", "option", "textarea", "form", "noscript", "svg", "code", "pre", "dt"]);
  // v7.1: whole class/id words only ("overview" is not "review")
  const LINK_NOT_CLASS = /(?:^|[\s_-])(?:faq|faqs|accordion|reviews?|testimonials?|quotes?|disclaimer|consent|a2p|cta|btn|button|chb-related|breadcrumbs?|toc)(?=$|[\s_-])/i;
  const A2P_BLOCK = /\bA2P\b|msg (?:&amp;|&|and) data rates|reply stop|sms consent|consent to receive|text messages? from/i;
  const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  /** Adds up to `max` links to `code` (one HTML block) for the wanted targets. Returns { code, added: [{target, anchor, context}] }. */
  function autoLink(code, slug, wanted, max) {
    if (A2P_BLOCK.test(code)) return { code, added: [], skipped: "A2P block (no links allowed)" };
    const added = [];
    // v7.1: links in the Related box / header / footer don't count — the SOP asks for links in the body copy
    const bodyOnly = code.replace(RELATED_RX, "\n").replace(/<nav\b[\s\S]*?<\/nav>/gi, "").replace(/<header\b[\s\S]*?<\/header>/gi, "").replace(/<footer\b[\s\S]*?<\/footer>/gi, "");
    const linked = new Set([...bodyOnly.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1].replace(/^https?:\/\/(www\.)?[^/]+/i, "").replace(/[?#].*$/, "").replace(/^\/+|\/+$/g, "")));
    const todo = wanted.filter(([t]) => t !== slug && !linked.has(t));
    if (!todo.length) return { code, added };
    // walk the HTML once, keep the open-element stack, collect text pieces that may take a link
    const pieces = []; // { start, end } of text a link may go into
    const stack = [];
    const tagRx = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)\b([^>]*)>/g;
    let last = 0, m;
    const ok = () => stack.some((e) => LINK_OK_IN.has(e.tag)) && !stack.some((e) => LINK_NOT_IN.has(e.tag) || LINK_NOT_CLASS.test(e.cls));
    while ((m = tagRx.exec(code))) {
      if (m.index > last && ok()) pieces.push({ start: last, end: m.index });
      last = tagRx.lastIndex;
      if (m[0].startsWith("<!--")) continue;
      const close = m[1] === "/", tag = m[2].toLowerCase(), attrs = m[3] || "";
      if (tag === "script" || tag === "style") { // skip their content entirely
        if (!close) { const endRx = new RegExp(`</${tag}\\s*>`, "gi"); endRx.lastIndex = tagRx.lastIndex; const e = endRx.exec(code); tagRx.lastIndex = last = e ? endRx.lastIndex : code.length; }
        continue;
      }
      if (VOID.has(tag) || /\/\s*$/.test(attrs)) continue;
      if (close) { const i = stack.map((e) => e.tag).lastIndexOf(tag); if (i >= 0) stack.length = i; }
      else stack.push({ tag, cls: ((attrs.match(/\b(?:class|id)\s*=\s*["']([^"']*)["']/gi) || []).join(" ")) });
    }
    // choose matches (first eligible occurrence per target, one link per text piece)
    const usedPieces = new Set(), edits = [];
    for (const [target, phrases] of todo) {
      if (edits.length >= max) break;
      let hit = null;
      for (const ph of phrases) {
        const rx = new RegExp(`(^|[^\\w-])(${reEsc(ph).replace(/\\-/g, "[-\\u2011]")})(?![\\w-])`, "i");
        for (const [pi, pc] of pieces.entries()) {
          if (usedPieces.has(pi)) continue;
          const txt = code.slice(pc.start, pc.end);
          const mm = rx.exec(txt);
          if (mm) { hit = { pi, at: pc.start + mm.index + mm[1].length, len: mm[2].length, ps: pc.start, pe: pc.end }; break; }
        }
        if (hit) break;
      }
      if (!hit) continue;
      usedPieces.add(hit.pi);
      edits.push({ target, ...hit });
    }
    edits.sort((a, b) => b.at - a.at); // apply from the end so earlier positions stay right
    let out = code;
    for (const e of edits) {
      const anchor = out.slice(e.at, e.at + e.len);
      const ctx = clean(decodeText(out.slice(Math.max(e.ps, e.at - 80), e.at) + "[" + anchor + "]" + out.slice(e.at + e.len, Math.min(e.pe, e.at + e.len + 80))));
      out = out.slice(0, e.at) + `<a href="${SITE}/${e.target}">${anchor}</a>` + out.slice(e.at + e.len);
      added.unshift({ target: e.target, anchor, context: ctx });
    }
    return { code: out, added };
  }
  const decodeText = (s) => String(s).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"');
  // ─── v8: mobile speed fixes in the page's own code (SOP-3 steps 4–5) — no text or design changes ───
  // a) the hero's main image is a CSS background → preload it, so the phone fetches it first
  // b) GHL form iframes (each brings ~1.5 MB of Cloudflare bot-check) load after the page has shown,
  //    and lower ones only when scrolled near → the hero isn't fighting them for the connection
  // c) a scroll-reveal class on the HERO keeps the first text invisible until a script runs → removed there only
  const FORM_IFRAME_RX = /(<iframe\b[^>]*?)(?<![\w-])src\s*=\s*"(https:\/\/(?:api|link)\.(?:leadconnectorhq|msgsndr)\.com\/widget\/(?:form|survey|booking)\/[^"]+)"([^>]*>)/gi;
  const FORM_DEFER_JS = `\n<!-- chb-form-defer (v8): GHL forms load right after the page has shown, lower ones when scrolled near (SOP-3) -->\n<script>(function(){var fr=[].slice.call(document.querySelectorAll('iframe[data-chb-src]'));if(!fr.length)return;function go(f){if(!f.getAttribute('src'))f.setAttribute('src',f.getAttribute('data-chb-src'));}function all(){fr.forEach(go);}function start(){if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){go(e.target);io.unobserve(e.target);}});},{rootMargin:'300px 0px'});fr.forEach(function(f){io.observe(f);});}else all();setTimeout(all,8000);}if(document.readyState==='complete')setTimeout(start,1200);else window.addEventListener('load',function(){setTimeout(start,1200);});setTimeout(all,15000);})();</script>\n`;
  function heroBgUrl(code) {
    const css = [...code.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/@media/i.test(rule[1]) || !/(?:^|[\s.,>#])[\w-]*hero[\w-]*/i.test(rule[1].split(",")[0])) continue;
      const u = rule[2].match(/background(?:-image)?\s*:[^;]*url\(\s*['"]?([^'")]+\.(?:jpe?g|png|webp|avif)(?:\?[^'")]*)?)['"]?\s*\)/i);
      if (u) return u[1];
    }
    return null;
  }
  function heroRange(code) { // the first element whose class names a hero; returns [start, end) or null
    const m = /<(section|div|header)\b[^>]*\bclass\s*=\s*["'][^"']*\bhero\b|<(section|div|header)\b[^>]*\bclass\s*=\s*["'][^"']*\b[\w]+-hero\b/i.exec(code);
    if (!m) return null;
    const tag = (m[1] || m[2]).toLowerCase(), rx = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
    rx.lastIndex = m.index; let depth = 0, t;
    while ((t = rx.exec(code))) { depth += t[1] ? -1 : 1; if (depth === 0) return [m.index, rx.lastIndex]; }
    return null;
  }
  function speedFix(code) {
    const notes = []; let out = code;
    // c) reveal class inside the hero
    const r = heroRange(out);
    if (r) {
      const hero = out.slice(r[0], r[1]);
      let n = 0;
      const hero2 = hero.replace(/\bclass\s*=\s*(["'])([^"']*)\1/gi, (all, q, cls) => {
        const keep = cls.split(/\s+/).filter((c) => c && !/(?:^|-)reveal(?:-|$)/i.test(c));
        if (keep.length === cls.split(/\s+/).filter(Boolean).length) return all;
        n++; return `class=${q}${keep.join(" ")}${q}`;
      });
      if (n) { out = out.slice(0, r[0]) + hero2 + out.slice(r[1]); notes.push(`hero text no longer hidden by a scroll-reveal (${n} element(s))`); }
    }
    // a) preload the hero background
    const bg = heroBgUrl(out);
    if (bg && !new RegExp(`rel=["']preload["'][^>]*${reEsc(bg)}|${reEsc(bg)}[^>]*rel=["']preload`, "i").test(out)) {
      const link = `<link rel="preload" as="image" href="${bg}" fetchpriority="high"><!-- chb v8: hero background loads first (SOP-3 step 5) -->\n`;
      const head = out.match(/<head\b[^>]*>/i), dt = out.match(/^\s*<!doctype[^>]*>/i);
      const at = head ? head.index + head[0].length : dt ? dt[0].length : 0;
      out = out.slice(0, at) + (at ? "\n" : "") + link + out.slice(at);
      notes.push(`hero background preloaded: ${bg.split("/").pop()}`);
    }
    // b) defer GHL form iframes
    let f = 0;
    out = out.replace(FORM_IFRAME_RX, (all, pre, url, post) => { f++; return `${pre}data-chb-src="${url}"${post}`; });
    if (f) {
      if (!out.includes("chb-form-defer")) { const b = out.toLowerCase().lastIndexOf("</body>"); out = b >= 0 ? out.slice(0, b) + FORM_DEFER_JS + out.slice(b) : out + FORM_DEFER_JS; }
      notes.push(`${f} GHL form(s) load after the page has shown`);
    }
    return { code: out, notes };
  }
  // v7: one dated comment per changed block (SOP standing rule)
  const stampBlock = (b, what) => {
    const note = `<!-- ${TODAY} chb: ${what} -->\n`;
    if (b.out.includes(note.trim())) return;
    const body = b.out.match(/<body\b[^>]*>/i);
    if (body) { const i = body.index + body[0].length; b.out = b.out.slice(0, i) + "\n" + note + b.out.slice(i); return; }
    const dt = b.out.match(/^\s*<!doctype[^>]*>/i);
    if (dt) { const i = dt[0].length; b.out = b.out.slice(0, i) + "\n" + note + b.out.slice(i); return; }
    b.out = note + b.out;
  };
  // v5: FAQ helpers — read the FAQ the page actually shows (questions + answers) from its HTML
  const FAQ_STOP = new Set("a an the to of in on for and or is are do does can i my me you your we our it if what when how why which with be will should than then that this from at by as get cle home homes buyers buyer cleveland ohio oh house houses sell selling sold".split(" "));
  const faqToks = (s) => new Set(flat(s).split(" ").filter((w) => w.length > 2 && !FAQ_STOP.has(w)));
  const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const decodeHtml = (s) => new DOMParser().parseFromString(String(s || ""), "text/html").body.textContent || "";
  // v6: question text without the toggle icon some FAQ buttons carry ("…Cleveland? +")
  const cleanQ = (s) => clean(s).replace(/[\s+\-−–×✕▾▸▼▲›»⌄⌃]+$/u, "").trim();
  const hasHtml = (code) => /<(section|div|article|main|p|h[1-6])\b/i.test(code.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, ""));
  const pageText = () => { const b = document.getElementById("chbBatchBar"); const t = flat(document.body.innerText || ""); return b ? t.replace(flat(b.innerText), "") : t; };

  // which page is this? its canonical / og:url in the code, else the page name
  function currentSlug(pageName) {
    for (const e of SITE_HOST ? codeEls() : []) {
      const m = codeOf(e).match(new RegExp(`(?:rel=["']canonical["'][^>]*href|property=["']og:url["'][^>]*content)=["']https?:\\/\\/(?:www\\.)?${SITE_HOST.replace(/\./g, "\\.")}\\/?([^"'?#]*)["']`, "i"));
      if (m) return m[1].replace(/\/+$/, "");
    }
    const n = norm(bare(pageName)).replace(/-+/g, "-").replace(/-?clone$/, "");
    const exact = Object.keys(TITLES).find((s) => s === n || s.replace(/-/g, "") === n.replace(/-/g, ""));
    if (exact) return exact;
    const hint = NAME_HINTS.find(([rx]) => rx.test(n));
    return hint ? hint[1] : null;
  }

  // natural size of an image (cached)
  const sizes = new Map();
  const naturalSize = (src) => {
    if (!sizes.has(src)) sizes.set(src, new Promise((res) => { const im = new Image(); const t = setTimeout(() => res(null), 10000); im.onload = () => { clearTimeout(t); res(im.naturalWidth ? { w: im.naturalWidth, h: im.naturalHeight } : null); }; im.onerror = () => { clearTimeout(t); res(null); }; im.src = src; }));
    return sizes.get(src);
  };
  const fileKey = (u) => String(u || "").split("?")[0].split("/").pop();
  // v7: does this block's own CSS give this <img> a height (or a fixed shape)? Then adding height:auto could change it.
  const cssSetsImgHeight = (code, tag) => {
    if (/\bstyle\s*=\s*["'][^"']*(?:height|aspect-ratio|object-fit)/i.test(tag)) return true;
    const cls = ((tag.match(/\bclass\s*=\s*["']([^"']*)["']/i) || [])[1] || "").split(/\s+/).filter(Boolean);
    const id = (tag.match(/\bid\s*=\s*["']([^"']*)["']/i) || [])[1];
    const css = [...code.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = rule[1], body = rule[2];
      if (!/(?:^|[;\s])(?:height|max-height|min-height|aspect-ratio|object-fit)\s*:/i.test(body)) continue;
      if (/(^|[\s>+~,(])img\b/i.test(sel) || cls.some((c) => new RegExp(`\\.${c.replace(/[^\w-]/g, "")}(?![\\w-])`).test(sel)) || (id && sel.includes("#" + id))) return true;
    }
    return false;
  };
  const shownOnCanvas = (src) => [...document.querySelectorAll("img")].filter((im) => !im.closest("#chbBatchBar") && fileKey(im.getAttribute("src")) === fileKey(src))
    .map((im) => im.getBoundingClientRect()).find((r) => r.width > 2 && r.height > 2) || null;

  async function planPage(pageName) {
    const plan = [], pageNotes = [];
    const slug = currentSlug(pageName);
    const blocks = codeEls().map((e) => ({ id: e.id, before: codeOf(e), out: codeOf(e), notes: [] }));
    // "on the page" = in the canvas text OR in the page's own HTML (scripts/styles left out)
    const text = pageText() + " " + flat(blocks.map((b) => b.before.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")).join(" "));

    // 1 + 2 swaps (img src, srcset, CSS url(...))
    for (const b of blocks) for (const [id, url] of swaps) {
      const re = new RegExp(`https?:\\/\\/[^"'\\s()<>]*?${id}\\.(?:png|jpe?g|svg|webp)`, "gi");
      const n = (b.out.match(re) || []).length;
      if (n) { b.out = b.out.replace(re, url); b.notes.push(`${HEAVY[id] !== undefined ? "WebP" : "footer logo"} ${id.slice(0, 8)}…×${n}`); stampBlock(b, `image ${id.slice(0, 8)}… swapped for WebP (SOP-3 step 2)`); }
    }
    for (const id of skippedHeavy) if (blocks.some((b) => b.out.includes(id))) pageNotes.push(`heavy JPG ${id.slice(0, 8)}… is here but has no WebP URL yet (run heavy-jpgs-to-webp.mjs)`);
    const allStore = JSON.stringify(getStore()?.elements || []);
    for (const id of Object.keys(SWAPS)) if (allStore.includes(id) && !blocks.some((b) => b.before.includes(id))) pageNotes.push(`${id.slice(0, 8)}… is in a GHL image element, not a code block — change that image by hand`);

    // 3 width/height
    if (FIX.widthHeight) for (const b of blocks) {
      const tags = [...b.out.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
      let added = 0;
      for (const tag of new Set(tags)) {
        if (/\bwidth\s*=/i.test(tag) && /\bheight\s*=/i.test(tag)) continue;
        const src = (tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i) || [])[1];
        if (!src || /^data:/i.test(src) || /\{\{|\$\{/.test(src)) continue;
        const nat = await naturalSize(src.replace(/&amp;/g, "&"));
        if (!nat || nat.w < 2) { b.notes.push(`size? ${fileKey(src).slice(0, 24)}`); continue; }
        // measure on the canvas by the ORIGINAL file (the page still shows the old one before a swap)
        const orig = (b.before.match(new RegExp(`<img\\b[^>]*>`, "gi")) || [])[tags.indexOf(tag)] || tag;
        const origSrc = (orig.match(/\bsrc\s*=\s*["']([^"']+)["']/i) || [])[1] || src;
        const r = shownOnCanvas(origSrc) || shownOnCanvas(src);
        let naturalShape;
        if (r) naturalShape = Math.abs(r.width / r.height - nat.w / nat.h) / (nat.w / nat.h) < 0.03;
        else if (cssSetsImgHeight(b.out, tag)) { pageNotes.push(`image not visible on the canvas and its CSS sets a height, left as is: ${fileKey(src).slice(0, 40)}`); continue; }
        else naturalShape = true; // v7: no height rule for it in the block's CSS → it shows at its natural shape
        // add only what is missing; keep an existing width or height and match the other to the real shape
        const hasW = (tag.match(/\bwidth\s*=\s*["']?(\d+)/i) || [])[1], hasH = (tag.match(/\bheight\s*=\s*["']?(\d+)/i) || [])[1];
        const W = hasW ? Number(hasW) : hasH ? Math.round(Number(hasH) * nat.w / nat.h) : nat.w;
        const H = hasH ? Number(hasH) : Math.round(W * nat.h / nat.w);
        let t2 = tag.replace(/<img\b/i, `<img${hasW ? "" : ` width="${W}"`}${hasH ? "" : ` height="${H}"`}`);
        if (naturalShape && !/\bstyle\s*=\s*["'][^"']*height/i.test(t2)) t2 = /\bstyle\s*=\s*"/i.test(t2) ? t2.replace(/\bstyle\s*=\s*"/i, 'style="height:auto;') : t2.replace(/<img\b/i, '<img style="height:auto"');
        if (t2 !== tag) { b.out = b.out.split(tag).join(t2); added++; }
      }
      if (added) { b.notes.push(`width/height×${added}`); stampBlock(b, `width/height added to ${added} image(s) (SOP-3 step 3)`); }
    }

    // 3c v8 mobile speed fixes, in every page block (header/footer blocks excluded)
    if (FIX.speed) for (const b of blocks) {
      if (isLayoutBlock(b.out) || !hasHtml(b.out)) continue;
      const r = speedFix(b.out);
      if (r.notes.length) { b.out = r.code; b.notes.push("speed: " + r.notes.join(" · ")); stampBlock(b, `mobile speed: ${r.notes.join("; ")} (SOP-3)`); }
    }

    // main content block = the last code block with page content (not header/footer/schema-only)
    const content = [...blocks].reverse().find((b) => !isLayoutBlock(b.before) && hasHtml(b.before) && words(b.before) >= 80);
    if (slug && FREEZE[slug] && new Date() < new Date(FREEZE[slug])) {
      pageNotes.push(`SOP-8 test page — no page edits until ${FREEZE[slug]} (a shared footer still updates)`);
      return { plan: [], pageNotes, slug };
    }

    // v4: Related box sitting inside a quote/article/figure → move it to the right place
    if (FIX.moveRelated) for (const b of blocks) {
      const m = b.out.match(RELATED_RX); if (!m) continue;
      const inside = openTags(b.out, m.index);
      if (!inside.length) { pageNotes.push(`related box is in a good place (${b.id})`); continue; }
      b.out = b.out.slice(0, m.index) + "\n" + b.out.slice(m.index + m[0].length);
      appendTo(b, "\n" + m[0].trim() + "\n");
      b.notes.push(`related box moved out of <${inside.join("/")}>`);
    }
    for (const b of blocks) { const i = b.out.indexOf("chb-faq-extra"); if (i >= 0 && openTags(b.out, i).length) pageNotes.push(`chb-faq-extra box is inside <${openTags(b.out, i).join("/")}> (${b.id}) — left for the FAQ cleanup`); }

    // v6.2: FAQ EXACT — schema = the FAQ list the page shows, read from its real markup only (no headings, no guessing)
    if (FIX.faqExact) {
      const PLACE = new Set("brook park brooklyn parma lakewood tremont ohio city west side cuyahoga county heights old seven hills berea 2026 2025".split(" "));
      const coreToks = (s) => new Set([...faqToks(s)].filter((w) => !PLACE.has(w)));
      const repeatQ = (a, b) => { if (flat(a) === flat(b)) return true; const A = coreToks(a), B = coreToks(b); if (!A.size || !B.size) return false; let n = 0; A.forEach((w) => { if (B.has(w)) n++; }); return n >= 2 && n / Math.max(A.size, B.size) >= 0.6; };
      // v6.2.1: same question with singular/plural words ("month" / "months") → only a NOTE for a person, never removed
      const stem = (w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
      const nearQ = (a, b) => { const A = new Set([...coreToks(a)].map(stem)), B = new Set([...coreToks(b)].map(stem)); if (!A.size || !B.size) return false; let n = 0; A.forEach((w) => { if (B.has(w)) n++; }); return n >= 2 && n / Math.max(A.size, B.size) >= 0.6; };
      const FAQ_AREA = (n) => !!n.closest('.chb-faq-extra, [id*="faq" i], [class*="faq" i], [aria-labelledby*="faq" i]');
      const readFaq = (html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        doc.querySelectorAll("script, style, nav.chb-related").forEach((n) => n.remove());
        const items = [];
        const push = (q, a, extra) => { q = cleanQ(q); a = clean(a); if (!q || !a || !/\?$/.test(q) || q.length > 200) return; if (items.some((i) => flat(i.q) === flat(q))) return; items.push({ q, a, extra }); };
        // A) accordion buttons + the answer element right under them
        for (const btn of doc.querySelectorAll('button[onclick*="toggleFaq"], button[class*="faq-btn"], button[class*="faq-q"]')) {
          const qEl = btn.querySelector('[class*="faq-q"]') || btn.querySelector("span") || btn;
          const ans = btn.nextElementSibling;
          if (ans) push(qEl.textContent, ans.textContent, false);
        }
        // B) <details><summary> inside an FAQ area or the extra box
        for (const d of doc.querySelectorAll("details")) {
          const s = d.querySelector("summary"); if (!s || !FAQ_AREA(d)) continue;
          push(s.textContent, d.textContent.replace(s.textContent, ""), !!d.closest(".chb-faq-extra"));
        }
        return [...items.filter((i) => !i.extra), ...items.filter((i) => i.extra)];
      };
      const allHtml = () => blocks.map((x) => x.out).join("\n");
      // a) extra box: drop only real repeats of the page's own FAQ list
      const mainList = readFaq(allHtml()).filter((i) => !i.extra);
      for (const b of blocks) {
        const sm = b.out.match(/\n?<!-- chb-faq-extra[^>]*-->\n?<section class="chb-faq-extra"[\s\S]*?<\/section>\n?/);
        if (!sm || !mainList.length) continue;
        let sec = sm[0]; const removed = [];
        for (const dm of [...sm[0].matchAll(/[ \t]*<details\b[\s\S]*?<\/details>\n?/gi)]) {
          const q = cleanQ(decodeHtml((dm[0].match(/<summary[^>]*>([\s\S]*?)<\/summary>/i) || [])[1] || ""));
          const hit = mainList.find((m) => repeatQ(m.q, q));
          if (hit) { sec = sec.replace(dm[0], ""); removed.push(`"${q}" = "${hit.q}"`); }
          else { const near = mainList.find((m) => nearQ(m.q, q)); if (near) pageNotes.push(`FAQ extra box: "${q}" looks like the page's "${near.q}" — kept; check by hand (remove it in the builder if it is the same question)`); }
        }
        if (removed.length) {
          const left = /<details\b/i.test(sec);
          b.out = b.out.replace(sm[0], left ? sec : "\n");
          b.notes.push(`FAQ extra box: removed ${removed.length} repeat(s) [${removed.join(" · ")}]${left ? "" : " — empty box removed"}`);
        }
      }
      // b) schema = what the page shows
      const shown = readFaq(allHtml());
      const key = (q, a) => flat(q) + "=" + flat(a);
      let hasSchema = false;
      if (!shown.length) pageNotes.push("FAQ: no accordion / <details> FAQ list found on this page — schema left as is");
      else for (const b of blocks) for (const m of [...b.out.matchAll(/(<script[^>]*application\/ld\+json[^>]*>)([\s\S]*?)(<\/script>)/gi)]) {
        let data; try { data = JSON.parse(m[2]); } catch { continue; }
        const nodes = [].concat(data, data?.["@graph"] || []).flat().filter((n) => n && /FAQPage/.test([].concat(n["@type"]).join(" ")));
        if (!nodes.length) continue;
        hasSchema = true;
        let changed = false;
        for (const node of nodes) {
          const qs = [].concat(node.mainEntity || []);
          if (qs.map((q) => key(q?.name, q?.acceptedAnswer?.text)).join("|") === shown.map((i) => key(i.q, i.a)).join("|")) continue;
          node.mainEntity = shown.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } }));
          changed = true;
          b.notes.push(`FAQ schema = the page: ${qs.length} → ${shown.length} [${shown.map((i) => `"${i.q}"`).join(" · ")}]`);
        }
        if (changed) b.out = b.out.replace(m[0], m[1] + "\n" + JSON.stringify(data, null, 2) + "\n" + m[3]);
      }
      if (shown.length && !hasSchema) pageNotes.push(`FAQ: ${shown.length} visible question(s) but no FAQ schema on this page (left as is)`);
    }

    // 5 FAQ: schema questions that are not on the page
    if (FIX.faq) for (const b of blocks) {
      for (const m of b.out.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
        let data; try { data = JSON.parse(m[1]); } catch { continue; }
        const nodes = [].concat(data, data?.["@graph"] || []).flat().filter((n) => n && /FAQPage/.test([].concat(n["@type"]).join(" ")));
        for (const node of nodes) {
          const qs = [].concat(node.mainEntity || []);
          const missing = qs.filter((q) => { const f = flat(q?.name); return f && !text.includes(f) && !(f.length > 40 && text.includes(f.slice(0, 40))); });
          if (!missing.length) continue;
          if (missing.length > FAQ_MAX_ADD && FAQ_MODE !== "remove") {
            pageNotes.push(`FAQ: ${missing.length} of ${qs.length} schema questions aren't worded the same on the page — left for a person to check (not added): ${missing.map((q) => `"${q.name}"`).join(" · ")}`);
            continue;
          }
          if (FAQ_MODE === "remove") {
            node.mainEntity = qs.filter((q) => !missing.includes(q));
            b.out = b.out.replace(m[1], "\n" + JSON.stringify(data, null, 2) + "\n");
            b.notes.push(`FAQ schema: removed ${missing.length} question(s) not on the page`);
            continue;
          }
          const answer = (q) => { const a = q?.acceptedAnswer?.text || ""; return /</.test(a) ? a : esc(a); };
          // add them next to the page's own FAQ (<details> list) if there is one, copying its markup
          const host = blocks.find((x) => /<details\b/i.test(stripLayout(x.out)) && !isLayoutBlock(x.out));
          if (host) {
            const all = [...host.out.matchAll(/<details\b[\s\S]*?<\/details>/gi)]; const last = all[all.length - 1];
            const d = last[0];
            const open = d.match(/^<details\b[^>]*>/i)[0].replace(/\sopen(=["'][^"']*["'])?/i, "");
            const sOpen = (d.match(/<summary\b[^>]*>/i) || ["<summary>"])[0];
            const sInner = d.slice(d.indexOf(sOpen) + sOpen.length, d.search(/<\/summary>/i));
            const oldQ = sInner.replace(/<[^>]*>/g, "").trim();
            const rest = d.slice(d.search(/<\/summary>/i) + 10, d.search(/<\/details>\s*$/i));
            const wrap = (rest.match(/^\s*(<div\b[^>]*>)/i) || [])[1];
            const pOpen = (rest.match(/<p\b[^>]*>/i) || ["<p>"])[0];
            const items = missing.map((q) => `\n${open}${sOpen}${oldQ && sInner.includes(oldQ) ? sInner.replace(oldQ, esc(q.name)) : esc(q.name)}</summary>${wrap ? wrap : ""}${pOpen}${answer(q)}</p>${wrap ? "</div>" : ""}</details>`).join("");
            const at = last.index + d.length;
            host.out = host.out.slice(0, at) + items + host.out.slice(at);
            host.notes.push(`FAQ: added ${missing.length} question(s) from the schema: ${missing.map((q) => `"${q.name}"`).join(", ")}`);
          } else if (content) {
            appendTo(content, `\n<!-- chb-faq-extra (Nov 18): questions from the FAQ schema, now also on the page -->\n<section class="chb-faq-extra" style="max-width:900px;margin:32px auto;padding:0 20px">\n${missing.map((q) => `  <details style="border-bottom:1px solid rgba(200,164,74,.3);padding:12px 0"><summary style="cursor:pointer;font-weight:700">${esc(q.name)}</summary><p>${answer(q)}</p></details>`).join("\n")}\n</section>\n`);
            content.notes.push(`FAQ: added ${missing.length} question(s) from the schema (no FAQ list found, new box): ${missing.map((q) => `"${q.name}"`).join(", ")}`);
          } else pageNotes.push(`FAQ: ${missing.length} schema question(s) not on the page, but no content block to add them to`);
        }
      }
    }

    // 3b v7 body links from words already on the page
    if (FIX.autoLinks && slug && content) {
      const LKEY = KEY + (DRY_RUN ? ":dry" : "") + ":links";
      let counts = {}; try { counts = JSON.parse(localStorage.getItem(LKEY) || "{}"); } catch {}
      const wanted = LINK_WORDS.filter(([t]) => (counts[t] || []).includes(slug) || (counts[t]?.length || 0) < MAX_LINKS_PER_TARGET); // a re-planned page keeps its own share
      const r = autoLink(content.out, slug, wanted, LINKS_PER_PAGE);
      if (r.skipped) pageNotes.push(`body links: ${r.skipped}`);
      if (r.added.length) {
        content.out = r.code;
        for (const a of r.added) { counts[a.target] = counts[a.target] || []; if (!counts[a.target].includes(slug)) counts[a.target].push(slug); }
        localStorage.setItem(LKEY, JSON.stringify(counts));
        content.notes.push(`body links ×${r.added.length}: ` + r.added.map((a) => `→ /${a.target} on "${a.anchor}" (…${a.context}…)`).join(" | "));
        stampBlock(content, `body links added on existing words: ${r.added.map((a) => a.anchor + " → /" + a.target).join(", ")} (SOP-1 step 5)`);
      }
    }

    // 4 related links
    if (FIX.relatedLinks && slug && RELATED[slug]) {
      if (blocks.some((b) => b.before.includes("chb-related"))) pageNotes.push("related links box already on this page");
      else if (!content) pageNotes.push("no content block for the related links box");
      else {
        const links = [...new Set(RELATED[slug].links)].filter((s) => s !== slug && TITLES[s]);
        const li = links.map((s) => `    <li><a href="${SITE}/${s}">${esc(TITLES[s])}</a></li>`).join("\n");
        appendTo(content, `\n<!-- chb-related (Nov 18): internal links to related pages -->\n<style>.chb-related{max-width:900px;margin:40px auto;padding:22px 24px;border-top:2px solid #C8A44A;font-family:'DM Sans',Arial,sans-serif}.chb-related h2{font-size:20px;margin:0 0 12px}.chb-related ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px 24px}.chb-related a{color:#9A7220;font-weight:600;text-decoration:none}.chb-related a:hover{text-decoration:underline}</style>\n<nav class="chb-related" aria-label="${esc(RELATED[slug].heading)}">\n  <h2>${esc(RELATED[slug].heading)}</h2>\n  <ul>\n${li}\n  </ul>\n</nav>\n`);
        content.notes.push(`related links ×${links.length}: ${links.join(", ")}`);
      }
    } else if (FIX.relatedLinks && !slug) pageNotes.push("page address not found — no related links box");

    for (const b of blocks) if (b.out !== b.before) plan.push({ id: b.id, before: b.before, out: b.out, notes: b.notes.join(" · ") });
    return { plan, pageNotes, slug };
  }


  // ── FOOTER SCHEMA: insert one JSON-LD line after "description" in the #business schema ──
  function swapLogo(code) { // (name kept from the base script) returns { out, n }
    if (!BIZ_RX.test(code)) return { out: code, n: 0 };
    let out = code, n = 0;
    if (!/"disambiguatingDescription"/.test(out)) {
      const m = out.match(/^([ \t]*)"description"\s*:\s*"[^"]*",[ \t]*\r?\n/m);
      if (m) { out = out.replace(m[0], m[0] + m[1] + DISAMB + "\n" + m[1] + HASMAP + "\n"); n++; }
    }
    if (!/operates only at clehomebuyers\.com/.test(out)) {
      const d = out.match(/<p class="chb-ft-disclosure">[\s\S]*?<\/p>/);
      if (d) { out = out.replace(d[0], d[0] + "\n    " + AFFIL); n++; }
    }
    if (!n) return { out: code, n: 0 };
    try { JSON.parse(out.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); } catch (e) { console.warn("schema would not parse after the edit — block left alone", e); return { out: code, n: 0 }; }
    const note = `<!-- ${TODAY} chb: identity update — schema "disambiguatingDescription" + "hasMap" (our own Google Maps listing), and one visible footer line under the license disclosure: "CLE Home Buyers operates only at clehomebuyers.com and (216) 777-4150. We are not affiliated with any other business using a similar name." (Google kept mixing this business with a similarly named company.) -->\n`;
    return { out: note + out, n };
  }
  const kindOf = (code) => { const m = code.match(LAYOUT_RX); return m ? (m[1].toLowerCase() === "chb-ft" ? "footer" : m[1].toLowerCase()) : "?"; };

  // ═══════════════════════════════ RUN ═══════════════════════════════
  const progress = JSON.parse(localStorage.getItem(KEY) || "{}"); // { pageName: "done" }  (real run)
  const DKEY = KEY + ":dry"; // dry run: { rows: [...report rows], seen: [...shared block ids] }
  let dry = { rows: [], seen: [] };
  try { dry = JSON.parse(localStorage.getItem(DKEY) || "null") || dry; } catch {}
  const report = [];
  const backupAll = {};
  const done = (page, result, extra = {}) => { report.push({ page, result, ...extra }); console.log(`[${page}] ${result}`); };

  say("Reading this website's page list…");
  const all = await listPages();
  if (!all || !all.length) { say("Couldn't open the page list (the page name in the top bar). Stopped — nothing changed."); return; }
  let pages = ONLY_PAGES.length ? all.filter((n) => ONLY_PAGES.some((w) => norm(w) === norm(n))) : all;
  if (TEST_FIRST) {
    pages = pages.filter((n) => TEST_PAGES.some((rx) => rx.test(norm(n).replace(/-/g, " "))));
    if (!pages.length) { say("TEST_FIRST: no test page (Parma / Service Areas) in this website — nothing to do here. Open the website that has them, or run with --set TEST_FIRST=false."); stopBtn.textContent = "Close"; onStop = () => { window.__chbBatchOff?.(); bar.remove(); }; return console.log("TEST_FIRST: no test page in this website."); }
  }
  console.log(`${pages.length} page(s):`, pages);
  if (!DRY_RUN && !confirm(`REAL RUN on ${pages.length} page(s) of this website:\n\n${pages.join("\n")}\n\nFooter block: 2 schema lines (disambiguatingDescription, hasMap) + 1 visible line under the license disclosure ("operates only at clehomebuyers.com and (216) 777-4150 … not affiliated …"), then the page is saved and PUBLISHED. Tremont and Ohio City are skipped.\n\nGo?`)) { bar.remove(); return console.log("Cancelled — nothing changed."); }

  let stoppedAt = null;
  const changedThisRun = new Set(); // block ids written (real run) — shared headers
  const seenBlockIds = new Set(); // dry run: blocks already counted on an earlier page (global sections)
  const dryDone = new Set();
  if (DRY_RUN && dry.rows.length) {
    const last = dry.rows[dry.rows.length - 1].page;
    if (confirm(`An earlier DRY RUN stopped after ${dry.rows.length} page(s) (last: "${last}").\n\nOK = continue from the next page\nCancel = start the dry run over`)) {
      dry.rows.forEach((r) => { report.push(r); dryDone.add(r.page); });
      dry.seen.forEach((id) => seenBlockIds.add(id));
      console.log(`Continuing the dry run — ${dryDone.size} page(s) already checked.`);
    } else dry = { rows: [], seen: [] };
  }
  const saveDry = () => { if (DRY_RUN) try { localStorage.setItem(DKEY, JSON.stringify({ rows: report, seen: [...seenBlockIds] })); } catch {} };
  for (const [i, page] of pages.entries()) {
    if (stopAsked) { stoppedAt = "you pressed Stop"; break; }
    if (!DRY_RUN && progress[page] === "done") { done(page, "done in an earlier run — skipped"); continue; }
    if (DRY_RUN && dryDone.has(page)) continue;
    say(`${DRY_RUN ? "DRY RUN · " : ""}Page ${i + 1}/${pages.length}: <b>${page}</b> — opening…`);
    const sw = await switchTo(page);
    if (sw === "unsaved-box") { stoppedAt = `"${page}": the builder asked about UNSAVED changes on the page before — stopped so nothing is lost or saved by mistake`; break; }
    if (!sw) { stoppedAt = `couldn't open "${page}"`; break; }
    await wait(800);
    say(`${DRY_RUN ? "DRY RUN · " : ""}Page ${i + 1}/${pages.length}: <b>${page}</b> — waiting for the images, then measuring…`);
    await until(() => [...document.querySelectorAll("img")].every((im) => im.complete), 8000, 400);
    { // ── logo swap ──
      const els = codeEls();
      const slug = currentSlug(page);
      const frozenByName = /tremont|ohio.?city/.test(norm(page)) && new Date() < new Date("2026-12-23"); // canonical was removed from these blocks on Nov 28, so the name is checked too
      if ((slug && FREEZE[slug] && new Date() < new Date(FREEZE[slug])) || frozenByName) { done(page, `SOP-8 test page (freeze through Dec 22) — skipped`); saveDry(); continue; }
      const layout = els.filter((e) => LAYOUT_RX.test(codeOf(e)));
      const plan = layout.map((e) => { const before = codeOf(e); const r = swapLogo(before); return { id: e.id, kind: kindOf(before), before, out: r.out, n: r.n }; }).filter((p) => p.n);
      const otherBiz = els.filter((e) => !LAYOUT_RX.test(codeOf(e)) && BIZ_RX.test(codeOf(e)) && /"@type"\s*:\s*"LocalBusiness"/.test(codeOf(e))).map((e) => e.id);
      if (otherBiz.length) console.log(`  [${page}] note: #business LocalBusiness schema also in non-footer block(s) ${otherBiz.join(", ")} — NOT changed`);
      if (!layout.length) console.log(`  [${page}] note: no footer code block found`);
      const summary = plan.map((p) => `${p.kind} ${p.id}: ${p.n} change(s)`).join(" | ");
      if (!plan.length) {
        const shared = layout.map((e) => e.id).filter((id) => changedThisRun.has(id));
        if (!DRY_RUN && shared.length) {
          pauseLabel = `Page ${i + 1}/${pages.length}: <b>${page}</b>`;
          say(`${pauseLabel} — uses a shared block changed earlier — saving + publishing (no edit)…`);
          const sp = await saveAndPublish();
          done(page, `republished — shared ${shared.join(", ")} (no edit): ${sp}`);
          if (!/^saved( \+ published)?$/.test(sp)) { stoppedAt = `"${page}" — ${sp}`; break; }
        } else done(page, layout.length ? "nothing to change (line already there, or no #business schema in the footer)" : "nothing to change (no footer block)");
        if (!DRY_RUN) { progress[page] = "done"; localStorage.setItem(KEY, JSON.stringify(progress)); }
        saveDry(); continue;
      }
      if (DRY_RUN) {
        const sharedBefore = plan.filter((p) => seenBlockIds.has(p.id)).map((p) => p.id);
        plan.forEach((p) => seenBlockIds.add(p.id));
        done(page, `would change ${plan.length} block(s)${slug ? " (/" + slug + ")" : ""}${sharedBefore.length === plan.length ? " — only shared blocks (changed on an earlier page; this page is then republished)" : ""}`, { changes: summary });
        for (const p of plan) {
          console.groupCollapsed(`  ${page} · ${p.kind} ${p.id} — +1 schema line`);
          console.log("ADD (schema, after description):\n  " + DISAMB + "\n  " + HASMAP + "\nADD (visible, under the license disclosure):\n  " + AFFIL);
          console.groupEnd();
        }
        saveDry(); continue;
      }
      // REAL: back up, write block by block (a block shared with an earlier page is already done), save + publish
      const todo = plan.filter((p) => !changedThisRun.has(p.id));
      backupAll[page] = Object.fromEntries(todo.map((p) => [p.id, p.before]));
      try { localStorage.setItem(`${KEY}:backup:${page}`, JSON.stringify(backupAll[page])); } catch {}
      let bad = null, written = 0;
      for (const p of todo) {
        say(`Page ${i + 1}/${pages.length}: <b>${page}</b> — adding the schema line in ${p.kind} ${p.id}…`);
        const r = await writeBlock(p.id, p.out);
        if (r !== "OK") { bad = `${p.id}: ${r}`; break; }
        changedThisRun.add(p.id); written++;
      }
      if (bad && !written && /not on screen/.test(bad)) { done(page, "SKIPPED — block not found on the canvas, nothing written (run again later)", { problem: bad }); continue; }
      if (bad) { done(page, "STOPPED — not saved", { problem: bad }); stoppedAt = `"${page}" — ${bad}. The page was NOT saved: reload the builder to drop the half-done edit`; break; }
      pauseLabel = `Page ${i + 1}/${pages.length}: <b>${page}</b>`;
      say(`${pauseLabel} — saving + publishing…`);
      const sp = await saveAndPublish();
      done(page, `schema line added (${summary}): ${sp}`, { changes: summary });
      if (!/^saved( \+ published)?$/.test(sp)) { stoppedAt = `"${page}" — ${sp}`; break; }
      progress[page] = "done"; localStorage.setItem(KEY, JSON.stringify(progress));
      continue;
    }
    const { plan, pageNotes, slug } = await planPage(page);
    for (const n of pageNotes) console.log(`  [${page}] note: ${n}`);
    if (!plan.length) {
      const shared = codeEls().map((e) => e.id).filter((id) => changedThisRun.has(id));
      if (!DRY_RUN && REPUBLISH_SHARED && shared.length) {
        pauseLabel = `Page ${i + 1}/${pages.length}: <b>${page}</b>`;
        say(`${pauseLabel} — uses the changed shared header — saving${PUBLISH ? " + publishing" : ""} (no edit)…`);
        const sp = await saveAndPublish();
        done(page, `republished — uses shared ${shared.join(", ")} (no edit): ${sp}`);
        if (!/^saved( \+ published)?$/.test(sp)) { stoppedAt = `"${page}" — ${sp}`; break; }
      } else done(page, "nothing to change", { notes: pageNotes.join(" · ") });
      if (!DRY_RUN) { progress[page] = "done"; localStorage.setItem(KEY, JSON.stringify(progress)); }
      saveDry();
      continue;
    }
    const summary = plan.map((p) => `${p.id}: ${p.notes}`).join(" | ");
    if (DRY_RUN) {
      // a GLOBAL section (the header) shows up on every page in a dry run, because
      // nothing is saved; in the real run it is fixed on the first page only.
      const shared = plan.filter((p) => seenBlockIds.has(p.id)).map((p) => p.id);
      plan.forEach((p) => seenBlockIds.add(p.id));
      done(page, `would change ${plan.length} block(s)${slug ? " (/" + slug + ")" : ""}` + (shared.length === plan.length ? ` — only shared blocks (edited on an earlier page; ${REPUBLISH_SHARED ? "this page is then republished, no edit" : "not republished"})` : ""), { changes: summary, notes: pageNotes.join(" · ") });
      for (const p of plan) {
        const before = new Set(p.before.split("\n").map((l) => l.trim()));
        console.groupCollapsed(`  ${page} · ${p.id} — ${p.notes}  (new lines)`);
        p.out.split("\n").map((l) => l.trim()).filter((l) => l && !before.has(l)).forEach((l) => console.log(l.length > 200 ? l.slice(0, 200) + " …" : l));
        console.groupEnd();
      }
      saveDry();
      continue;
    }
    // REAL: back up this page first, then edit block by block
    backupAll[page] = Object.fromEntries(plan.map((p) => [p.id, p.before]));
    try { localStorage.setItem(`${KEY}:backup:${page}`, JSON.stringify(backupAll[page])); } catch {}
    let bad = null, written = 0;
    for (const p of plan) {
      say(`Page ${i + 1}/${pages.length}: <b>${page}</b> — writing ${p.id}…`);
      const r = await writeBlock(p.id, p.out);
      if (r !== "OK") { bad = `${p.id}: ${r}`; break; }
      changedThisRun.add(p.id); written++;
    }
    // v6.1: nothing written yet and the block just can't be found → skip this page, go on (it is NOT marked done)
    if (bad && !written && /not on screen/.test(bad)) { done(page, "SKIPPED — block not found on the canvas, nothing written (run again later)", { problem: bad }); continue; }
    if (bad) { done(page, "STOPPED — not saved", { problem: bad }); stoppedAt = `"${page}" — ${bad}. The page was NOT saved: reload the builder to drop the half-done edit`; break; }
    pauseLabel = `Page ${i + 1}/${pages.length}: <b>${page}</b>`;
    say(`${pauseLabel} — saving${PUBLISH ? " + publishing" : ""}…`);
    const sp = await saveAndPublish();
    done(page, sp, { changes: summary });
    if (!/^saved( \+ published)?$/.test(sp)) { stoppedAt = `"${page}" — ${sp}`; break; }
    progress[page] = "done"; localStorage.setItem(KEY, JSON.stringify(progress));
  }

  if (DRY_RUN && !stoppedAt) localStorage.removeItem(DKEY); // finished → next dry run starts fresh
  console.table(report);
  if (!DRY_RUN && Object.keys(backupAll).length) {
    // copy() only exists while a pasted script first runs — not after it has waited,
    // so the backup is kept in this browser and handed to you as one command.
    window.chbBatchBackup = backupAll;
    try { localStorage.setItem(`${KEY}:backup:all`, JSON.stringify(backupAll)); } catch {}
    console.log("%cBACKUP kept in this browser. To copy it, type this in the Console and press Enter:%c  copy(chbBatchBackup)", "font-weight:bold;color:#b91c1c", "font-weight:bold;font-family:monospace");
  }
  if (skippedHeavy.length) console.log(`%c${skippedHeavy.length} heavy JPG swap(s) skipped: no WebP URL yet. Run image-kit\\heavy-jpgs-to-webp.mjs, then this script again.`, "color:#b45309;font-weight:bold");
  const changed = report.filter((r) => /would change|saved/.test(r.result) && !/only shared blocks|republished/.test(r.result)).length;
  const republished = report.filter((r) => /^republished/.test(r.result) || /only shared blocks.*then republished/.test(r.result)).length;
  { const sw = report.filter((r) => /would change|schema line added/.test(r.result)).length, rp = report.filter((r) => /^republished/.test(r.result)).length, miss = report.filter((r) => /STOPPED|SKIPPED/.test(r.result)).length;
    say(stoppedAt ? `<b>Stopped:</b> ${stoppedAt}.<br>${report.length} page(s) handled before that — see the Console table.`
      : `<b>${DRY_RUN ? "DRY RUN finished" : "Finished"}${TEST_FIRST ? " (test pages only)" : ""}.</b> ${sw} page(s) ${DRY_RUN ? "would get" : "got"} the schema line · ${rp} republished for a shared block · ${report.length - sw - rp - miss} with nothing to change / frozen${miss ? ` · ${miss} skipped or stopped` : ""}. Details: Console table.`);
    stopBtn.textContent = "Close"; onStop = () => { window.__chbBatchOff?.(); bar.remove(); }; return; }
  say(stoppedAt
    ? `<b>Stopped:</b> ${stoppedAt}.<br>${report.length} page(s) handled before that — see the Console table.`
    : `<b>${DRY_RUN ? "DRY RUN finished" : "Finished"}.</b> ${changed} page(s) ${DRY_RUN ? "would change" : "changed"} · ${republished} ${DRY_RUN ? "would be" : ""} republished for the shared header · ${report.length - changed - republished} with nothing to change. ${DRY_RUN ? "Set DRY_RUN = false to do it." : ""}`);
  stopBtn.textContent = "Close";
  onStop = () => { window.__chbBatchOff?.(); bar.remove(); };
})();
