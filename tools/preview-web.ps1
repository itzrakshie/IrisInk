# Screenshots the animated web version at given slides (after intro + entrance animations settle).
# Usage: preview-web.ps1 -Slides "1,9" [-Budget 9000] [-Size "1440,900"]
param([string]$Slides = '1', [int]$Budget = 9000, [string]$Size = '1440,900', [switch]$Still)
$root = Split-Path $PSScriptRoot -Parent
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$url  = 'file:///' + ((Join-Path $root 'deck.html') -replace '\\', '/')
$out  = Join-Path $root '_chk'; New-Item -ItemType Directory -Force $out | Out-Null
foreach ($n in ($Slides -split '[ ,]+' | Where-Object { $_ })) {
  $log = Join-Path $out "web$n.log"
  $args = @('--headless', '--disable-gpu', '--hide-scrollbars', "--virtual-time-budget=$Budget", '--enable-logging=stderr', '--v=0',
            "--user-data-dir=$env:TEMP\ii_web_$n", "--window-size=$Size", "--screenshot=$out\web$n.png", $(if ($Still) { "$url`?still=1#$n" } else { "$url#$n" }))
  Start-Process $edge -ArgumentList $args -Wait -WindowStyle Hidden -RedirectStandardError $log
  $errs = Select-String -Path $log -Pattern 'CONSOLE|Uncaught' | ForEach-Object { $_.Line }
  "slide $n : " + $(if ($errs) { $errs -join ' | ' } else { 'no console errors' })
}
