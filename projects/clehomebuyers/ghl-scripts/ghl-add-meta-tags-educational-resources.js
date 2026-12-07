/* GHL page builder: add the custom meta tags for /educational-resources.
   Run with the "page-builder.leadconnectorhq.com" frame selected in the Console and the SEO panel open
   (scroll so "Custom meta tags  + Add" is visible). It clicks "+ Add", fills name + value, confirms,
   one tag at a time. Skips tags already in the list. Stops and prints what it saw if the form looks different. */
(async () => {
  const TAGS = [
    ['og:title', 'Cleveland Home Selling Guides & Insights | CLE Home Buyers'],
    ['og:description', "Free guides for Cleveland sellers: how to sell, what sets your home's value, cash vs. traditional sale, market trends and neighborhood insights."],
    ['og:url', 'https://clehomebuyers.com/educational-resources'],
    ['og:type', 'website'],
    ['og:site_name', 'CLE Home Buyers'],
    ['twitter:card', 'summary_large_image'],
    ['twitter:title', 'Cleveland Home Selling Guides & Insights | CLE Home Buyers'],
    ['twitter:description', "Free guides for Cleveland sellers: how to sell, what sets your home's value, cash vs. traditional sale, market trends and neighborhood insights."]
  ];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const visible = el => !!(el && el.offsetParent !== null);
  const boxes = () => [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea')].filter(visible);
  const buttons = () => [...document.querySelectorAll('button, [role=button]')].filter(visible);
  const setNative = (el, v) => {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    ['input', 'change', 'blur'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
  };
  const label = [...document.querySelectorAll('span, div, label, p')].find(n => n.childElementCount === 0 && n.textContent.trim() === 'Custom meta tags');
  if (!label) return console.warn('"Custom meta tags" not found. Open the SEO panel, scroll to Links & tags, pick the page-builder frame, run again.');
  const addBtn = () => buttons().find(b => /^\+?\s*add$/i.test(b.textContent.trim()) && (label.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
  const existing = () => {
    const sec = label.closest('div')?.parentElement?.parentElement || document.body;
    return sec.textContent;
  };

  const report = [];
  for (const [name, value] of TAGS) {
    if (existing().includes(name)) {
      report.push({ tag: name, result: 'already there, skipped' }); continue;
    }
    const btn = addBtn();
    if (!btn) { report.push({ tag: name, result: '"+ Add" button not found' }); break; }
    const beforeBoxes = new Set(boxes()), beforeBtns = new Set(buttons());
    btn.click(); await wait(500);
    const fresh = boxes().filter(b => !beforeBoxes.has(b));
    if (fresh.length < 2) {
      console.warn('After clicking "+ Add" I expected 2 new boxes (name, value) but found', fresh.length,
        '. New buttons:', buttons().filter(b => !beforeBtns.has(b)).map(b => b.textContent.trim()),
        '. Placeholders:', fresh.map(b => b.placeholder));
      report.push({ tag: name, result: 'form looks different, stopped' }); break;
    }
    setNative(fresh[0], name); setNative(fresh[1], value); await wait(200);
    const confirm = buttons().filter(b => !beforeBtns.has(b) || b === btn)
      .find(b => b !== btn && /^(save|add|done|apply|confirm|ok)$/i.test(b.textContent.trim()));
    if (confirm) { confirm.click(); await wait(500); }
    report.push({ tag: name, result: confirm ? 'added' : 'filled (no confirm button: inline row)' });
  }
  console.table(report);
  console.log('Check the list in the panel, then click Save in GHL.');
})();
