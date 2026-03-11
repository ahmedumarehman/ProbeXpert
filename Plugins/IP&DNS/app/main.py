from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List
import requests
import re
from app.service import fetch_dns_records, calculate_dns_health, get_ip_reputation, categorize_health_score

app = FastAPI(title="DNS & IP Reputation API", version="1.2.0")


class DomainRequest(BaseModel):
    domains: List[str]  # Accepts a list of domains


def is_ip_address(value: str) -> bool:
    """Check if the given string is an IP address (IPv4 or IPv6)."""
    ipv4_pattern = r"^(?:\d{1,3}\.){3}\d{1,3}$"
    ipv6_pattern = r"^([a-fA-F0-9:]+:+)+[a-fA-F0-9]+$"

    return bool(re.match(ipv4_pattern, value)) or bool(re.match(ipv6_pattern, value))


@app.post("/api/dns-health")
async def dns_health_check(request: DomainRequest):
    results = []
    for domain in request.domains:
        if is_ip_address(domain):
            continue

        try:
            dns_data = fetch_dns_records(domain)
            health_score = calculate_dns_health(dns_data)
            health_status = categorize_health_score(health_score)
            results.append({
                "Domain": domain,
                "Dns_Records": dns_data,
                "Risk_Factor": health_score,
                "Health_Status": health_status
            })
        except Exception as e:
            results.append({"Domain": domain, "error": str(e)})

    return results


@app.post("/api/ip-reputation")
async def ip_reputation_check(request: DomainRequest):
    results = []
    for domain in request.domains:
        try:
            reputation_data = await get_ip_reputation(domain)
            if "error" in reputation_data:
                reputation_data = await get_ip_reputation("www." + domain)
                if "error" in reputation_data:
                    results.append(
                        {"Domain": domain, "error": reputation_data["error"]})
                else:
                    results.append(reputation_data)
            else:
                results.append(reputation_data)
        except Exception as e:
            results.append({"Domain": domain, "error": str(e)})

    return results
