$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

Write-Host "Starting ProbeXpert Docker services (OpenVAS is intentionally excluded)..."

# Start only the active Compose services. The existing OpenVAS container is
# intentionally left untouched and is not part of the active Compose workflow.
& docker compose up -d mongo subdomains ipdns
if ($LASTEXITCODE -ne 0) {
    throw "Failed to start MongoDB, SubDomains, or IP/DNS. Check Docker Compose output."
}

# ZAP remains an active integration. If its required ZAP_API_KEY is not
# configured, continue starting the rest of the application.
& docker compose up -d application
if ($LASTEXITCODE -ne 0) {
    Write-Warning "The ZAP service did not start. Check ZAP_API_KEY and the Application Docker build."
}

Write-Host "Starting Handler, backend, and frontend in separate terminals..."

$handlerDir = Join-Path $projectRoot "Plugins\Handler"
$backendDir = Join-Path $projectRoot "main\backend"
$frontendDir = Join-Path $projectRoot "main\frontend"

$nvdFile = Join-Path $projectRoot "data\CVE-all.json"

$pythonExe = "C:/Users/ahmed/AppData/Local/Programs/Python/Python314/python.exe"
if (-not (Test-Path $pythonExe)) {
    $pythonExe = "python"
}

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "\`$env:OPENVAS_ENABLED='false'; \`$env:NVD_FILE='$nvdFile'; Set-Location '$handlerDir'; & '$pythonExe' run.py"
)

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$backendDir'; npm start"
)

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$frontendDir'; npm start"
)

Write-Host ""
Write-Host "ProbeXpert startup commands sent."
Write-Host "Frontend:    http://localhost:3000"
Write-Host "Backend:     http://localhost:8000"
Write-Host "Handler:     http://localhost:8001/docs"
Write-Host "SubDomains:  http://localhost:8002"
Write-Host "IP/DNS:      http://localhost:8004"
Write-Host "Application: http://localhost:8005 (if ZAP starts successfully)"
Write-Host "OpenVAS:     disabled; original container, image, and data are retained."
