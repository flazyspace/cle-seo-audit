# check-header-footer.ps1  (2026-11-28, v2: also finds the chs-header used on suburb and Market Hub pages)
# READ-ONLY. Changes nothing on the site.
# Reads the sitemap, opens every page, and checks that all pages use the
# same header and the same footer. Pages are grouped by a short "version code"
# (a fingerprint of the header / footer HTML). Same code = identical block.
#
# Run from the toolkit folder:
#   powershell -ExecutionPolicy Bypass -File .\check-header-footer.ps1
# Optional: use your own list of URLs (one per line) instead of the sitemap:
#   powershell -ExecutionPolicy Bypass -File .\check-header-footer.ps1 -UrlFile .\urls.txt

param(
  [string]$Site    = "https://clehomebuyers.com",
  [string]$UrlFile = "",
  [string]$OutDir  = ".\header-footer-check-2026-11-28"
)

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function Get-Html([string]$url) {
  $sep = if ($url.Contains("?")) { "&" } else { "?" }
  $r = Invoke-WebRequest -Uri ($url + $sep + "chk=" + [DateTime]::UtcNow.Ticks) -UserAgent $UA -UseBasicParsing -TimeoutSec 60
  return [string]$r.Content
}

function Get-Locs([string]$xml) {
  [regex]::Matches($xml, '<loc>\s*([^<\s]+)\s*</loc>') | ForEach-Object { $_.Groups[1].Value }
}

# Fingerprint: whitespace and "current page" markers are ignored, so a menu that
# highlights the page you are on does not count as a different header.
function Get-Code([string]$s) {
  $n = $s -replace '\s+', ' '
  $n = $n -replace '\s*aria-current="page"', ''
  $n = $n -replace '\b(is-active|active|current)\b', ''
  $sha = [Security.Cryptography.SHA256]::Create()
  $hex = ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($n.Trim())) | ForEach-Object { $_.ToString("x2") }) -join ''
  return $hex.Substring(0, 8)
}

# ---------- 1. page list ----------
if ($UrlFile) {
  $urls = Get-Content $UrlFile | Where-Object { $_.Trim() } | ForEach-Object { $_.Trim() }
} else {
  $sm = Get-Html "$Site/sitemap.xml"
  $locs = Get-Locs $sm
  if ($sm -match '<sitemapindex') {
    $locs = foreach ($child in $locs) { Get-Locs (Get-Html $child) }
  }
  # Same exclusions as the audit tool: privacy, terms, thank-you, /home-NNNN copy of the homepage
  $skip = 'privacy|terms|thank-?you|sitemap\.xml|/home-\d+'
  $urls = $locs | Where-Object { $_ -match '^https?://(www\.)?clehomebuyers\.com' -and $_ -notmatch $skip }
}
$urls = $urls | ForEach-Object { $u = $_.TrimEnd('/'); if ($u -match '^https?://(www\.)?clehomebuyers\.com$') { "$u/" } else { $u } } | Sort-Object -Unique
Write-Host ""
Write-Host "Pages to check: $($urls.Count)" -ForegroundColor Cyan
if ($urls.Count -eq 0) { Write-Host "No pages found. Use -UrlFile with a list of URLs." -ForegroundColor Red; exit 1 }

