from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.service import discover_subdomains

router = APIRouter()


class SubdomainRequest(BaseModel):
    url: str


@router.post("/api/discover-subdomains")
async def subdomain_discovery(request: SubdomainRequest):
    """
    API to discover subdomains for the provided URL.
    """
    try:
        subdomains = discover_subdomains(request.url)
        if isinstance(subdomains, dict) and "error" in subdomains:
            raise HTTPException(status_code=500, detail=subdomains["error"])
        return {"subdomains": subdomains}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
