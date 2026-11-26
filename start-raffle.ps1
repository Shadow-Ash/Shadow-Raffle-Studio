$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$uri = "http://127.0.0.1:4173"
$ready = $false
try {
    $status = Invoke-RestMethod -Uri "$uri/api/status" -TimeoutSec 2
    $ready = [bool]$status.ok
} catch {}

if (-not $ready) {
    $node = (Get-Command node -ErrorAction Stop).Source
    $server = Start-Process -FilePath $node -ArgumentList "`"$root\server.cjs`"" -WorkingDirectory $root -WindowStyle Hidden -PassThru
    Start-Sleep -Seconds 2
    try {
        $status = Invoke-RestMethod -Uri "$uri/api/status" -TimeoutSec 3
        $ready = [bool]$status.ok
    } catch {
        throw "Raffle server did not start. Check that Node.js and FFmpeg are installed."
    }
}

if (-not $status.ffmpeg) {
    Write-Warning "FFmpeg was not found. The wheel works, but automatic MP4 export will fall back to a WebM master."
}
$chrome = Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"
if (Test-Path $chrome) {
    Start-Process -FilePath $chrome -ArgumentList @("--new-window", $uri)
} else {
    Start-Process $uri
}
Write-Host "Shadow Raffle Studio is open at $uri" -ForegroundColor Green
