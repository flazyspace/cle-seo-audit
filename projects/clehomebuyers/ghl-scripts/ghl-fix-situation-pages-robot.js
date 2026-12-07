/* 2026-11-13 v6 — CLE Home Buyers: fix the 8 situation pages in ONE run (GHL website builder console script).
   Per page it: switches page with the top-bar page dropdown + search → swaps the homepage header code for the
   inner-pages header → fixes the footer Privacy/Terms links → opens the SEO panel (top-bar SEO icon) → fills
   Title, Description, canonical (if there is a box) and the 8 share tags → clicks Save (and Publish if you say so).
   v2: the open page is identified ONLY by the page URL the builder shows (never by page text), and every
   step re-checks it; if the URL is not the target page, it stops without changing anything.
   v6: switches pages by itself with GHL's own page dropdown, search box and page buttons (recorded in your builder).
   v5: opens collapsed sections (Content, Keywords, Author, Images, Links & tags) without ever clicking an open one shut;
   a field is only used if its box sits directly under its label.
   v4: CHECK ONLY or CHECK + FIX. Every page is checked field by field (title, description, keywords, author,
   image, the 9 share tags, canonical) and only what is missing or wrong is filled. Schema in the panel is
   left empty on purpose: these pages already carry their schema in a code block.
   v3: before each page an on-screen banner says which page is next and waits 6 s (Pause / Skip / Stop).
   If it can't do a step, the banner asks you to do it by hand: GHL stays clickable, and it carries on
   by itself as soon as it sees the step done (e.g. the right page open).
   Progress is remembered: if the page reloads, paste again and it skips the pages already done.
   Run: open "Cle Home buyers" → Edit any page → DevTools Console → frame "page-builder.leadconnectorhq.com" → paste. */
