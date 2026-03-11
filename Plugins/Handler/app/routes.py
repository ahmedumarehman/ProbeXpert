import os
import requests
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.service import (
    fetch_and_post_results,
    get_scan_results,
    initiate_scan,
    get_progress
)

router = APIRouter()


class StartScanRequest(BaseModel):
    id: str
    target: str
    ports: str


class ScanProgressRequest(BaseModel):
    id: str
    target: str


@router.post("/api/start-scan")
def start_scan(data: StartScanRequest):
    id = data.id
    target = data.target
    ports = data.ports
    task_name = id
    target_name = target

    try:
        scan_result, web_app_scan_results = initiate_scan(
            scan_id=id,
            task_name=task_name,
            target=target,
            target_name=target_name,
            ports=ports
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    return {
        "scan_result": scan_result,
        "web_app_scan_results": web_app_scan_results
    }


@router.post("/api/get-scan-progress")
def get_scan_progress(data: ScanProgressRequest):
    scan_id = data.id
    target = data.target

    try:
        progress_result, task_ids = get_progress(scan_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    all_done = True
    report_ids = {}
    for scan_type, result in progress_result.items():
        if result is None:
            continue
        # Compare status case-insensitively.
        if result.get("Status", "").lower() != "done" or not result.get("Report_ID"):
            all_done = False
            break
        report_ids[scan_type] = result.get("Report_ID")

    # If all expected scans are complete, call get_scan_results with the list of report IDs.
    if all_done and report_ids:
        response_data = get_scan_results(scan_id, target, report_ids)
    else:
        response_data = {}

    # Extract progress values from each scan inside the "temp" field
    progress_values = [scan["Progress"] for scan in progress_result.values()]

    # Calculate the average progress
    average_progress = sum(progress_values) / len(progress_values)
    if average_progress == 100:
        fetch_and_post_results(scan_id, response_data)

    return {
        "scan_id": scan_id,
        "progress": average_progress,
        "results": response_data
    }
