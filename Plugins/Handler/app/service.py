import os
import json
import re
import subprocess
import time
import shutil
import requests
from dotenv import load_dotenv
from .enrichment import enrichment_module, combine_results, map_risk_level
from fastapi.responses import JSONResponse

load_dotenv()

BASE_IP = os.getenv("BASE_IP")
REMOTE_IP = os.getenv("REMOTE_IP")

# OpenVAS is retained in the repository but disabled in the active workflow by default.
# Set OPENVAS_ENABLED=true only after the OpenVAS service and database are restored.
OPENVAS_ENABLED = os.getenv("OPENVAS_ENABLED", "false").strip().lower() in {
    "1", "true", "yes", "on"
}

# API Endpoints
# SubDomains
SUBDOMAIN_API = f"http://{BASE_IP}:8002/api/discover-subdomains"
# Network & Endpoints
SCAN_API = f"http://{BASE_IP}:8003/api/initiate-scan"
PROGRESS_API = f"http://{BASE_IP}:8003/api/get-progress"
LIST_SCANS_API = f"http://{BASE_IP}:8003/api/list-scans"
EXPORT_CSV_REPORT_API = f"http://{BASE_IP}:8003/api/export-csv-report"
# IP & DNS
DNS_HEALTH_API = f"http://{BASE_IP}:8004/api/dns-health"
IP_REPUTATION_API = f"http://{BASE_IP}:8004/api/ip-reputation"
# Web Security
WEB_APP_SCAN_API = f"http://{BASE_IP}:8005/api/scan-web-application"

api_url = f"http://{REMOTE_IP}:8000/api/v1/scans/postResults"

API_KEY = os.getenv("REMOTE_API_KEY")


def fetch_and_post_results(scan_id: str, results: dict):
    try:
        # Prepare the payload with scan_id and results
        payload = {
            "scan_id": scan_id,
            "results": results
        }
        # Add API key to headers
        headers = {
            "Content-Type": "application/json",
            "X-API-Key": API_KEY
        }

        # Make POST request to the API
        response = requests.post(
            api_url,
            json=payload,
            headers=headers
        )

        # Check if request was successful
        if response.status_code == 200:
            return 0  # Success
        else:
            print(
                f"Failed to post results. Status code: {response.status_code}")
            print(f"Response: {response.text}")
            return 1  # Error

    except Exception as e:
        print(f"Error posting results: {str(e)}")
        return 1  # Error


def get_scan_directory(scan_id: str) -> str:
    results_dir = os.path.join("results", scan_id)
    os.makedirs(results_dir, exist_ok=True)
    return results_dir


def save_json(result: any, directory: str, filename: str) -> None:
    if isinstance(result, JSONResponse):
        result = json.loads(result.body.decode("utf-8"))

    file_path = os.path.join(directory, filename)
    with open(file_path, "w") as f:
        json.dump(result, f, indent=4)


def prepare_scan_payload(ports: str, subdomains: list, target: str, task_name: str, target_name: str, scan_config: str) -> dict:
    if ports == "Deep":
        return {
            "targets": subdomains if len(subdomains) > 1 else [target],
            "ports": ports,
            "task_name": task_name,
            "target_name": target_name,
            "scan_config": scan_config
        }
    else:
        return {
            "targets": target,
            "ports": ports,
            "task_name": task_name,
            "target_name": target_name,
            "scan_config": scan_config
        }


