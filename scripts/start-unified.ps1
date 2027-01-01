# Unified Word Golf GitHub preview on one server port.
# Runs the existing combined golf-rules + daily-challenge app from this checkout.
# The separate local 3D scene is not yet imported into this branch.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$port = 3000

$listener = @(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)
if ($listener.Count -gt 0) {
    $pids = ($listener | Select-Object -ExpandProperty OwningProcess -Unique) -join ', '
    Write-Host "Port $port is already occupied (PID: $pids)." -ForegroundColor Yellow
    Write-Host 'Stop the existing Word Golf server in its terminal with Ctrl+C, then rerun this script.'
    exit 1
}

if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    throw 'Node.js/npm is not installed or npm.cmd is not on PATH.'
}

$env:PORT = "$port"
$env:WORD_LINKS_DATA = 'data/fixtures/puzzles.json'
Write-Host 'Starting unified Word Golf API and frontend from this checkout.' -ForegroundColor Green
Write-Host 'URL: http://localhost:3000/'
Write-Host 'Scoring data: SYNTHETIC fixture; real NLP data is not installed.'
Write-Host '3D rendering: not yet incorporated (currently a separate local workspace).'
& npm.cmd start
exit $LASTEXITCODE
