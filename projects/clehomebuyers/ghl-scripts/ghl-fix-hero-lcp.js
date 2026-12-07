/* ghl-fix-hero-lcp.js — v1 (Nov 16)
   GHL page builder (homepage): make the hero headline show at once.

   WHY: PageSpeed's slowest element on phones is the hero headline
   (h1.chb-title.fade-up). It fades in from invisible, and Google only counts
   it once it is visible — 3.6 s of "render delay" on a slow phone.

   WHAT IT DOES: adds ONE small CSS rule at the end of the hero block's <style>:
       .chb-hero .fade-up { opacity: 1 !important; }
   The hero items still SLIDE up as before — they just don't start invisible.
   Every other .fade-up on the page (below the hero) is untouched.
   Marked with a comment, so running it twice changes nothing.

   SAME SAFETY AS BEFORE: DRY_RUN first; a backup of every block to your
   clipboard before editing; one block through "Open Code Editor" → Save;
   it never clicks the page's Save / Publish.

   HOW TO RUN: homepage in the builder → F12 → Console → frame dropdown:
   "page-builder.leadconnectorhq.com" → paste → Enter.
*/
(async () => {
  // ─── SETTINGS ──────────────────────────────────────────────────────────────
  const DRY_RUN = true; // ← run once as true, read the table, then set false and run again
  const MARK = "/* hero-lcp-fix: hero shows at once (slides, no fade-in) */";
  const RULE = `\n${MARK}\n.chb-hero .fade-up { opacity: 1 !important; }\n`;
  // ───────────────────────────────────────────────────────────────────────────

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
  const btnByText = (re) =>
    [...document.querySelectorAll("button, [role=button], a")].filter(visible).find((b) => re.test(b.textContent.trim()));
  const press = (el) =>
    ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((t) =>
      el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })));

  // ── the builder's own store: where each block's code really lives ──
  let store = null;
  document.querySelectorAll("*").forEach((n) => {
    const st = n.__vue_app__?.config?.globalProperties?.$pinia?.state?.value;
    if (!store && st) for (const k of Object.keys(st)) if (Array.isArray(st[k]?.elements)) { store = st[k]; break; }
  });
  if (!store) return console.warn('Builder store not found. In the Console frame dropdown pick "page-builder.leadconnectorhq.com", then run again.');
  const codeOf = (id) => {
    const el = store.elements.find((e) => e && e.id === id);
    return el ? String(el.extra?.customCode?.value?.rawCustomCode ?? "") : null;
  };

  // ── what to change in one block's code ──
  function transform(code) {
    const notes = [];
    let out = code;
    // only the block that holds the hero section AND its fade-up items
    if (!/class\s*=\s*["'][^"']*\bchb-hero\b/i.test(out) || !/\bfade-up\b/.test(out)) return { out, notes };
    if (out.includes(MARK)) { notes.push("already fixed"); return { out, notes }; }
    const last = out.lastIndexOf("</style>");
    if (last === -1) { notes.push("⚠ hero found but no </style> in this block — skipped"); return { out, notes }; }
    out = out.slice(0, last) + RULE + out.slice(last);
    notes.push("hero: .chb-hero .fade-up shown at once (slide kept, fade removed)");
    return { out, notes };
  }

  // ── read every code block on the page ──
  const ids = [...document.querySelectorAll('[id^="custom-code-"]')].map((n) => n.id);
  const plan = [];
  const backup = {};
  for (const id of ids) {
    const code = codeOf(id);
    if (code == null) continue;
    backup[id] = code;
    const { out, notes } = transform(code);
    plan.push({ id, changes: notes.join(" · ") || "—", willEdit: out !== code, out });
  }
  console.log(`%c${ids.length} code blocks on this page`, "font-weight:bold");
  console.table(plan.map(({ id, changes, willEdit }) => ({ block: id, willEdit, changes })));
  const todo = plan.filter((p) => p.willEdit);
  if (!todo.length) return console.log("Nothing to change.");
  for (const p of todo) {
    const before = new Set(backup[p.id].split("\n").map((l) => l.trim()));
    const changed = p.out.split("\n").map((l) => l.trim()).filter((l) => l && !before.has(l));
    console.groupCollapsed(`${p.id} — ${p.changes}  (click to see the new lines)`);
    changed.forEach((l) => console.log(l.length > 220 ? l.slice(0, 220) + " …" : l));
    console.groupEnd();
  }
  if (DRY_RUN) return console.log(`%cDRY RUN — nothing edited. ${todo.length} block(s) would change. Set DRY_RUN = false and run again.`, "color:#b45309;font-weight:bold");

  copy(JSON.stringify(backup, null, 1));
  console.log("%cBACKUP of every code block copied to your clipboard — paste it into a text file NOW, then continue.", "color:#b91c1c;font-weight:bold");
  if (!confirm(`Backup copied to the clipboard (paste it somewhere safe first).\n\nEdit ${todo.length} code block(s) now?`)) return console.log("Stopped — nothing edited.");

  // ── one block at a time, through the editor ──
  function setEditor(code) {
    const cm5 = [...document.querySelectorAll(".CodeMirror")].filter(visible).pop();
    if (cm5 && cm5.CodeMirror) { cm5.CodeMirror.setValue(code); return "CodeMirror"; }
    const cm6 = [...document.querySelectorAll(".cm-content")].filter(visible).pop();
    const view = cm6 && (cm6.cmView?.view || cm6.cmView?.rootView?.view);
    if (view) { view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } }); return "CodeMirror6"; }
    if (window.monaco?.editor) {
      const eds = window.monaco.editor.getEditors ? window.monaco.editor.getEditors() : [];
      const ed = eds.filter((e) => visible(e.getDomNode && e.getDomNode())).pop();
      if (ed) { ed.setValue(code); return "Monaco"; }
      const m = window.monaco.editor.getModels().pop(); if (m) { m.setValue(code); return "Monaco model"; }
    }
    const ace = [...document.querySelectorAll(".ace_editor")].filter(visible).pop();
    if (ace && window.ace) { window.ace.edit(ace).setValue(code, -1); return "Ace"; }
    const ta = [...document.querySelectorAll("textarea")].filter(visible).pop();
    if (ta) {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(ta, code);
      ["input", "change"].forEach((t) => ta.dispatchEvent(new Event(t, { bubbles: true })));
      return "textarea";
    }
    return null;
  }

  const report = [];
  for (const p of todo) {
    const node = document.getElementById(p.id);
    if (!node) { report.push({ block: p.id, result: "not on the page any more — skipped" }); continue; }
    node.scrollIntoView({ block: "center" }); await wait(400);
    press(node); await wait(700);
    const open = btnByText(/^open code editor$/i);
    if (!open) { report.push({ block: p.id, result: 'no "Open Code Editor" button — STOPPED' }); break; }
    press(open); await wait(1000);
    const kind = setEditor(p.out);
    if (!kind) { report.push({ block: p.id, result: "editor not found — STOPPED (nothing written)" }); break; }
    await wait(300);
    const save = btnByText(/^(save|done|apply|update|ok)$/i);
    if (!save) { report.push({ block: p.id, editor: kind, result: "no Save button in the editor — STOPPED" }); break; }
    press(save); await wait(1000);
    const ok = codeOf(p.id) === p.out;
    report.push({ block: p.id, editor: kind, changes: p.changes, result: ok ? "OK" : "⚠ CHECK THIS BLOCK" });
    if (!ok) break; // stop at the first surprise, so at most one block needs a look
  }
  console.table(report);
  console.log("%cNow: preview the page, then click Save (and Publish) yourself.", "font-weight:bold");
  console.log("Something wrong? The backup on your clipboard has every block's original code by block id.");
})();
