$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$pidFile = Join-Path $root ".server.pid"

if (-not (Test-Path $pidFile)) {
    Write-Host "No managed raffle server is running." -ForegroundColor Yellow
    exit 0
}

$serverPid = [int](Get-Content -LiteralPath $pidFile -Raw)
$processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $serverPid" -ErrorAction SilentlyContinue

if ($processInfo -and $processInfo.CommandLine -like "*server.cjs*") {
    Stop-Process -Id $serverPid -Force
    Write-Host "Shadow Raffle Studio server stopped." -ForegroundColor Green
} else {
    Write-Host "The saved server process is no longer running." -ForegroundColor Yellow
}

Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue
