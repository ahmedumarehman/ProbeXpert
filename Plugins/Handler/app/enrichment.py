import json
from datetime import datetime
from fastapi.responses import JSONResponse


def load_json(file_path):
    """
    Loads a JSON file and returns its data as a Python object.
    """
    with open(file_path, 'r') as file:
        return json.load(file)


def extract_cve_data(cve_list, nvd_data):
    """
    Extract CVE data from the NVD JSON (CVE-all.json) file.
    Now includes extra fields and returns the vulnerability data.
    """
    cve_info = {}
    for cve in cve_list:
        for entry in nvd_data.get('cve_items', []):
            if entry.get('id') == cve:
                metrics = entry.get('metrics', {})

                # Check CVSSv3.1 first
                cvss = None
                cvss_metric_v3 = metrics.get('cvssMetricV31', [])
                if cvss_metric_v3 and 'cvssData' in cvss_metric_v3[0]:
                    cvss = cvss_metric_v3[0]['cvssData'].get('baseScore', None)

                # Fallback to CVSSv2 if needed
                if cvss is None:
                    cvss_metric_v2 = metrics.get('cvssMetricV2', [])
                    if cvss_metric_v2 and 'cvssData' in cvss_metric_v2[0]:
                        cvss = cvss_metric_v2[0]['cvssData'].get(
                            'baseScore', None)

                references = len(entry.get('references', []))
                # Extract year from the CVE ID
                cve_year_part = cve.split('-')[1]
                try:
                    year = int(cve_year_part)
                except ValueError:
                    year = datetime.now().year

                # Additional vulnerability fields
                published = entry.get("published")
                last_modified = entry.get("lastModified")
                vuln_status = entry.get("vulnStatus")
                descriptions = entry.get("descriptions", [])
                description = None
                if descriptions:
                    for desc in descriptions:
                        if desc.get("lang") == "en":
                            description = desc.get("value")
                            break

                cve_info[cve] = {
                    "cvss": cvss,
                    "references": references,
                    "year": year,
                    "published": published,
                    "lastModified": last_modified,
                    "vulnStatus": vuln_status,
                    "description": description
                }
                break
    return cve_info


def calculate_avt(cve_data):
    """
    Calculate the Average Vulnerability Time (AVT) based on CVE years.
    """
    if not cve_data:
        return 0.0
    current_year = datetime.now().year
    total_days = 0
    for cve_key in cve_data.keys():
        cve_year = int(cve_data[cve_key]['year'])
        days = (current_year - cve_year) * 365
        total_days += days
    count = len(cve_data)
    avt = total_days / count
    if avt >= 280:
        return 1.0
    elif 140 < avt < 280:
        return 0.5
    else:
        return 0.1


def calculate_tv(scan_data):
    """
    Calculate the total number of vulnerabilities (TV).
    A vulnerability is considered if CVSS != "0.0".
    """
    cve_list = set()
    for entry in scan_data:
        if entry["CVSS"] != "0.0" and entry["CVEs"] and entry["CVEs"] != "":
            cve_list.update(entry["CVEs"].split(','))
    return len(cve_list)


def extract_vulnerability_data(scan_data, nvd_file):
    """
    Extract vulnerability data (CVSS, references, year, etc.) from the NVD file.
    """
    cve_list = set()
    for entry in scan_data:
        if entry.get("CVSS") and entry["CVSS"] != "0.0" and entry.get("CVEs"):
            cves = [c.strip() for c in entry["CVEs"].split(",") if c.strip()]
            cve_list.update(cves)
    nvd_data = load_json(nvd_file)
    cve_data = extract_cve_data(cve_list, nvd_data)
    return cve_data


