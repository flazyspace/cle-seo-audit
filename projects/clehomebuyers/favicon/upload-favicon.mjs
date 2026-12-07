// upload-favicon.mjs — uploads cle-favicon-192.png to GHL Media (same API call that
// uploaded the 14 WebP images) and prints its URL for Website Settings → Favicon.
//
// You only need this if the Favicon setting won't let you upload the file directly.
//
// The token is NOT in this file. Make a NEW Private Integration in GHL
// (Settings → Private Integrations → scope "medias.write"), then in PowerShell, in
// the folder with this file and cle-favicon-192.png (Node 18 or newer):
//   $env:GHL_PIT = "pit-…your new token…"
//   node upload-favicon.mjs          ← dry run: checks the file, uploads nothing
//   node upload-favicon.mjs --go     ← uploads, prints the URL
// Afterwards: delete that Private Integration in GHL. Never paste the token in chat.
import { readFileSync, existsSync, statSync } from "node:fs";

const FILE = "cle-favicon-192.png";
const GO = process.argv.includes("--go");
const TOKEN = (process.env.GHL_PIT || "").trim();
const API = "https://services.leadconnectorhq.com/medias/upload-file";
const here = new URL(FILE, import.meta.url);

if (!existsSync(here)) { console.error(`${FILE} is not in this folder.`); process.exit(1); }
const buf = readFileSync(here);
const png = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
console.log(`${FILE}: ${png ? "PNG" : "NOT a PNG"}, ${w}×${h}, ${Math.round(statSync(here).size / 1024)} KB`);
if (!png || w !== h || w < 48) { console.error("A favicon must be a square PNG of at least 48×48."); process.exit(1); }

if (!GO) { console.log("\nDRY RUN — nothing uploaded. Run again with --go to upload."); process.exit(0); }
if (!/^pit-[\w-]{20,}$/.test(TOKEN)) {
  console.error('\nNo token. In PowerShell first:  $env:GHL_PIT = "pit-…"   (a NEW one, scope medias.write)');
  process.exit(1);
}

const form = new FormData();
form.append("file", new Blob([buf], { type: "image/png" }), FILE);
form.append("name", FILE);
form.append("hosted", "false");
for (let attempt = 1; attempt <= 3; attempt++) {
  const res = await fetch(API, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}`, Version: "2021-07-28", Accept: "application/json" }, body: form });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  if (res.ok && json?.url) {
    console.log(`\nUploaded ✓\n${json.url}\n\nNext: Sites → Websites → (each website) → Settings → Favicon → choose it from Media (or paste this URL) → Save.`);
    console.log("Then delete the Private Integration you made for this.");
    process.exit(0);
  }
  if (res.status === 401 || res.status === 403) { console.error(`\n${res.status} — the token was refused (needs scope medias.write). ${text.slice(0, 200)}`); process.exit(1); }
  if (attempt === 3 || (res.status < 500 && res.status !== 429)) { console.error(`\n${res.status} ${text.slice(0, 300)}`); process.exit(1); }
  await new Promise((r) => setTimeout(r, 1500 * attempt));
}
