#!/usr/bin/env node
/* heavy-jpgs-to-webp.mjs — v2 (Nov 20): the 3 heavy JPGs from Nov 17 + the 19 JPGs still on the site (Nov 20 check)
   → WebP, then their URLs go into ghl-fix-batch.js (v7). Files already made/uploaded are skipped.
   RUN (PowerShell, in the toolkit folder):
     .\seo prep-images clehomebuyers                 1. download + convert → projects\clehomebuyers\image-kit\heavy-webp\
     $env:GHL_PIT = "pit-…"                          2a. upload them to GHL Media yourself with a NEW token (scope medias.write)…
     .\seo prep-images clehomebuyers --upload            …and the URLs are filled into ghl-fix-batch.js
     .\seo prep-images clehomebuyers --urls <parma> <what-affects> <fastest-growing>
                                                     2b. …OR upload the files in GHL → Media by hand and paste their URLs in LIST order
   Then: .\seo run clehomebuyers ghl-fix-batch  (dry run), then --real.
   Needs sharp for step 1 (.\seo setup installs it). No token is ever saved in a file.
*/
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "heavy-webp");
const BATCH = path.join(HERE, "..", "ghl-scripts", "ghl-fix-batch.js");
const UPLOADED = path.join(HERE, "heavy-uploaded.json");
const API = "https://services.leadconnectorhq.com/medias/upload-file";
const M = "https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/";
const LIST = [
  { id: "69dd6cf8ef1dbfe76e16e7e2", file: "parma-house-for-sale.webp", label: "Parma 450 KB" },
  { id: "69de8f5cd8d5f6ae837b9d3f", file: "what-affects-home-value-cleveland.webp", label: "What Affects 403 KB" },
  { id: "69de6e943677cf2ce25fa5c3", file: "cleveland-fastest-growing-neighborhoods.webp", label: "Fastest-Growing 339 KB (also on the homepage)" },
  // v2 (Nov 20 check): every JPG still on the site
  { id: "69de6558e7237c4dd302964b", file: "how-long-cleveland-1.webp", label: "How Long 240 KB (also on the homepage)" },
  { id: "69de6564add632fcdc7d0d1e", file: "how-long-cleveland-2.webp", label: "How Long 238 KB" },
  { id: "69de654b3d4472564480fc82", file: "how-long-cleveland-3.webp", label: "How Long 200 KB" },
  { id: "69de6ae6add632fcdc7ea704", file: "best-time-cleveland-1.webp", label: "Best Time 277 KB" },
  { id: "69de6ae63d44725644829eb3", file: "best-time-cleveland-2.webp", label: "Best Time 101 KB" },
  { id: "69de6ae680b446d0fb6b1545", file: "best-time-cleveland-bg.webp", label: "Best Time background 146 KB (also on the homepage)" },
  { id: "69de6e94190683601a19addb", file: "fastest-growing-1.webp", label: "Fastest-Growing 196 KB" },
  { id: "69de6e94b935a2d764b98fd9", file: "fastest-growing-2.webp", label: "Fastest-Growing 144 KB" },
  { id: "69de6e94d8d5f6ae8372c4f4", file: "fastest-growing-3.webp", label: "Fastest-Growing 210 KB" },
  { id: "69de8f5c9ef76eebec551c79", file: "what-affects-home-value-2.webp", label: "What Affects 262 KB" },
  { id: "69dd68fb4d9bbeebe6968cfb", file: "brooklyn-oh-1.webp", label: "Brooklyn 251 KB" },
  { id: "69dd698acaf24b80a0fc5413", file: "brooklyn-oh-2.webp", label: "Brooklyn 182 KB" },
  { id: "69dd68fbcaf24b80a0fc36fb", file: "brooklyn-oh-3.webp", label: "Brooklyn 102 KB" },
  { id: "69dd68fbe34cc263fb7fcfb2", file: "brooklyn-oh-4.webp", label: "Brooklyn 201 KB" },
  { id: "69dd68fb328c56e1a0470b67", file: "brooklyn-oh-5.webp", label: "Brooklyn 121 KB" },
  { id: "69dd68fb376904eac22f6d5b", file: "brooklyn-oh-6.webp", label: "Brooklyn 284 KB" },
  { id: "69dd68fb4d9bbeebe6968cfc", file: "brooklyn-oh-bg.webp", label: "Brooklyn background 48 KB (also on Service Areas)" },
  { id: "69dd6cf84d9bbeebe69750f4", file: "parma-oh-2.webp", label: "Parma 160 KB" },
  { id: "69dd6cf8328c56e1a047d236", file: "parma-oh-bg.webp", label: "Parma background 60 KB (also on Service Areas)" },
];
const MAX_WIDTH = 1600, QUALITY = 78;
const args = process.argv.slice(2);
const kb = (n) => `${Math.round(n / 1024)} KB`;

