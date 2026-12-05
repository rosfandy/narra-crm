# Runs both apps in one window. Ctrl+C stops the API; the web dev server stops with it.
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$api = Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev:api" -WorkingDirectory $root -PassThru -NoNewWindow
$web = Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev:app" -WorkingDirectory $root -PassThru -NoNewWindow

Write-Host "API -> http://localhost:4000"
Write-Host "Web -> http://localhost:5173"

try {
  Wait-Process -Id $api.Id -ErrorAction SilentlyContinue
} finally {
  foreach ($p in @($web, $api)) {
    if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
  }
}
