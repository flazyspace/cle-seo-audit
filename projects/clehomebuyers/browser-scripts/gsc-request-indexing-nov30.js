/* gsc-request-indexing-nov30.js — v6 settings for Nov 30, 2026 (base: gsc-request-indexing.js v6, Nov 24) · CLE Home Buyers · Search Console "Request indexing", one by one
   Does in the Search Console page exactly what you would do by hand, slowly:
     type the address in "Inspect any URL" → wait for the result → "Request indexing"
     → wait for "Indexing requested" → "Got it" → pause → next.
   It does NOT get around Google's daily limit: when Search Console says "Quota exceeded"
   it stops and remembers where it was. Run it again tomorrow — it skips what's done.

   SAFE: DRY_RUN = true first → it only INSPECTS (no "Request indexing" click) and tells
   you whether it can find the search box, the result and the button. Send me the output.
   Then DRY_RUN = false.

   HOW TO RUN: Chrome → https://search.google.com/search-console?resource_id=sc-domain:clehomebuyers.com
   (the clehomebuyers.com property open, any report) → F12 → Console → paste → Enter.
   Keep the tab in front while it runs (Chrome slows background tabs). Gold bar → Stop.
   v2: works with Search Console's "Trusted Types" security (v1 stopped with "requires
       'TrustedHTML' assignment"); the bar is built without innerHTML. Shows the page it
       is running on if it's the wrong one.
   v3: when the window is narrow (DevTools docked at the side) Search Console hides the
       "Inspect any URL" box behind the magnifier icon — the script clicks the icon (or
       "URL inspection" in the left menu) to open it. Rest between pages 30–60 s.
   v4: reads "Indexing requested" / "Quota exceeded" wherever Search Console shows it
       (v3 only looked inside dialog boxes and kept seeing the old hidden "Testing…" box),
       ignores hidden leftovers, closes a stuck "Testing…" box with Cancel, waits up to
       6 min for Google's live test, and STOPS at the first unexpected result instead of
       carrying on with a dialog still open. ALREADY_REQUESTED = pages you did by hand.
   v5 (today): ONLY the pages Google has NOT indexed. If the script's click doesn't start
       the request (Brooklyn), the gold bar asks YOU to click "Request indexing" once and the
       script reads Google's answer and saves it. Waits up to 60 s for Google to react.
       FIX (from the gsc-watch recording): Search Console wraps the button in a plain box that
       also says "REQUEST INDEXING" — v4 pressed that box, which does nothing (= the Brooklyn
       failure). v5 presses the real button (role=button, not disabled) at its centre.
       A page that already shows "Indexing requested · REQUEST AGAIN" is marked done without
       clicking (saves one of the ~10 daily requests).
   v6 (Nov 24): all 25 pages, in the order Google most needs to see them (pages changed since the
       last request first). CHANGED = pages edited after their last request: they are requested again
       even if requested in the last 7 days, and if Search Console shows "REQUEST AGAIN" the script
       presses it (for unchanged pages it still just marks them done, saving a request).
   Done-list is kept in this browser:  localStorage "chbReqIdx-v1:done" (or chbReqIdx() to see it).
   NOV 30 COPY (gsc-request-indexing-nov30.js): all 23 pages except Tremont + Ohio City, in this order:
       Parma, Brook Park, Brooklyn (body links) → the 12 pages Google still had an older version of (index check Nov 28)
       → the other 8. About 10 per day (Google's limit) = 3 days: run the same command each day, it skips what's done.
       .\seo run clehomebuyers gsc-request-indexing-nov30 --where gsc                 dry run (inspect only)
       .\seo run clehomebuyers gsc-request-indexing-nov30 --where gsc --real          real run (asks before it starts)
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const DRY_RUN = true;
  const MAX_THIS_RUN = 10; // about Google's daily limit; it stops by itself on "Quota exceeded"
  const PAUSE_BETWEEN = [30000, 60000]; // ms rest between pages (Google's own live test adds 1–2 min per page)
  const SKIP_IF_DONE_WITHIN_DAYS = 7;
  const ALREADY_REQUESTED = []; // pages you requested by hand (path) — counted as done
  const SITE = "https://clehomebuyers.com";
  // Nov 30 round: every page counts as changed today, so a request older than today is made again
  // (pages done in THIS round are remembered, so tomorrow's run carries on where the quota stopped).
  const CHANGED = {
    "/sell-home-fast-parma": "2026-11-30", // 4 situation links in the body (Nov 28)
    "/sell-home-fast-brook-park": "2026-11-30", // 4 situation links in the body (Nov 27)
    "/sell-home-fast-brooklyn": "2026-11-30", // 4 situation links in the body (Nov 27)
    "/how-to-sell-house-cleveland": "2026-11-30", // index check Nov 28: Google has an older version
    "/what-determines-your-home-value-in-cleveland": "2026-11-30", // index check Nov 28: older version
    "/cash-vs-traditional-sale": "2026-11-30", // index check Nov 28: older version
    "/sell-house-as-is-cleveland": "2026-11-30", // index check Nov 28: older version
    "/sell-rental-property-cleveland": "2026-11-30", // index check Nov 28: older version
    "/sell-house-during-divorce-cleveland": "2026-11-30", // index check Nov 28: older version
    "/educational-resources": "2026-11-30", // index check Nov 28: older version
    "/service-areas": "2026-11-30", // index check Nov 28: older version (last crawl Nov 14)
    "/cleveland-housing-market-trends-2026": "2026-11-30", // index check Nov 28: older version
    "/how-long-do-homes-take-to-sell-in-cleveland": "2026-11-30", // index check Nov 28: older version
    "/cleveland-neighborhoods-growing-fastest": "2026-11-30", // index check Nov 28: older version
    "/what-affects-home-value-in-cleveland": "2026-11-30", // index check Nov 28: older version
    "/": "2026-11-30", // hero photos + logo resized (Nov 28)
    "/sell-inherited-house-cleveland": "2026-11-30", // logo + footer refresh
    "/sell-house-needs-repairs-cleveland": "2026-11-30", // logo + footer refresh
    "/sell-house-foreclosure-cleveland": "2026-11-30", // logo + footer refresh
    "/sell-probate-house-cleveland": "2026-11-30", // logo + footer refresh
    "/sell-vacant-house-cleveland": "2026-11-30", // logo + footer refresh
    "/sell-home-fast-lakewood": "2026-11-30", // logo refresh
    "/best-time-to-sell-a-house-in-cleveland": "2026-11-30", // head cleanup + logo (Nov 27–28)
  };
  // Tremont and Ohio City are left out on purpose: SOP-8 test until Dec 22 (no extra crawl pushes during the test).
  // order (Dec 2): homepage first (brand + AI picture), then body changes, then the pages Google has an older version of, then the rest
  const PATHS = [
    "/",
    "/sell-home-fast-parma",
    "/sell-home-fast-brook-park",
    "/sell-home-fast-brooklyn",
    "/how-to-sell-house-cleveland",
    "/what-determines-your-home-value-in-cleveland",
    "/cash-vs-traditional-sale",
    "/sell-house-as-is-cleveland",
    "/sell-rental-property-cleveland",
    "/sell-house-during-divorce-cleveland",
    "/educational-resources",
    "/service-areas",
    "/cleveland-housing-market-trends-2026",
    "/how-long-do-homes-take-to-sell-in-cleveland",
    "/cleveland-neighborhoods-growing-fastest",
    "/what-affects-home-value-in-cleveland",
    "/sell-inherited-house-cleveland",
    "/sell-house-needs-repairs-cleveland",
    "/sell-house-foreclosure-cleveland",
    "/sell-probate-house-cleveland",
    "/sell-vacant-house-cleveland",
    "/sell-home-fast-lakewood",
    "/best-time-to-sell-a-house-in-cleveland",
  ];

  // ───────────────────────────────────────────────────────────────────────────
  const T = window.__chbTest || {}; // test harness only (shorter waits)
  const PAUSE = T.pause || PAUSE_BETWEEN;
  const LONG = T.long || 1;

  if (!T.anyHost && !/(^|\.)search\.google\.com$/i.test(location.hostname)) return console.warn(`This Console is running on "${location.hostname}", not Search Console. Open search.google.com/search-console (clehomebuyers.com property), and in the Console's frame dropdown (top-left, next to the filter box) pick "top" — then run again.`);
  const KEY = "chbReqIdx-v1:done";
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // really on screen: has a box, not hidden, not inside an aria-hidden / see-through (opacity 0) parent
  const visible = (el) => {
    if (!el || !el.getClientRects().length) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") return false;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.getAttribute?.("aria-hidden") === "true") return false;
      if (Number(getComputedStyle(n).opacity) === 0) return false;
    }
    return true;
  };
  const txt = (el) => (el?.innerText || el?.textContent || "").replace(/\s+/g, " ").trim();
  const press = (el) => { const r = el.getBoundingClientRect(), clientX = r.left + r.width / 2, clientY = r.top + r.height / 2; ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((t) => el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window, clientX, clientY, button: 0 }))); };
  const until = async (fn, ms, step = 400) => { const t = Date.now(); while (Date.now() - t < ms) { if (stopAsked) return null; const v = fn(); if (v) return v; await wait(step); } return null; };
  const pageText = () => { const b = document.getElementById("chbIdxBar"); const all = txt(document.body); return b ? all.replace(txt(b), "") : all; };
  const norm = (u) => String(u || "").trim().toLowerCase().replace(/\/+$/, "");

  // ── gold bar with Stop ──
  document.getElementById("chbIdxBar")?.remove();
  // Search Console blocks innerHTML ("Trusted Types") — build the bar from elements
  const bar = document.createElement("div");
  bar.id = "chbIdxBar";
  bar.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#14110b;color:#fff;border:2px solid #C8A44A;border-radius:12px;padding:10px 14px;font:13px/1.45 Arial,sans-serif;max-width:640px;box-shadow:0 10px 30px rgba(0,0,0,.4);display:flex;gap:12px;align-items:center";
  const msgEl = document.createElement("div"); msgEl.id = "chbIdxMsg"; msgEl.style.flex = "1";
  const stopEl = document.createElement("button"); stopEl.id = "chbIdxStop"; stopEl.textContent = "Stop";
  stopEl.style.cssText = "padding:6px 12px;border-radius:8px;border:0;background:#5a1d1d;color:#fff;font-weight:700;cursor:pointer";
  bar.append(msgEl, stopEl);
  document.body.appendChild(bar);
  let stopAsked = false;
  // "<b>bold</b>" in messages → real <b> elements, everything else plain text
  const say = (h) => { msgEl.replaceChildren(...String(h).split(/(<b>.*?<\/b>)/).filter(Boolean).map((part) => { const m = part.match(/^<b>(.*)<\/b>$/); if (!m) return document.createTextNode(part); const b = document.createElement("b"); b.textContent = m[1]; return b; })); };
  const stopBtn = stopEl;
  let onStop = () => { stopAsked = true; say("Stopping after this step…"); };
  // found by POSITION so it still works while a Search Console dialog covers the page
  const onPointer = (e) => { const r = stopBtn.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === "click") onStop(); };
  const PT = ["pointerdown", "mousedown", "pointerup", "mouseup", "click"];
  window.__chbIdxOff?.(); PT.forEach((t) => window.addEventListener(t, onPointer, true));
  window.__chbIdxOff = () => PT.forEach((t) => window.removeEventListener(t, onPointer, true));
  const notMine = (el) => !el.closest("#chbIdxBar");

  // ── Search Console pieces, found by what they SAY (Google renames classes often) ──
  const searchBox = () => [...document.querySelectorAll("input")].filter((i) => visible(i) && notMine(i))
    .find((i) => /inspect any url/i.test((i.getAttribute("aria-label") || "") + " " + (i.getAttribute("placeholder") || "")));
  // narrow window → the box is hidden behind the magnifier icon in the top bar; open it
  async function openSearchBox() {
    if (searchBox()) return searchBox();
    const tries = [
      () => [...document.querySelectorAll("button, [role=button], a")].filter((el) => visible(el) && notMine(el) && el.getBoundingClientRect().top < 90)
        .find((el) => /inspect any url|search/i.test((el.getAttribute("aria-label") || "") + " " + (el.getAttribute("title") || "") + " " + (el.getAttribute("data-tooltip") || ""))),
      () => clickableWith(/^url inspection$/i),
    ];
    for (const find of tries) {
      const el = find(); if (!el) continue;
      press(el);
      const box = await until(searchBox, 3000, 200);
      if (box) return box;
    }
    return null;
  }
  const clickableWith = (re) => {
    const hits = [...document.querySelectorAll("button, [role=button], a, span, div")].filter((el) => visible(el) && notMine(el) && re.test(txt(el)) && txt(el).length < 40);
    hits.sort((a, b) => txt(a).length - txt(b).length || b.querySelectorAll("*").length - a.querySelectorAll("*").length);
    const h = hits[0]; return h ? h.closest("button, [role=button], a") || h : null;
  };
  // the REAL button: a visible, enabled button / role=button whose text matches; the smallest one wins
  // (Search Console has an outer box with the same text that ignores clicks). Press its innermost text
  // span so the click travels up through the button exactly like a mouse click.
  const realButton = (re) => {
    const btns = [...document.querySelectorAll("button, [role=button]")].filter((b) => visible(b) && notMine(b) && re.test(txt(b)) && txt(b).length < 40 && b.getAttribute("aria-disabled") !== "true" && !b.disabled);
    const area = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height; };
    btns.sort((a, b) => area(a) - area(b));
    const btn = btns[0]; if (!btn) return null;
    const inner = [...btn.querySelectorAll("span, div")].filter((x) => visible(x) && re.test(txt(x))).pop();
    return { btn, target: inner || btn };
  };
  // the newest visible element whose OWN short text matches (a title like "Indexing requested")
  const shown = (re) => [...document.querySelectorAll("h1, h2, h3, h4, div, span, p")].filter((el) => notMine(el) && re.test(txt(el)) && txt(el).length < 120 && ![...el.children].some((c) => re.test(txt(c))) && visible(el)).pop() || null;
  const boxOf = (el) => el && (el.closest('[role=dialog], [role=alertdialog], [aria-modal="true"]') || el.parentElement?.parentElement?.parentElement || el);
  const dialogs = () => [...document.querySelectorAll('[role=dialog], [role=alertdialog], [aria-modal="true"]')].filter((d) => visible(d) && notMine(d));
  const dialogText = () => dialogs().map(txt).join(" | ");
  const RESULT = /URL is (not )?on Google|URL is unknown to Google|URL is on Google, but has issues|URL is not available to Google/i;
  const BLOCKED = /unusual traffic|not a robot|captcha|verify it's you/i;

  // close whatever Search Console box is open: Dismiss / Got it / OK / Close — and Cancel for a stuck "Testing…"
  async function closeDialog(alsoCancel = false) {
    const words = alsoCancel ? /^(got it|ok|dismiss|close|cancel)$/i : /^(got it|ok|dismiss|close)$/i;
    for (let round = 0; round < 3; round++) {
      const btn = [...document.querySelectorAll("button, [role=button]")].filter((x) => visible(x) && notMine(x) && words.test(txt(x)))
        .find((x) => x.closest('[role=dialog], [role=alertdialog], [aria-modal="true"]') || shown(/^indexing requested$|^quota exceeded$|testing if live url/i));
      if (!btn) break;
      press(btn); await wait(800);
    }
    if (alsoCancel && shown(/testing if live url/i)) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
    await until(() => !shown(/^indexing requested$|^quota exceeded$|testing if live url/i), 4000, 250);
  }

  async function inspect(url) {
    const box = await openSearchBox();
    if (!box) return { err: 'no "Inspect any URL" search box, not even behind the magnifier icon — dock DevTools at the bottom and run again' };
    const before = location.href;
    box.focus();
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(box, url);
    box.dispatchEvent(new Event("input", { bubbles: true }));
    box.dispatchEvent(new Event("change", { bubbles: true }));
    for (const t of ["keydown", "keypress", "keyup"]) box.dispatchEvent(new KeyboardEvent(t, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    box.closest("form")?.requestSubmit?.();
    // the page address changes for every new inspection, then the result appears with our URL in it
    const ok = await until(() => location.href !== before && /\/inspect/i.test(location.href) && RESULT.test(pageText()) && pageText().toLowerCase().includes(norm(url)), 90000 * LONG, 500);
    if (BLOCKED.test(pageText())) return { err: "Google is asking to confirm you're human — stopped", stop: true };
    if (!ok) return { err: location.href === before ? "pressing Enter in the search box did nothing (the page didn't change)" : "no inspection result within 90 s" };
    await wait(T.settle || 2500); // let the old result finish leaving the page, then read again
    const m = pageText().match(RESULT);
    if (!m || !pageText().toLowerCase().includes(norm(url))) return { err: "the result page changed while reading it — try this page again" };
    return { result: m[0] };
  }

  async function requestIndexing(allowAgain) {
    let found = await until(() => realButton(/^request indexing$/i) || (realButton(/^request again$/i) && "again"), 15000, 400);
    if (found === "again") { // Search Console: "Indexing requested · REQUEST AGAIN"
      if (!allowAgain) return { already: true }; // unchanged page: already requested, save the quota
      found = realButton(/^request again$/i); // v6: the page changed since — press REQUEST AGAIN
      if (!found) return { err: 'no "Request again" button on the result page' };
    }
    if (!found) return { err: 'no "Request indexing" button on the result page' };
    if (DRY_RUN) return { dry: true };
    if (shown(/^indexing requested$|^quota exceeded$/i)) await closeDialog(); // nothing left over from the last page
    press(found.target);
    // Google tests the live page first ("Testing if live URL can be indexed", 1–2 min, sometimes more),
    // then shows "Indexing requested" (Dismiss) or "Quota exceeded". Read the page, not only dialog boxes.
    const begun = () => shown(/testing if live url|^submitting request|^indexing requested$|^quota exceeded$/i);
    let started = await until(begun, 60000, 400);
    if (!started && !stopAsked) {
      // Search Console ignored the script's click — let a real click start it, then read the answer
      say("<b>Click REQUEST INDEXING yourself now</b> (the script's click didn't start it) — the script waits 3 min and reads Google's answer.");
      console.log("[script's click didn't start it] waiting for you to click REQUEST INDEXING by hand…");
      started = await until(begun, 180000, 400);
      if (!started) return { err: 'Search Console didn\'t start the request (not by the script, not by hand within 3 min)', stop: true };
    }
    const end = await until(() => {
      if (shown(/^quota exceeded$|exceeded your daily quota/i)) return "quota";
      if (shown(/^indexing requested$/i)) return "requested";
      if (BLOCKED.test(pageText())) return "blocked";
      const err = shown(/something went wrong|try again later|couldn.t (request|test)|request failed/i);
      if (err && !shown(/testing if live url/i)) return "error";
      return null;
    }, 360000 * LONG, 1000);
    const said = (end === "requested" ? txt(boxOf(shown(/^indexing requested$/i))) : end === "error" ? txt(boxOf(shown(/something went wrong|try again later|couldn.t (request|test)|request failed/i))) : "").slice(0, 220);
    if (end === "blocked") return { err: "Google is asking to confirm you're human — stopped", stop: true };
    if (end === "requested") { await closeDialog(); return { ok: true, note: /priority crawl queue/i.test(said) ? "added to the priority crawl queue" : "indexing requested" }; }
    if (end === "quota") { await closeDialog(); return { err: "Search Console: quota exceeded for today", stop: true }; }
    if (end === "error") { await closeDialog(true); return { err: "Search Console said: " + said, stop: true }; }
    const still = shown(/testing if live url/i);
    await closeDialog(true);
    return { err: still ? 'Google\'s live test was still running after 6 min — closed it with Cancel' : 'no "Indexing requested" within 6 min', stop: true };
  }

  // ═══════════════ RUN ═══════════════
  const done = JSON.parse(localStorage.getItem(KEY) || "{}");
  for (const p of ALREADY_REQUESTED) if (!done[SITE + p]) done[SITE + p] = { at: new Date().toISOString(), result: "requested by hand" };
  localStorage.setItem(KEY, JSON.stringify(done));
  window.chbReqIdx = () => console.table(Object.entries(JSON.parse(localStorage.getItem(KEY) || "{}")).map(([url, v]) => ({ url, ...v })));
  const changedAt = (u) => CHANGED[u.replace(SITE, "")];
  const fresh = (u) => done[u] && Date.now() - new Date(done[u].at) < SKIP_IF_DONE_WITHIN_DAYS * 864e5 && !(changedAt(u) && new Date(done[u].at) < new Date(changedAt(u) + "T00:00:00"));
  const todo = PATHS.map((p) => SITE + p).filter((u) => !fresh(u));
  const skipped = PATHS.length - todo.length;
  const report = [];
  const log = (url, status, detail) => { report.push({ page: url.replace(SITE, "") || "/", status, detail }); console.log(`[${url.replace(SITE, "")}] ${status}${detail ? " — " + detail : ""}`); };

  if (!(await openSearchBox())) { say('No "Inspect any URL" box, not even behind the magnifier icon. Dock DevTools at the BOTTOM (⋮ menu → Dock side), keep the clehomebuyers.com property open, then run again.'); stopBtn.textContent = "Close"; onStop = () => { window.__chbIdxOff?.(); bar.remove(); }; return; }
  if (!todo.length) { say(`All ${PATHS.length} pages were requested in the last ${SKIP_IF_DONE_WITHIN_DAYS} days. Nothing to do.`); stopBtn.textContent = "Close"; onStop = () => { window.__chbIdxOff?.(); bar.remove(); }; return; }
  const batch = todo.slice(0, MAX_THIS_RUN);
  console.log(`${DRY_RUN ? "DRY RUN — inspect only. " : ""}${batch.length} page(s) this run${skipped ? ` (${skipped} already done this week)` : ""}:`, batch);
  if (!DRY_RUN && !confirm(`Request indexing in Search Console, one by one (${Math.round(PAUSE[0] / 1000)}–${Math.round(PAUSE[1] / 1000)} s apart):\n\n${batch.map((u) => "• " + u.replace(SITE, "")).join("\n")}\n\nIt stops by itself if Google says "Quota exceeded". Go?`)) { bar.remove(); window.__chbIdxOff?.(); return console.log("Cancelled — nothing requested."); }

  let requested = 0, stoppedAt = null;
  for (const [i, url] of batch.entries()) {
    if (stopAsked) { stoppedAt = "you pressed Stop"; break; }
    const p = url.replace(SITE, "");
    say(`${DRY_RUN ? "DRY RUN · " : ""}${i + 1}/${batch.length}: inspecting <b>${p}</b>…`);
    await closeDialog(true); // a leftover box (even a stuck "Testing…") would block the search box
    const ins = await inspect(url);
    if (ins.err) { log(url, "FAILED", ins.err); if (ins.stop || i === 0) { stoppedAt = ins.err; break; } continue; }
    say(`${DRY_RUN ? "DRY RUN · " : ""}${i + 1}/${batch.length}: <b>${p}</b> — ${ins.result}. ${DRY_RUN ? "Checking the button…" : "Requesting indexing (Google tests the live page first, up to 2 min)…"}`);
    const rq = await requestIndexing(!!changedAt(url));
    if (rq.dry) log(url, "DRY RUN ok", `${ins.result} · "Request indexing" button found (not clicked)`);
    else if (rq.already) { done[url] = { at: new Date().toISOString(), result: "already requested (REQUEST AGAIN shown)", google: ins.result }; localStorage.setItem(KEY, JSON.stringify(done)); log(url, "ALREADY REQUESTED", "Search Console shows \"Indexing requested\" — not clicked again"); }
    else if (rq.ok) { requested++; done[url] = { at: new Date().toISOString(), result: rq.note, google: ins.result }; localStorage.setItem(KEY, JSON.stringify(done)); log(url, "REQUESTED", `${rq.note} · was: ${ins.result}`); }
    else { log(url, "FAILED", rq.err); if (rq.stop) { stoppedAt = rq.err; break; } }
    if (i < batch.length - 1 && !stopAsked) {
      const ms = PAUSE[0] + Math.round(Math.random() * (PAUSE[1] - PAUSE[0])), endAt = Date.now() + ms;
      while (Date.now() < endAt && !stopAsked) { say(`${i + 1}/${batch.length} done${DRY_RUN ? " (dry run)" : ""} · next in ${Math.ceil((endAt - Date.now()) / 1000)} s…`); await wait(Math.min(1000, endAt - Date.now())); }
    }
  }

  console.table(report);
  const left = PATHS.map((u) => SITE + u).filter((u) => !fresh(u)).length;
  say(stoppedAt ? `<b>Stopped:</b> ${stoppedAt}. ${requested} requested this run.${left ? ` ${left} left — run again tomorrow, it continues where it stopped.` : ""}`
    : DRY_RUN ? `<b>DRY RUN finished</b> — nothing requested. Send me the Console output, then set DRY_RUN = false.`
              : `<b>Finished.</b> ${requested} page(s) requested.${left ? ` ${left} left — run again tomorrow.` : " All pages done."}`);
  stopBtn.textContent = "Close";
  onStop = () => { window.__chbIdxOff?.(); bar.remove(); };
})();
