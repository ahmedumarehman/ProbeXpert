import os
import socket
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from app.service import (
    export_report_json,
    list_all_scans,
    initiate_scan,
    get_progress,
    is_valid_ip_or_domain
)
from pydantic import BaseModel
from typing import List, Union

load_dotenv()

router = APIRouter()

# Get username and password from environment variables
username = os.getenv('OPENVAS_USERNAME')
password = os.getenv('OPENVAS_PASSWORD')
shallow = os.getenv('IANA_TCP')
deep = os.getenv('IANA_TCP_UDP')


def get_ip_from_domain(domain):
    """Resolve IP address from domain."""
    try:
        return socket.gethostbyname(domain)
    except socket.gaierror:
        return None

class ExportReportRequest(BaseModel):
    report_id: str


@router.post("/api/export-csv-report")
async def export_xml_report_route(req: ExportReportRequest):
    report_id = req.report_id
    try:
        json_report = export_report_json(report_id, username, password)

        if "error" in json_report:
            raise HTTPException(status_code=500, detail=json_report["error"])

        return JSONResponse(content=json_report, status_code=200)
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An unexpected error occurred: {str(e)}")


@router.get("/api/list-scans")
async def list_scans_route():
    result = list_all_scans(username, password)

    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    return JSONResponse(content={'scans': result}, status_code=200)


class InitiateScanRequest(BaseModel):
    targets: Union[str, List[str]]
    ports: str
    task_name: str
    target_name: str
    scan_config: str


@router.post("/api/initiate-scan")
async def initiate_scan_route(req: InitiateScanRequest):
    data = req.dict()
    required_fields = ['targets', 'ports',
                       'task_name', 'target_name', 'scan_config']
    missing_fields = [
        field for field in required_fields if field not in data or data[field] is None]
    if missing_fields:
        raise HTTPException(
            status_code=400, detail=f"Missing required fields: {', '.join(missing_fields)}")

    targets = data['targets']
    port = data['ports']
    target_name = data['target_name']
    task_name = data['task_name']
    scan_conf = data['scan_config']

    # Check if `targets` is valid
    if isinstance(targets, str):
        targets = [targets]
    elif isinstance(targets, list) and not all(is_valid_ip_or_domain(t) for t in targets):
        raise HTTPException(
            status_code=400, detail="'targets' must be a valid IP/domain or a list of IPs/domains.")

    for i, target in enumerate(targets):
        if get_ip_from_domain(target):
            continue  # The domain resolves, so keep it as is.
        elif get_ip_from_domain("www." + target):
            targets[i] = "www." + target  # Update the target to include 'www.

    # Determine port configuration
    if port == "Shallow":
        ports = shallow
    elif port == "Deep":
        ports = deep
    else:
        ports = port

    # Determine scan configuration
    if scan_conf == "FnF":
        scan_config = "Full and fast"
    elif scan_conf == "Discovery":
        scan_config = "Discovery"
    elif scan_conf == "Host":
        scan_config = "Host Discovery"
    elif scan_conf == "System":
        scan_config = "System Discovery"
    else:
        scan_config = "Base"

    # Initiate scan for the targets (single or multiple in one task)
    result = initiate_scan(username, password, targets,
                           ports, target_name, task_name, scan_config)
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])

    return JSONResponse(content=result, status_code=200)


class GetProgressRequest(BaseModel):
    Task_id: str


@router.post("/api/get-progress")
async def get_scan_progress(req: GetProgressRequest):
    data = req.dict()
    if 'Task_id' not in data or not data['Task_id']:
        raise HTTPException(
            status_code=400, detail="Missing required field: Task_id")
    task_id = data['Task_id']
    result = get_progress(username, password, task_id)

    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])

    return JSONResponse(content=result, status_code=200)
