/* related-position-check.js — Nov 19, 2026 · CLE Home Buyers · READ-ONLY, changes nothing
   Shows, for every page in the sitemap, whether the "Related" box is live and whether it sits INSIDE a
   review quote / article / figure (the Nov 19 as-is bug). Takes about 10–20 seconds.
   HOW: open https://clehomebuyers.com (any page) → F12 → Console → paste → Enter.
   From PowerShell:  .\seo run clehomebuyers related-position-check
*/
(async () => {
  const openTags = (code, at) => ["blockquote", "article", "figure", "aside"].filter((t) => { const pre = code.slice(0, at); return (pre.match(new RegExp(`<${t}\\b`, "gi")) || []).length > (pre.match(new RegExp(`</${t}>`, "gi")) || []).length; });
  const sm = await (await fetch("/sitemap.xml?nc=" + Date.now(), { cache: "no-store" })).text();
  const urls = [...new Set([...sm.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]))].filter((u) => !/\/\/sitemap\.xml/.test(u));
  const rows = await Promise.all(urls.map(async (u) => {
    const path = new URL(u).pathname;
    try {
      const t = await (await fetch(path + "?nc=" + Date.now(), { cache: "no-store" })).text();
      const i = t.indexOf('class="chb-related"');
      const f = t.indexOf("chb-faq-extra");
      return { page: path, relatedBox: i < 0 ? "—" : openTags(t, i).length ? "INSIDE <" + openTags(t, i).join("/") + ">  ← fix" : "ok",
               faqExtraBox: f < 0 ? "—" : openTags(t, f).length ? "inside <" + openTags(t, f).join("/") + ">" : "ok" };
    } catch (e) { return { page: path, relatedBox: "fetch failed", faqExtraBox: "" }; }
  }));
  rows.sort((a, b) => a.page.localeCompare(b.page));
  console.table(rows);
  window.chbRelatedCheck = { rows, text: rows.map((r) => `${r.page} · related: ${r.relatedBox} · extra FAQ: ${r.faqExtraBox}`).join("\n") }; // saved by the toolkit runner
  const bad = rows.filter((r) => /INSIDE/.test(r.relatedBox));
  console.log(`%c${bad.length} page(s) with the Related box inside a quote:%c ${bad.map((r) => r.page).join("  ") || "none"}`, "font-weight:bold;color:#b91c1c", "font-weight:bold");
})();
