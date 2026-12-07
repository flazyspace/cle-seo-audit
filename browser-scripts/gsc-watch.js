/* gsc-watch.js — recorder for Search Console "Request indexing" (READ-ONLY, clicks nothing)
   1. Open the Brooklyn result in Search Console (inspect https://clehomebuyers.com/sell-home-fast-brooklyn by hand).
   2. F12 → Console (frame "top") → paste this → Enter.
   3. Click "REQUEST INDEXING" yourself and wait until Google shows its answer (up to 3 min).
   4. Type  chbWatchStop()  → Enter, and send me everything it printed.
   It records: every "Request indexing" element on the page (which one the script would pick),
   what you clicked, and every new text / box Search Console shows after the click.
*/
(() => {
  window.chbWatchStop?.();
  const t0 = Date.now();
  const sec = () => ((Date.now() - t0) / 1000).toFixed(1) + "s";
  const txt = (el) => (el?.innerText || el?.textContent || "").replace(/\s+/g, " ").trim();
  const hiddenWhy = (el) => {
    if (!el.getClientRects().length) return "no box (display:none somewhere)";
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (n.getAttribute?.("aria-hidden") === "true") return "inside aria-hidden";
      if (Number(cs.opacity) === 0) return "inside opacity 0";
      if (cs.visibility === "hidden") return "visibility hidden";
    }
    return "";
  };
  const desc = (el) => {
    const r = el.getBoundingClientRect();
    return `<${el.tagName.toLowerCase()}${el.id ? " id=" + el.id : ""}${el.getAttribute("role") ? " role=" + el.getAttribute("role") : ""}${el.getAttribute("aria-disabled") ? " aria-disabled=" + el.getAttribute("aria-disabled") : ""}${el.disabled ? " disabled" : ""}${el.getAttribute("jsname") ? " jsname=" + el.getAttribute("jsname") : ""}> "${txt(el).slice(0, 60)}" at ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)} ${hiddenWhy(el) || "VISIBLE"}`;
  };

  // 1) every element that says "Request indexing" — and which one the script would choose
  const all = [...document.querySelectorAll("button, [role=button], a, span, div")].filter((el) => /^request indexing$/i.test(txt(el)) && txt(el).length < 40);
  console.log(`%c[watch] ${all.length} element(s) say "Request indexing":`, "font-weight:bold;color:#9A7220");
  all.forEach((el, i) => console.log(`  ${i + 1}. ${desc(el)}  · clickable parent: ${el.closest("button, [role=button], a") ? desc(el.closest("button, [role=button], a")) : "none"}`));
  console.log("[watch] Page shows:", (txt(document.body).match(/URL is (not )?on Google[^.]*|URL is unknown to Google|Indexing requested|Quota exceeded/gi) || ["(no status text)"]).join(" | "));

  // 2) what you click
  const onClick = (e) => {
    const path = e.composedPath().filter((n) => n instanceof Element).slice(0, 4).map(desc);
    console.log(`%c[watch ${sec()}] you clicked:`, "color:#1d4ed8;font-weight:bold", "\n   " + path.join("\n   "));
  };
  window.addEventListener("click", onClick, true);

  // 3) every new text / box that appears (visible or not, so we see what the script missed)
  const seen = new Set(txt(document.body).split(/(?<=[.!?])\s+/).slice(0, 2000));
  const report = (el, why) => {
    if (!(el instanceof Element) || el.closest("#chbIdxBar")) return;
    const t = txt(el).slice(0, 200);
    if (!t || seen.has(t)) return;
    seen.add(t);
    const box = el.closest('[role=dialog], [role=alertdialog], [aria-modal="true"], [role=alert], [role=status], [aria-live]');
    console.log(`[watch ${sec()}] ${why}: "${t}"${box ? `  · inside <${box.tagName.toLowerCase()} role=${box.getAttribute("role") || "-"} aria-live=${box.getAttribute("aria-live") || "-"}>` : ""}  · ${hiddenWhy(el) || "VISIBLE"}`);
  };
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "childList") m.addedNodes.forEach((n) => report(n.nodeType === 3 ? n.parentElement : n, "new"));
      else if (m.type === "characterData") report(m.target.parentElement, "text changed");
      else if (m.type === "attributes") report(m.target, `${m.attributeName} changed`);
    }
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["aria-hidden", "style", "class", "open"] });
  const timer = setTimeout(() => window.chbWatchStop(), 240000);
  window.chbWatchStop = () => { mo.disconnect(); window.removeEventListener("click", onClick, true); clearTimeout(timer); console.log("%c[watch] stopped — send me everything above", "font-weight:bold"); window.chbWatchStop = null; };
  console.log("%c[watch] recording — now click REQUEST INDEXING yourself, wait for Google's answer, then type chbWatchStop()", "font-weight:bold;color:#15803d");
})();
