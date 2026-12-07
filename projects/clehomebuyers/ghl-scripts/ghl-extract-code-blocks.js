/* GHL editor: extract every custom code block on the open page.
   Paste into the DevTools Console while the page is open in the GHL builder.
   Read-only: it changes nothing in GHL. Output: a downloaded .txt file + console table.
   v2 (2026-11-23): the code is also kept in window.chbCodeBlocks, so .\seo run saves it into
   saved.json in the run folder (the toolkit Chrome may block the .txt download). Nothing else changed. */
(async () => {
  const found = new Map();                   // code -> info (dedupe identical blocks)
  const LOOKS_LIKE_CODE = s =>
    typeof s === 'string' && s.length > 40 &&
    /<\s*(script|style|div|section|link|meta|svg|iframe|a|p|h[1-6]|span|ul|img)\b/i.test(s) &&
    /<\/|\/>/.test(s);
  const CODE_KEYS = /^(code|customcode|custom_code|rawcode|html|rawhtml|content|value|text|source|embed|embedcode)$/i;

  function add(code, info) {
    const k = code.trim();
    if (!found.has(k)) found.set(k, info);
  }

  // 1) Walk the builder's app state (Vue 3 / Vue 2 / Pinia / Vuex / Nuxt): the saved code lives here.
  function walk(root, label) {
    const seen = new WeakSet();
    const stack = [{ v: root, path: label, depth: 0, owner: null }];
    let visits = 0;
    while (stack.length && visits < 400000) {
      const { v, path, depth, owner } = stack.pop();
      visits++;
      if (!v || typeof v !== 'object' || seen.has(v) || depth > 45) continue;
      if (v instanceof Node || v === window) continue;
      seen.add(v);
      // remember the nearest "element-like" object so we can label the block
      const isEl = v && (v.id || v.name || v.title || v.type || v.tag);
      const here = isEl ? { id: v.id, name: v.name || v.title, type: v.type || v.tag } : owner;
      let keys;
      try { keys = Object.keys(v); } catch (e) { continue; }
      const children = [];
      for (const key of keys) {
        let val;
        try { val = v[key]; } catch (e) { continue; }
        if (typeof val === 'string') {
          if (LOOKS_LIKE_CODE(val) && (CODE_KEYS.test(key) || val.includes('<script') || val.includes('<style'))) {
            add(val, { source: 'state', path: path + '.' + key, element: here });
          }
        } else if (val && typeof val === 'object') {
          children.push({ v: val, path: path + '.' + key, depth: depth + 1, owner: here });
        }
      }
      for (let i = children.length - 1; i >= 0; i--) stack.push(children[i]); // keep page order
    }
  }

  const roots = [];
  document.querySelectorAll('*').forEach(n => {
    if (n.__vue_app__) roots.push(['vue3', n.__vue_app__]);
    if (n.__vue__ && !n.parentElement?.__vue__) roots.push(['vue2', n.__vue__]);
  });
  for (const [kind, app] of roots) {
    try {
      if (kind === 'vue3') {
        const gp = app.config?.globalProperties || {};
        if (gp.$pinia?.state?.value) walk(gp.$pinia.state.value, 'pinia');
        if (gp.$store?.state) walk(gp.$store.state, 'vuex');
        const pinia = app._context?.provides && Object.values(app._context.provides).find(p => p && p.state && p._s);
        if (pinia?.state?.value) walk(pinia.state.value, 'pinia2');
        if (app._instance?.setupState) walk(app._instance.setupState, 'setup');
      } else {
        if (app.$store?.state) walk(app.$store.state, 'vuex');
        walk(app.$data, 'data');
      }
    } catch (e) { console.warn('skip root', kind, e); }
  }
  if (window.__NUXT__) walk(window.__NUXT__, 'nuxt');

  // 1b) Re-read the page-data files the builder already downloaded (JSON from GHL/Google storage).
  const urls = performance.getEntriesByType('resource').map(e => e.name)
    .filter(u => /\.json(\?|$)|page-data|pagedata|funnels\/page|\/pages?\//i.test(u) && !/\.js(\?|$)|\.css(\?|$)|fonts|sentry|analytics/i.test(u));
  for (const u of [...new Set(urls)]) {
    try {
      const r = await fetch(u, { credentials: 'include' });
      const t = await r.text();
      if (!t.includes('<')) continue;
      let data; try { data = JSON.parse(t); } catch (e) { continue; }
      walk(data, 'file:' + u.split('?')[0].split('/').slice(-2).join('/'));
    } catch (e) { /* blocked or expired: skip */ }
  }

  // 2) Fallback: what the editor canvas renders for custom code elements.
  document.querySelectorAll('[class*="custom-code"],[class*="customCode"],[class*="c-code"],[data-element-type*="code"],[id*="custom-code"]')
    .forEach((n, i) => {
      const html = n.innerHTML;
      if (LOOKS_LIKE_CODE(html)) add(html, { source: 'canvas (rendered, may differ from saved code)', path: n.id || n.className, element: { id: n.id } });
    });

  // 3) Report
  const blocks = [...found.entries()].map(([code, info], i) => ({ n: i + 1, ...info, code }));
  if (!blocks.length) {
    console.warn('No code blocks found. Check: (1) the page is open in the builder, (2) in the Console "top" dropdown, pick the builder frame and run again.');
    return;
  }
  console.table(blocks.map(b => ({
    n: b.n, source: b.source,
    element: [b.element?.name, b.element?.type, b.element?.id].filter(Boolean).join(' | '),
    chars: b.code.length,
    starts: b.code.trim().slice(0, 70)
  })));

  // v2: keep the saved code (not the canvas copies) where .\seo run picks it up → saved.json
  window.chbCodeBlocks = {
    page: location.href,
    title: document.title,
    at: new Date().toISOString(),
    blocks: blocks.filter(b => b.source === 'state' || /^file:/.test(b.path || ''))
      .map(b => ({ n: b.n, id: b.element?.id || '', name: b.element?.name || '', path: b.path, chars: b.code.length, code: b.code }))
  };

  const sep = '\n\n' + '='.repeat(80) + '\n';
  const text = blocks.map(b =>
    `BLOCK ${b.n}\nsource: ${b.source}\npath: ${b.path}\nelement: ${JSON.stringify(b.element || {})}\nchars: ${b.code.length}\n${'-'.repeat(80)}\n${b.code}`
  ).join(sep);
  const page = (document.title || 'ghl-page').replace(/[^\w-]+/g, '_').slice(0, 60);
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })),
    download: `${page}_code-blocks_${new Date().toISOString().slice(0, 10)}.txt`
  });
  document.body.appendChild(a); a.click(); a.remove();
  try { await navigator.clipboard.writeText(text); console.log('Also copied to clipboard.'); } catch (e) { }
  console.log(`Done: ${blocks.length} block(s) saved to ${a.download} (also kept for saved.json: ${window.chbCodeBlocks.blocks.length} saved block(s))`);
  window.__ghlBlocks = blocks; // inspect in console: __ghlBlocks[0].code
})();