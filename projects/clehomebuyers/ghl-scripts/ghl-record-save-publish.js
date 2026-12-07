/* ghl-record-save-publish.js — v2 (Nov 16)
   Records WHICH buttons are Save and Publish in your GHL builder (and their
   confirm box, if any), so ghl-fix-all-pages.js can press them itself.

   v2: • the gold bar's buttons keep working while GHL's confirm box is open
         (v1's "No box" button couldn't be clicked after Publish);
       • you don't have to answer "was there a box?" — it watches for one itself.

   It only WATCHES your clicks — it changes nothing on its own. The clicks you
   make are real (Save saves, Publish publishes), so run it on a page with no
   unsaved changes, e.g. /service-areas (already published).

   HOW TO RUN: any page in the builder → F12 → Console → frame dropdown:
   "page-builder.leadconnectorhq.com" → paste → Enter. Follow the gold bar
   (bottom of the screen). The result is copied to your clipboard at the end.
*/
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const txt = (el) => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  const visible = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).display !== "none");
  const CLICKABLE = 'button, [role=button], a, [role=menuitem], [role=option], input[type=button], input[type=submit]';
  const DIALOG = 'dialog[open], [role=dialog], [role=alertdialog], [aria-modal="true"], .modal, .n-modal, .hl-modal, [class*="modal"], [class*="Modal"], [class*="dialog"], [class*="Dialog"], [class*="popconfirm"], [class*="popover"]';

  // ── the gold bar — at the BOTTOM, so it never covers the top bar ──
  document.getElementById("chbRec")?.remove();
  window.__chbRecOff?.(); // a previous run's listeners
  const bar = document.createElement("div");
  bar.id = "chbRec";
  bar.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#14110b;color:#fff;border:2px solid #C8A44A;border-radius:12px;padding:12px 16px;font:14px/1.45 Arial,sans-serif;max-width:620px;box-shadow:0 10px 30px rgba(0,0,0,.4);display:flex;gap:12px;align-items:center;pointer-events:auto";
  bar.innerHTML = '<div id="chbRecMsg" style="flex:1"></div><div id="chbRecBtns" style="display:flex;gap:6px"></div>';
  document.body.appendChild(bar);

  // 🔴 v2 — OUR buttons are found by POSITION, at the window, before anything
  // else sees the click. A confirm box can cover the page or swallow clicks
  // outside itself; neither stops this.
  let barButtons = []; // [{ el, label, resolve }]
  const hit = (e) => barButtons.find(({ el }) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
  const onPointer = (e) => {
    const b = hit(e);
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); // GHL never sees clicks on our bar
    if (e.type === "click") { const { resolve, label } = b; barButtons = []; resolve(label); }
  };
  const TYPES = ["pointerdown", "mousedown", "pointerup", "mouseup", "click"];
  TYPES.forEach((t) => window.addEventListener(t, onPointer, true));
  window.__chbRecOff = () => TYPES.forEach((t) => window.removeEventListener(t, onPointer, true));

  const say = (html, buttons = []) =>
    new Promise((resolve) => {
      bar.querySelector("#chbRecMsg").innerHTML = html;
      const box = bar.querySelector("#chbRecBtns");
      box.innerHTML = ""; barButtons = [];
      for (const label of buttons) {
        const el = document.createElement("button");
        el.textContent = label;
        el.style.cssText = "padding:7px 12px;border-radius:8px;border:0;cursor:pointer;font-weight:700;background:" + (label === "Stop" ? "#5a1d1d;color:#fff" : "#C8A44A;color:#14110b");
        box.appendChild(el);
        barButtons.push({ el, label, resolve });
      }
      if (!buttons.length) resolve();
    });

  // ── describe a clicked button well enough to find it again ──
  const describe = (el) => {
    const r = el.getBoundingClientRect();
    const ancestorIds = [];
    for (let p = el.parentElement; p && ancestorIds.length < 4; p = p.parentElement) if (p.id) ancestorIds.push(p.id);
    return {
      text: txt(el).slice(0, 60), tag: el.tagName.toLowerCase(), id: el.id || "",
      classes: typeof el.className === "string" ? el.className.trim().split(/\s+/).filter((c) => c && !/^(hover|active|focus)/.test(c)).slice(0, 8) : [],
      aria: el.getAttribute("aria-label") || "", role: el.getAttribute("role") || "",
      dataTestid: el.getAttribute("data-testid") || el.getAttribute("data-test") || "",
      ancestorIds, inTopBar: r.top < 80, inDialog: !!el.closest(DIALOG),
    };
  };

  // the NEXT click that isn't on our bar (window capture: we see it first, and let it through)
  const nextClick = (ms, filter = () => true) =>
    new Promise((resolve) => {
      let timer;
      const onClick = (e) => {
        if (hit(e) || e.target.closest?.("#chbRec")) return;
        const el = e.target.closest?.(CLICKABLE) || e.target;
        if (!filter(el)) return;
        window.removeEventListener("click", onClick, true);
        clearTimeout(timer);
        resolve(describe(el));
      };
      window.addEventListener("click", onClick, true);
      if (ms) timer = setTimeout(() => { window.removeEventListener("click", onClick, true); resolve(null); }, ms);
    });

  // a confirm box = a visible dialog-like thing with a button in it, that wasn't there before
  const openDialogs = () => [...document.querySelectorAll(DIALOG)].filter((d) => visible(d) && !d.closest("#chbRec") && d.querySelector(CLICKABLE));
  async function confirmStep(what, before) {
    const t0 = Date.now();
    let box = null;
    while (Date.now() - t0 < 4000) { box = openDialogs().find((d) => !before.has(d)) || null; if (box) break; await wait(250); }
    if (!box) { await say(`No confirm box after ${what} — fine.`); await wait(900); return null; }
    let answered = null;
    say(`A confirm box opened after <b>${what}</b>. Click its confirm button (e.g. <b>Publish</b>) now.`, ["There's no box", "Stop"]).then((r) => { answered = r; });
    const click = nextClick(60000, (el) => !!el.closest?.(DIALOG));
    for (;;) {
      const r = await Promise.race([click, wait(300).then(() => undefined)]);
      if (r !== undefined) return r;           // the confirm click (or null after 60 s)
      if (answered === "Stop") throw new Error("stopped");
      if (answered) return null;               // "There's no box"
    }
  }

  const out = { recordedAt: new Date().toISOString(), version: 2, save: null, saveConfirm: null, publish: null, publishConfirm: null };
  try {
    if ((await say("<b>Recorder ready.</b> I'll watch you click <b>Save</b>, then <b>Publish</b> (top bar). I don't click anything myself.", ["Start", "Stop"])) === "Stop") throw new Error("stopped");

    say("1/2 — Click the builder's <b>Save</b> button now.");
    let before = new Set(openDialogs());
    out.save = await nextClick();
    out.saveConfirm = await confirmStep("Save", before);
    await wait(1500);

    say("2/2 — Click the builder's <b>Publish</b> button now.");
    before = new Set(openDialogs());
    out.publish = await nextClick();
    out.publishConfirm = await confirmStep("Publish", before);
    await wait(1500);

    out.toastsSeen = [...document.querySelectorAll('[class*="toast"], [class*="notification"], [class*="message"], [role=alert], [role=status]')]
      .map((n) => txt(n)).filter((t) => t && t.length < 120).slice(0, 6);
    copy(JSON.stringify(out, null, 1));
    console.log("RECORDED:", out);
    await say(`<b>Done — copied to your clipboard.</b> Save: “${out.save.text || out.save.aria || out.save.tag}” · Publish: “${out.publish.text || out.publish.aria || out.publish.tag}”${out.publishConfirm ? ` → “${out.publishConfirm.text}”` : ""}. Paste it back to Claude.`, ["Close"]);
  } catch (e) {
    console.log("Recorder stopped:", e.message, out);
  } finally {
    window.__chbRecOff?.();
    bar.remove();
  }
})();
