// upload-cle-images.mjs — uploads the WebP images to GHL Media through the API,
// then writes ghl-fix-page-images.js with every swap filled in.
//
// API (HighLevel docs): POST https://services.leadconnectorhq.com/medias/upload-file
//   Authorization: Bearer <Private Integration Token>   (scope: medias.write)
//   Version: 2021-07-28 · multipart/form-data: file, name, hosted=false
//   → { fileId, url }
//
// RUN (PowerShell, in this folder; needs Node 18 or newer) — set the token first:  $env:GHL_PIT = "pit-…"  (a NEW one, scope medias.write)
//   node upload-cle-images.mjs            ← dry run: lists what it would upload
//   node upload-cle-images.mjs --go       ← uploads, then writes the page script
//
// SAFE TO RE-RUN: every upload is saved in uploaded.json; a file already there is
// never uploaded twice.
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { basename } from "node:path";

const GO = process.argv.includes("--go");
// The token is NOT in this file any more. $env:GHL_PIT, if set, still takes priority.
// ⚠ Delete or rotate this token in GHL once the upload is done — this file then
//   holds a dead token and is harmless. Don't share this file before that.
const BUILT_IN_TOKEN = ""; // removed: never keep a token in a file. Set $env:GHL_PIT = "pit-…" in PowerShell first.
const TOKEN = (process.env.GHL_PIT || BUILT_IN_TOKEN).trim();
const API = "https://services.leadconnectorhq.com/medias/upload-file";
const here = (f) => new URL(f, import.meta.url);

// ── which file replaces which old image (from image-replacements.csv) ──
const csv = readFileSync(here("image-replacements.csv"), "utf8").trim().split(/\r?\n/).slice(1);
const plan = csv
  .map((line) => line.match(/^([0-9a-f]{24})\.[a-z]+,([^,]+\.webp),/i))
  .filter(Boolean)
  .map(([, oldId, file]) => ({ oldId, file }));
const present = new Set(readdirSync(new URL(".", import.meta.url)).filter((f) => f.endsWith(".webp")));
const todo = plan.filter((p) => present.has(p.file));
const missing = plan.filter((p) => !present.has(p.file));

const uploadedPath = here("uploaded.json");
const uploaded = existsSync(uploadedPath) ? JSON.parse(readFileSync(uploadedPath, "utf8")) : {};

console.log(`${todo.length} image(s) in this folder are in the replacement list.`);
if (missing.length) console.log(`(not in this folder, skipped: ${missing.map((m) => m.file).join(", ")})`);
for (const p of todo) console.log(`  ${uploaded[p.file] ? "already uploaded" : "to upload       "}  ${p.file}  ← replaces ${p.oldId}`);

if (!GO) {
  console.log("\nDRY RUN — nothing uploaded. Run again with --go to upload.");
  process.exit(0);
}
if (!/^pit-[\w-]{20,}$/.test(TOKEN)) {
  console.error("\nThe token doesn't look right (it should start with pit-).");
  process.exit(1);
}

async function upload(file) {
  const form = new FormData();
  form.append("file", new Blob([readFileSync(here(file))], { type: "image/webp" }), file);
  form.append("name", file);
  form.append("hosted", "false");
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(API, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, Version: "2021-07-28", Accept: "application/json" },
      body: form,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    if (res.ok && json?.url) return json;
    if (res.status === 401 || res.status === 403)
      throw new Error(`${res.status} — the token was refused (check it has medias.write, or that it was not rotated). ${text.slice(0, 200)}`);
    if (attempt === 3 || res.status < 500 && res.status !== 429) throw new Error(`${res.status} ${text.slice(0, 300)}`);
    await new Promise((r) => setTimeout(r, 1500 * attempt));
  }
}

let n = 0;
for (const p of todo) {
  if (uploaded[p.file]) continue;
  process.stdout.write(`uploading ${p.file} … `);
  try {
    const r = await upload(p.file);
    uploaded[p.file] = { url: r.url, fileId: r.fileId, oldId: p.oldId, at: new Date().toISOString() };
    writeFileSync(uploadedPath, JSON.stringify(uploaded, null, 1)); // saved after EACH file
    console.log(`OK → ${r.url}`);
    n++;
  } catch (e) {
    console.log("FAILED");
    console.error(`  ${e.message}\n  Stopped. Fix that and run again — finished files are remembered.`);
    process.exit(1);
  }
}
console.log(`\n${n} uploaded now · ${Object.keys(uploaded).length} in uploaded.json`);

// ── write the page script with every swap filled in ──
const swaps = {};
for (const p of plan) if (uploaded[p.file]?.url) swaps[p.oldId] = uploaded[p.file].url;
const tpl = readFileSync(here("ghl-fix-page-images.template.js"), "utf8");
const js = tpl
  .replace("__DATE__", new Date().toISOString().slice(0, 10))
  .replace("__SWAPS__", JSON.stringify(swaps, null, 4).replace(/\n}/, "\n  }").replace(/\n {4}/g, "\n    "));
writeFileSync(here("ghl-fix-page-images.js"), js);
console.log(`\nWrote ghl-fix-page-images.js with ${Object.keys(swaps).length} swap(s). Next: run it in the builder, page by page.`);
