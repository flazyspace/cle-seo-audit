/* v2 — GHL page builder: paste Educational Resources BLOCK 1 only (intro: breadcrumb, H1, jump links) through the editor UI
   (same approach as the meta-tag script: it clicks like a person would).
   For each EMPTY Custom Code element, top to bottom: select it -> "Open Code Editor" -> put the code in -> Save.
   BEFORE: the 1 empty element (at the TOP of the content section) must be in a normal page section, NOT inside the global footer/header.
   Run with the "page-builder.leadconnectorhq.com" frame selected in the Console. Then click Save/Publish yourself. */
(async () => {
  const BLOCKS = ["<!-- ============================================================\n     CLE HOME BUYERS | /educational-resources | BLOCK 1 of 7: Intro (H1, breadcrumb, jump links) — dark\n     2026-11-10 [XX]: new page block. Self-contained (own styles). Non-A2P. No JSON-LD.\n     Order on page: 1 Intro, 2 Guides, 3 Situations, 4 Market, 5 Neighborhoods, 6 FAQ, 7 CTA\n     ============================================================ -->\n<div class=\"chb-hub\">\n<style>\n.chb-hub{--d-bg1:#0B0A06;--d-bg2:#161209;--d-card:#221e10;--d-line:rgba(200,164,74,.22);--d-text:#F7F1E4;--d-soft:#d9d0bb;--d-mute:#a99f86;\n  --l-card:#fff;--l-ink:#0b0b0d;--l-text:#4f493f;--l-mute:#655f52;--l-line:rgba(212,166,42,.22);\n  --gold:#C8A44A;--gold-lt:#DFBE6A;--gold-dk:#9A7220;--gold-ink:#8a6306;\n  font-family:'DM Sans',Arial,Helvetica,sans-serif}\n.chb-hub *{box-sizing:border-box}\n:where(.chb-hub) a{color:inherit}\n.chb-hub a:focus-visible,.chb-hub button:focus-visible,.chb-hub summary:focus-visible{outline:2px solid var(--gold);outline-offset:3px;border-radius:6px}\n.hub-band{padding:80px 20px;scroll-margin-top:100px}\n.hub-wrap{max-width:1200px;margin:0 auto}\n.hub-dark{background:linear-gradient(180deg,var(--d-bg1) 0%,var(--d-bg2) 100%);color:var(--d-text)}\n.hub-light{background:linear-gradient(180deg,#f7f3e8 0%,#fff 100%);color:var(--l-ink)}\n/* headings */\n.hub-pill{display:inline-flex;align-items:center;gap:10px;padding:8px 14px;border-radius:999px;font-size:13px;font-weight:700}\n.hub-pill i{width:8px;height:8px;border-radius:50%;background:linear-gradient(135deg,#f0d470,var(--gold-dk))}\n.hub-dark .hub-pill{border:1px solid var(--d-line);color:var(--gold-lt);background:rgba(200,164,74,.08)}\n.hub-light .hub-pill{border:1px solid var(--l-line);color:var(--l-ink);background:#fff}\n:where(.chb-hub) h1{margin:18px 0 18px;font-size:clamp(32px,4.6vw,54px);line-height:1.07;font-weight:800;letter-spacing:-.02em;color:#fff;max-width:880px}\n:where(.chb-hub) h2{margin:14px 0 10px;font-size:clamp(26px,3vw,36px);line-height:1.15;font-weight:800;letter-spacing:-.01em}\n.hub-dark h2{color:#fff}\n.hub-light h2{color:var(--l-ink)}\n.hub-head{max-width:720px;margin-bottom:32px}\n.hub-head p{margin:0;font-size:16.5px;line-height:1.7}\n.hub-dark .hub-head p{color:var(--d-soft)}\n.hub-light .hub-head p{color:var(--l-mute)}\n:where(.chb-hub) h3{margin:0;font-size:19.5px;line-height:1.3;font-weight:700}\n/* intro */\n.hub-crumb{margin:0 0 26px;padding:0;list-style:none;display:flex;gap:8px;font-size:14px;color:var(--d-mute)}\n.hub-crumb li+li:before{content:\"/\";margin-right:8px;color:var(--d-mute)}\n.hub-crumb a{text-decoration:none;color:var(--d-soft)}\n.hub-crumb a:hover{color:var(--gold-lt)}\n.hub-lede{margin:0;max-width:760px;font-size:18px;line-height:1.7;color:var(--d-soft)}\n.hub-meta{margin:18px 0 0;font-size:14px;color:var(--d-mute)}\n.hub-jump{display:flex;flex-wrap:wrap;gap:10px;margin:28px 0 0;padding:0;list-style:none}\n.hub-jump a{display:inline-block;padding:10px 16px;border:1px solid var(--d-line);border-radius:10px;text-decoration:none;font-size:15px;font-weight:600;background:var(--d-card)}\n.hub-jump a:hover{border-color:var(--gold)}\n@media (max-width:640px){.hub-band{padding:56px 16px}}\n</style>\n<!-- 1. INTRO (dark) -->\n<header class=\"hub-band hub-dark\" id=\"educational-resources\">\n  <div class=\"hub-wrap\">\n    <ol class=\"hub-crumb\" aria-label=\"Breadcrumb\">\n      <li><a href=\"https://clehomebuyers.com/\">Home</a></li>\n      <li aria-current=\"page\">Educational Resources</li>\n    </ol>\n    <span class=\"hub-pill\"><i></i>Educational Resources</span>\n    <h1>Cleveland Home Selling Guides &amp; Local Market Insights</h1>\n    <p class=\"hub-lede\">Selling a home in Cleveland involves understanding your options, knowing what your property is worth in today’s market, and choosing the path that fits your situation. These free guides give you clear, local answers — no pressure, no sales pitch.</p>\n    <p class=\"hub-meta\">Written by the CLE Home Buyers team in Cleveland, Ohio · Updated November 2026</p>\n    <ul class=\"hub-jump\" aria-label=\"Jump to a section\">\n      <li><a href=\"#seller-guides\">Selling guides</a></li>\n      <li><a href=\"#by-situation\">Guides by situation</a></li>\n      <li><a href=\"#market-updates\">Market updates</a></li>\n      <li><a href=\"#neighborhoods\">Your neighborhood</a></li>\n      <li><a href=\"#seller-faq\">Seller FAQ</a></li>\n    </ul>\n  </div>\n</header>\n</div>\n"];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const visible = el => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const btnByText = re => [...document.querySelectorAll('button, [role=button], a')].filter(visible).find(b => re.test(b.textContent.trim()));
  const press = el => ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(t => el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })));

  // store: to find empty code elements and to verify each write
  let store = null;
  document.querySelectorAll('*').forEach(n => {
    const st = n.__vue_app__?.config?.globalProperties?.$pinia?.state?.value;
    if (!store && st) for (const k of Object.keys(st)) if (Array.isArray(st[k]?.elements)) { store = st[k]; break; }
  });
  const codeOf = id => { const el = store?.elements.find(e => e && e.id === id); return el ? String(el.extra?.customCode?.value?.rawCustomCode || '') : null; };
  const targets = [...document.querySelectorAll('[id^="custom-code-"]')].map(n => n.id).filter(id => codeOf(id) === '');
  console.log('Empty code blocks found (page order):', targets);
  if (targets.length < BLOCKS.length) return console.warn(`Need ${BLOCKS.length} empty Custom Code elements, found ${targets.length}.`);

  function setEditor(code) {
    const cm5 = [...document.querySelectorAll('.CodeMirror')].filter(visible).pop();
    if (cm5 && cm5.CodeMirror) { cm5.CodeMirror.setValue(code); return 'CodeMirror'; }
    const cm6 = [...document.querySelectorAll('.cm-content')].filter(visible).pop();
    const view = cm6 && (cm6.cmView?.view || cm6.cmView?.rootView?.view);
    if (view) { view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } }); return 'CodeMirror6'; }
    if (window.monaco?.editor) {
      const eds = window.monaco.editor.getEditors ? window.monaco.editor.getEditors() : [];
      const ed = eds.filter(e => visible(e.getDomNode && e.getDomNode())).pop();
      if (ed) { ed.setValue(code); return 'Monaco'; }
      const m = window.monaco.editor.getModels().pop(); if (m) { m.setValue(code); return 'Monaco model'; }
    }
    const ace = [...document.querySelectorAll('.ace_editor')].filter(visible).pop();
    if (ace && window.ace) { window.ace.edit(ace).setValue(code, -1); return 'Ace'; }
    const ta = [...document.querySelectorAll('textarea')].filter(visible).pop();
    if (ta) {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, code);
      ['input', 'change'].forEach(t => ta.dispatchEvent(new Event(t, { bubbles: true })));
      return 'textarea';
    }
    return null;
  }

  const report = [];
  for (let i = 0; i < BLOCKS.length; i++) {
    const id = targets[i], node = document.getElementById(id);
    node.scrollIntoView({ block: 'center' }); await wait(300);
    press(node); await wait(600);
    const open = btnByText(/^open code editor$/i);
    if (!open) { console.warn('No "Open Code Editor" button after selecting', id, '- visible buttons:', [...document.querySelectorAll('button')].filter(visible).map(b => b.textContent.trim()).filter(Boolean)); report.push({ block: i + 1, id, result: 'could not open editor, stopped' }); break; }
    press(open); await wait(900);
    const kind = setEditor(BLOCKS[i]);
    if (!kind) { console.warn('Editor opened but I could not find where to type. Classes seen:', [...new Set([...document.querySelectorAll('[class]')].filter(visible).map(e => String(e.className)).filter(c => /editor|code|monaco|cm-|ace/i.test(c)))].slice(0, 25)); report.push({ block: i + 1, id, result: 'editor type unknown, stopped' }); break; }
    await wait(300);
    const save = btnByText(/^(save|done|apply|update|ok)$/i);
    if (save) { press(save); await wait(900); }
    const ok = codeOf(id) === BLOCKS[i];
    report.push({ block: i + 1, id, editor: kind, saved: save ? save.textContent.trim() : '(no save button)', result: ok ? 'OK' : 'check this block' });
    if (!ok && !save) { console.warn('No Save/Done button found in the editor; stopped so nothing is lost.'); break; }
  }
  console.table(report);
  console.log('Preview the page, delete any extra empty block, then Save/Publish.');
})();
