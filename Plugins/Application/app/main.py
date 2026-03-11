from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import requests
import logging
import re
from app.service import run_zap_scan

app = FastAPI(title="OWASP ZAP API", version="2.0.0")

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s - %(levelname)s - %(message)s")


class ScanRequest(BaseModel):
    domain: str  # Accepts a domain (e.g. "example.com")


def is_ip_address(value: str) -> bool:
    """Check if the given string is an IP address (IPv4)."""
    ipv4_pattern = r"^(?:\d{1,3}\.){3}\d{1,3}$"
    return bool(re.match(ipv4_pattern, value))


def check_protocol_support(domain: str) -> str:
    """Try both HTTPS and HTTP, then fallback to 'www.' if needed."""
    domain_clean = re.sub(r"^https?://", "", domain).rstrip("/")
    for protocol in ['https', 'http']:
        url = f"{protocol}://{domain_clean}"
        try:
            response = requests.get(url, timeout=15)
            return url  
        except Exception:
            continue 

    # Try adding 'www.'
    for protocol in ['https', 'http']:
        url = f"{protocol}://www.{domain_clean}"
        try:
            response = requests.get(url, timeout=15)
            return url
        except Exception:
            continue

    raise HTTPException(
        status_code=400, detail="No valid protocol found for the domain.")


@app.post("/api/scan-web-application")
async def scan_web_application(request: ScanRequest):
    """Initiates a full OWASP ZAP scan on a given domain."""
    domain = request.domain.strip()
    if not domain:
        raise HTTPException(status_code=400, detail="Domain is required.")

    if is_ip_address(domain):
        raise HTTPException(
            status_code=400, detail="IP addresses are not supported.")

    # Try protocol detection, fallback to https
    try:
        supported_url = check_protocol_support(domain)
    except HTTPException as e:
        if "No valid protocol found" in str(e.detail):
            supported_url = f"https://{re.sub(r'^https?://', '', domain).rstrip('/')}"
        else:
            raise e

    try:
        scan_results = run_zap_scan(supported_url)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    return {"status": "success", "result": scan_results}