def calculate_ip_variables(scan_data, total_vulnerabilities, total_ports):
    """
    Calculate POE and POP per IP and also capture Hostname if available.
    Returns a dictionary with IP as key and a dict containing IP, Hostname, POE and POP.
    """
    ip_variables = {}
    ip_cve_map = {}
    ip_ports_map = {}
    ip_hostname_map = {}

    for entry in scan_data:
        ip = entry.get("IP").strip()
        if not ip:
            continue
        # Capture hostname if present
        hostname = entry.get("Hostname")
        if hostname:
            ip_hostname_map[ip] = hostname

        if entry.get("CVSS") and entry["CVSS"] != "0.0" and entry.get("CVEs"):
            cves = [c.strip() for c in entry["CVEs"].split(",") if c.strip()]
            if ip not in ip_cve_map:
                ip_cve_map[ip] = set()
            ip_cve_map[ip].update(cves)

        port_str = entry.get("Port", "").strip()
        if port_str.isdigit():
            port = int(port_str)
            if ip not in ip_ports_map:
                ip_ports_map[ip] = set()
            ip_ports_map[ip].add(port)

    for ip in set(ip_cve_map.keys()).union(ip_ports_map.keys()):
        cve_count = len(ip_cve_map[ip]) if ip in ip_cve_map else 0
        port_count = len(ip_ports_map[ip]) if ip in ip_ports_map else 0
        poe = (cve_count / total_vulnerabilities) if total_vulnerabilities else 0
        pop = (port_count / total_ports) if total_ports else 0
        hostname = ip_hostname_map.get(ip, "")
        ip_variables[ip] = {
            "IP": ip,
            "Hostname": hostname,
            "POE": poe,
            "POP": pop
        }
    return ip_variables


def map_tr_references(references_count):
    """
    Map TR from the number of references.
    """
    if references_count >= 10:
        return 1.0
    else:
        return references_count / 10.0


def map_ep_from_cvss(cvss):
    """
    Map EP from the CVSS score.
    """
    if cvss is None:
        return 0.1
    elif cvss >= 7.0:
        return 1.0
    elif 4.0 <= cvss <= 6.9:
        return 0.5
    else:
        return 0.1


def map_risk_level(risk):
    """
    Map a numeric risk factor to a risk level.
    """
    if risk == 0:
        return "None"
    elif risk < 0.3:
        return "Low"
    elif risk < 0.7:
        return "Medium"
    else:
        return "High"


def calculate_risk_factors(scan_data, cve_data, ip_variables, avt, total_vulnerabilities, total_ports):
    """
    Calculate the risk factor for each CVE from scan_data.
    Also adds the IP and vulnerability name inside each risk factor object.
    """
    risk_factors = []
    cve_tr_ep_map = {}
    for cve, data in cve_data.items():
        tr = map_tr_references(data["references"])
        ep = map_ep_from_cvss(data["cvss"])
        cvss = data["cvss"] if data["cvss"] is not None else 0.0
        cve_tr_ep_map[cve] = {
            "TR": tr,
            "EP": ep,
            "CVSS": cvss
        }

    for entry in scan_data:
        if entry.get("CVSS") == "0.0":
            continue
        ip = entry.get("IP")
        port_str = entry.get("Port", "").strip()
        if not ip:
            continue
        port = int(port_str) if port_str != "" else None
        if not entry.get("CVEs"):
            continue

        cve_list = [c.strip() for c in entry["CVEs"].split(",") if c.strip()]
        for cve in cve_list:
            if cve not in cve_tr_ep_map:
                continue
            tr = cve_tr_ep_map[cve]["TR"]
            ep = cve_tr_ep_map[cve]["EP"]
            cvss = cve_tr_ep_map[cve]["CVSS"]
            impact = cvss / 10.0 if cvss is not None else 0.0
            factor_part_1 = (tr + ep) / 2.0
            factor_part_2 = (ip_variables.get(ip, {}).get("POE", 0) +
                             ip_variables.get(ip, {}).get("POP", 0)) / 2.0
            risk_factor = (factor_part_1 * factor_part_2 * avt) * impact
            risk_level = map_risk_level(risk_factor)
            risk_factors.append({
                "IP": ip,
                "Port": port,
                "CVE": cve,
                "Risk Factor": risk_factor,
                "Risk Level": risk_level
            })
    return risk_factors


def aggregate_ip_risk_table(risk_factors, ip_variables):
    """
    Aggregate risk factors by IP.
    Returns a table (list of dictionaries) including IP, Hostname, Vulnerability Count, Average Risk Factor (%) and Risk Level.
    """
    ip_data = {}
    for item in risk_factors:
        ip = item["IP"]
        risk_value = item["Risk Factor"]
        if ip not in ip_data:
            ip_data[ip] = {
                "vulnerability_count": 1,
                "total_risk": risk_value,
                "entries": 1,
                "Hostname": ip_variables.get(ip, {}).get("Hostname", "")
            }
        else:
            ip_data[ip]["vulnerability_count"] += 1
            ip_data[ip]["total_risk"] += risk_value
            ip_data[ip]["entries"] += 1

    ip_risk_table = []
    for ip, data in ip_data.items():
        total_vuln = data["vulnerability_count"]
        avg_risk_fraction = (data["total_risk"] /
                             total_vuln) if total_vuln else 0.0
        risk_level = map_risk_level(avg_risk_fraction)
        ip_risk_table.append({
            "IP": ip,
            "Hostname": data.get("Hostname", ""),
            "Vulnerability Count": total_vuln,
            "Average Risk Factor (%)": avg_risk_fraction * 100,
            "Risk Level": risk_level
        })
    return ip_risk_table


