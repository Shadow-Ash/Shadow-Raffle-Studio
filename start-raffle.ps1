$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = (Get-Command node -ErrorAction Stop).Source

Push-Location $root
try {
    & $node (Join-Path $root "launcher.cjs")
    if ($LASTEXITCODE -ne 0) {
        throw "Shadow Raffle Studio launcher failed with exit code $LASTEXITCODE."
    }
} finally {
    Pop-Location
}
