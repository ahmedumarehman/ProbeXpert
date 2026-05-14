# Data Directory

This directory contains data files used by ProbXpert plugins.

## CVE-all.json (Network Enrichment)

The **CVE-all.json** file is required for network enrichment in the Handler service to populate the `network_risk` factor.

### What it contains
- Comprehensive CVE (Common Vulnerabilities and Exposures) database from NVD (National Vulnerability Database)
- Used to enrich discovered vulnerabilities with severity scores and CVSS ratings during network scanning

### How to provision it

1. **Option 1: Download from NVD (Official Source)**
   - Visit: https://nvd.nist.gov/feeds/json/cve
   - Download one of the `nvdcve-*.json.gz` files (start with `nvdcve-1.1-2024.json.gz` for recent CVEs)
   - Extract the `.gz` file using 7-Zip or similar tool
   - Rename to `CVE-all.json` and save in this directory

2. **Option 2: Use your existing source**
   - If you have an existing CVE-all.json file from a previous setup
   - Copy/place it in this directory: `./data/CVE-all.json`

3. **Option 3: Configure custom location**
   - Set the `NVD_FILE` environment variable before starting services:
     ```powershell
     $env:NVD_FILE = "C:\path\to\your\CVE-all.json"
     ```
   - Or update the path in `start-all.ps1` before running

### File size and performance
- The complete CVE-all.json file is typically **500MB - 1GB+**
- Loading may take a few seconds during handler initialization
- Network enrichment is optional; scans work without it (network_risk shows as "unavailable")

### Current status
- If this file is **not present**, network enrichment will report: `"status": "unavailable", "reason": "NVD file not found..."`
- This is now **transparent in the UI** with a yellow alert explaining why network risk data is unavailable

### Integration with Handler
The Handler service (Plugins/Handler) automatically:
- Checks for this file at startup
- Uses it to enrich discovered vulnerabilities with CVE data
- Reports status ("available" or "unavailable") back to the Backend API and Frontend

For more information, see [Plugins/Handler/README.md](../Plugins/Handler/README.md) or [main/BACKEND_STRUCTURE.md](../main/BACKEND_STRUCTURE.md).
