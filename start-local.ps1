# Inawasha YESAYA MINISTRY kwenye kompyuta hii (Windows).
#   powershell -ExecutionPolicy Bypass -File .\start-local.ps1            # kuwasha
#   powershell -ExecutionPolicy Bypass -File .\start-local.ps1 -Rebuild   # baada ya kubadilisha code ya web
#   powershell -ExecutionPolicy Bypass -File .\start-local.ps1 -Stop      # kuzima
#   powershell -ExecutionPolicy Bypass -File .\start-local.ps1 -Demo      # jaza pia data ya demo
#
# Mipangilio (akaunti ya kwanza, nenosiri, n.k.) iko kwenye backend\.env
# (inaundwa kutoka backend\.env.example mara ya kwanza).

param(
    [switch]$Rebuild,
    [switch]$Stop,
    [switch]$Demo,
    [int]$WebPort = 3100,
    [int]$ApiPort = 8100
)

$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$Backend = Join-Path $Root "backend"
$Frontend = Join-Path $Root "frontend"
$Python = Join-Path $Backend ".venv\Scripts\python.exe"

function Stop-PortOwner([int]$Port) {
    $owners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($id in $owners) {
        Stop-Process -Id $id -Force -Confirm:$false -ErrorAction SilentlyContinue
    }
}

Stop-PortOwner $WebPort
Stop-PortOwner $ApiPort
if ($Stop) {
    Write-Host "YESAYA MINISTRY imezimwa."
    return
}

# 1. Backend: mazingira ya Python na database
if (-not (Test-Path $Python)) {
    Write-Host "Inaandaa Python (mara ya kwanza tu)..."
    python -m venv (Join-Path $Backend ".venv")
    & $Python -m pip install -r (Join-Path $Backend "requirements.txt")
}
$EnvFile = Join-Path $Backend ".env"
if (-not (Test-Path $EnvFile)) {
    # Kwenye kompyuta hii tunatumia SQLite (backend\yesaya_dev.db) badala ya MySQL.
    $lines = Get-Content -Encoding UTF8 (Join-Path $Backend ".env.example") | Where-Object { $_ -notmatch "^DATABASE_URL=" }
    [System.IO.File]::WriteAllLines($EnvFile, [string[]]$lines, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host "Imeundwa backend\.env (badilisha mipangilio humo)."
}
Push-Location $Backend
& $Python -m alembic upgrade head
& $Python -m app.cli seed-defaults
if ($Demo) { & $Python -m app.cli seed-demo }
Pop-Location

# 2. Web: dependencies na build
$env:API_PROXY_TARGET = "http://127.0.0.1:$ApiPort"
$env:NEXT_TELEMETRY_DISABLED = "1"
Push-Location $Frontend
if (-not (Test-Path "node_modules")) { npm install }
if ($Rebuild -or -not (Test-Path ".next\BUILD_ID")) { npm run build }
Pop-Location

# 3. Washa server mbili kwenye madirisha yao
Start-Process -FilePath $Python -WorkingDirectory $Backend `
    -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "$ApiPort"
Start-Process -FilePath "node" -WorkingDirectory $Frontend `
    -ArgumentList "node_modules\next\dist\bin\next", "start", "-p", "$WebPort", "-H", "0.0.0.0"

$ip = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*" } |
    Select-Object -First 1 -ExpandProperty IPAddress)

Start-Sleep -Seconds 3
Start-Process "http://localhost:$WebPort"

Write-Host ""
Write-Host "YESAYA MINISTRY inafanya kazi:"
Write-Host "  Web:       http://localhost:$WebPort"
if ($ip) { Write-Host "  Simu/WiFi: http://${ip}:$WebPort" }
Write-Host "  API docs:  http://localhost:$WebPort/api/docs"
Write-Host "  Akaunti:   INITIAL_ADMIN_USERNAME / INITIAL_ADMIN_PASSWORD kwenye backend\.env"
Write-Host "Kuzima: powershell -ExecutionPolicy Bypass -File .\start-local.ps1 -Stop"
