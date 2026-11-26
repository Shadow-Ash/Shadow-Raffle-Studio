param(
    [Parameter(Mandatory = $true)]
    [string]$InputFile,

    [string]$OutputFile
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $InputFile -PathType Leaf)) {
    throw "Input file not found: $InputFile"
}

$inputPath = (Resolve-Path -LiteralPath $InputFile).Path
if ([IO.Path]::GetExtension($inputPath).ToLowerInvariant() -ne ".webm") {
    throw "Input must be a .webm file."
}

if ([string]::IsNullOrWhiteSpace($OutputFile)) {
    $OutputFile = [IO.Path]::ChangeExtension($inputPath, ".mp4")
}

$ffmpeg = Get-Command ffmpeg -ErrorAction Stop
& $ffmpeg.Source -hide_banner -y -i $inputPath -vf "fps=60,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p" -c:v libx264 -preset medium -crf 18 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart $OutputFile

if ($LASTEXITCODE -ne 0) {
    throw "FFmpeg conversion failed with exit code $LASTEXITCODE."
}

if (-not (Test-Path -LiteralPath $OutputFile -PathType Leaf)) {
    throw "Conversion finished but the MP4 output file was not found."
}

Write-Host "MP4 created: $OutputFile" -ForegroundColor Green
