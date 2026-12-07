CLE image kit — upload the 14 WebP images through the GHL API, then swap them in page by page.

1) UNZIP this folder anywhere, e.g. Downloads\cle-image-kit

2) OPEN POWERSHELL IN THAT FOLDER. First:  $env:GHL_PIT = "pit-…"  (a NEW Private Integration token, scope medias.write — never in a file or chat).

3) DRY RUN — lists the 14 files, uploads nothing:
     node upload-cle-images.mjs

4) UPLOAD — uploads them to GHL Media and writes ghl-fix-page-images.js with all 14 swaps filled in:
     node upload-cle-images.mjs --go
   Safe to run again: finished uploads are remembered in uploaded.json and never repeated.

5) RUN ghl-fix-page-images.js IN THE BUILDER on each page below (DRY_RUN first, then false; save the
   backup; check every block says OK; preview; Save + Publish):
     /service-areas
     /sell-home-fast-brook-park
     /sell-home-fast-lakewood
     /sell-home-fast-in-ohio-city
     /sell-house-fast-tremont
     /how-long-do-homes-take-to-sell-in-cleveland
     /what-affects-home-value-in-cleveland
     /best-time-to-sell-a-house-in-cleveland

6) AFTERWARDS: delete the token in GHL (Settings → Private Integrations). Until then, don't share this folder.
