# Renders deck.html to Pitch-Deck.pdf with headless Edge.
# Usage:  render.ps1            -> PDF only
#         render.ps1 -Shots "1,9" -> also PNG previews of those slides into _chk\
param([string]$Shots = '')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$url  = 'file:///' + ((Join-Path $root 'deck.html') -replace '\\', '/')
$common = @('--headless', '--disable-gpu', '--hide-scrollbars', '--run-all-compositor-stages-before-draw', '--virtual-time-budget=4000')

$list = @($Shots -split '[ ,]+' | Where-Object { $_ })
if ($list.Count) {
  $chk = Join-Path $root '_chk'; New-Item -ItemType Directory -Force $chk | Out-Null
  foreach ($n in $list) {
    $args = $common + @("--user-data-dir=$env:TEMP\ii_edge_$n", '--window-size=1280,720', "--screenshot=$chk\s$n.png", "$url`?slide=$n")
    Start-Process $edge -ArgumentList $args -Wait -WindowStyle Hidden
  }
}
$pdf = Join-Path $root 'Pitch-Deck.pdf'
$args = $common + @("--user-data-dir=$env:TEMP\ii_edge_pdf", '--no-pdf-header-footer', "--print-to-pdf=$pdf", "${url}?print=1")
Start-Process $edge -ArgumentList $args -Wait -WindowStyle Hidden
Start-Sleep -Seconds 4
$bytes = [IO.File]::ReadAllBytes($pdf)
$pages = ([regex]::Matches([Text.Encoding]::GetEncoding(28591).GetString($bytes), '/Type\s*/Page[^s]')).Count
"PDF pages: $pages  size: $([math]::Round($bytes.Length/1MB,1)) MB"