# ---------- 2. check each page ----------
$logoNames = @{
  'cle-logo-200.webp'              = 'logo-200 (new)'
  'cle-logo-1.webp'                = 'logo-1 (old 400px)'
  '69d819399c84d38e9e8898e3.svg'   = 'svg logo'
}
$results = @()
$savedH = @{}; $savedF = @{}
$i = 0
foreach ($u in $urls) {
  $i++
  $path = ($u -replace '^https?://(www\.)?clehomebuyers\.com', ''); if (-not $path) { $path = '/' }
  Write-Host ("[{0}/{1}] {2}" -f $i, $urls.Count, $path)
  try { $html = Get-Html $u } catch {
    $results += [pscustomobject]@{ Page=$path; Status="FETCH ERROR: $($_.Exception.Message)" }
    continue
  }

  # Header: the <header class="chb-header"> element
  $hdr = [regex]::Matches($html, '(?s)<header\b[^>]*ch[bs]-header[^>]*>.*?</header>')
  $hCodes = @($hdr | ForEach-Object { Get-Code $_.Value } | Sort-Object -Unique)
  foreach ($m in $hdr) { $c = Get-Code $m.Value; if (-not $savedH[$c]) { $savedH[$c] = $path; Set-Content -Encoding UTF8 -Path "$OutDir\header-$c.html" -Value $m.Value } }

  # Footer: the <footer class="chb-ft"> element
  $ftr = [regex]::Matches($html, '(?s)<footer\b[^>]*chb-ft[^>]*>.*?</footer>')
  $fCodes = @($ftr | ForEach-Object { Get-Code $_.Value } | Sort-Object -Unique)
  foreach ($m in $ftr) { $c = Get-Code $m.Value; if (-not $savedF[$c]) { $savedF[$c] = $path; Set-Content -Encoding UTF8 -Path "$OutDir\footer-$c.html" -Value $m.Value } }

  # Any other (non-CHB) header/footer elements, e.g. a GHL default section
  $otherHdr = ([regex]::Matches($html, '<header\b(?![^>]*(ch[bs]-header|prb-sec-head))')).Count
  $otherFtr = ([regex]::Matches($html, '<footer\b(?![^>]*chb-ft)')).Count

  # Logo images actually shown (<img src=...>), not the schema "logo" link
  $imgs = [regex]::Matches($html, '<img\b[^>]*?\bsrc="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }
  $logoParts = foreach ($k in $logoNames.Keys) {
    $n = @($imgs | Where-Object { $_ -like "*$k" }).Count
    if ($n) { "$($logoNames[$k]) x$n" }
  }

  $results += [pscustomobject]@{
    Page          = $path
    Status        = "OK"
    Header        = if ($hCodes.Count) { $hCodes -join '+' } else { 'NONE' }
    Footer        = if ($fCodes.Count) { $fCodes -join '+' } else { 'NONE' }
    OtherHdrFtr   = "$otherHdr/$otherFtr"
    MobileMenu    = [bool]($html -match 'id="ch[bs]-mobile(-menu)?"')
    Logos         = if ($logoParts) { $logoParts -join '; ' } else { 'none found' }
    BizSchema     = [bool]($html -match 'clehomebuyers\.com/#business')
    PopupFix      = $html.Contains('[aria-modal="true"]:has(iframe)')
    SituationsCol = $html.Contains('We Buy In Any Situation')
    OldPhone      = ([regex]::Matches($html, '440[\s\.\-\)]*429[\s\.\-]*1744')).Count
  }
  Start-Sleep -Milliseconds 400
}

# ---------- 3. report ----------
$results | Export-Csv -NoTypeInformation -Encoding UTF8 "$OutDir\results.csv"
$ok = $results | Where-Object { $_.Status -eq 'OK' }

Write-Host ""
Write-Host "===== PAGE TABLE =====" -ForegroundColor Cyan
$ok | Format-Table Page, Header, Footer, OtherHdrFtr, MobileMenu, PopupFix, OldPhone -AutoSize | Out-String -Width 250 | Write-Host
Write-Host "===== LOGOS PER PAGE =====" -ForegroundColor Cyan
$ok | Format-Table Page, Logos -AutoSize | Out-String -Width 250 | Write-Host

foreach ($part in 'Header', 'Footer') {
  Write-Host "===== $($part.ToUpper()) VERSIONS =====" -ForegroundColor Cyan
  $groups = $ok | Group-Object $part | Sort-Object Count -Descending
  $first = $true
  foreach ($g in $groups) {
    $label = if ($g.Name -eq 'NONE') { "NO $part FOUND" } elseif ($first) { "version $($g.Name) (most pages)" } else { "version $($g.Name) (DIFFERENT)" }
    $color = if ($first -and $g.Name -ne 'NONE') { 'Green' } else { 'Yellow' }
    Write-Host ("{0}: {1} pages" -f $label, $g.Count) -ForegroundColor $color
    if (-not $first -or $g.Name -eq 'NONE' -or $groups.Count -gt 1) {
      $g.Group | ForEach-Object { Write-Host "   $($_.Page)" }
    }
    $first = $false
  }
  if (@($groups).Count -eq 1 -and $groups[0].Name -ne 'NONE') { Write-Host "All pages use the same $part." -ForegroundColor Green }
  Write-Host ""
}

$bad = $results | Where-Object { $_.Status -ne 'OK' }
if ($bad) { Write-Host "Pages that could not be opened:" -ForegroundColor Red; $bad | ForEach-Object { Write-Host "   $($_.Page)  $($_.Status)" } }
$mixed = $ok | Where-Object { $_.Header -like '*+*' -or $_.Footer -like '*+*' }
if ($mixed) { Write-Host "Pages with TWO different headers/footers on the same page:" -ForegroundColor Red; $mixed | ForEach-Object { Write-Host "   $($_.Page)  header=$($_.Header) footer=$($_.Footer)" } }
$phone = $ok | Where-Object { $_.OldPhone -gt 0 }
if ($phone) { Write-Host "Old phone 440-429-1744 still found on:" -ForegroundColor Red; $phone | ForEach-Object { Write-Host "   $($_.Page)  x$($_.OldPhone)" } }

Write-Host ""
Write-Host "Saved: $OutDir\results.csv plus one header-XXXX.html / footer-XXXX.html per version." -ForegroundColor Cyan
Write-Host "To see what differs between two versions:  fc.exe $OutDir\footer-AAAA.html $OutDir\footer-BBBB.html"
