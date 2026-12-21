# Phone preview through the DevTools protocol: true mobile emulation (width, height, touch, mobile viewport).
# Captures the full page in final states (?still=1) and slices it for review.
# Usage: preview-phone.ps1 [-Width 390] [-Height 844] [-Slice 1500] [-Query ""]
param([int]$Width = 390, [int]$Height = 844, [int]$Slice = 1500, [string]$Query = '')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$out  = Join-Path $root '_chk'; New-Item -ItemType Directory -Force $out | Out-Null
$url  = 'file:///' + ((Join-Path $root 'deck.html') -replace '\\', '/') + '?still=1' + $Query
$port = 9333

$proc = Start-Process $edge -ArgumentList @('--headless', '--disable-gpu', '--hide-scrollbars', "--remote-debugging-port=$port",
          "--user-data-dir=$env:TEMP\ii_cdp", '--no-first-run', 'about:blank') -PassThru -WindowStyle Hidden
try {
  $wsUrl = $null
  for ($i = 0; $i -lt 40 -and -not $wsUrl; $i++) {
    Start-Sleep -Milliseconds 300
    try {
      $wc = New-Object System.Net.WebClient; $wc.Proxy = $null
      $list = $wc.DownloadString("http://127.0.0.1:$port/json") | ConvertFrom-Json
      $wsUrl = ($list | Where-Object { $_.type -eq 'page' } | Select-Object -First 1).webSocketDebuggerUrl
    } catch {}
  }
  if (-not $wsUrl) { throw 'DevTools endpoint not reachable' }

  $ws = New-Object System.Net.WebSockets.ClientWebSocket
  $ws.Options.Proxy = $null
  $ws.ConnectAsync([Uri]$wsUrl, [Threading.CancellationToken]::None).Wait()
  $script:id = 0
  function Send($method, $params) {
    $script:id++
    $msg = @{ id = $script:id; method = $method; params = $params } | ConvertTo-Json -Depth 8 -Compress
    $bytes = [Text.Encoding]::UTF8.GetBytes($msg)
    $ws.SendAsync([ArraySegment[byte]]::new($bytes), 'Text', $true, [Threading.CancellationToken]::None).Wait()
    $want = $script:id
    while ($true) {
      $buf = New-Object byte[] 1048576; $ms = New-Object IO.MemoryStream
      do { $r = $ws.ReceiveAsync([ArraySegment[byte]]::new($buf), [Threading.CancellationToken]::None).Result; $ms.Write($buf, 0, $r.Count) } while (-not $r.EndOfMessage)
      $obj = [Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json
      if ($obj.id -eq $want) { return $obj }
    }
  }

  Send 'Emulation.setDeviceMetricsOverride' @{ width = $Width; height = $Height; deviceScaleFactor = 1; mobile = $true } | Out-Null
  Send 'Emulation.setTouchEmulationEnabled' @{ enabled = $true; maxTouchPoints = 5 } | Out-Null
  Send 'Page.enable' @{} | Out-Null
  Send 'Page.navigate' @{ url = $url } | Out-Null
  Start-Sleep -Seconds 3
  $info = Send 'Runtime.evaluate' @{ expression = 'JSON.stringify({w: innerWidth, h: document.documentElement.scrollHeight, cls: document.documentElement.className, sw: document.documentElement.scrollWidth})'; returnByValue = $true }
  $m = $info.result.result.value | ConvertFrom-Json
  "viewport $($m.w)px  page height $($m.h)px  scrollWidth $($m.sw)px  classes '$($m.cls)'"
  $shot = Send 'Page.captureScreenshot' @{ format = 'png'; captureBeyondViewport = $true; clip = @{ x = 0; y = 0; width = $Width; height = $m.h; scale = 1 } }
  $png = Join-Path $out "phone-$Width.png"
  [IO.File]::WriteAllBytes($png, [Convert]::FromBase64String($shot.result.data))
  $ws.Dispose()
} finally { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue; Get-Process msedge -ErrorAction SilentlyContinue | Where-Object { $_.StartTime -ge $proc.StartTime } | Stop-Process -Force -ErrorAction SilentlyContinue }

Add-Type -AssemblyName System.Drawing
$bmp = [System.Drawing.Bitmap]::FromFile($png); $n = 0
for ($y = 0; $y -lt $bmp.Height; $y += $Slice) {
  $h = [math]::Min($Slice, $bmp.Height - $y); $n++
  $part = $bmp.Clone((New-Object System.Drawing.Rectangle 0, $y, $bmp.Width, $h), $bmp.PixelFormat)
  $part.Save((Join-Path $out ("phone-$Width-{0:D2}.png" -f $n))); $part.Dispose()
}
$bmp.Dispose()
"slices: $n"
