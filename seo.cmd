@echo off
rem SEO toolkit - quick commands. In PowerShell (in this folder):  .\seo <command> <project>
setlocal
cd /d "%~dp0"
set "C=%~1"
set "P=%~2"
if "%C%"=="" goto help
if /i "%C%"=="help" goto help
if /i "%C%"=="setup" ( call npm install && call npx playwright install chromium & goto end )
if /i "%C%"=="list" goto list
if /i "%C%"=="setup-python" goto pysetup
if /i "%C%"=="ghl-map" ( node ghl-map.mjs & goto end )
if /i "%C%"=="chrome" goto chrome
if "%P%"=="" ( echo Which project?  .\seo %C% ^<project^>   ^(.\seo list shows them^) & goto end )
if /i "%C%"=="new" (
  if exist "projects\%P%.env" ( echo projects\%P%.env already exists. & goto end )
  copy /y projects\_template.env "projects\%P%.env" >nul
  echo Made projects\%P%.env - fill in SITE, GSC_SITE, BING_SITE and the business details, then save.
echo Then:  .\seo audit %P%   .\seo index-check %P%   .\seo live %P%   ^(.\seo scripts %P% lists the scripts^)
  notepad "projects\%P%.env"
  goto end
)
if /i "%C%"=="audit"       ( node seo-audit.mjs --project %P% %3 %4 %5 %6 %7 & goto end )
if /i "%C%"=="audit-full"  ( node seo-audit.mjs --project %P% --all --shots %3 %4 %5 & goto end )
if /i "%C%"=="index-check" ( node index-push.mjs --project %P% --check-only %3 %4 %5 & goto end )
if /i "%C%"=="index-push"  ( node index-push.mjs --project %P% %3 %4 %5 & goto end )
if /i "%C%"=="speed"       ( node pagespeed.mjs --project %P% %3 %4 %5 %6 %7 %8 %9 & goto end )
if /i "%C%"=="wins"        ( node gsc-wins.mjs --project %P% %3 %4 %5 %6 & goto end )
if /i "%C%"=="drift-save"  ( node claude-seo-run.mjs drift-save --project %P% %3 %4 %5 & goto end )
if /i "%C%"=="drift-check" ( node claude-seo-run.mjs drift-check --project %P% %3 %4 %5 & goto end )
if /i "%C%"=="ai-check"    ( node claude-seo-run.mjs ai-check --project %P% %3 %4 %5 & goto end )
if /i "%C%"=="content-check" ( node claude-seo-run.mjs content-check --project %P% %3 %4 %5 & goto end )
if /i "%C%"=="run"         ( node console-run.mjs --project %P% %3 %4 %5 %6 %7 %8 %9 & goto end )
if /i "%C%"=="copy"        ( node console-run.mjs --project %P% --copy %3 %4 %5 %6 %7 %8 %9 & goto end )
if /i "%C%"=="live"        ( node console-run.mjs --project %P% --live %3 %4 %5 %6 %7 & goto end )
if /i "%C%"=="prep-images" ( node "projects\%P%\image-kit\heavy-jpgs-to-webp.mjs" %3 %4 %5 %6 & goto end )
if /i "%C%"=="scripts"     ( node console-run.mjs --project %P% --list & goto end )
if /i "%C%"=="reports"     ( if not exist "reports\%P%" mkdir "reports\%P%" & start "" "reports\%P%" & goto end )
echo Unknown command "%C%".
goto help
:chrome
rem the "toolkit Chrome": your normal Chrome program with its OWN profile (chrome-profile\) and a local-only
rem debugging port, so .\seo run can put scripts into GHL and Search Console for you. Log in once in it.
set "CH=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CH%" set "CH=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CH%" set "CH=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not exist "%CH%" ( echo Chrome not found. Install Google Chrome, or set CHROME_PATH. & goto end )
rem v2.5: .\seo chrome NAME  = a separate toolkit profile per person/account (chrome-profile-NAME\), e.g. Moh or Dom
set "PD=%~dp0chrome-profile"
if not "%2"=="" set "PD=%~dp0chrome-profile-%2"
start "" "%CH%" --remote-debugging-port=9222 --user-data-dir="%PD%" --no-first-run --no-default-browser-check "https://app.gohighlevel.com/" "https://search.google.com/search-console"
echo Profile folder: %PD%
echo Toolkit Chrome opened. First time: log in to GHL and to Google Search Console in THAT window.
echo Keep it open while you use  .\seo run ...   Close it when you are done.
goto end
:pysetup
rem Python for the claude-seo checks: a private .venv-cs folder in the toolkit (nothing installed system-wide)
set "PYX="
where py >nul 2>nul && set "PYX=py -3"
if not defined PYX ( where python >nul 2>nul && set "PYX=python" )
if not defined PYX ( echo Python not found. Install Python 3.10+ from python.org and tick "Add python.exe to PATH", then run this again. & goto end )
if not exist ".venv-cs\Scripts\python.exe" %PYX% -m venv .venv-cs
if not exist ".venv-cs\Scripts\python.exe" ( echo Could not make .venv-cs - check the Python install. & goto end )
".venv-cs\Scripts\python.exe" -m pip install --upgrade pip >nul
".venv-cs\Scripts\python.exe" -m pip install -r vendor\claude-seo\requirements.txt && echo Python ready. Try:  .\seo ai-check clehomebuyers
goto end
:list
echo Projects:
for %%f in (projects\*.env) do if /i not "%%~nf"=="_template" echo   %%~nf
goto end
:help
echo.
echo   .\seo setup                     once: install (Node 18+ needed)
echo   .\seo list                      show the projects
echo   .\seo new ^<project^>             make projects\^<project^>.env from the template
echo   .\seo audit ^<project^>           quick audit, 1-2 min
echo   .\seo audit-full ^<project^>      everything: clicks, screenshots, PageSpeed, Google, Bing (15-30 min)
echo   .\seo index-check ^<project^>     Google index report, nothing submitted (+ ready Search Console script)
echo   .\seo index-push ^<project^>      submit to Bing + resubmit sitemap to Google + report
echo   .\seo reports ^<project^>         open the project's reports folder
echo.
echo   Search Console opportunities (read-only):
echo   .\seo wins ^<project^>            which searches to target on which page (90 days): quick wins, page two, no clicks
echo.
echo   Checks from claude-seo (run here, not in Claude - needs  .\seo setup-python  once):
echo   .\seo drift-save ^<project^>      save every page's SEO state - run BEFORE a GHL script
echo   .\seo drift-check ^<project^>     what changed since drift-save - run AFTER a GHL script
echo   .\seo ai-check ^<project^>        can AI search engines (ChatGPT, Perplexity, Google AI) read the site?
echo   .\seo content-check ^<project^>   every page scored for filler / AI wording / repetition
echo   .\seo ghl-map                   record GHL screens (read-only)
echo.
echo   Browser scripts from PowerShell (no F12 / no pasting):
echo   .\seo chrome [name]             open the toolkit Chrome - log in to GHL + Search Console once (name = separate profile)
echo   .\seo speed ^<project^>           PageSpeed for EVERY sitemap page, mobile + desktop, before/after (--mobile, --pages /a,/b)
echo   .\seo scripts ^<project^>         list the scripts (ghl / gsc / live)
echo   .\seo run ^<project^> ^<script^>    run it in the right place (DRY_RUN as in the file)
echo   .\seo run ^<project^> ^<script^> --real    the real run (DRY_RUN = false, file unchanged)
echo   .\seo live ^<project^>            live-site check of every sitemap page (site-check, or the project's own)
echo   .\seo copy ^<project^> ^<script^>   put the ready script on the clipboard for YOUR Chrome window
echo.
echo   Shared scripts (any project - SITE, phone, email ... filled in from projects\^<project^>.env):
echo     site-check        live-site SEO / AEO check            .\seo live ^<project^>
echo     ghl-faq-sync      GHL: FAQ schema = the visible FAQ    .\seo run ^<project^> ghl-faq-sync   (then --real)
echo     ghl-backup-copy   GHL: copy the undo backups kept in the browser   .\seo copy ^<project^> ghl-backup-copy
echo     ghl-extract-code-blocks   GHL: export the open page's code blocks (read-only)
echo     gsc-request-indexing      made by  .\seo index-check ^<project^>
echo   .\seo prep-images ^<project^>     CLE: make the WebP files (22 JPGs) for ghl-fix-batch; add --upload
echo.
:end
endlocal