def enrichment_module(scan_file, nvd_file):
    """
    Main enrichment module that computes various vulnerability metrics,
    including IP and vulnerability details with hostname and names inside the objects.
    """
    if isinstance(scan_file, str):
        scan_data = load_json(scan_file)
    else:
        scan_data = scan_file

    total_vulnerabilities = calculate_tv(scan_data)
    all_ports = set()
    for entry in scan_data:
        port_str = entry.get("Port", "").strip()
        if port_str.isdigit():
            all_ports.add(int(port_str))
    total_ports = len(all_ports)
    cve_data = extract_vulnerability_data(scan_data, nvd_file)
    avt = calculate_avt(cve_data)
    ip_variables = calculate_ip_variables(
        scan_data, total_vulnerabilities, total_ports)

    # Create vulnerability variables including the CVE (vulnerability name) inside the object
    vulnerability_variables = {}
    for cve, data in cve_data.items():
        tr = map_tr_references(data["references"])
        ep = map_ep_from_cvss(data["cvss"])
        vulnerability_variables[cve] = {
            "CVE": cve,
            "TR": tr,
            "EP": ep,
            "CVSS": data["cvss"],
            "Published": data.get("published"),
            "Last Modified": data.get("lastModified"),
            "Vuln Status": data.get("vulnStatus"),
            "Description": data.get("description")
        }

    # Convert vulnerability variables to a list instead of keeping them as a dictionary keyed by CVE
    vulnerability_variables_list = list(vulnerability_variables.values())

    risk_factors = calculate_risk_factors(
        scan_data, cve_data, ip_variables, avt, total_vulnerabilities, total_ports)
    if risk_factors:
        total_risk = sum(rf['Risk Factor'] for rf in risk_factors)
        average_risk_factor = (total_risk / len(risk_factors)) * 100
    else:
        average_risk_factor = 0.0

    ip_risk_table = aggregate_ip_risk_table(risk_factors, ip_variables)

    enrichment_data = {
        "Overall Average Risk Factor (%)": average_risk_factor,
        "Total Vulnerabilities": total_vulnerabilities,
        "Average Vulnerability Time (AVT)": avt,
        "IP Variables": list(ip_variables.values()),
        "Vulnerability Variables": vulnerability_variables_list,
        "Risk Factors": risk_factors,
        "IP Risk Table": ip_risk_table
    }
    return JSONResponse(content=enrichment_data, status_code=200)


# -------------------------------------------------------------------
# --- Helper Functions from the Enrichment Code ---

def map_risk_level(risk):
    """
    Map a numeric risk factor to a risk level.
    Thresholds (on a 0-1 scale):
      0       -> "None"
      < 0.3   -> "Low"
      < 0.7   -> "Medium"
      >= 0.7  -> "High"
    """
    if risk == 0:
        return "None"
    elif risk < 0.3:
        return "Low"
    elif risk < 0.7:
        return "Medium"
    else:
        return "High"


# --- Combining Results Function ---

