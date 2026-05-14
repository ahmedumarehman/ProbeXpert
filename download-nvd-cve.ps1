# Download NVD CVE Database
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "NVD CVE Database Downloader" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$dataDir = "z:\DATA\FAST\Semester 8\FYP\PROBEEXPERT\ProbXpert\ProbXpert\data"
$outputFile = Join-Path $dataDir "CVE-all.json"

# Ensure data directory exists
if (-not (Test-Path $dataDir)) {
    New-Item -ItemType Directory -Path $dataDir -Force | Out-Null
}

# Set TLS 1.2
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# Working NVD feed URL (Year 2024)
$nvdUrl = "https://nvd.nist.gov/feeds/json/cve/1.1/nvdcve-1.1-2024.json"

Write-Host "`nDownload Details:" -ForegroundColor Yellow
Write-Host "  Source: $nvdUrl" -ForegroundColor Gray
Write-Host "  Destination: $outputFile" -ForegroundColor Gray
Write-Host "  Expected Size: ~80-150 MB" -ForegroundColor Gray
Write-Host "`nStarting download (this may take 10-20 minutes)..." -ForegroundColor Yellow
Write-Host ""

try {
    # Download with progress
    $startTime = Get-Date
    Invoke-WebRequest -Uri $nvdUrl -OutFile $outputFile -TimeoutSec 1200
    $endTime = Get-Date
    $duration = ($endTime - $startTime).TotalSeconds
    
    if (Test-Path $outputFile) {
        $size = (Get-Item $outputFile).Length
        
        if ($size -gt 10MB) {
            Write-Host "✓ SUCCESS!" -ForegroundColor Green
            Write-Host "  File: CVE-all.json" -ForegroundColor Green
            Write-Host "  Size: $([math]::Round($size/1MB,2)) MB" -ForegroundColor Green
            Write-Host "  Time: $([math]::Round($duration,0)) seconds" -ForegroundColor Green
            Write-Host "`n✓ Network enrichment will activate on next scan!" -ForegroundColor Green
        } else {
            Write-Host "✗ Download failed or incomplete" -ForegroundColor Red
            Write-Host "  File size too small: $size bytes" -ForegroundColor Red
            Write-Host "`nAlternative option: Download manually from:" -ForegroundColor Yellow
            Write-Host "  https://nvd.nist.gov/feeds/json/cve/1.1/" -ForegroundColor Cyan
            Write-Host "  (Look for nvdcve-1.1-YYYY.json files)" -ForegroundColor Cyan
            Remove-Item $outputFile -Force -ErrorAction SilentlyContinue
        }
    } else {
        Write-Host "✗ Download failed" -ForegroundColor Red
        Write-Host "`nTroubleshooting:" -ForegroundColor Yellow
        Write-Host "1. Check internet connection" -ForegroundColor Gray
        Write-Host "2. Try manual download:" -ForegroundColor Gray
        Write-Host "   https://nvd.nist.gov/feeds/json/cve/1.1/" -ForegroundColor Cyan
        Write-Host "3. Extract the .gz file (use 7-Zip or WinRAR)" -ForegroundColor Gray
        Write-Host "4. Rename to CVE-all.json and place in data/ folder" -ForegroundColor Gray
    }
} catch {
    Write-Host "✗ Error during download:" -ForegroundColor Red
    Write-Host "  $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "`nManual Download Steps:" -ForegroundColor Yellow
    Write-Host "1. Open: https://nvd.nist.gov/feeds/json/cve/1.1/" -ForegroundColor Cyan
    Write-Host "2. Download the latest nvdcve-1.1-YYYY.json.gz" -ForegroundColor Gray
    Write-Host "3. Extract with 7-Zip or WinRAR" -ForegroundColor Gray
    Write-Host "4. Rename to: CVE-all.json" -ForegroundColor Gray
    Write-Host "5. Place in: z:\DATA\FAST\Semester 8\FYP\PROBEEXPERT\ProbXpert\ProbXpert\data\" -ForegroundColor Gray
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