def run_setup(scan_id: str, com: str):
    use_sudo = os.name != "nt" and shutil.which("sudo") is not None
    docker_prefix = ["sudo", "docker"] if use_sudo else ["docker"]

    if com.lower() == "start":
        # If port 8005 already has a running container, reuse it instead of starting a new one
        try:
            import socket as _socket
            s = _socket.create_connection(("127.0.0.1", 8005), timeout=3)
            s.close()
            print(f"Port 8005 already in use – reusing existing ZAP container, skipping docker run")
            return
        except Exception:
            pass
        cmd = docker_prefix + ["run", "-d", "-p", "8005:8005", "-m", "5g",
               "--name", scan_id, "pr0b3xp3rt/zap-scanner:latest"]
        print(f"Running command: {' '.join(cmd)}")
        result = subprocess.run(
            cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        if result.returncode != 0:
            print(f"Error running {' '.join(cmd)}:\n{result.stderr}")
        else:
            print(result.stdout)
        print("Sleeping for 40 seconds...")
        time.sleep(40)

    elif com.lower() == "stop":
        # Don't stop the shared application container managed externally
        running = [l.strip() for l in (subprocess.run(docker_prefix + ["ps", "--filter", "name=probxpert-application", "--format", "{{.Names}}"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True).stdout or "").splitlines() if l.strip()]
        if "probxpert-application" in running:
            print(f"Skipping docker stop/rm: probxpert-application is a shared container")
            return
        cmd_stop = docker_prefix + ["stop", scan_id]
        print(f"Running command: {' '.join(cmd_stop)}")
        result_stop = subprocess.run(
            cmd_stop, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        if result_stop.returncode != 0:
            print(f"Error running {' '.join(cmd_stop)}:\n{result_stop.stderr}")
        else:
            print(result_stop.stdout)

        cmd_rm = docker_prefix + ["rm", scan_id]
        print(f"Running command: {' '.join(cmd_rm)}")
        result_rm = subprocess.run(
            cmd_rm, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        if result_rm.returncode != 0:
            print(f"Error running {' '.join(cmd_rm)}:\n{result_rm.stderr}")
        else:
            print(result_rm.stdout)
    else:
        print("Invalid command. Please specify 'start' or 'stop'.")


def get_scan_results(scan_id: str, target: str, report_ids: dict[str, str]) -> dict:
    results = {
        "dns_health_check": None,
        "ip_reputation_check": None,
        "network_risk": None,
        "endpoint": None,
        "subdomains": None,
        "application": None
    }
    scan_dir = get_scan_directory(scan_id)

    # Read the scan_payload from file and build the domains payload from its "targets"
    scan_payload_file = os.path.join(scan_dir, "scan_payload.json")
    if os.path.exists(scan_payload_file):
        with open(scan_payload_file, "r") as f:
            scan_payload = json.load(f)
        targets = scan_payload.get("targets")
        # Ensure targets is a list
        if not isinstance(targets, list):
            targets = [targets]
        domains_payload = {"domains": targets}
    else:
        # Fallback in case scan_payload.json does not exist
        domains_payload = {"domains": [target]} if isinstance(target, str) else {
            "domains": target}

    # DNS health check
    dns_health_response = requests.post(DNS_HEALTH_API, json=domains_payload)
    if dns_health_response.status_code == 200:
        results["dns_health_check"] = dns_health_response.json()

    # IP reputation check
    ip_reputation_response = requests.post(
        IP_REPUTATION_API, json=domains_payload)
    if ip_reputation_response.status_code == 200:
        results["ip_reputation_check"] = ip_reputation_response.json()

     # Endpoint security results enrichment: iterate over each report id
    expected_types = ["FnFScan", "BaseScan",
                      "DiscoveryScan", "HostScan", "SystemScan"]
    endpoint_results = {}

    if OPENVAS_ENABLED:
        for scan_type in expected_types:
            # Get the report id for this scan type from report_ids dictionary
            report_id = report_ids.get(scan_type)
            if report_id:
                export_csv_response = requests.post(
                    EXPORT_CSV_REPORT_API, json={"report_id": report_id}
                )
                if export_csv_response.status_code == 200:
                    scan_file = export_csv_response.json()
                    endpoint_results[scan_type] = scan_file
                else:
                    endpoint_results[scan_type] = None
            else:
                endpoint_results[scan_type] = None
    else:
        endpoint_results = {scan_type: None for scan_type in expected_types}

    results["endpoint"] = endpoint_results

    # Save the API results in separate JSON files with the given naming convention.
    save_json(results["dns_health_check"], scan_dir, f"{target}_dns.json")
    save_json(results["ip_reputation_check"], scan_dir, f"{target}_ip.json")
    # Save each endpoint result to separate JSON files.
    save_json(endpoint_results["BaseScan"], scan_dir,
              f"{target}_endpoint_BaseScan.json")
    save_json(endpoint_results["FnFScan"], scan_dir,
              f"{target}_endpoint_FnFScan.json")
    save_json(endpoint_results["DiscoveryScan"],
              scan_dir, f"{target}_endpoint_DiscoveryScan.json")
    save_json(endpoint_results["HostScan"], scan_dir,
              f"{target}_endpoint_HostScan.json")
    save_json(endpoint_results["SystemScan"],
              scan_dir, f"{target}_endpoint_SystemScan.json")

    # Read subdomains and application results from their respective files.
    subdomains_file = os.path.join(scan_dir, f"{target}_subdomains.json")
    application_file = os.path.join(scan_dir, f"{target}_application.json")

    if os.path.exists(subdomains_file):
        with open(subdomains_file, "r") as f:
            results["subdomains"] = json.load(f)
    else:
        results["subdomains"] = None

    if os.path.exists(application_file):
        with open(application_file, "r") as f:
            results["application"] = json.load(f)
    else:
        results["application"] = None

    # ===============> enrichment part <===============================
    # Default to workspace data directory for Windows compatibility; can be overridden by NVD_FILE env var
    default_nvd_path = os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "CVE-all.json")
    nvd_file = os.getenv("NVD_FILE", default_nvd_path)
    combined_result = {
        "status": "unavailable",
        "reason": "Network enrichment was not executed."
    }
    if not OPENVAS_ENABLED:
        combined_result = {
            "status": "unavailable",
            "reason": "OpenVAS network scanning is disabled (OPENVAS_ENABLED=false)."
        }
    elif os.path.exists(nvd_file):
        try:
            enrich_results = []
            for scan_type in expected_types:
                enrich_result = enrichment_module(
                    endpoint_results[scan_type], nvd_file)
                result_dict = json.loads(enrich_result.body.decode("utf-8"))
                enrich_results.append(result_dict)
            combined_result = combine_results(enrich_results)
            if isinstance(combined_result, dict):
                combined_result["status"] = "available"
                combined_result.pop("reason", None)
        except Exception as e:
            print(f"[WARN] Enrichment failed: {e} – skipping network_risk enrichment")
            combined_result = {
                "status": "unavailable",
                "reason": f"Network enrichment failed: {str(e)}"
            }
    else:
        print(f"[WARN] NVD file not found at {nvd_file} – skipping network_risk enrichment")
        combined_result = {
            "status": "unavailable",
            "reason": f"NVD file not found at {nvd_file}"
        }

    results["network_risk"] = combined_result
    save_json(results["network_risk"],
              scan_dir, f"{target}_endpoint_CombinedRisk.json")
    save_json(results, scan_dir, f"{target}.json")

    return results


def initiate_scan(scan_id: str, task_name: str, target: str, target_name: str, ports: str):
    scan_dir = get_scan_directory(scan_id)
    # Read subdomains and application results from their respective files.
    subdomains_file = os.path.join(scan_dir, f"{target}_subdomains.json")

    if os.path.exists(subdomains_file):
        with open(subdomains_file, "r") as f:
            subdomains = json.load(f)
    else:
        # Discover subdomains
        subdomain_response = requests.post(SUBDOMAIN_API, json={"url": target})
        if subdomain_response.status_code != 200:
            raise Exception(
                f"Failed to discover subdomains: {subdomain_response.json()}")
        subdomains = subdomain_response.json().get("subdomains", [target])
        # Save the subdomains and application results using the specified filenames.
        save_json(subdomains, scan_dir, f"{target}_subdomains.json")

    # Prepare scan payload using the shared logic.
    Base_scan_payload = prepare_scan_payload(
        ports, subdomains, target, task_name + ".1", target_name, "FnF")
    FnF_scan_payload = prepare_scan_payload(
        ports, subdomains, target, task_name + ".2", target_name, "FnF")
    Discovery_scan_payload = prepare_scan_payload(
        ports, subdomains, target, task_name + ".3", target_name, "Discovery")
    Host_scan_payload = prepare_scan_payload(
        ports, subdomains, target, task_name + ".4", target_name, "Host")
    System_scan_payload = prepare_scan_payload(
        ports, subdomains, target, task_name + ".5", target_name, "System")

    save_json(Base_scan_payload, scan_dir, "scan_payload.json")

    scan_result = {
        "BaseScan": None,
        "FnFScan": None,
        "DiscoveryScan": None,
        "HostScan": None,
        "SystemScan": None
    }

    # Initiate OpenVAS network scans only when explicitly enabled.
    if OPENVAS_ENABLED:
        openvas_available = True
        try:
            scan_response = requests.post(SCAN_API, json=Base_scan_payload, timeout=30)
            if scan_response.status_code != 200:
                print(f"[WARN] Base scan failed: {scan_response.json()} – continuing without OpenVAS")
                openvas_available = False
            else:
                scan_result["BaseScan"] = scan_response.json()
        except Exception as e:
            print(f"[WARN] OpenVAS unreachable for Base scan: {e} – continuing without OpenVAS")
            openvas_available = False

        if openvas_available:
            for name, payload, key in [
                ("FnF",       FnF_scan_payload,       "FnFScan"),
                ("Discovery", Discovery_scan_payload, "DiscoveryScan"),
                ("Host",      Host_scan_payload,      "HostScan"),
                ("System",    System_scan_payload,    "SystemScan"),
            ]:
                try:
                    r = requests.post(SCAN_API, json=payload, timeout=30)
                    if r.status_code == 200:
                        scan_result[key] = r.json()
                    else:
                        print(f"[WARN] {name} scan failed: {r.json()}")
                except Exception as e:
                    print(f"[WARN] {name} scan error: {e}")
    else:
        print("[INFO] OpenVAS is disabled (OPENVAS_ENABLED=false); skipping network vulnerability scans.")

    web_app_scan_results = None
    try:
        run_setup(scan_id, "stop")
        run_setup(scan_id, "start")
        web_app_scan_response = requests.post(
            WEB_APP_SCAN_API, json={"domain": target}, timeout=300)
        if web_app_scan_response.status_code == 200:
            web_app_scan_results = web_app_scan_response.json()
            save_json(web_app_scan_results, scan_dir, f"{target}_application.json")
        else:
            print(f"[WARN] Web app scan failed: {web_app_scan_response.json()} – skipping")
        run_setup(scan_id, "stop")
    except Exception as e:
        print(f"[WARN] Web app scan error: {e} – skipping")

    return scan_result, web_app_scan_results


def get_progress(base_task_name: str):
    expected_scans = {
        1: "BaseScan",
        2: "FnFScan",
        3: "DiscoveryScan",
        4: "HostScan",
        5: "SystemScan"
    }

    # Initialize progress_result with None for each scan type
    progress_result = {label: None for label in expected_scans.values()}

    if not OPENVAS_ENABLED:
        return progress_result, {}

    # Fetch all scans from the API
    scans_response = requests.get(LIST_SCANS_API)
    if scans_response.status_code != 200:
        raise Exception(f"Failed to fetch scans: {scans_response.json()}")

    scans = scans_response.json().get("scans", [])

    pattern = re.compile(re.escape(base_task_name) + r"\.(\d+)$")

    task_ids = {}
    for scan in scans:
        name = scan.get("name", "")
        match = pattern.match(name)
        if match:
            try:
                suffix = int(match.group(1))
                if suffix in expected_scans:
                    task_ids[suffix] = scan.get("id")
            except ValueError:
                continue

    for suffix, label in expected_scans.items():
        task_id = task_ids.get(suffix)
        if task_id:
            progress_response = requests.post(
                PROGRESS_API, json={"Task_id": task_id})
            if progress_response.status_code != 200:
                raise Exception(
                    f"Failed to get scan progress for {label}: {progress_response.json()}")
            data = progress_response.json()
            if data.get("Status", "").lower() == "done" and data.get("Progress") == -1:
                data["Progress"] = 100
            progress_result[label] = data

    return progress_result, task_ids
