# Local web server for this folder only (http://localhost:8123). Close the window to stop.
param([switch]$Open)
$root = $PSScriptRoot; $url = 'http://localhost:8123/'
$l = New-Object Net.HttpListener; $l.Prefixes.Add($url)
try { $l.Start() } catch { Write-Host "Port 8123 is in use: $_"; if ($Open) { Start-Process $url }; exit 1 }
Write-Host "Running at $url - close this window to stop."
if ($Open) { Start-Process $url }
$types = @{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.css'='text/css; charset=utf-8';'.json'='application/json; charset=utf-8';'.png'='image/png';'.wasm'='application/wasm';'.bin'='application/octet-stream'}
while ($l.IsListening) {
  $c = $l.GetContext()
  try {
    $n = $c.Request.Url.LocalPath.TrimStart('/'); if (!$n) { $n = 'index.html' }
    $p = Join-Path $root $n; $t = $types[[IO.Path]::GetExtension($p)]
    if ($t -and (Test-Path $p -PathType Leaf)) {
      $b = [IO.File]::ReadAllBytes($p); $c.Response.ContentType = $t
      $c.Response.Headers.Add('Cache-Control', 'no-cache'); $c.Response.OutputStream.Write($b, 0, $b.Length)
    } else { $c.Response.StatusCode = 404 }
    $c.Response.Close()
  } catch { Write-Host $_ }
}
