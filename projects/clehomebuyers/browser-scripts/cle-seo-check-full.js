/* cle-seo-check-full.js — v5 (Nov 20), FULL SITE (every page in the sitemap) · READ-ONLY
   v5: links in the Related boxes (<nav class="chb-related">) are counted on their own line, so "0 in body copy"
       no longer hides them; body copy (the SOP-1 step 5 rule) is still the OK/WARN line.
   v4: FAQ check is EXACT — the page's FAQ is read from its accordion / <details> markup (same rules as
       ghl-faq-fix) and compared question by question with the FAQPage schema, both directions.
   v3: images/logo/old number are judged by what the page really LOADS or SHOWS —
       text inside GHL's page data or code comments is reported as INFO, not FAIL;
       "<br>" no longer glues words together (FAQ + H1 matching); H1 counts as
       on-page for the FAQ check; GHL form-widget flag images are ignored;
       canonical message says "only in the code block" when <head> has none.
   v2: real Market Trends address; 20 s time limit per page so it never hangs
   Checks the LIVE Marketing Hub pages for everything we did with the scripts and
   in the SEO settings: title, description, canonical, og/twitter tags, dates,
   schema (Article / WebPage / FAQPage / LocalBusiness), FAQ schema vs the FAQ that
   is on the page (AEO), AEO answer blocks, phone + email, the logo, the WebP swaps,
   lazy loading, image sizes, links that are broken, links INTO each page, sitemap.

   It only READS pages (fetch). It edits nothing, saves nothing, publishes nothing.

   HOW TO RUN: open https://clehomebuyers.com in Chrome (the live site, NOT the
   builder) → F12 → Console → paste → Enter. Full site: about 4–6 minutes (25 pages).
   Red "CORS" lines in the Console are normal (image size checks on the image CDN).
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const PAGES = [
    "/cleveland-housing-market-trends-2026", // "Cleveland Housing Market Trends" (live address from the sitemap)
    "/how-long-do-homes-take-to-sell-in-cleveland",
    "/best-time-to-sell-a-house-in-cleveland",
    "/cleveland-neighborhoods-growing-fastest",
    "/what-affects-home-value-in-cleveland",
  ];
  const CHECK_ALL_SITEMAP_PAGES = true; // true = run every check on EVERY page in the sitemap
  const CHECK_LINKS = true; // open every internal link once and report broken ones
  const CHECK_INBOUND = true; // count how many other pages link to each page (SOP: 3+)
  const CHECK_IMAGE_SIZES = true; // ask the image CDN for file sizes (best effort)
  const MIN_INBOUND = 3;
  const BIG_IMAGE_KB = 300;

  const EXPECT = {
    phone: "+12167774150",
    email: "theclehomebuyers@gmail.com",
    oldPhone: /440\D{0,3}429\D{0,3}1744/,
    newLogo: "cle-logo-1.webp",
    oldLogoId: "69d819399c84d38e9e8898e3",
    otherAccount: "q2tw4Ex0F9DRhvkvrIbe", // a different GHL account (footer logo)
  };
  // the heavy originals that the all-pages script swapped for WebP — none should be left
  const OLD_IDS = ["69dd577f4753e162cce5eb8b", "69dd577fef1dbfe76e11d958", "69dd5c76e34cc263fb7d0898", "69dd5cede68d42fa04afc74f", "69dd6276e34cc263fb7e6632", "69dd6288caf24b80a0fad9ae", "69dd65524753e162cce95e39", "69dd6552caf24b80a0fb6fc2", "69dd6552e34cc263fb7f032d", "69de654bd8d5f6ae83700390", "69de65d13d4472564481218b", "69de6ae6acf21ea88ad8ee6b", "69de6ae6d8d5f6ae8371ab37", "69de8f5c3d447256448c99c8", "69d819399c84d38e9e8898e3", "69de5edd3d447256447f219d", "6a05da407c1db48cb054c05f", "69de8f5c3d447256448c99d2"];
  // ───────────────────────────────────────────────────────────────────────────

  if (!/(^|\.)clehomebuyers\.com$/i.test(location.hostname)) {
    return console.warn("Open https://clehomebuyers.com in this tab first (the live site), then run this again.");
  }
  const SITE = location.origin;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (t) => (t || "").replace(/\s+/g, " ").trim();
  // text of an element with <br> turned into a space ("Sell Now<br>or Wait" → "Sell Now or Wait")
  const textOf = (el) => { const c = el.cloneNode(true); c.querySelectorAll("br").forEach((b) => b.replaceWith(" ")); return clean(c.textContent); };
  const normUrl = (u) => { try { const x = new URL(u, SITE); return (x.origin.toLowerCase() + x.pathname.replace(/\/+$/, "")).toLowerCase(); } catch { return String(u || "").toLowerCase(); } };
  const pathOf = (u) => { try { return new URL(u, SITE).pathname.replace(/\/+$/, "") || "/"; } catch { return u; } };
  const isoOk = (v) => /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(String(v || "").trim());
  const parser = new DOMParser();

  // ── gold bar ──
  document.getElementById("chbSeoBar")?.remove();
  const bar = document.createElement("div");
  bar.id = "chbSeoBar";
  bar.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#14110b;color:#fff;border:2px solid #C8A44A;border-radius:12px;padding:10px 14px;font:13px/1.45 Arial,sans-serif;max-width:680px;box-shadow:0 10px 30px rgba(0,0,0,.4);display:flex;gap:10px;align-items:center";
  bar.innerHTML = '<div id="chbSeoMsg" style="flex:1"></div><button id="chbSeoDl" style="display:none;padding:6px 12px;border-radius:8px;border:0;background:#C8A44A;color:#14110b;font-weight:700;cursor:pointer">Download report</button><button id="chbSeoX" style="padding:6px 12px;border-radius:8px;border:0;background:#5a1d1d;color:#fff;font-weight:700;cursor:pointer">Close</button>';
  document.body.appendChild(bar);
  const say = (h) => { bar.querySelector("#chbSeoMsg").innerHTML = h; };
  bar.querySelector("#chbSeoX").onclick = () => bar.remove();

  // ── fetching (one at a time, cached) ──
  const cache = new Map();
  async function getPage(path) {
    const url = new URL(path, SITE).href;
    if (cache.has(url)) return cache.get(url);
    let res = { url, status: 0, finalUrl: url, html: "", doc: null, robotsHeader: "" };
    try {
      const r = await fetch(url, { cache: "no-store", redirect: "follow", credentials: "omit", signal: AbortSignal.timeout(20000) });
      res.status = r.status; res.finalUrl = r.url; res.robotsHeader = r.headers.get("x-robots-tag") || "";
      res.html = await r.text();
      res.doc = parser.parseFromString(res.html, "text/html");
    } catch (e) { res.error = String(e); }
    cache.set(url, res);
    await wait(250);
    return res;
  }
  const linkStatus = new Map();
  async function statusOf(url) {
    const key = normUrl(url);
    if (linkStatus.has(key)) return linkStatus.get(key);
    let s = 0;
    try {
      let r = await fetch(url, { method: "HEAD", cache: "no-store", redirect: "follow", credentials: "omit", signal: AbortSignal.timeout(15000) });
      if (r.status === 405 || r.status === 0) r = await fetch(url, { cache: "no-store", credentials: "omit" });
      s = r.status;
    } catch { s = -1; }
    linkStatus.set(key, s);
    await wait(150);
    return s;
  }
  const sizeOf = new Map();
  async function imageKB(url) {
    if (sizeOf.has(url)) return sizeOf.get(url);
    let kb = null;
    try {
      const r = await fetch(url, { method: "HEAD", mode: "cors", cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(10000) });
      const n = Number(r.headers.get("content-length"));
      if (n) kb = Math.round(n / 1024);
    } catch {}
    sizeOf.set(url, kb);
    return kb;
  }

  // Cloudflare hides emails on the live site ("[email protected]"); this reads them back
  const cfDecode = (hex) => { try { const k = parseInt(hex.slice(0, 2), 16); let s = ""; for (let i = 2; i < hex.length; i += 2) s += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ k); return s; } catch { return ""; } };

  // ── sitemap ──
  say("Reading the sitemap…");
  const sitemap = new Map(); // normUrl -> lastmod
  async function readSitemap(path, depth = 0) {
    const s = await getPage(path);
    if (s.status !== 200 || !s.html) return;
    const xml = parser.parseFromString(s.html, "application/xml");
    const kids = [...xml.getElementsByTagName("sitemap")];
    if (kids.length && depth < 2) { for (const k of kids) { const loc = k.getElementsByTagName("loc")[0]?.textContent; if (loc) await readSitemap(pathOf(loc), depth + 1); } return; }
    for (const u of xml.getElementsByTagName("url")) {
      const loc = clean(u.getElementsByTagName("loc")[0]?.textContent);
      const lm = clean(u.getElementsByTagName("lastmod")[0]?.textContent);
      if (loc) sitemap.set(normUrl(loc), lm || "");
    }
  }
  await readSitemap("/sitemap.xml");
  const sitemapPaths = [...sitemap.keys()].map(pathOf).filter((p) => new URL(p, SITE).origin === SITE);
  console.log(`Sitemap: ${sitemap.size} page(s)`, sitemapPaths);

  const targets = CHECK_ALL_SITEMAP_PAGES ? [...new Set([...PAGES, ...sitemapPaths])] : PAGES;

  // ── links INTO each page (body copy only, not the header/nav/footer) ──
  const inbound = new Map(); // normUrl(target) -> Set(source paths)
  const inboundBox = new Map(); // v5: links from Related boxes (<nav class="chb-related">)
  if (CHECK_INBOUND && sitemapPaths.length) {
    for (const [i, p] of sitemapPaths.entries()) {
      say(`Reading page ${i + 1}/${sitemapPaths.length} for links into the Marketing Hub pages…`);
      const pg = await getPage(p);
      if (!pg.doc) continue;
      for (const a of pg.doc.body.querySelectorAll("a[href]")) {
        if (a.closest(".chb-related")) { // v5
          let u2; try { u2 = new URL(a.getAttribute("href") || "", SITE); } catch { continue; }
          if (u2.origin === SITE) { const t2 = normUrl(u2.href); if (t2 !== normUrl(p)) { if (!inboundBox.has(t2)) inboundBox.set(t2, new Set()); inboundBox.get(t2).add(pathOf(p)); } }
          continue;
        }
        if (a.closest("header, nav, footer")) continue;
        const href = a.getAttribute("href") || "";
        if (/^(#|tel:|mailto:|javascript:)/i.test(href)) continue;
        let u; try { u = new URL(href, SITE); } catch { continue; }
        if (u.origin !== SITE || u.hash && u.pathname.replace(/\/+$/, "") === "") continue;
        const t = normUrl(u.href); if (t === normUrl(p)) continue;
        if (!inbound.has(t)) inbound.set(t, new Set());
        inbound.get(t).add(pathOf(p));
      }
    }
  }

  // ═══════════════════════ CHECK ONE PAGE ═══════════════════════
  const all = []; // every finding
  const summary = [];
  async function checkPage(path, n, total) {
    say(`Checking ${n}/${total}: <b>${path}</b>…`);
    const out = [];
    const add = (status, area, check, detail = "") => out.push({ page: path, status, area, check, detail: String(detail) });
    const pg = await getPage(path);
    const pageUrl = normUrl(new URL(path, SITE).href);

    if (pg.status !== 200 || !pg.doc) {
      const near = sitemapPaths.filter((p) => path.split(/[-/]/).filter((w) => w.length > 3).some((w) => p.includes(w))).slice(0, 6);
      add("FAIL", "Page", "Page opens", `HTTP ${pg.status || pg.error}. ${near.length ? "Sitemap addresses that look similar: " + near.join(", ") : "Not in the sitemap either."}`);
      all.push(...out); summary.push({ page: path, http: pg.status, FAIL: 1, WARN: 0 }); return;
    }
    if (normUrl(pg.finalUrl) !== pageUrl) add("WARN", "Page", "Redirect", `${path} → ${pathOf(pg.finalUrl)}`);
    else add("OK", "Page", "Page opens", "HTTP 200");

    const d = pg.doc, head = d.head, body = d.body, html = pg.html;
    const hm = (sel) => head.querySelector(sel)?.getAttribute("content")?.trim() ?? null;
    const prop = (p) => hm(`meta[property="${p}"]`) ?? hm(`meta[name="${p}"]`);

    // indexing
    const robots = (hm('meta[name="robots"]') || "") + " " + pg.robotsHeader;
    add(/noindex/i.test(robots) ? "FAIL" : "OK", "Index", "Not blocked (noindex)", clean(robots) || "no robots tag");
    const inMap = sitemap.has(pageUrl);
    add(inMap ? "OK" : (sitemap.size ? "WARN" : "INFO"), "Index", "In the sitemap", inMap ? `lastmod ${sitemap.get(pageUrl) || "(none)"}` : (sitemap.size ? "not listed" : "sitemap not read"));
    const lm = sitemap.get(pageUrl);
    if (lm && Date.now() - new Date(lm) > 30 * 864e5) add("INFO", "Index", "Sitemap date is old", `${lm} — the sitemap was not regenerated after today's publish`);
    add(d.documentElement.getAttribute("lang") ? "OK" : "WARN", "Index", "Page language (html lang)", d.documentElement.getAttribute("lang") || "missing");

    // title
    const title = clean(head.querySelector("title")?.textContent);
    const bodyTitles = [...body.querySelectorAll("title")].map((t) => clean(t.textContent));
    if (!title) add("FAIL", "Title", "Title", "missing");
    else add(title.length > 70 ? "FAIL" : title.length > 60 ? "WARN" : title.length < 30 ? "WARN" : "OK", "Title", `Title (${title.length} chars)`, title + (title.length > 60 ? " — Google often cuts after ~60" : ""));
    if (bodyTitles.length) add("INFO", "Title", "Extra <title> in the code block (not used)", bodyTitles.join(" | "));

    // description
    const descs = [...head.querySelectorAll('meta[name="description"]')].map((m) => clean(m.getAttribute("content")));
    if (!descs.length || !descs[0]) add("FAIL", "Description", "Meta description", "missing");
    else add(descs[0].length > 160 ? "WARN" : descs[0].length < 70 ? "WARN" : "OK", "Description", `Meta description (${descs[0].length} chars)`, descs[0]);
    if (descs.length > 1) add("WARN", "Description", "More than one description in <head>", descs.length);

    // canonical
    const canH = [...head.querySelectorAll('link[rel="canonical"]')].map((l) => l.getAttribute("href"));
    const canB = [...body.querySelectorAll('link[rel="canonical"]')].map((l) => l.getAttribute("href"));
    if (!canH.length) add("FAIL", "Canonical", "Canonical in <head>", "missing");
    else {
      add(canH.length > 1 ? "WARN" : "OK", "Canonical", "Canonical in <head>", canH.join(" , "));
      add(normUrl(canH[0]) === pageUrl ? "OK" : "FAIL", "Canonical", "Canonical = this page's address", normUrl(canH[0]) === pageUrl ? "matches" : `points to ${canH[0]} but the page is ${path}`);
    }
    if (canB.length) {
      const differs = canB.filter((c) => !canH.length || normUrl(c) !== normUrl(canH[0]));
      if (!canH.length) add("FAIL", "Canonical", "Canonical only in the code block", `${canB.join(", ")} — Google ignores a canonical in the page body. Add it in the page's SEO settings → Canonical links`);
      else add(differs.length ? "FAIL" : "INFO", "Canonical", "Canonical inside the code block (body)", differs.length ? `DIFFERENT address: ${differs.join(", ")}` : "same address — harmless (Google only reads the <head> one)");
    }

    // social
    for (const k of ["og:title", "og:description", "og:image", "og:url", "og:type", "twitter:card", "twitter:image"]) {
      const v = prop(k);
      add(v ? "OK" : "WARN", "Social", k, v || "missing in <head>");
    }
    const ogUrl = prop("og:url");
    if (ogUrl && canH[0] && normUrl(ogUrl) !== normUrl(canH[0])) add("FAIL", "Social", "og:url = canonical", `og:url ${ogUrl} ≠ canonical ${canH[0]}`);
    const ogImg = prop("og:image") || "";
    if (ogImg.includes(EXPECT.otherAccount)) add("WARN", "Social", "og:image account", "image is from a different GHL account");
    if (/\.webp(\?|$)/i.test(ogImg)) add("INFO", "Social", "og:image is WebP", "Facebook/LinkedIn previews work best with a 1200×630 JPG");
    if (OLD_IDS.some((id) => ogImg.includes(id))) add("INFO", "Social", "og:image is an old heavy original", "only used for share previews, does not slow the page");

    // dates
    for (const m of d.querySelectorAll('meta[property^="article:"][property$="_time"], meta[name^="article:"][name$="_time"]')) {
      const k = m.getAttribute("property") || m.getAttribute("name"), v = m.getAttribute("content") || "";
      const where = head.contains(m) ? "<head>" : "code block";
      add(isoOk(v) ? "OK" : "FAIL", "Dates", `${k} (${where})`, isoOk(v) ? v : `BROKEN value "${v}"`);
    }
    const pub = prop("article:published_time"), mod = prop("article:modified_time");
    if (isoOk(pub) && isoOk(mod) && new Date(mod) < new Date(pub)) add("WARN", "Dates", "modified before published", `${mod} < ${pub}`);

    // headings
    const h1s = [...body.querySelectorAll("h1")].map(textOf);
    add(h1s.length === 1 ? "OK" : h1s.length ? "WARN" : "FAIL", "Content", `H1 count = ${h1s.length}`, h1s.join(" | "));
    const txtDoc = d.cloneNode(true); txtDoc.querySelectorAll("script,style,noscript,template,title,meta,link").forEach((x) => x.remove());
    const visible = clean(txtDoc.body?.textContent || "");
    add("INFO", "Content", "Words on the page", visible.split(" ").length);

    // schema
    const items = [], typeCount = {};
    let bad = 0;
    for (const s of d.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const j = JSON.parse(s.textContent);
        const flat = (x) => Array.isArray(x) ? x.forEach(flat) : x && typeof x === "object" && (x["@graph"] ? flat(x["@graph"]) : items.push(x));
        flat(j);
      } catch (e) { bad++; add("FAIL", "Schema", "JSON-LD block can't be read", String(e.message).slice(0, 120)); }
    }
    const typesOf = (x) => [].concat(x["@type"] || []);
    items.forEach((x) => typesOf(x).forEach((t) => (typeCount[t] = (typeCount[t] || 0) + 1)));
    add(items.length ? "OK" : "FAIL", "Schema", "Schema types", Object.entries(typeCount).map(([t, c]) => c > 1 ? `${t}×${c}` : t).join(", ") || "none");
    const has = (...t) => items.some((x) => typesOf(x).some((y) => t.includes(y)));
    add(has("Article", "BlogPosting", "NewsArticle", "WebPage") ? "OK" : "WARN", "Schema", "Article or WebPage", has("Article", "BlogPosting", "NewsArticle") ? "Article" : has("WebPage") ? "WebPage" : "missing");
    add(has("FAQPage") ? "OK" : "WARN", "Schema", "FAQPage (AEO)", has("FAQPage") ? "present" : "missing");
    add(has("LocalBusiness", "RealEstateAgent", "Organization") ? "OK" : "WARN", "Schema", "Business (LocalBusiness / Organization)", has("LocalBusiness", "RealEstateAgent") ? "present" : "missing");
    for (const a of items.filter((x) => typesOf(x).some((t) => /Article|BlogPosting/.test(t)))) {
      if (a.headline && a.headline.length > 110) add("WARN", "Schema", "Article headline over 110 chars", a.headline.length);
      for (const k of ["datePublished", "dateModified"]) add(isoOk(a[k]) ? "OK" : "FAIL", "Schema", `Article ${k}`, a[k] || "missing");
      if (!a.image) add("WARN", "Schema", "Article image", "missing");
      const me = a.mainEntityOfPage?.["@id"] || a.mainEntityOfPage;
      if (me && typeof me === "string") add(normUrl(me) === pageUrl ? "OK" : "FAIL", "Schema", "Article mainEntityOfPage = this page", me);
    }
    for (const w of items.filter((x) => typesOf(x).includes("WebPage"))) {
      const id = w.url || w["@id"];
      if (id) add(normUrl(id) === pageUrl ? "OK" : "FAIL", "Schema", "WebPage url = this page", id);
    }
    const emails = [...new Set(items.map((x) => x.email).filter(Boolean))];
    if (emails.length) add(emails.every((e) => e.trim().toLowerCase() === EXPECT.email) ? "OK" : "WARN", "Schema", "Email in schema", emails.join(", ") + (emails.some((e) => e.trim().toLowerCase() !== EXPECT.email) ? " — Sam to confirm which one" : ""));
    const phones = [...new Set(items.map((x) => x.telephone).filter(Boolean))];
    if (phones.length) add(phones.every((p) => p.replace(/[^\d+]/g, "") === EXPECT.phone) ? "OK" : "WARN", "Schema", "Phone in schema", phones.join(", "));

    // FAQ schema vs the FAQ shown on the page (AEO: Google + AI answers expect them to match word for word)
    // v4: the page's FAQ is read from real FAQ markup (accordion buttons + the answer under them, <details> in an
    //     FAQ area) — the same rules as ghl-faq-fix / ghl-faq-sync — and compared EXACTLY with the FAQPage schema.
    const qKey = (t) => clean(t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const cleanQ = (t) => clean(t).replace(/[\s+\-−–×✕▾▸▼▲›»⌄⌃]+$/u, "").trim();
    const faqArea = (n) => !!n.closest('.chb-faq-extra, [id*="faq" i], [class*="faq" i], [aria-labelledby*="faq" i]');
    const pageFaq = [];
    const pushQ = (q, a) => { q = cleanQ(q); if (!q || !/\?$/.test(q) || q.length > 200 || pageFaq.some((x) => qKey(x.q) === qKey(q))) return; pageFaq.push({ q, a: clean(a) }); };
    for (const btn of body.querySelectorAll('button[onclick*="toggleFaq"], button[class*="faq-btn"], button[class*="faq-q"]')) {
      const qEl = btn.querySelector('[class*="faq-q"]') || btn.querySelector("span") || btn;
      if (btn.nextElementSibling) pushQ(textOf(qEl), textOf(btn.nextElementSibling));
    }
    for (const det of body.querySelectorAll("details")) {
      const s = det.querySelector("summary"); if (!s || !faqArea(det)) continue;
      pushQ(textOf(s), textOf(det).replace(textOf(s), ""));
    }
    const qs = items.filter((x) => typesOf(x).includes("FAQPage")).flatMap((f) => [].concat(f.mainEntity || []));
    for (const q of qs) if (!q.acceptedAnswer?.text) add("FAIL", "AEO", "FAQ answer missing in schema", q.name);
    if (pageFaq.length && qs.length) {
      const sk = qs.map((q) => qKey(q.name)), pk = pageFaq.map((x) => qKey(x.q));
      const notShown = qs.filter((q) => !pk.includes(qKey(q.name))).map((q) => `"${q.name}"`);
      const notInSchema = pageFaq.filter((x) => !sk.includes(qKey(x.q))).map((x) => `"${x.q}"`);
      const sameOrder = !notShown.length && !notInSchema.length && sk.join("|") === pk.join("|");
      const ansDiff = pageFaq.filter((x) => { const q = qs.find((y) => qKey(y.name) === qKey(x.q)); return q && qKey(q.acceptedAnswer?.text || "").slice(0, 80) !== qKey(x.a).slice(0, 80); }).length;
      add(notShown.length || notInSchema.length ? "WARN" : "OK", "AEO", `FAQ schema = visible FAQ (schema ${qs.length} · page ${pageFaq.length})`,
        notShown.length || notInSchema.length
          ? [notShown.length ? "in schema, NOT on the page: " + notShown.join(" · ") : "", notInSchema.length ? "on the page, NOT in schema: " + notInSchema.join(" · ") : ""].filter(Boolean).join(" | ")
          : sameOrder ? "same questions, same order" : "same questions, different order");
      if (ansDiff) add("INFO", "AEO", "FAQ answers worded differently in schema", `${ansDiff} of ${pageFaq.length} (first 80 characters differ)`);
    } else if (pageFaq.length) add("WARN", "AEO", "Visible FAQ but no FAQPage schema", `${pageFaq.length} question(s) on the page`);
    else if (qs.length) {
      // no FAQ list in a known markup (e.g. article-style Q&A) → word-overlap check as before
      const STOP = new Set(["the", "and", "for", "are", "how", "what", "does", "can", "you", "your", "with", "from", "this", "that", "have", "should", "will", "there", "about", "when", "which", "into", "much", "long"]);
      const toks = (t) => clean(t).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ").filter((w) => w.length > 2 && !STOP.has(w));
      const candidates = [...body.querySelectorAll("button, summary, h1, h2, h3, h4, h5, dt, [class*='faq'] span")].map(textOf).filter((t) => t.length >= 10 && t.length <= 220).map(toks);
      const missing = [];
      for (const q of qs) {
        const t = toks(q.name || "");
        const best = Math.max(0, ...candidates.map((c) => t.filter((w) => c.includes(w)).length / Math.max(1, t.length)));
        if (best < 0.75) missing.push(q.name);
      }
      add(missing.length ? "WARN" : "OK", "AEO", `FAQ schema questions found on the page: ${qs.length - missing.length}/${qs.length} (no accordion/details FAQ list — word match)`, missing.length ? "In schema but NOT on the page: " + missing.map((m) => `"${m}"`).join(" · ") : "all match");
    }
    const aeo = body.querySelectorAll('[class*="aeo"]').length;
    add(aeo ? "OK" : "WARN", "AEO", "Direct-answer (AEO) blocks", aeo);

    // what the page really LOADS (images) and SHOWS (text + attributes) — not GHL's page data in <script>, not comments
    const shown = d.cloneNode(true);
    shown.querySelectorAll("script, noscript, template").forEach((x) => x.remove());
    const attrText = [...shown.querySelectorAll("*")].flatMap((el) => [...el.attributes].map((a) => a.value)).join(" ");
    const shownText = (shown.body ? textOf(shown.body) : "") + " " + attrText;
    const loads = [
      ...[...shown.querySelectorAll("img[src], source[src]")].map((e) => e.getAttribute("src")),
      ...[...shown.querySelectorAll("img[srcset], source[srcset]")].map((e) => e.getAttribute("srcset")),
      ...[...shown.querySelectorAll("[style]")].map((e) => e.getAttribute("style")),
      ...[...shown.querySelectorAll("style")].map((e) => e.textContent),
      ...[...shown.querySelectorAll("link[href]")].filter((l) => /icon|preload|image/i.test(l.getAttribute("rel") + " " + (l.getAttribute("as") || ""))).map((l) => l.getAttribute("href")),
    ].join(" ");

    // contact
    const tels = [...new Set([...body.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute("href").replace(/[^\d+]/g, "")))];
    const wrongTel = tels.filter((t) => t !== EXPECT.phone && t !== EXPECT.phone.slice(2) && t !== EXPECT.phone.slice(1));
    add(wrongTel.length ? "WARN" : "OK", "Contact", "Phone links", wrongTel.length ? "other numbers: " + wrongTel.join(", ") : `all ${EXPECT.phone}`);
    const oldShown = shownText.match(new RegExp(".{0,60}" + EXPECT.oldPhone.source + ".{0,60}", "g"));
    const oldAnywhere = html.match(new RegExp(".{0,60}" + EXPECT.oldPhone.source + ".{0,60}", "g"));
    if (oldShown) add("FAIL", "Contact", "Old number 440-429-1744 shown on the page", oldShown.join(" … "));
    else add(oldAnywhere ? "INFO" : "OK", "Contact", "Old number 440-429-1744", oldAnywhere ? "not shown — only inside a code comment / GHL page data (visitors and Google don't see it): " + oldAnywhere[0].replace(/\s+/g, " ").slice(0, 140) : "not found");
    const mails = [];
    for (const a of body.querySelectorAll("a[href]")) {
      const h = a.getAttribute("href");
      if (/^mailto:/i.test(h)) mails.push(h.slice(7));
      else if (/email-protection#/i.test(h)) mails.push(cfDecode(h.split("#")[1]));
    }
    body.querySelectorAll("[data-cfemail]").forEach((e) => mails.push(cfDecode(e.getAttribute("data-cfemail"))));
    const badMail = [...new Set(mails)].filter((m) => m.trim().toLowerCase() !== EXPECT.email || m !== m.trim());
    if (mails.length) add(badMail.length ? "WARN" : "OK", "Contact", "Email links", badMail.length ? "check: " + badMail.map((m) => `"${m}"`).join(", ") : `all ${EXPECT.email}`);

    // logo + images
    const headerLogo = [...body.querySelectorAll("img")].find((i) => /logo/i.test((i.getAttribute("alt") || "") + (i.getAttribute("class") || "") + (i.getAttribute("src") || "")));
    if (loads.includes(EXPECT.oldLogoId)) add("FAIL", "Images", "New WebP logo (old .svg gone)", "the old 487 KB logo .svg is still LOADED on this page");
    else add(loads.includes(EXPECT.newLogo) ? "OK" : "WARN", "Images", "New WebP logo (old .svg gone)", (loads.includes(EXPECT.newLogo) ? EXPECT.newLogo + " loads" : "new logo not found") + (html.includes(EXPECT.oldLogoId) ? " · old .svg id only mentioned in GHL page data (not loaded)" : ""));
    const otherAcc = [...new Set((loads.match(new RegExp(`https?://[^"'\\s)]*${EXPECT.otherAccount}[^"'\\s)]*`, "g")) || []))];
    for (const u of otherAcc) { const kb = CHECK_IMAGE_SIZES ? await imageKB(u) : null; add("WARN", "Images", "Image from another GHL account", u + (kb != null ? ` (${kb} KB)` : "")); }
    const left = OLD_IDS.filter((id) => id !== EXPECT.oldLogoId && loads.includes(id));
    const mentioned = OLD_IDS.filter((id) => id !== EXPECT.oldLogoId && !loads.includes(id) && html.includes(id));
    add(left.length ? "FAIL" : "OK", "Images", "Swapped heavy originals gone", left.length ? "still LOADED on the page: " + left.join(", ") : "none loaded" + (mentioned.length ? ` (${mentioned.join(", ")} only in share tags / page data)` : ""));
    const imgs = [...body.querySelectorAll("img")].filter((i) => i !== headerLogo && !/logo/i.test(i.getAttribute("alt") || ""));
    const noAlt = imgs.filter((i) => !clean(i.getAttribute("alt"))).length;
    const noSize = imgs.filter((i) => !i.getAttribute("width") || !i.getAttribute("height")).length;
    const lazy = imgs.filter((i) => /lazy/i.test(i.getAttribute("loading") || "")).length;
    if (imgs.length) {
      add(noAlt ? "WARN" : "OK", "Images", "Alt text", `${imgs.length - noAlt}/${imgs.length} images have alt`);
      add(noSize ? "WARN" : "OK", "Images", "width + height set (stops layout shift)", `${imgs.length - noSize}/${imgs.length}`);
      add("INFO", "Images", "Lazy loading", `${lazy}/${imgs.length} images lazy` + (/lazy/i.test(imgs[0].getAttribute("loading") || "") ? " (first image is lazy too)" : ""));
    } else add("INFO", "Images", "Photos on the page", "none (<img>)");
    const bg = [...new Set(([...d.querySelectorAll("style")].map((s) => s.textContent).join(" ").match(/url\(\s*['"]?(https?:[^'")\s]+)/g) || []).map((u) => u.replace(/^url\(\s*['"]?/, "")))].filter((u) => /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(u) && !/\/flags(@2x)?\.png/i.test(u)); // flags = GHL form widget
    const allImgs = [...new Set([...imgs.map((i) => i.getAttribute("src")).filter(Boolean), ...bg])].map((u) => new URL(u, SITE).href);
    const notWebp = allImgs.filter((u) => /\.(png|jpe?g)(\?|$)/i.test(u));
    if (notWebp.length) {
      let detail = [];
      for (const u of notWebp) {
        const kb = CHECK_IMAGE_SIZES ? await imageKB(u) : null;
        detail.push(`${u.split("/").pop()}${bg.includes(u) ? " (background)" : ""}${kb != null ? ` ${kb} KB` : ""}`);
        if (kb != null && kb > BIG_IMAGE_KB) add("WARN", "Images", `Heavy image (${kb} KB)`, u);
      }
      add("INFO", "Images", `Still JPG/PNG (not WebP): ${notWebp.length}`, detail.join(" · "));
    }

    // links on this page
    if (CHECK_LINKS) {
      const links = [...new Set([...body.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => h && !/^(#|tel:|mailto:|javascript:)/i.test(h) && !/email-protection/i.test(h)).map((h) => { try { const u = new URL(h, SITE); u.hash = ""; return u.href; } catch { return null; } }).filter((u) => u && new URL(u).origin === SITE))];
      const broken = [];
      for (const u of links) { const s = await statusOf(u); if (s < 200 || s >= 400) broken.push(`${pathOf(u)} (${s})`); }
      add(broken.length ? "FAIL" : "OK", "Links", `Internal links work: ${links.length - broken.length}/${links.length}`, broken.length ? "BROKEN: " + broken.join(", ") : "all open");
    }
    if (CHECK_INBOUND && sitemapPaths.length) {
      const src = [...(inbound.get(pageUrl) || [])];
      add(src.length >= MIN_INBOUND ? "OK" : "WARN", "Links", `Pages linking here in body copy: ${src.length} (SOP ${MIN_INBOUND}+)`, src.join(", ") || "none");
      const box = [...(inboundBox.get(pageUrl) || [])];
      add("INFO", "Links", `Pages linking here from Related boxes: ${box.length}`, box.join(", ") || "none"); // v5
    }

    // extra tags inside the code block (they are ignored — info only)
    const bodyMeta = body.querySelectorAll("meta").length;
    if (bodyMeta) add("INFO", "Code", "Meta tags inside the code block", `${bodyMeta} — Google reads the <head> ones (set in SEO settings)`);
    if (head.querySelector('meta[name="keywords"]')) add("INFO", "Code", "Meta keywords", "present — Google ignores this tag");

    all.push(...out);
    const c = (s) => out.filter((x) => x.status === s).length;
    summary.push({ page: path, http: pg.status, title: title.length, desc: descs[0]?.length || 0, schema: Object.keys(typeCount).join(", "), FAIL: c("FAIL"), WARN: c("WARN"), OK: c("OK") });
  }

  for (const [i, p] of targets.entries()) await checkPage(p, i + 1, targets.length);

  // ═══════════════════════ REPORT ═══════════════════════
  console.log("%cCLE SEO / AEO CHECK — summary", "font-weight:bold;font-size:14px;color:#9A7220");
  console.table(summary);
  const problems = all.filter((x) => x.status === "FAIL" || x.status === "WARN");
  console.log("%cProblems (FAIL first)", "font-weight:bold;color:#b91c1c");
  console.table(problems.sort((a, b) => (a.status === b.status ? 0 : a.status === "FAIL" ? -1 : 1)).map(({ page, status, area, check, detail }) => ({ page, status, area, check, detail: detail.slice(0, 160) })));
  for (const p of targets) {
    console.groupCollapsed(`Details · ${p}`);
    console.table(all.filter((x) => x.page === p).map(({ status, area, check, detail }) => ({ status, area, check, detail: detail.slice(0, 200) })));
    console.groupEnd();
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const lines = [`CLE SEO / AEO check — ${stamp} — ${SITE}`, `Sitemap pages: ${sitemap.size}`, ""];
  for (const p of targets) {
    const s = summary.find((x) => x.page === p) || {};
    lines.push(`=== ${p}  (FAIL ${s.FAIL || 0} · WARN ${s.WARN || 0})`);
    for (const x of all.filter((y) => y.page === p)) lines.push(`[${x.status}] ${x.area} — ${x.check}${x.detail ? ": " + x.detail : ""}`);
    lines.push("");
  }
  const text = lines.join("\n");
  window.chbSeoReport = { summary, findings: all, text };
  const dl = bar.querySelector("#chbSeoDl");
  dl.style.display = "inline-block";
  dl.onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = `cle-seo-check-${stamp}.txt`; a.click(); };
  const F = summary.reduce((n, s) => n + (s.FAIL || 0), 0), W = summary.reduce((n, s) => n + (s.WARN || 0), 0);
  say(`<b>Check finished</b> — ${targets.length} page(s): <span style="color:#ff8a8a">${F} FAIL</span> · <span style="color:#F4DC96">${W} WARN</span>. Nothing was changed. Tables are in the Console — click <b>Download report</b> and send me the file.`);
  console.log("%cReport kept as chbSeoReport. To copy the text:  copy(chbSeoReport.text)", "font-weight:bold");
})();
