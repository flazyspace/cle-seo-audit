/* ghl-backup-copy.js — v1 (Nov 20, 2026) · SEO toolkit (any GoHighLevel website) · read-only
   Copies the undo backups that the GHL builder scripts keep in this browser (ghl-fix-batch, ghl-faq-fix,
   ghl-faq-sync …), even after the builder page was reloaded — window.chbBatchBackup is gone after a reload,
   these stored copies are not.
   Each backup = the page's Custom Code blocks exactly as they were BEFORE the script changed them.

   HOW TO RUN: builder → F12 → Console → frame "page-builder.leadconnectorhq.com" → paste → Enter.
     (or  .\seo run <project> ghl-backup-copy  — the runner also saves them in reports\…\saved.json)
   Then paste into Notepad and save as  projects\<project>\backups\<script>-<website>-<date>.json
   Nothing on the website is changed.
*/
(() => {
  const ONLY = ""; // e.g. "chbFaqFix-v62" = only that script's backups; "" = all of them
  const found = {};
  for (const k of Object.keys(localStorage)) {
    const m = k.match(/^(.+?):backup:(.+)$/);
    if (!m || m[2] === "all" || (ONLY && m[1] !== ONLY)) continue;
    try { (found[m[1]] ||= {})[m[2]] = JSON.parse(localStorage[k]); } catch { (found[m[1]] ||= {})[m[2]] = localStorage[k]; }
  }
  const keys = Object.keys(found);
  if (!keys.length) return console.warn('No backups found in this browser. Wrong frame? Pick "page-builder.leadconnectorhq.com" in the Console frame dropdown.');
  console.table(keys.flatMap((s) => Object.keys(found[s]).map((page) => ({ script: s, page, blocks: Object.keys(found[s][page] || {}).length }))));
  const out = keys.length === 1 ? found[keys[0]] : found;
  window.chbBackupCopy = out;
  const text = JSON.stringify(out, null, 2);
  if (typeof copy === "function") { copy(text); console.log(`%cCopied ${text.length.toLocaleString()} characters — paste into Notepad and save as .json`, "color:#15803d;font-weight:bold"); }
  else console.log("%cType  copy(JSON.stringify(chbBackupCopy, null, 2))  and press Enter, then paste into Notepad.", "font-weight:bold");
})();
