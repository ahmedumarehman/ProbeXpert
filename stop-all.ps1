$ErrorActionPreference = 'SilentlyContinue'

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

function Stop-ListenerProcess {
    param([int]$Port)

    $listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique

    foreach ($pidValue in $listeners) {
        if ($pidValue) {
            Write-Host "Stopping process on port $Port (PID $pidValue)"
            Stop-Process -Id $pidValue -Force -ErrorAction SilentlyContinue
        }
    }
}

Write-Host "Stopping app services by port..."
Stop-ListenerProcess -Port 3000
Stop-ListenerProcess -Port 8000
Stop-ListenerProcess -Port 8001

Write-Host "Stopping plugin/database containers..."
$containers = @(
    "probxpert-subdomains",
    "probxpert-ipdns",
    "probxpert-application",
    "probxpert-openvas",
    "probxpert-mongo"
)

foreach ($name in $containers) {
    docker stop $name | Out-Null
}

Write-Host "All known services stopped."