function fill(urls) {
  if (!existsSync(BATCH)) { console.log("ghl-fix-batch.js not found next to image-kit (ghl-scripts folder)."); process.exit(1); }
  let s = readFileSync(BATCH, "utf8");
  for (const it of LIST) {
    const u = urls[it.id]; if (!u) continue;
    const re = new RegExp(`"${it.id}": "[^"]*",[^\\n]*`);
    if (!re.test(s)) { console.log(`Couldn't find the ${it.id} line in ghl-fix-batch.js`); process.exit(1); }
    s = s.replace(re, `"${it.id}": ${JSON.stringify(u)}, // ${it.label}`);
  }
  writeFileSync(BATCH, s);
  console.log(`\nFilled ${Object.keys(urls).length} URL(s) into ${path.relative(process.cwd(), BATCH)}.`);
  console.log("Next:  .\\seo run clehomebuyers ghl-fix-batch     (dry run, in each website), then add --real");
}

// ── 2b: URLs pasted by hand ──
const ui = args.indexOf("--urls");
if (ui >= 0) {
  const urls = args.slice(ui + 1, ui + 1 + LIST.length);
  if (urls.length !== LIST.length || urls.some((u) => !/^https:\/\/\S+\.webp(\?\S*)?$/i.test(u))) {
    console.log(`Give the ${LIST.length} WebP URLs in this order (each https://….webp):\n` + LIST.map((it, i) => `  ${i + 1}. ${it.file}  (${it.label})`).join("\n") + "\nEasier: use --upload with a token.");
    process.exit(1);
  }
  fill(Object.fromEntries(LIST.map((it, i) => [it.id, urls[i]])));
  process.exit(0);
}

// ── 1: download + convert ──
mkdirSync(OUT, { recursive: true });
let sharp = null;
const needConvert = LIST.some((it) => !existsSync(path.join(OUT, it.file)));
if (needConvert) {
  try { sharp = (await import("sharp")).default; }
  catch { console.log("sharp is not installed. Run  .\\seo setup  (or: npm install sharp)  once, then again."); process.exit(1); }
}
for (const it of LIST) {
  const dest = path.join(OUT, it.file);
  if (existsSync(dest)) { console.log(`already made  ${it.file}  (${kb(statSync(dest).size)})`); continue; }
  let buf = null, src = null;
  for (const ext of ["jpg", "jpeg", "png"]) {
    const r = await fetch(M + it.id + "." + ext).catch(() => null);
    if (r?.ok) { buf = Buffer.from(await r.arrayBuffer()); src = ext; break; }
  }
  if (!buf) { console.log(`Couldn't download ${it.id} (${it.label}).`); process.exit(1); }
  const meta = await sharp(buf).metadata();
  await sharp(buf).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(dest);
  const m2 = await sharp(dest).metadata();
  console.log(`${it.label.padEnd(46)} ${src} ${meta.width}×${meta.height} ${kb(buf.length)}  →  ${it.file} ${m2.width}×${m2.height} ${kb(statSync(dest).size)}`);
}
console.log(`\nWebP files: ${OUT}`);

// ── 2a: upload with a token from the environment ──
if (!args.includes("--upload")) {
  console.log("\nNext, either:\n  $env:GHL_PIT = \"pit-…\"   then   .\\seo prep-images clehomebuyers --upload\n  or upload the files in GHL → Media and run   .\\seo prep-images clehomebuyers --urls <url1> <url2> … (in the order listed above)");
  process.exit(0);
}
const TOKEN = (process.env.GHL_PIT || "").trim();
if (!/^pit-[\w-]{20,}$/.test(TOKEN)) { console.log('No token. In PowerShell first:  $env:GHL_PIT = "pit-…"   (a NEW Private Integration, scope medias.write). Never put it in a file or a chat.'); process.exit(1); }
const done = existsSync(UPLOADED) ? JSON.parse(readFileSync(UPLOADED, "utf8")) : {};
for (const it of LIST) {
  if (done[it.id]?.url) { console.log(`already uploaded  ${it.file}`); continue; }
  const form = new FormData();
  form.append("file", new Blob([readFileSync(path.join(OUT, it.file))], { type: "image/webp" }), it.file);
  form.append("name", it.file);
  form.append("hosted", "false");
  const res = await fetch(API, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}`, Version: "2021-07-28", Accept: "application/json" }, body: form });
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {}
  if (!res.ok || !j?.url) { console.log(`Upload failed for ${it.file}: ${res.status} ${text.slice(0, 200)}`); process.exit(1); }
  done[it.id] = { url: j.url, file: it.file, at: new Date().toISOString() };
  writeFileSync(UPLOADED, JSON.stringify(done, null, 1));
  console.log(`uploaded  ${it.file}  →  ${j.url}`);
}
fill(Object.fromEntries(Object.entries(done).map(([id, v]) => [id, v.url])));
console.log("Afterwards: delete that Private Integration in GHL (Settings → Private Integrations).");
