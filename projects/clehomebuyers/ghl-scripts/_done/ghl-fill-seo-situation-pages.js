/* 2026-11-12 — GHL page builder: fill the SEO panel for the 8 situation pages (Cle Home buyers website).
   ONE script for all 8: it detects which page is open from the page's H1 (or asks you).
   Fills Title + Description (+ Canonical URL if your panel has that box), then adds the share tags
   (og:/twitter:) with "+ Add" under Custom meta tags. Skips tags already there.

   How to run, per page:
   1. Open the page in the builder → Settings (gear) → SEO & AI search optimization panel. Scroll so
      "Custom meta tags  + Add" is visible.
   2. DevTools Console → frame dropdown → pick "page-builder.leadconnectorhq.com" → paste → Enter.
   3. Check the table it prints, then click Save in GHL. Publish the page.
   Titles ≤60 characters, descriptions ≤155. All claims are taken from the page's own copy. */
(async () => {
  const PAGES = [
    { slug: 'sell-house-as-is-cleveland', h1: 'Sell Your House As-Is in Cleveland',
      title: 'Sell Your House As-Is in Cleveland, OH | CLE Home Buyers',
      desc: 'Sell your Cleveland house as-is for cash. No repairs, cleanouts or inspection demands, no fees, close in as little as 14 days. Free, no-obligation offer.' },
    { slug: 'sell-inherited-house-cleveland', h1: 'Sell an Inherited House in Cleveland',
      title: 'Sell an Inherited House in Cleveland | CLE Home Buyers',
      desc: 'Inherited a house in Cleveland? Sell it as-is for cash with no cleanout or fees. We work with your probate attorney and the Cuyahoga County court timeline.' },
    { slug: 'sell-house-needs-repairs-cleveland', h1: 'Sell a House That Needs Repairs in Cleveland',
      title: 'Sell a House Needing Repairs in Cleveland | CLE Home Buyers',
      desc: 'Sell a Cleveland house that needs repairs without fixing anything. Cash offer in any condition, no inspections to pass, $0 fees, close in 14 days.' },
    { slug: 'sell-house-foreclosure-cleveland', h1: 'Facing Foreclosure in Cleveland',
      title: 'Sell a House in Foreclosure in Cleveland | CLE Home Buyers',
      desc: "Facing foreclosure in Cleveland? You can still sell before the sheriff's sale, pay off the lender at closing and keep your equity. Confidential cash offer." },
    { slug: 'sell-rental-property-cleveland', h1: 'Sell Your Cleveland Rental Property',
      title: 'Sell Your Rental Property in Cleveland | CLE Home Buyers',
      desc: 'Sell your Cleveland rental with tenants, back rent or repairs. No showings, no evictions, no commissions. One door or a whole portfolio, close in 14 days.' },
    { slug: 'sell-probate-house-cleveland', h1: 'Sell a Probate House in Cleveland',
      title: 'Sell a Probate House in Cleveland | CLE Home Buyers',
      desc: 'Executor of a Cleveland estate? We buy probate houses as-is, contents and all, work with your probate attorney and pay proceeds to the estate account.' },
    { slug: 'sell-house-during-divorce-cleveland', h1: 'Sell Your House During a Divorce in Cleveland',
      title: 'Sell a House During Divorce in Cleveland | CLE Home Buyers',
      desc: 'Selling a house during a divorce in Cleveland? One written cash offer to both spouses, no showings, no yard sign, proceeds held in escrow.' },
    { slug: 'sell-vacant-house-cleveland', h1: 'Sell Your Vacant House in Cleveland',
      title: 'Sell Your Vacant House in Cleveland | CLE Home Buyers',
      desc: 'Sell your vacant Cleveland house as-is: boarded, cited by the city or full of belongings. No repairs, no cleanout, close remotely from anywhere.' }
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
  const leafLabels = test => [...document.querySelectorAll('label, span, div, p, h4, h5')].filter(n => n.childElementCount === 0 && test(n.textContent.trim()));
  const firstBoxAfter = test => {
    for (const lab of leafLabels(test)) {
      const f = boxes().find(b => lab.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (f) return f;
    }
    return null;
  };

  // 1. which page is open?
  const text = (document.body.innerText || '').toLowerCase();
  let page = PAGES.find(p => text.includes(p.h1.toLowerCase()));
  if (!page) {
    const n = prompt('Could not tell which page is open. Type its number:\n' + PAGES.map((p, i) => `${i + 1}. /${p.slug}`).join('\n'));
    page = PAGES[Number(n) - 1];
    if (!page) return console.warn('Stopped: no page chosen.');
  }
  const URL_PAGE = 'https://clehomebuyers.com/' + page.slug;
  if (!confirm(`Fill SEO for /${page.slug}?\n\nTitle: ${page.title}\n\nDescription: ${page.desc}`)) return console.warn('Stopped by you.');

  const report = [];
  // 2. Title, Description, Canonical
  for (const [name, test, value] of [
    ['Title', t => t === 'Title' || t === 'Page Title' || t === 'SEO Title', page.title],
    ['Description', t => t === 'Description' || t === 'Meta Description' || t === 'SEO Description', page.desc],
    ['Canonical URL', t => /^canonical/i.test(t), URL_PAGE]
  ]) {
    const f = firstBoxAfter(test);
    if (!f) { report.push({ field: name, result: name === 'Canonical URL' ? 'no canonical box in this panel (GHL adds it on publish; the audit will confirm)' : 'NOT FOUND' }); continue; }
    const old = f.value; setNative(f, value);
    report.push({ field: name, result: f.value === value ? (old && old !== value ? `replaced "${old.slice(0, 50)}"` : 'set') : 'not accepted' });
  }

  // 3. share tags under "Custom meta tags"
  const TAGS = [
    ['og:title', page.title], ['og:description', page.desc], ['og:url', URL_PAGE], ['og:type', 'website'],
    ['og:site_name', 'CLE Home Buyers'], ['twitter:card', 'summary_large_image'],
    ['twitter:title', page.title], ['twitter:description', page.desc]
  ];
  const label = leafLabels(t => t === 'Custom meta tags')[0];
  if (!label) {
    report.push({ field: 'meta tags', result: '"Custom meta tags" not visible: scroll the panel to it and run again (Title/Description above are already filled)' });
  } else {
    const section = () => (label.closest('div')?.parentElement?.parentElement || document.body);
    const addBtn = () => buttons().find(b => /^\+?\s*add$/i.test(b.textContent.trim()) && (label.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
    for (const [name, value] of TAGS) {
      if (section().textContent.includes(name)) { report.push({ field: name, result: 'already there, skipped (check its value)' }); continue; }
      const btn = addBtn();
      if (!btn) { report.push({ field: name, result: '"+ Add" button not found, stopped' }); break; }
      const beforeBoxes = new Set(boxes()), beforeBtns = new Set(buttons());
      btn.click(); await wait(500);
      const fresh = boxes().filter(b => !beforeBoxes.has(b));
      if (fresh.length < 2) { report.push({ field: name, result: `form looks different (${fresh.length} new boxes), stopped` }); break; }
      setNative(fresh[0], name); setNative(fresh[1], value); await wait(200);
      const ok = buttons().filter(b => !beforeBtns.has(b)).find(b => /^(save|add|done|apply|confirm|ok)$/i.test(b.textContent.trim()));
      if (ok) { ok.click(); await wait(500); }
      report.push({ field: name, result: ok ? 'added' : 'filled (inline row)' });
    }
  }
  console.log(`/${page.slug}`);
  console.table(report);
  console.log('Now click Save in GHL, then Publish. Next page: open it and run this script again.');
})();
