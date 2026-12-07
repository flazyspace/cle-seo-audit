/* v2 — GHL page builder: fix the "SEO & AI search optimization" panel for /educational-resources.
   v1 bug fixed: it picked the Title box for Description. Now each label gets the FIRST box after it.
   Also replaces the homepage values the clone copied into meta tags + canonical, where they are editable boxes.
   Run in the Console with the "page-builder.leadconnectorhq.com" frame selected and the SEO panel open. */
(() => {
  const URL_NEW = 'https://clehomebuyers.com/educational-resources';
  const TITLE = 'Cleveland Home Selling Guides & Insights | CLE Home Buyers';
  const DESC = "Free guides for Cleveland sellers: how to sell, what sets your home's value, cash vs. traditional sale, market trends and neighborhood insights.";
  const KEYWORDS = 'Cleveland home selling guide, selling a house in Cleveland, Cleveland housing market 2026, Cleveland home value, cash vs traditional sale Cleveland, best time to sell a house in Cleveland';

  const boxes = () => [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea')];
  const setNative = (el, v) => {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    ['input', 'change', 'blur'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
  };
  const firstBoxAfter = (labelText) => {
    const labs = [...document.querySelectorAll('label, span, div, p, h4, h5')]
      .filter(n => n.childElementCount === 0 && n.textContent.trim() === labelText);
    for (const lab of labs) {
      const f = boxes().find(b => lab.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (f) return f;
    }
    return null;
  };

  const report = [];
  for (const [label, value] of [['Title', TITLE], ['Description', DESC], ['Keywords', KEYWORDS]]) {
    const f = firstBoxAfter(label);
    if (f) { setNative(f, value); report.push({ field: label, result: f.value === value ? 'set' : 'not accepted' }); }
    else report.push({ field: label, result: 'NOT FOUND' });
  }

  // Homepage values copied by the clone -> page-specific values (only boxes that are editable inputs)
  const swaps = [
    [v => v.trim() === 'https://clehomebuyers.com/' || v.trim() === 'https://clehomebuyers.com', URL_NEW, 'og:url / canonical'],
    [v => /^Sell Your House Fast in Cleveland/i.test(v), TITLE, 'og:title / twitter:title'],
    [v => /cash offer in 24 hours/i.test(v), DESC, 'og:description / twitter:description']
  ];
  const skip = new Set(['Title', 'Description', 'Keywords'].map(firstBoxAfter));
  boxes().forEach(b => {
    if (skip.has(b)) return;
    for (const [test, val, name] of swaps) if (test(b.value || '')) { setNative(b, val); report.push({ field: name, result: 'replaced' }); break; }
  });
  console.table(report);
  console.log('Anything not listed above (meta tag cards, canonical link) must be edited by hand: see the checklist. Then Save.');
})();