def combine_results(results):
    """
    Combine multiple enrichment results by:
      - Averaging overall risk factor and AVT (from nonzero values)
      - Merging vulnerability variables (without duplication, using the "CVE" field from each object)
      - Merging IP Variables (by IP, including Hostname)
      - Deduplicating and averaging Risk Factors (by the tuple (IP, Port, CVE))
    """
    risk_factor_values = []
    avt_values = []
    total_vuln_set = set()
    # key: IP, value: merged IP object (includes IP, Hostname, POE, POP)
    combined_ip_vars = {}
    combined_vuln_vars = {}  # key: CVE, value: vulnerability details object
    combined_ip_risk_data = {}  # for IP Risk Table aggregation, keyed by IP
    combined_risk_factors = {}  # key: (IP, Port, CVE)

    for res in results:
        overall_rf = res.get("Overall Average Risk Factor (%)", 0.0)
        if overall_rf > 0:
            risk_factor_values.append(overall_rf)
        avt = res.get("Average Vulnerability Time (AVT)", 0.0)
        if avt > 0:
            avt_values.append(avt)

        # Merge Vulnerability Variables (which is now a list)
        vuln_vars_list = res.get("Vulnerability Variables", [])
        for vuln in vuln_vars_list:
            cve = vuln.get("CVE")
            if cve:
                if cve not in combined_vuln_vars:
                    combined_vuln_vars[cve] = vuln
                total_vuln_set.add(cve)

        # Merge IP Variables (each is a dict with IP, Hostname, POE, POP)
        ip_vars_list = res.get("IP Variables", [])
        for ip_obj in ip_vars_list:
            ip = ip_obj.get("IP")
            if not ip:
                continue
            if ip not in combined_ip_vars:
                combined_ip_vars[ip] = ip_obj.copy()
            else:
                existing = combined_ip_vars[ip]
                existing["POE"] = (existing.get("POE", 0) +
                                   ip_obj.get("POE", 0)) / 2
                existing["POP"] = (existing.get("POP", 0) +
                                   ip_obj.get("POP", 0)) / 2
                if not existing.get("Hostname") and ip_obj.get("Hostname"):
                    existing["Hostname"] = ip_obj.get("Hostname")

        # Merge IP Risk Table entries
        ip_risk_table = res.get("IP Risk Table", [])
        for entry in ip_risk_table:
            ip = entry["IP"]
            risk_fraction = entry["Average Risk Factor (%)"] / 100.0
            if ip not in combined_ip_risk_data:
                combined_ip_risk_data[ip] = {
                    "vulnerability_count": entry["Vulnerability Count"],
                    "total_risk": risk_fraction * entry["Vulnerability Count"],
                    "Hostname": entry.get("Hostname", ""),
                    "entries": 1
                }
            else:
                combined_ip_risk_data[ip]["vulnerability_count"] += entry["Vulnerability Count"]
                combined_ip_risk_data[ip]["total_risk"] += risk_fraction * \
                    entry["Vulnerability Count"]
                combined_ip_risk_data[ip]["entries"] += 1

        # Merge individual Risk Factors (by (IP, Port, CVE))
        risk_factors_list = res.get("Risk Factors", [])
        for rf in risk_factors_list:
            key = (rf["IP"], rf["Port"], rf["CVE"])
            if key not in combined_risk_factors:
                combined_risk_factors[key] = {
                    "Risk Factor": rf["Risk Factor"],
                    "Count": 1,
                    "IP": rf["IP"],
                    "Port": rf["Port"],
                    "CVE": rf["CVE"],
                    "Risk Level": rf["Risk Level"]
                }
            else:
                combined_risk_factors[key]["Risk Factor"] += rf["Risk Factor"]
                combined_risk_factors[key]["Count"] += 1

    combined_overall_rf = sum(risk_factor_values) / \
        len(risk_factor_values) if risk_factor_values else 0.0
    combined_avt = sum(avt_values) / len(avt_values) if avt_values else 0.0

    combined_ip_risk_table = []
    for ip, data in combined_ip_risk_data.items():
        total_vuln = data["vulnerability_count"]
        avg_risk_fraction = (data["total_risk"] /
                             total_vuln) if total_vuln else 0.0
        risk_level = map_risk_level(avg_risk_fraction)
        combined_ip_risk_table.append({
            "IP": ip,
            "Hostname": data.get("Hostname", ""),
            "Vulnerability Count": total_vuln,
            "Average Risk Factor (%)": avg_risk_fraction * 100,
            "Risk Level": risk_level
        })

    combined_risk_factors_list = []
    for key, data in combined_risk_factors.items():
        avg_rf = data["Risk Factor"] / data["Count"]
        risk_level = map_risk_level(avg_rf)
        combined_risk_factors_list.append({
            "IP": data["IP"],
            "Port": data["Port"],
            "CVE": data["CVE"],
            "Risk Factor": avg_rf,
            "Risk Level": risk_level
        })

    combined_result = {
        "Overall Average Risk Factor (%)": combined_overall_rf,
        "Total Vulnerabilities": len(total_vuln_set),
        "Average Vulnerability Time (AVT)": combined_avt,
        "IP Variables": list(combined_ip_vars.values()),
        "Vulnerability Variables": list(combined_vuln_vars.values()),
        "Risk Factors": combined_risk_factors_list,
        "IP Risk Table": combined_ip_risk_table
    }
    return combined_result
