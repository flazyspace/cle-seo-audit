/* cle-live-batch-check.js — v1 (Nov 19, 2026) · CLE Home Buyers · READ-ONLY
   Checks the LIVE website (what visitors and Google see) for the ghl-fix-batch changes:
     • "Related guides / Related pages" box (chb-related) and how many links it has
     • extra FAQ box (chb-faq-extra) and its questions — the ones the cleanup script will remove
     • the 3 heavy JPGs (old file still on the page?) and the old footer logo
   It changes nothing. It only downloads each page fresh (cache bypassed) and reads it.

   HOW TO RUN: open https://clehomebuyers.com in Chrome → F12 → Console → paste → Enter
   (if Chrome says pasting is blocked, type:  allow pasting  → Enter, then paste again).
   When it finishes, type  copy(cleLiveCheckText)  → Enter, and paste the result to Claude.
   From PowerShell:  .\seo run clehomebuyers cle-live-batch-check   (report.txt is saved for you)
*/
(async () => {
  if (!/(^|\.)clehomebuyers\.com$/i.test(location.hostname)) {
    return console.warn("Open https://clehomebuyers.com first, then run this in that tab's Console.");
  }

  // [address, GHL website, note]
  const PAGES = [
    ["", "Cle Home buyers", "homepage"],
    ["how-to-sell-house-cleveland", "Cle Home buyers", ""],
    ["what-determines-your-home-value-in-cleveland", "Cle Home buyers", ""],
    ["cash-vs-traditional-sale", "Cle Home buyers", ""],
    ["educational-resources", "Cle Home buyers", ""],
    ["service-areas", "Cle Home buyers", ""],
    ["sell-house-as-is-cleveland", "Cle Home buyers", ""],
    ["sell-house-needs-repairs-cleveland", "Cle Home buyers", ""],
    ["sell-rental-property-cleveland", "Cle Home buyers", ""],
    ["sell-house-during-divorce-cleveland", "Cle Home buyers", ""],
    ["sell-inherited-house-cleveland", "Cle Home buyers", ""],
    ["sell-house-foreclosure-cleveland", "Cle Home buyers", ""],
    ["sell-probate-house-cleveland", "Cle Home buyers", ""],
    ["sell-vacant-house-cleveland", "Cle Home buyers", ""],
    ["sell-house-fast-tremont", "Cleveland City Pages", "frozen until Dec 15"],
    ["sell-home-fast-in-ohio-city", "Cleveland City Pages", "frozen until Dec 15"],
    ["sell-home-fast-lakewood", "Cleveland City Pages", ""],
    ["sell-home-fast-brook-park", "Cleveland City Pages", ""],
    ["sell-home-fast-brooklyn", "Cleveland City Pages", ""],
    ["sell-home-fast-parma", "Cleveland City Pages", ""],
    ["cleveland-housing-market-trends-2026", "Marketing Hub", ""],
    ["how-long-do-homes-take-to-sell-in-cleveland", "Marketing Hub", ""],
    ["best-time-to-sell-a-house-in-cleveland", "Marketing Hub", ""],
    ["cleveland-neighborhoods-growing-fastest", "Marketing Hub", ""],
    ["what-affects-home-value-in-cleveland", "Marketing Hub", ""],
  ];
  const HEAVY = {
    "69dd6cf8ef1dbfe76e16e7e2": "Parma JPG",
    "69de8f5cd8d5f6ae837b9d3f": "What Affects JPG",
    "69de6e943677cf2ce25fa5c3": "Fastest-Growing JPG",
  };
  const OLD_LOGO = "69c58d06146bc52984e0cf42";

  const rows = [];
  for (const [i, [slug, site, note]] of PAGES.entries()) {
    const url = `${location.origin}/${slug}`;
    console.log(`(${i + 1}/${PAGES.length}) ${url}`);
    let status = "", html = "";
    try {
      const r = await fetch(`${url}?livecheck=${Date.now()}`, { cache: "no-store", credentials: "omit" });
      status = r.status;
      html = await r.text();
    } catch (e) { status = "fetch error"; }

    const doc = new DOMParser().parseFromString(html, "text/html");
    const frozen = /frozen/.test(note);
    const hasRelated = html.includes("chb-related");
    const relLinks = doc.querySelectorAll("nav.chb-related a").length;
    const faqExtra = [...doc.querySelectorAll(".chb-faq-extra summary")].map((s) => s.textContent.trim());
    const faqExtraFound = faqExtra.length || (html.includes("chb-faq-extra") ? "yes (count ?)" : 0);
    const oldJpgs = Object.entries(HEAVY).filter(([id]) => html.includes(id)).map(([, n]) => n);
    const oldLogo = html.includes(OLD_LOGO);

    let verdict;
    if (status !== 200) verdict = `⚠ page returned ${status}`;
    else if (frozen) verdict = hasRelated ? "⚠ frozen page was changed" : "OK — frozen, untouched";
    else verdict = hasRelated ? "✓ update is LIVE" : "✗ update NOT live";

    rows.push({
      page: slug || "(homepage)",
      website: site,
      verdict,
      relatedBox: hasRelated ? `yes (${relLinks || "?"} links)` : "no",
      extraFaqBox: faqExtraFound ? `${faqExtraFound}${faqExtra.length ? ": " + faqExtra.join(" | ") : ""}` : "no",
      oldHeavyJpg: oldJpgs.join(", ") || "none",
      oldFooterLogo: oldLogo ? "STILL THERE" : "gone",
    });
    await new Promise((r) => setTimeout(r, 300));
  }

  console.table(rows);
  const text = [
    `LIVE CHECK ${new Date().toISOString()} — ${location.origin}`,
    ...rows.map((r) => `${r.page} [${r.website}] → ${r.verdict} · related: ${r.relatedBox} · extra FAQ: ${r.extraFaqBox} · old JPG: ${r.oldHeavyJpg} · old logo: ${r.oldFooterLogo}`),
  ].join("\n");
  window.cleLiveCheck = rows;
  window.cleLiveCheckText = text;
  window.chbLiveCheck = { rows, text }; // the toolkit runner saves this as report.txt
  console.log(text);
  console.log("%cDone. To copy the result, type:  copy(cleLiveCheckText)  and press Enter.", "font-weight:bold;color:#9A7220");
})();
