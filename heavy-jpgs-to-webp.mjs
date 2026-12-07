#!/usr/bin/env node
/* heavy-jpgs-to-webp.mjs — the 3 heavy JPGs from the Nov 17 check → WebP, then their URLs go into ghl-fix-batch.js
   RUN (PowerShell, in the toolkit folder):
     .\seo prep-images clehomebuyers                 1. download + convert → projects\clehomebuyers\image-kit\heavy-webp\
     $env:GHL_PIT = "pit-…"                          2a. upload them to GHL Media yourself with a NEW token (scope medias.write)…
     .\seo prep-images clehomebuyers --upload            …and the URLs are filled into ghl-fix-batch.js
     .\seo prep-images clehomebuyers --urls <parma> <what-affects> <fastest-growing>
                                                     2b. …OR upload the 3 files in GHL → Media by hand and paste their URLs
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
  const urls = args.slice(ui + 1, ui + 4);
  if (urls.length !== 3 || urls.some((u) => !/^https:\/\/\S+\.webp(\?\S*)?$/i.test(u))) {
    console.log("Give the 3 WebP URLs in this order: Parma, What Affects, Fastest-Growing (each https://….webp).");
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
  console.log("\nNext, either:\n  $env:GHL_PIT = \"pit-…\"   then   .\\seo prep-images clehomebuyers --upload\n  or upload the 3 files in GHL → Media and run   .\\seo prep-images clehomebuyers --urls <parma> <what-affects> <fastest-growing>");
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
