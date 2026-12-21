# Searches Wikimedia Commons for freely licensed photos and downloads 1280px thumbnails as candidates.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$out  = Join-Path $root 'images\candidates'
New-Item -ItemType Directory -Force $out | Out-Null
$h = @{ 'User-Agent' = 'IrisInkDeck/1.0 (hgsriguru@gmail.com)' }

function Get-WithRetry($url, $file) {
  for ($i = 1; $i -le 4; $i++) {
    try {
      if ($file) { Invoke-WebRequest $url -Headers $h -OutFile $file -UseBasicParsing -TimeoutSec 45; return $true }
      else { return Invoke-RestMethod $url -Headers $h -TimeoutSec 45 }
    } catch { Start-Sleep -Seconds (2 * $i) }
  }
  return $null
}

$queries = [ordered]@{
  gym   = 'barbell'
  print = 'letterpress'
  printb = 'printing machine'
}
$log = @()
foreach ($key in $queries.Keys) {
  $q = [uri]::EscapeDataString($queries[$key] + ' filetype:bitmap')
  $api = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=$q&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&format=json"
  $res = Get-WithRetry $api $null
  if (-not $res) { Add-Content (Join-Path $out 'candidates.log') "$key : search failed"; continue }
  $n = 0
  foreach ($p in $res.query.pages.PSObject.Properties.Value) {
    $ii = $p.imageinfo[0]
    if ($ii.width -lt $ii.height) { continue }          # landscape only
    $lic = $ii.extmetadata.LicenseShortName.value
    $art = ($ii.extmetadata.Artist.value -replace '<[^>]+>', '').Trim()
    $n++
    $file = Join-Path $out "$key-$n.jpg"
    $ok = Get-WithRetry $ii.thumburl $file
    Add-Content (Join-Path $out 'candidates.log') "$key-$n | $(if ($ok) {'OK'} else {'FAIL'}) | $lic | $art | $($p.title)"
    if ($n -ge 5) { break }
  }
}
$log | Add-Content (Join-Path $out 'candidates.log')



