$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

function Ensure-Container {
    param(
        [string]$Name,
        [string]$Image,
        [string[]]$RunArgs
    )

    $exists = docker ps -a --format "{{.Names}}" | Where-Object { $_ -eq $Name }
    if ($exists) {
        Write-Host "Starting existing container: $Name"
        docker start $Name | Out-Null
    }
    else {
        Write-Host "Creating container: $Name"
        docker run @RunArgs | Out-Null
    }
}

Write-Host "Ensuring plugin/database containers are running..."

Ensure-Container -Name "probxpert-subdomains" -Image "pr0b3xp3rt/subdomains:latest" -RunArgs @(
    "-d", "--name", "probxpert-subdomains", "-p", "8002:8002", "pr0b3xp3rt/subdomains:latest"
)

Ensure-Container -Name "probxpert-ipdns" -Image "pr0b3xp3rt/ip_dns:latest" -RunArgs @(
    "-d", "--name", "probxpert-ipdns", "-p", "8004:8004", "pr0b3xp3rt/ip_dns:latest"
)

Ensure-Container -Name "probxpert-application" -Image "pr0b3xp3rt/zap-scanner:latest" -RunArgs @(
    "-d", "--name", "probxpert-application", "-p", "8005:8005", "pr0b3xp3rt/zap-scanner:latest"
)

Ensure-Container -Name "probxpert-openvas" -Image "pr0b3xp3rt/hamara_openvas:latest" -RunArgs @(
    "-dt", "--name", "probxpert-openvas", "--privileged", "-p", "8003:8003", "pr0b3xp3rt/hamara_openvas", "/bin/bash", "-c", "./start_openvas.sh"
)

Ensure-Container -Name "probxpert-mongo" -Image "mongo:7" -RunArgs @(
    "-d", "--name", "probxpert-mongo", "-p", "27017:27017", "mongo:7"
)

Write-Host "Starting handler/backend/frontend in separate terminals..."

$handlerDir = Join-Path $projectRoot "Plugins\Handler"
$backendDir = Join-Path $projectRoot "main\backend"
$frontendDir = Join-Path $projectRoot "main\frontend"

# Set NVD_FILE environment variable for network enrichment (Windows-compatible path)
$nvdFile = Join-Path $projectRoot "data\CVE-all.json"
$env:NVD_FILE = $nvdFile

$pythonExe = "C:/Users/ahmed/AppData/Local/Programs/Python/Python314/python.exe"
if (-not (Test-Path $pythonExe)) {
    $pythonExe = "python"
}

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "`$env:NVD_FILE='$nvdFile'; Set-Location '$handlerDir'; & '$pythonExe' run.py"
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

Write-Host "`nAll start commands sent."
Write-Host "Frontend:  http://localhost:3000"
Write-Host "Backend:   http://localhost:8000"
Write-Host "Handler:   http://localhost:8001/docs"
Write-Host "Plugins:   8002 (Subdomains), 8003 (OpenVAS), 8004 (IPDNS), 8005 (Application)"
