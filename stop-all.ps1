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

Write-Host "Stopping local application processes..."
Stop-ListenerProcess -Port 3000
Stop-ListenerProcess -Port 8000
Stop-ListenerProcess -Port 8001

Write-Host "Stopping active Docker Compose services (OpenVAS is intentionally excluded)..."
& docker compose stop mongo subdomains ipdns application

Write-Host "Active ProbeXpert services stopped."
Write-Host "The OpenVAS container, image, and data were not stopped, removed, or modified."