(async () => {
  const DATA = {"pages": [{"slug": "sell-house-as-is-cleveland", "name": "sell house as is cleveland", "h1": "Sell Your House As-Is in Cleveland", "title": "Sell Your House As-Is in Cleveland, OH | CLE Home Buyers", "desc": "Sell your Cleveland house as-is for cash. No repairs, cleanouts or inspection demands, no fees, close in as little as 14 days. Free, no-obligation offer.", "image": "https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8ab8b36aa4a07e8e12fd6.webp", "keywords": "sell house as is Cleveland, sell my house as is Ohio, cash home buyers Cleveland, sell house without repairs Cleveland, we buy houses Cleveland"}, {"slug": "sell-inherited-house-cleveland", "name": "sell inherited house cleveland", "h1": "Sell an Inherited House in Cleveland", "title": "Sell an Inherited House in Cleveland | CLE Home Buyers", "desc": "Inherited a house in Cleveland? Sell it as-is for cash with no cleanout or fees. We work with your probate attorney and the Cuyahoga County court timeline.", "image": "https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8bbb8c9d5b7168d977813.webp", "keywords": "sell inherited house Cleveland, inherited property Ohio, sell house in probate Cuyahoga County, cash buyer inherited home, we buy houses Cleveland"}, {"slug": "sell-house-needs-repairs-cleveland", "name": "sell house needs repairs cleveland", "h1": "Sell a House That Needs Repairs in Cleveland", "title": "Sell a House Needing Repairs in Cleveland | CLE Home Buyers", "desc": "Sell a Cleveland house that needs repairs without fixing anything. Cash offer in any condition, no inspections to pass, $0 fees, close in 14 days.", "image": "https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8c1a662e27143a1503131.webp", "keywords": "sell house that needs repairs Cleveland, sell fixer upper Cleveland, sell house in any condition Ohio, cash home buyers Cleveland, we buy houses Cleveland"}, {"slug": "sell-house-foreclosure-cleveland", "name": "sell house foreclosure cleveland", "h1": "Facing Foreclosure in Cleveland", "title": "Sell a House in Foreclosure in Cleveland | CLE Home Buyers", "desc": "Facing foreclosure in Cleveland? You can still sell before the sheriff's sale, pay off the lender at closing and keep your equity. Confidential cash offer.", "image": "https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8c7ab736386d0dce544c4.webp", "keywords": "sell house in foreclosure Cleveland, stop foreclosure Ohio, pre-foreclosure sale Cuyahoga County, sell house before sheriff sale, cash home buyers Cleveland"}, {"slug": "sell-rental-property-cleveland", "name": "sell rental property cleveland", "h1": "Sell Your Cleveland Rental Property", "title": "Sell Your Rental Property in Cleveland | CLE Home Buyers", "desc": "Sell your Cleveland rental with tenants, back rent or repairs. No showings, no evictions, no commissions. One door or a whole portfolio, close in 14 days.", "image": "https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8cdc6736386d0dce62d3a.webp", "keywords": "sell rental property Cleveland, sell house with tenants Ohio, sell rental portfolio Cleveland, landlord cash buyer, we buy houses Cleveland"}, {"slug": "sell-probate-house-cleveland", "name": "sell probate house cleveland", "h1": "Sell a Probate House in Cleveland", "title": "Sell a Probate House in Cleveland | CLE Home Buyers", "desc": "Executor of a Cleveland estate? We buy probate houses as-is, contents and all, work with your probate attorney and pay proceeds to the estate account.", "image": "https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8d33173329696580363cb.webp", "keywords": "sell probate house Cleveland, probate real estate Cuyahoga County, executor sell house Ohio, estate home buyers Cleveland, we buy houses Cleveland"}, {"slug": "sell-house-during-divorce-cleveland", "name": "sell house during divorce cleveland", "h1": "Sell Your House During a Divorce in Cleveland", "title": "Sell a House During Divorce in Cleveland | CLE Home Buyers", "desc": "Selling a house during a divorce in Cleveland? One written cash offer to both spouses, no showings, no yard sign, proceeds held in escrow.", "image": "https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8d8a5d40535561ee9ea45.webp", "keywords": "sell house during divorce Cleveland, divorce home sale Ohio, sell marital home Cleveland, cash buyer divorce, we buy houses Cleveland"}, {"slug": "sell-vacant-house-cleveland", "name": "sell vacant house cleveland", "h1": "Sell Your Vacant House in Cleveland", "title": "Sell Your Vacant House in Cleveland | CLE Home Buyers", "desc": "Sell your vacant Cleveland house as-is: boarded, cited by the city or full of belongings. No repairs, no cleanout, close remotely from anywhere.", "image": "https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/6ae8dd2ed542268bb445f8ea.webp", "keywords": "sell vacant house Cleveland, sell empty house Ohio, sell house remotely Cleveland, vacant property cash buyer, we buy houses Cleveland"}], "header": "<!-- 2026-11-12 [XX]: situation page header swapped to the inner-pages header (menu links + popup form).\n============================================================\n     CLE HOME BUYERS \u2014 HEADER (non-homepage pages: /educational-resources, /service-areas)\n     2026-11-10 [XX]: built from the homepage header for pages without homepage sections\n     \u2705 Menu kept: Home, Service Areas, Educational Resources (full page links)\n     \u2705 How It Works / About Us / Market Hub -> full homepage links (https://clehomebuyers.com/#...),\n        so they work from any page (the # anchors only existed on the homepage)\n     \u2705 \"Get My Offer\" (desktop) + \"Get My Free Offer\" (mobile) open the free-valuation popup\n        (same GHL form as the rest of the site: SbbW9LzLdT16kXYhlzXa)\n     \u2705 Popup uses class .chb-inner-open-modal, so the \"Get Free Valuation\" buttons on the\n        hub pages open the same form\n     \u2705 Phone (216) 777-4150 everywhere; old phone notes removed\n     ============================================================ -->\n\n<header class=\"chb-header\" id=\"chb-header\" role=\"banner\">\n  <div class=\"chb-header-inner\">\n\n    <a href=\"https://clehomebuyers.com/\" class=\"chb-logo\" aria-label=\"CLE Home Buyers \u2014 return to homepage\">\n      <img\n        src=\"https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69d819399c84d38e9e8898e3.svg\"\n        alt=\"CLE Home Buyers logo\"\n        class=\"chb-logo-img\"\n        width=\"40\" height=\"40\"\n        loading=\"eager\"\n        decoding=\"async\"\n      >\n      <div class=\"chb-logo-text\">\n        <span class=\"chb-logo-name\">CLE Home Buyers</span>\n      </div>\n    </a>\n\n    <nav class=\"chb-nav\" aria-label=\"Main navigation\">\n      <ul class=\"chb-nav-list\" role=\"list\">\n        <li><a href=\"https://clehomebuyers.com/\" class=\"chb-nav-link\">Home</a></li>\n        <li><a href=\"https://clehomebuyers.com/#how-it-works\" class=\"chb-nav-link\">How It Works</a></li>\n        <li><a href=\"https://clehomebuyers.com/#about\" class=\"chb-nav-link\">About Us</a></li>\n        <li><a href=\"https://clehomebuyers.com/service-areas\" class=\"chb-nav-link\">Service Areas</a></li>\n        <li><a href=\"https://clehomebuyers.com/educational-resources\" class=\"chb-nav-link\">Educational Resources</a></li>\n        <li><a href=\"https://clehomebuyers.com/#market-hub\" class=\"chb-nav-link\">Market Hub</a></li>\n      </ul>\n    </nav>\n\n    <div class=\"chb-header-cta\">\n      <button type=\"button\" class=\"chb-header-btn chb-inner-open-modal\" aria-label=\"Get a free cash offer for your Cleveland home\">Get My Offer</button>\n    </div>\n\n    <button class=\"chb-hamburger\" id=\"chb-hamburger\" aria-label=\"Open navigation menu\" aria-expanded=\"false\" aria-controls=\"chb-mobile-menu\">\n      <span class=\"chb-ham-line\"></span>\n      <span class=\"chb-ham-line\"></span>\n      <span class=\"chb-ham-line\"></span>\n    </button>\n\n  </div>\n\n  <div class=\"chb-mobile-menu\" id=\"chb-mobile-menu\" aria-hidden=\"true\" role=\"dialog\" aria-label=\"Mobile navigation\">\n    <div class=\"chb-mobile-logo-wrap\">\n      <img\n        src=\"https://assets.cdn.filesafe.space/0fnv3A5xDCC5HpP1fo1e/media/69d819399c84d38e9e8898e3.svg\"\n        alt=\"CLE Home Buyers\" class=\"chb-mobile-logo-img\" width=\"32\" height=\"32\" loading=\"lazy\">\n      <span class=\"chb-mobile-logo-name\">CLE Home Buyers</span>\n    </div>\n    <nav aria-label=\"Mobile main navigation\">\n      <ul class=\"chb-mobile-nav-list\" role=\"list\">\n        <li><a href=\"https://clehomebuyers.com/\" class=\"chb-mobile-link\" onclick=\"closeMobileMenu()\"><span class=\"chb-mobile-icon\" aria-hidden=\"true\">\ud83c\udfe0</span>Home</a></li>\n        <li><a href=\"https://clehomebuyers.com/#how-it-works\" class=\"chb-mobile-link\" onclick=\"closeMobileMenu()\"><span class=\"chb-mobile-icon\" aria-hidden=\"true\">\u2699\ufe0f</span>How It Works</a></li>\n        <li><a href=\"https://clehomebuyers.com/#about\" class=\"chb-mobile-link\" onclick=\"closeMobileMenu()\"><span class=\"chb-mobile-icon\" aria-hidden=\"true\">\ud83d\udc4b</span>About Us</a></li>\n        <li><a href=\"https://clehomebuyers.com/service-areas\" class=\"chb-mobile-link\" onclick=\"closeMobileMenu()\"><span class=\"chb-mobile-icon\" aria-hidden=\"true\">\ud83d\udccd</span>Service Areas</a></li>\n        <li><a href=\"https://clehomebuyers.com/educational-resources\" class=\"chb-mobile-link\" onclick=\"closeMobileMenu()\"><span class=\"chb-mobile-icon\" aria-hidden=\"true\">\ud83d\udcda</span>Educational Resources</a></li>\n        <li><a href=\"https://clehomebuyers.com/#market-hub\" class=\"chb-mobile-link\" onclick=\"closeMobileMenu()\"><span class=\"chb-mobile-icon\" aria-hidden=\"true\">\ud83d\udcca</span>Market Hub</a></li>\n      </ul>\n      <div class=\"chb-mobile-cta-wrap\">\n        <button type=\"button\" class=\"chb-mobile-cta-btn chb-inner-open-modal\" onclick=\"closeMobileMenu()\">Get My Free Offer \u2192</button>\n        <a href=\"tel:+12167774150\" class=\"chb-mobile-phone\">\ud83d\udcde (216) 777-4150</a>\n      </div>\n    </nav>\n  </div>\n\n  <div class=\"chb-backdrop\" id=\"chb-backdrop\" aria-hidden=\"true\" onclick=\"closeMobileMenu()\"></div>\n</header>\n\n<div\n  class=\"chb-inner-modal\"\n  id=\"chbInnerModal\"\n  hidden\n  role=\"dialog\"\n  aria-modal=\"true\"\n  aria-labelledby=\"chbInnerModalTitle\"\n>\n  <div class=\"chb-inner-modal-bg\" data-inner-modal-close aria-hidden=\"true\"></div>\n  <div class=\"chb-inner-modal-box\">\n\n    <div class=\"chb-inner-modal-head\">\n      <h2 id=\"chbInnerModalTitle\">Get Your Free Home Valuation</h2>\n      <button\n        class=\"chb-inner-modal-close\"\n        id=\"chbInnerModalClose\"\n        type=\"button\"\n        aria-label=\"Close valuation form\"\n      >\n        <svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" aria-hidden=\"true\">\n          <line x1=\"18\" y1=\"6\" x2=\"6\" y2=\"18\"/>\n          <line x1=\"6\" y1=\"6\" x2=\"18\" y2=\"18\"/>\n        </svg>\n      </button>\n    </div>\n\n    <div class=\"chb-inner-modal-body\">\n      <iframe\n        src=\"https://api.leadconnectorhq.com/widget/form/SbbW9LzLdT16kXYhlzXa?notrack=true\"\n        title=\"CLE Home Buyers Free Home Valuation Form\"\n        loading=\"lazy\"\n        referrerpolicy=\"strict-origin-when-cross-origin\"\n        allow=\"fullscreen\"\n      ></iframe>\n    </div>\n\n  </div>\n</div>\n\n<style>\n.chb-header, .chb-header *, .chb-header *::before, .chb-header *::after { box-sizing: border-box; }\n\n.chb-header {\n  --chh-black:     #0B0A06;\n  --chh-charcoal:  #161209;\n  --chh-gold:      #C8A44A;\n  --chh-gold-lt:   #DFBE6A;\n  --chh-gold-pale: #F4DC96;\n  --chh-gold-dk:   #9A7220;\n  --chh-cream:     #F7F1E4;\n  --chh-gray-lt:   #9C9278;\n  --chh-white:     #FFFFFF;\n  --chh-ease:      all 0.28s cubic-bezier(0.4, 0, 0.2, 1);\n  --chh-h:         72px;\n  --chh-container: 1200px;\n  --chh-z:         9000;\n  position: fixed; top: 0; left: 0; right: 0;\n  height: var(--chh-h); z-index: var(--chh-z);\n  font-family: 'DM Sans', Arial, Helvetica, sans-serif;\n  background: rgba(11,10,6,0.88);\n  backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);\n  border-bottom: 1px solid rgba(200,164,74,0.14);\n  transition: background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;\n}\n.chb-header.chb-scrolled {\n  background: rgba(11,10,6,0.97);\n  border-bottom-color: rgba(200,164,74,0.22);\n  box-shadow: 0 4px 24px rgba(0,0,0,0.4);\n}\n.chb-header-inner {\n  display: flex; align-items: center; justify-content: space-between;\n  gap: 20px; max-width: var(--chh-container); height: 100%;\n  margin: 0 auto; padding: 0 40px;\n}\n.chb-logo { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; flex-shrink: 0; transition: opacity 0.25s ease; }\n.chb-logo:hover { opacity: 0.82; }\n.chb-logo:focus-visible { outline: 2px solid var(--chh-gold-lt); outline-offset: 3px; border-radius: 4px; }\n.chb-logo-img { display: block; height: 36px; width: auto; object-fit: contain; flex-shrink: 0; }\n.chb-logo-text { display: flex; flex-direction: column; line-height: 1; }\n.chb-logo-name { font-size: 15px; font-weight: 800; color: var(--chh-white); letter-spacing: -0.02em; white-space: nowrap; }\n.chb-logo::after { content: ''; display: block; width: 1px; height: 22px; background: rgba(200,164,74,0.3); flex-shrink: 0; order: 1; }\n.chb-logo-img { order: 0; } .chb-logo-text { order: 2; }\n.chb-nav { display: flex; align-items: center; flex: 1; justify-content: center; }\n.chb-nav-list { display: flex; align-items: center; gap: 2px; list-style: none; margin: 0; padding: 0; }\n.chb-nav-link { display: inline-block; padding: 7px 11px; color: var(--chh-gray-lt); text-decoration: none; font-size: 13px; font-weight: 600; letter-spacing: 0.01em; border-radius: 6px; white-space: nowrap; transition: var(--chh-ease); position: relative; }\n.chb-nav-link::after { content: ''; position: absolute; bottom: 4px; left: 11px; right: 11px; height: 1.5px; background: var(--chh-gold); transform: scaleX(0); transform-origin: left; transition: transform 0.25s ease; }\n.chb-nav-link:hover { color: var(--chh-white); background: rgba(200,164,74,0.08); }\n.chb-nav-link:hover::after { transform: scaleX(1); }\n.chb-nav-link:focus-visible { outline: 2px solid var(--chh-gold-lt); outline-offset: 2px; }\n.chb-header-cta { flex-shrink: 0; }\n.chb-header-btn { display: inline-flex; align-items: center; background: linear-gradient(135deg, var(--chh-gold) 0%, var(--chh-gold-dk) 100%); color: var(--chh-black); font-family: 'DM Sans', Arial, sans-serif; font-weight: 700; font-size: 13px; letter-spacing: 0.05em; text-transform: uppercase; padding: 10px 20px; border-radius: 6px; text-decoration: none; white-space: nowrap; transition: var(--chh-ease); box-shadow: 0 4px 16px rgba(200,164,74,0.24); }\n.chb-header-btn:hover { background: linear-gradient(135deg, var(--chh-gold-pale) 0%, var(--chh-gold) 100%); transform: translateY(-1px); box-shadow: 0 6px 24px rgba(200,164,74,0.36); }\n.chb-header-btn, .chb-mobile-cta-btn { border: 0; cursor: pointer; font-family: 'DM Sans', Arial, sans-serif; }\n.chb-mobile-cta-btn { width: 100%; }\n.chb-header-btn:focus-visible { outline: 2px solid var(--chh-gold-lt); outline-offset: 2px; }\n.chb-hamburger { display: none; flex-direction: column; justify-content: center; gap: 5px; width: 40px; height: 40px; background: rgba(200,164,74,0.1); border: 1px solid rgba(200,164,74,0.22); border-radius: 8px; cursor: pointer; padding: 10px 9px; flex-shrink: 0; transition: var(--chh-ease); }\n.chb-hamburger:hover { background: rgba(200,164,74,0.18); border-color: rgba(200,164,74,0.38); }\n.chb-ham-line { display: block; width: 100%; height: 2px; background: var(--chh-gold-lt); border-radius: 2px; transition: transform 0.28s ease, opacity 0.28s ease; transform-origin: center; }\n.chb-header.chb-menu-open .chb-ham-line:nth-child(1) { transform: translateY(7px) rotate(45deg); }\n.chb-header.chb-menu-open .chb-ham-line:nth-child(2) { opacity: 0; transform: scaleX(0); }\n.chb-header.chb-menu-open .chb-ham-line:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }\n.chb-mobile-menu { position: fixed; top: var(--chh-h); right: 0; width: min(340px, 90vw); height: calc(100vh - var(--chh-h)); background: var(--chh-charcoal); border-left: 1px solid rgba(200,164,74,0.18); box-shadow: -8px 0 40px rgba(0,0,0,0.5); transform: translateX(100%); transition: transform 0.32s cubic-bezier(0.4,0,0.2,1); overflow-y: auto; z-index: calc(var(--chh-z) - 1); padding: 24px 24px 40px; display: flex; flex-direction: column; }\n.chb-mobile-menu.chb-menu-visible { transform: translateX(0); }\n.chb-mobile-logo-wrap { display: flex; align-items: center; gap: 10px; padding-bottom: 20px; margin-bottom: 16px; border-bottom: 1px solid rgba(200,164,74,0.12); }\n.chb-mobile-logo-img { display: block; height: 30px; width: auto; object-fit: contain; flex-shrink: 0; }\n.chb-mobile-logo-name { font-size: 14px; font-weight: 800; color: var(--chh-white); letter-spacing: -0.015em; white-space: nowrap; }\n.chb-mobile-nav-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }\n.chb-mobile-link { display: flex; align-items: center; gap: 12px; padding: 13px 16px; color: var(--chh-cream); text-decoration: none; font-size: 15px; font-weight: 600; border-radius: 10px; border: 1px solid transparent; transition: var(--chh-ease); }\n.chb-mobile-link:hover { background: rgba(200,164,74,0.08); border-color: rgba(200,164,74,0.16); color: var(--chh-white); }\n.chb-mobile-icon { font-size: 1.05rem; width: 22px; text-align: center; flex-shrink: 0; }\n.chb-mobile-cta-wrap { margin-top: auto; padding-top: 24px; border-top: 1px solid rgba(200,164,74,0.14); display: flex; flex-direction: column; gap: 12px; }\n.chb-mobile-cta-btn { display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, var(--chh-gold) 0%, var(--chh-gold-dk) 100%); color: var(--chh-black); font-weight: 700; font-size: 14px; letter-spacing: 0.04em; text-transform: uppercase; padding: 14px 20px; border-radius: 8px; text-decoration: none; transition: var(--chh-ease); box-shadow: 0 4px 16px rgba(200,164,74,0.28); }\n.chb-mobile-cta-btn:hover { background: linear-gradient(135deg, var(--chh-gold-pale) 0%, var(--chh-gold) 100%); transform: translateY(-1px); }\n.chb-mobile-phone { display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--chh-gold-lt); text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px; border: 1px solid rgba(200,164,74,0.22); border-radius: 8px; transition: var(--chh-ease); }\n.chb-mobile-phone:hover { background: rgba(200,164,74,0.08); color: var(--chh-white); }\n.chb-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: calc(var(--chh-z) - 2); opacity: 0; pointer-events: none; transition: opacity 0.32s ease; backdrop-filter: blur(2px); }\n.chb-backdrop.chb-backdrop-visible { opacity: 1; pointer-events: all; }\nbody { padding-top: var(--chh-h, 72px); }\n#how-it-works, #about, #service-areas, #educational-resources, #market-hub { scroll-margin-top: 80px; }\n@media (max-width: 1100px) { .chb-header-inner { padding: 0 28px; } }\n@media (max-width: 960px) { .chb-nav { display: none; } .chb-header-cta { display: none; } .chb-hamburger { display: flex; } }\n@media (max-width: 400px) { .chb-logo-text { display: none; } .chb-logo::after { display: none; } .chb-logo-img { height: 30px; } }\n@media (prefers-reduced-motion: reduce) { .chb-header, .chb-ham-line, .chb-mobile-menu, .chb-backdrop, .chb-nav-link, .chb-mobile-link, .chb-header-btn, .chb-mobile-cta-btn, .chb-logo { transition: none !important; animation: none !important; } }\n\n/* \u2500\u2500 Free valuation popup (same as inner-page header) \u2500\u2500 */\n.chb-inner-modal, .chb-inner-modal *, .chb-inner-modal *::before, .chb-inner-modal *::after { box-sizing: border-box; }\n/* \u2500\u2500 MODAL \u2500\u2500 */\n.chb-inner-modal {\n  position: fixed;\n  inset: 0;\n  z-index: 100004;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 20px;\n}\n.chb-inner-modal[hidden] { display: none !important; }\n.chb-inner-modal-bg {\n  position: absolute;\n  inset: 0;\n  background: rgba(0, 0, 0, 0.65);\n  backdrop-filter: blur(4px);\n  -webkit-backdrop-filter: blur(4px);\n  cursor: pointer;\n}\n.chb-inner-modal-box {\n  position: relative;\n  z-index: 1;\n  width: min(96vw, 820px);\n  height: min(88vh, 760px);\n  background: #fff;\n  border-radius: 18px;\n  overflow: hidden;\n  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.32);\n  display: flex;\n  flex-direction: column;\n  animation: chbInnerModalIn 0.3s cubic-bezier(0.4, 0, 0.2, 1);\n}\n@keyframes chbInnerModalIn {\n  from { opacity: 0; transform: translateY(24px) scale(0.97); }\n  to   { opacity: 1; transform: none; }\n}\n.chb-inner-modal-head {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 60px;\n  padding: 12px 52px;\n  background: #fffdf8;\n  border-bottom: 1px solid rgba(212, 166, 42, 0.2);\n  flex: 0 0 auto;\n  position: relative;\n}\n.chb-inner-modal-head h2 {\n  margin: 0;\n  font-size: 18px;\n  font-weight: 800;\n  color: #0b0b0d;\n  text-align: center;\n  font-family: 'DM Sans', Arial, sans-serif;\n}\n.chb-inner-modal-close {\n  position: absolute;\n  right: 14px;\n  top: 50%;\n  transform: translateY(-50%);\n  width: 36px; height: 36px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  border: 1px solid rgba(212, 166, 42, 0.25);\n  border-radius: 50%;\n  background: #fff;\n  color: #0b0b0d;\n  cursor: pointer;\n  transition: background 0.22s ease, border-color 0.22s ease;\n  -webkit-appearance: none;\n  appearance: none;\n}\n.chb-inner-modal-close:hover { background: #fdf6e3; border-color: #d4a62a; }\n.chb-inner-modal-close:focus-visible {\n  outline: 2px solid #f0d470;\n  outline-offset: 2px;\n}\n.chb-inner-modal-body { flex: 1 1 auto; overflow: hidden; }\n.chb-inner-modal-body iframe { display: block; width: 100%; height: 100%; border: 0; }\n@media (prefers-reduced-motion: reduce) { .chb-inner-modal-box { animation: none !important; } }\n</style>\n\n<script>\n(function () {\n  var header = document.getElementById('chb-header');\n  var hamburger = document.getElementById('chb-hamburger');\n  var menu = document.getElementById('chb-mobile-menu');\n  var backdrop = document.getElementById('chb-backdrop');\n  function onScroll() { header.classList.toggle('chb-scrolled', window.scrollY > 10); }\n  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();\n  function openMobileMenu() { header.classList.add('chb-menu-open'); menu.classList.add('chb-menu-visible'); backdrop.classList.add('chb-backdrop-visible'); menu.removeAttribute('aria-hidden'); hamburger.setAttribute('aria-expanded', 'true'); hamburger.setAttribute('aria-label', 'Close navigation menu'); document.body.style.overflow = 'hidden'; }\n  window.closeMobileMenu = function () { header.classList.remove('chb-menu-open'); menu.classList.remove('chb-menu-visible'); backdrop.classList.remove('chb-backdrop-visible'); menu.setAttribute('aria-hidden', 'true'); hamburger.setAttribute('aria-expanded', 'false'); hamburger.setAttribute('aria-label', 'Open navigation menu'); document.body.style.overflow = ''; };\n  hamburger.addEventListener('click', function () { header.classList.contains('chb-menu-open') ? closeMobileMenu() : openMobileMenu(); });\n  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && header.classList.contains('chb-menu-open')) closeMobileMenu(); });\n  var anchorLinks = document.querySelectorAll('.chb-nav-link[href^=\"#\"], .chb-mobile-link[href^=\"#\"], .chb-header-btn[href^=\"#\"], .chb-mobile-cta-btn[href^=\"#\"]');\n  anchorLinks.forEach(function (link) { link.addEventListener('click', function (e) { var target = document.querySelector(this.getAttribute('href')); if (!target) return; e.preventDefault(); var top = target.getBoundingClientRect().top + window.pageYOffset - (header.offsetHeight || 72) - 8; window.scrollTo({ top: top, behavior: 'smooth' }); }); });\n\n  /* \u2500\u2500 Free valuation popup \u2500\u2500 */\n  var modal = document.getElementById('chbInnerModal');\n  var closeBtn = document.getElementById('chbInnerModalClose');\n  var prevOver = '';\n  function openModal() { if (!modal) return; prevOver = document.body.style.overflow || ''; modal.hidden = false; document.body.style.overflow = 'hidden'; setTimeout(function () { if (closeBtn) closeBtn.focus(); }, 60); }\n  function closeModal() { if (!modal) return; modal.hidden = true; document.body.style.overflow = prevOver; }\n  window.chbOpenValuation = openModal;\n  document.addEventListener('click', function (e) {\n    var t = e.target && e.target.closest ? e.target.closest('.chb-inner-open-modal') : null;\n    if (t) { e.preventDefault(); openModal(); return; }\n    if (e.target && e.target.getAttribute && e.target.getAttribute('data-inner-modal-close') !== null) closeModal();\n  });\n  if (closeBtn) closeBtn.addEventListener('click', closeModal);\n  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal && !modal.hidden) closeModal(); });\n})();\n</script>\n"};
  const KEY = 'chbSituationFix-v6';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const visible = el => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const press = el => ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(t => el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })));
  const txt = el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  const clickables = () => [...document.querySelectorAll('button, [role=button], a, [role=option], [role=menuitem], li, [class*="option"], [class*="item"]')].filter(el => visible(el) && !el.closest('#chbRobotBanner'));
  const boxes = () => [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea')].filter(el => visible(el) && !el.closest('#chbRobotBanner'));
  const setNative = (el, v) => {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    ['input', 'change', 'keyup', 'blur'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
  };
  const until = async (fn, ms = 15000, step = 300) => { const t = Date.now(); while (Date.now() - t < ms) { const v = fn(); if (v) return v; await wait(step); } return null; };
  // on-screen banner (does NOT block GHL, so you can click around while it waits)
  document.getElementById('chbRobotBanner')?.remove();
  const bar = document.createElement('div'); bar.id = 'chbRobotBanner';
  bar.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#14110b;color:#fff;border:2px solid #C8A44A;border-radius:12px;padding:12px 16px;font:14px/1.45 Arial,sans-serif;max-width:640px;box-shadow:0 10px 30px rgba(0,0,0,.4);display:flex;gap:12px;align-items:center';
  bar.innerHTML = '<div id="chbRbMsg" style="flex:1"></div><div id="chbRbBtns" style="display:flex;gap:6px;flex-shrink:0"></div>';
  document.body.appendChild(bar);
  const say = html => { bar.querySelector('#chbRbMsg').innerHTML = html; bar.querySelector('#chbRbBtns').innerHTML = ''; };
  /* banner(html, {buttons, until, timeout}) → resolves with the clicked button name, 'auto' when until() becomes true, or 'timeout' */
  const banner = (html, { buttons = ['Continue', 'Skip page', 'Stop'], until: cond = null, timeout = 0 } = {}) => new Promise(resolve => {
    say(html); const box = bar.querySelector('#chbRbBtns'); let done = false, timer, t0 = Date.now();
    const finish = v => { if (done) return; done = true; clearInterval(timer); resolve(v); };
    for (const b of buttons) { const el = document.createElement('button'); el.textContent = b;
      el.style.cssText = 'padding:7px 12px;border-radius:8px;border:0;cursor:pointer;font-weight:700;' + (b === 'Stop' ? 'background:#5a1d1d;color:#fff' : b.startsWith('Skip') ? 'background:#333;color:#fff' : 'background:#C8A44A;color:#14110b');
      el.onclick = () => finish(b); box.appendChild(el); }
    timer = setInterval(() => {
      if (cond && cond()) return finish('auto');
      if (timeout) { const left = Math.ceil((timeout - (Date.now() - t0)) / 1000); const c = bar.querySelector('#chbRbCount'); if (c) c.textContent = left; if (left <= 0) finish('timeout'); }
    }, 400);
  });
  const ask = async (msg, cond = null) => { const r = await banner(msg + (cond ? '<br><small>I will continue by myself as soon as it is done.</small>' : ''), { until: cond }); return r === 'Stop' ? 'stop' : r === 'Skip page' ? 'skip' : 'ok'; };
  const log = []; const note = (page, step, result) => { log.push({ page, step, result }); console.log(`[${page}] ${step}: ${result}`); };

  // ---------- builder store (same method as the hub insert script that worked) ----------
  const getStore = () => { let s = null; document.querySelectorAll('*').forEach(n => { const st = n.__vue_app__?.config?.globalProperties?.$pinia?.state?.value; if (!s && st) for (const k of Object.keys(st)) if (Array.isArray(st[k]?.elements)) { s = st[k]; break; } }); return s; };
  const codeEls = () => (getStore()?.elements || []).filter(e => e && typeof e.id === 'string' && e.id.startsWith('custom-code-'));
  const codeOf = e => String(e?.extra?.customCode?.value?.rawCustomCode || '');
  const isGlobal = e => { try { return /"(isGlobal|global|globalSection|isGlobalSection)":\s*true/.test(JSON.stringify(e)); } catch { return false; } };
  if (!getStore()) return alert('Builder data not found. In the Console frame dropdown pick "page-builder.leadconnectorhq.com", then paste again.');

  // ---------- code editor (same as the hub insert script) ----------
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
    }
    const ace = [...document.querySelectorAll('.ace_editor')].filter(visible).pop();
    if (ace && window.ace) { window.ace.edit(ace).setValue(code, -1); return 'Ace'; }
    const ta = [...document.querySelectorAll('textarea')].filter(visible).pop();
    if (ta) { setNative(ta, code); return 'textarea'; }
    return null;
  }
  async function writeBlock(el, newCode) {
    const node = document.getElementById(el.id); if (!node) return 'block not on screen';
    node.scrollIntoView({ block: 'center' }); await wait(300); press(node); await wait(700);
    const open = clickables().find(b => /^open code editor$/i.test(txt(b)));
    if (!open) return 'no "Open Code Editor" button';
    press(open); await wait(1000);
    const kind = setEditor(newCode); if (!kind) return 'editor not recognised';
    await wait(300);
    const save = clickables().filter(b => /^(save|done|apply|update)$/i.test(txt(b))).pop();
    if (save) { press(save); await wait(1000); }
    const now = codeEls().find(e => e.id === el.id);
    return codeOf(now) === newCode ? 'OK' : 'saved, but please check this block';
  }

  // ---------- which page is open: read the page URL the builder shows (e.g. "https://clehomebuyers.com/privacy_policy")
  // which page is open: 1) page link/address near the top, 2) any text "clehomebuyers.com/xxx" near the top, 3) the page dropdown name
  const nameToSlug = t => { t = t.toLowerCase().replace(/…|\.\.\./g, '').trim(); if (t.length < 6) return null;
    const hit = DATA.pages.find(p => p.name.startsWith(t) || t.startsWith(p.name)); return hit ? hit.slug : 'other:' + t; };
  // exact GHL elements (recorded in the real builder): page name box in the toolbar, search box, page buttons
  const norm = t => (t || '').toLowerCase().replace(/…|\.\.\./g, '').replace(/[\s_]+/g, '-').trim();
  const pageNameEl = () => [...document.querySelectorAll('#hl-builder-secondary-action-bar-v2 .page-name-container, .page-name-container')].find(visible);
  const currentSlug = () => {
    const pn = pageNameEl(); if (pn) { const t = norm(txt(pn)); if (t) return t; }
    const near = el => { const r = el.getBoundingClientRect(); return r.top < 160 && r.bottom > 0 && visible(el) && !el.closest('#chbRobotBanner'); };
    for (const a of document.querySelectorAll('a[href*="clehomebuyers.com"]')) if (near(a)) { const m = a.href.match(/clehomebuyers\.com\/([^?#\s\/]*)/i); if (m) return m[1].toLowerCase(); }
    for (const n of document.querySelectorAll('a, span, div, p')) {
      if (n.childElementCount > 3 || !near(n)) continue;
      const m = txt(n).match(/clehomebuyers\.com\/([a-z0-9_\-]*)/i); if (m) return m[1].toLowerCase();
    }
    for (const b of topBar()) { const s = nameToSlug(txt(b)); if (s && !s.startsWith('other:')) return s; }
    return null;
  };
  const confirmed = new Set();   // pages you confirmed by hand when the page could not be read
  const guard = async (p, step) => {
    const cur = currentSlug();
    if (cur === p.slug) return true;
    if (cur === null) {               // can't tell: ask once per page, simple yes/no
      if (confirmed.has(p.slug)) return true;
      const r = await banner(`Is <b>${p.name}</b> open now?`, { buttons: ['Yes, it is open', 'Skip page', 'Stop'] });
      if (r === 'Stop') throw new Error('stopped');
      if (r === 'Skip page') return false;
      confirmed.add(p.slug); return true;
    }
    const r = await ask(`<b>Wrong page before "${step}".</b> The builder shows <b>/${currentSlug() ?? '(unknown)'}</b>, this step is for <b>/${p.slug}</b>. Nothing was changed.<br>Switch to <b>${p.name}</b> with the page dropdown, or skip/stop.`, () => currentSlug() === p.slug);
    if (r === 'stop') throw new Error('stopped');
    return r !== 'skip' && currentSlug() === p.slug;
  };

  // ---------- top bar ----------
  const topBar = () => clickables().filter(b => { const r = b.getBoundingClientRect(); return r.top < 70 && r.height < 60; });
  async function switchTo(p) {
    const isOpen = () => currentSlug() === p.slug;
    if (isOpen()) return 'already open';
    const pn = pageNameEl(); if (!pn) return null;
    press(pn.closest('.cursor-pointer') || pn); pn.click?.(); await wait(700);
    const search = await until(() => [...document.querySelectorAll('#pages-search-input input, .pages-popover input')].find(visible), 5000);
    if (search) { search.focus(); setNative(search, p.slug); await wait(900); }
    const opt = await until(() => [...document.querySelectorAll('button[id^="hl-page-item-"]')].filter(visible).find(b => norm(txt(b)) === p.slug)
      || [...document.querySelectorAll('button[id^="hl-page-item-"]')].filter(visible).find(b => norm(txt(b)).startsWith(p.slug)), 6000);
    if (!opt) { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return null; }
    press(opt); opt.click?.();
    const leave = await until(() => clickables().find(b => /^(save( and| &)? (continue|leave)|discard|leave|yes)$/i.test(txt(b))), 1500);
    if (leave && /save/i.test(txt(leave))) press(leave);
    if (await until(isOpen, 25000, 500)) { await wait(2500); return 'switched'; }   // give the builder a moment to load the page
    return null;
  }
  // SEO panel counts as open when its header, or Title + Description fields, are visible (sections inside may be collapsed)
  const seoIsOpen = () => { const leaves = [...document.querySelectorAll('label, span, div, p, h3, h4, h5')].filter(n => n.childElementCount === 0 && visible(n) && !n.closest('#chbRobotBanner')).map(n => txt(n));
    return leaves.some(t => /^seo (&|and) ai search optimi[sz]ation$/i.test(t) || /^custom meta tags$/i.test(t)) || (leaves.some(t => /^(page |seo )?title$/i.test(t)) && leaves.some(t => /^(meta |seo )?description$/i.test(t))); };
  async function openSeo() {
    const seoOpen = seoIsOpen;
    if (seoOpen()) return true;
    const bar = topBar().filter(b => b.getBoundingClientRect().left < 450);
    const byName = bar.find(b => /seo/i.test([b.getAttribute('aria-label'), b.getAttribute('title'), b.getAttribute('data-tooltip'), b.getAttribute('data-original-title'), b.id, String(b.className)].join(' ')));
    const icons = [...new Set(bar.map(b => b.closest('button, [role=button]') || b))].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    for (const cand of [byName, icons[9]].filter(Boolean)) { press(cand); if (await until(seoOpen, 4000)) return true; }
    return false;
  }
  const leafLabels = test => [...document.querySelectorAll('label, span, div, p, h4, h5')].filter(n => n.childElementCount === 0 && visible(n) && test(txt(n)));
  const firstBoxAfter = test => { for (const lab of leafLabels(test)) { const f = boxes().find(b => lab.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); if (f) return f; } return null; };
  // a field counts only if its box sits directly under its label (so a collapsed section can never send text into the wrong box)
  const fieldNear = re => {
    for (const lab of leafLabels(t => re.test(t))) {
      const lr = lab.getBoundingClientRect();
      const f = boxes().find(b => (lab.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) && (() => { const r = b.getBoundingClientRect(); return r.top - lr.bottom > -6 && r.top - lr.bottom < 120; })());
      if (f) return f;
    }
    return null;
  };
  // open a collapsed panel section only when its contents are not visible yet (never click an open one shut)
  async function expand(name, probe) {
    if (probe()) return true;
    const lab = leafLabels(t => t.toLowerCase() === name.toLowerCase())[0]; if (!lab) return false;
    lab.scrollIntoView({ block: 'center' }); await wait(200);
    const head = lab.closest('button, [role=button], [class*="header"], [class*="title"], [class*="collapse"]') || lab.parentElement;
    press(head); await wait(700);
    return probe();
  }
  const hasMetaLabel = () => leafLabels(t => /^custom meta tags$/i.test(t)).length > 0;
  async function checkFill(p, fix) {
    const url = 'https://clehomebuyers.com/' + p.slug; const rows = [];
    const row = (field, before, after) => rows.push({ page: p.name, field, before, after });
    const short = v => (v || '').length > 45 ? (v || '').slice(0, 45) + '…' : (v || '(empty)');
    // text fields
    for (const [field, re, want, sect] of [
      ['Title', /^(page |seo )?title$/i, p.title, 'Content'],
      ['Description', /^(meta |seo )?description$/i, p.desc, 'Content'],
      ['Keywords', /^keywords$/i, p.keywords, 'Keywords'],
      ['Author', /^author$/i, 'CLE Home Buyers', 'Author'],
      ['Image', /^images?$/i, p.image, 'Images']]) {
      let f = fieldNear(re);
      if (!f && sect) { await expand(sect, () => !!fieldNear(re)); f = fieldNear(re); }
      if (!f) { row(field, 'box not found', fix ? 'add by hand' : '-'); continue; }
      const cur = (f.value || '').trim();
      const ok = field === 'Author' || field === 'Image' || field === 'Keywords' ? !!cur : cur === want;
      if (ok) { row(field, short(cur), 'OK, kept'); continue; }
      if (!fix) { row(field, short(cur), 'MISSING / different'); continue; }
      f.scrollIntoView({ block: 'center' }); setNative(f, want); await wait(150);
      row(field, short(cur), f.value === want ? 'FIXED' : 'not accepted, do by hand');
    }
    // custom meta tags
    await expand('Links & tags', hasMetaLabel);
    const label = leafLabels(t => /^custom meta tags$/i.test(t))[0];
    const TAGS = [['og:title', p.title], ['og:description', p.desc], ['og:url', url], ['og:image', p.image], ['og:type', 'website'],
      ['og:site_name', 'CLE Home Buyers'], ['twitter:card', 'summary_large_image'], ['twitter:title', p.title], ['twitter:description', p.desc]];
    if (!label) row('meta tags', 'section not found', '-');
    else {
      label.scrollIntoView({ block: 'center' }); await wait(300);
      const section = () => (label.closest('div')?.parentElement?.parentElement || document.body);
      const have = n => new RegExp('(^|\\s)' + n.replace(/[.:]/g, '\\$&') + '(\\s|$)').test(section().innerText);
      const missing = TAGS.filter(([n]) => !have(n));
      if (!missing.length) row('meta tags', 'all 9 present', 'OK, kept');
      else if (!fix) row('meta tags', 'missing: ' + missing.map(m => m[0]).join(', '), 'MISSING');
      else {
        let added = 0;
        for (const [name, value] of missing) {
          const btn = clickables().find(b => /^\+?\s*add$/i.test(txt(b)) && (label.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
          if (!btn) break;
          const before = new Set(boxes()), beforeBtn = new Set(clickables());
          press(btn); await wait(500);
          const fresh = boxes().filter(b => !before.has(b)); if (fresh.length < 2) break;
          setNative(fresh[0], name); setNative(fresh[1], value); await wait(200);
          const ok = clickables().filter(b => !beforeBtn.has(b)).find(b => /^(save|add|done|apply|confirm|ok)$/i.test(txt(b)));
          if (ok) { press(ok); await wait(500); }
          if (have(name)) added++;
        }
        row('meta tags', 'missing: ' + missing.map(m => m[0]).join(', '), added === missing.length ? `FIXED (${added} added)` : `${added}/${missing.length} added, add the rest by hand`);
      }
    }
    // canonical
    const canLab = leafLabels(t => /^canonical links?$/i.test(t))[0];
    if (!canLab) row('Canonical', 'section not found', '-');
    else {
      // the canonical section only: the biggest ancestor of its label that does NOT also contain "Custom meta tags"
      const metaLab = leafLabels(t => /^custom meta tags$/i.test(t))[0];
      const sec = () => { let el = canLab, best = canLab.parentElement || canLab;
        while (el.parentElement && el.parentElement !== document.body && !(metaLab && el.parentElement.contains(metaLab))) { el = el.parentElement; best = el; }
        return best; };
      const secVals = () => [...sec().querySelectorAll('input, textarea')].map(b => b.value).join(' ');
      const found = () => ((sec().innerText + ' ' + secVals()).match(/https?:\/\/[^\s"'<>]+/g) || []).map(u => u.replace(/\/$/, ''));
      const has = () => found().includes(url);
      const other = [...new Set(found().filter(u => u !== url))];
      if (has()) row('Canonical', url.replace('https://clehomebuyers.com', ''), 'OK, kept');
      else if (!fix) row('Canonical', other.length ? 'WRONG: ' + other.join(' ') : '(empty)', 'MISSING');
      else {
        const add = clickables().find(b => /^\+?\s*add$/i.test(txt(b)) && (canLab.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
        if (!add) row('Canonical', '(empty)', '"+ Add" not found, add by hand');
        else {
          canLab.scrollIntoView({ block: 'center' });
          const before = new Set(boxes()), beforeBtn = new Set(clickables()); press(add); await wait(500);
          const fresh = boxes().filter(b => !before.has(b));
          if (fresh.length) {
            const f = fresh[fresh.length - 1]; setNative(f, url);
            f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true })); await wait(300);
            const ok = clickables().filter(b => !beforeBtn.has(b)).find(b => /^(save|add|done|apply|confirm|ok)$/i.test(txt(b))); if (ok) { press(ok); await wait(400); }
          }
          row('Canonical', other.length ? 'WRONG: ' + other.join(' ') : '(empty)', has() ? 'FIXED' : 'NOT added, add by hand: ' + url);
          if (other.length) row('Canonical', 'extra wrong canonical', 'delete it by hand (trash icon)');
        }
      }
    }
    row('Schema markup', 'in page code block', 'leave the panel EMPTY (adding it would duplicate)');
    return rows;
  }
  async function saveBuilder(alsoPublish) {
    const top = topBar();
    const save = top.filter(b => /^save$/i.test(txt(b))).sort((a, b) => b.getBoundingClientRect().left - a.getBoundingClientRect().left)[0];
    if (!save) return 'Save button not found';
    press(save); await wait(3500);
    if (!alsoPublish) return 'saved';
    const pub = topBar().find(b => /^publish$/i.test(txt(b)));
    if (!pub) return 'saved · Publish button not found';
    press(pub); await wait(2500);
    const conf = clickables().find(b => /^(publish|yes|confirm|publish now)$/i.test(txt(b)) && b !== pub);
    if (conf) { press(conf); await wait(2500); }
    return 'saved + published';
  }

  // ---------- run ----------
  let done = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  const fix = !confirm('CHECK ONLY first?\n\nOK = check only: list what each page is missing, change nothing\nCancel = check AND fix what is missing');
  const todo = fix ? DATA.pages.filter(p => !done.has(p.slug)) : DATA.pages.slice();
  if (!todo.length) { bar.remove(); if (confirm('All 8 pages are marked done. Start over?')) { localStorage.removeItem(KEY); return alert('Reset. Paste the script again.'); } return; }
  if (!confirm(`${fix ? 'CHECK + FIX' : 'CHECK ONLY'} ${todo.length} situation page(s):\n${todo.map(p => '• ' + p.name).join('\n')}`)) { bar.remove(); return; }
  const publish = fix && confirm('Also click PUBLISH after each page?\n\nOK = publish each page (goes live)\nCancel = only Save; you publish later');
  let n = 0; const seo = [];
  try {
  for (const p of todo) {
    n++;
    // 0. announce + a few seconds to pause
    const pre = await banner(`<b>Page ${n} of ${todo.length}: ${p.name}</b><br>Switching to it automatically in <b id="chbRbCount">6</b> s. Want to switch it yourself or check something first? Click <b>Pause</b>.`, { buttons: ['Pause', 'Skip page', 'Stop'], timeout: 6000 });
    if (pre === 'Stop') throw new Error('stopped');
    if (pre === 'Skip page') { note(p.name, 'page', 'skipped by you'); continue; }
    if (pre === 'Pause') { const r = await ask(`<b>Paused before ${p.name}.</b> Take your time. Open the page if you like, then click Continue.`, null); if (r === 'stop') throw new Error('stopped'); if (r === 'skip') { note(p.name, 'page', 'skipped by you'); continue; } }

    // 1. open the page (auto, otherwise wait for you)
    say(`<b>${p.name}</b>: opening the page…`);
    let r = await switchTo(p);
    if (!r) {
      const a = await ask(`<b>Couldn't switch automatically.</b> Please open <b>${p.name}</b> with the page dropdown (top bar), then click Continue.`, () => currentSlug() === p.slug);
      if (a === 'ok') confirmed.add(p.slug);
      if (a === 'stop') throw new Error('stopped'); if (a === 'skip') { note(p.name, 'page', 'skipped'); continue; }
      r = 'opened by you';
    }
    note(p.name, 'open page', r); await wait(1500);

    // 2. header
    if (!(await guard(p, 'header'))) { note(p.name, 'page', 'skipped'); continue; }
    say(`<b>${p.name}</b>: header…`);
    const header = codeEls().find(e => /chb-header/.test(codeOf(e)) && /href="#how-it-works"/.test(codeOf(e)) && !/chb-inner-open-modal/.test(codeOf(e)));
    if (!header) note(p.name, 'header', codeEls().some(e => /chb-inner-open-modal/.test(codeOf(e))) ? 'OK: inner-pages header' : 'no header code block found (check by hand)');
    else if (!fix) note(p.name, 'header', 'NEEDS FIX: homepage header (dead menu links)');
    else if (isGlobal(header)) note(p.name, 'header', 'SKIPPED: shared global section (would change the homepage). Swap in your duplicate header by hand.');
    else note(p.name, 'header', await writeBlock(header, DATA.header));

    // 3. footer links
    if (!(await guard(p, 'footer links'))) { note(p.name, 'page', 'skipped'); continue; }
    say(`<b>${p.name}</b>: footer links…`);
    const feet = codeEls().filter(e => /\/privacy-policy|\/terms-of-service/.test(codeOf(e)));
    if (!feet.length) note(p.name, 'footer links', 'OK');
    else if (!fix) note(p.name, 'footer links', 'NEEDS FIX: /privacy-policy, /terms-of-service (404)');
    else for (const f of feet) note(p.name, 'footer links', await writeBlock(f, codeOf(f).replace(/\/privacy-policy\b/g, '/privacy_policy').replace(/\/terms-of-service\b/g, '/terms_conditions')));

    // 4. SEO
    if (!(await guard(p, 'SEO'))) { note(p.name, 'page', 'skipped'); continue; }
    say(`<b>${p.name}</b>: SEO panel…`);
    const seoOpen = seoIsOpen;
    if (!(await openSeo())) {
      const a = await ask(`Please open the <b>SEO panel</b> for <b>${p.name}</b> (SEO icon in the top bar) and scroll it to <b>Custom meta tags</b>.`, seoOpen);
      if (a === 'stop') throw new Error('stopped'); if (a === 'skip') { note(p.name, 'page', 'skipped'); continue; }
    }
    if (!(await guard(p, 'SEO'))) { note(p.name, 'page', 'skipped'); continue; }
    const titleBox = () => !!fieldNear(/^(page |seo )?title$/i);
    if (!(await expand('Content', titleBox))) {
      const a = await ask(`I can't see the <b>Title</b> box. Please open the <b>SEO panel</b> for <b>${p.name}</b> (SEO icon in the top bar) and open its <b>Content</b> section.`, titleBox);
      if (a === 'stop') throw new Error('stopped'); if (a === 'skip') { note(p.name, 'page', 'skipped'); continue; }
    }
    for (const rw of await checkFill(p, fix)) { seo.push(rw); }
    note(p.name, 'SEO', `${seo.filter(x => x.page === p.name && /MISSING|WRONG|NEEDS|by hand/.test(x.before + ' ' + x.after)).length} item(s) need attention`);

    // 5. save
    if (!fix) { done.add(p.slug); await wait(800); continue; }
    if (!(await guard(p, 'Save'))) { note(p.name, 'page', 'skipped'); continue; }
    say(`<b>${p.name}</b>: saving…`);
    let sv = await saveBuilder(publish);
    if (/not found/.test(sv)) {
      const a = await ask(`Please click <b>Save${publish ? ' and Publish' : ''}</b> for <b>${p.name}</b>, then Continue.`);
      if (a === 'stop') throw new Error('stopped'); sv = a === 'skip' ? 'not saved (skipped)' : 'saved by you';
    }
    note(p.name, 'save', sv);
    if (!/skipped/.test(sv)) { done.add(p.slug); localStorage.setItem(KEY, JSON.stringify([...done])); }
    await wait(1500);
  }
  } catch (e) { if (e.message !== 'stopped') throw e; note('-', 'run', 'stopped by you'); }
  console.log('=== STEPS ==='); console.table(log);
  console.log('=== SEO FIELDS PER PAGE ==='); console.table(seo);
  window.chbReport = { mode: fix ? 'fix' : 'check', steps: log, seo };
  try { copy(JSON.stringify(window.chbReport, null, 1)); console.log('Report copied to your clipboard: paste it to Claude.'); } catch {}
  console.log(fix ? `Done: ${done.size}/8 pages. ${publish ? '' : 'Remember to Publish each page. '}Then run the audit again.` : 'Check only: nothing was changed.');
  say(`<b>Finished${fix ? '' : ' (check only, nothing changed)'}: ${done.size}/8 pages.</b> The step-by-step result is in the Console table.`);
  const close = document.createElement('button'); close.textContent = 'Close'; close.style.cssText = 'padding:7px 12px;border-radius:8px;border:0;background:#C8A44A;font-weight:700;cursor:pointer'; close.onclick = () => bar.remove(); bar.querySelector('#chbRbBtns').appendChild(close);
})();
