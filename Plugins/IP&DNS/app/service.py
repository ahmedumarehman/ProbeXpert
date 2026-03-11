import socket
import dns.resolver
import httpx
import os
import re
from dotenv import load_dotenv
import json
from datetime import datetime
from collections import defaultdict

# Load environment variables
load_dotenv()

VIRUSTOTAL_API_KEY = os.getenv("VIRUSTOTAL_API_KEY")
ABUSEIPDB_API_KEY = os.getenv("ABUSEIPDB_API_KEY")


def fetch_dns_records(domain):
    """Fetch DNS records for a given domain."""
    records = {}
    try:
        records['A'] = [ip.to_text()
                        for ip in dns.resolver.resolve(domain, 'A')]
    except:
        records['A'] = []

    try:
        records['AAAA'] = [ip.to_text()
                           for ip in dns.resolver.resolve(domain, 'AAAA')]
    except:
        records['AAAA'] = []

    try:
        records['MX'] = [
            f"{mx.exchange} {mx.preference}" for mx in dns.resolver.resolve(domain, 'MX')]
    except:
        records['MX'] = []

    try:
        records['NS'] = [ns.to_text()
                         for ns in dns.resolver.resolve(domain, 'NS')]
    except:
        records['NS'] = []

    try:
        records['TXT'] = [txt.to_text()
                          for txt in dns.resolver.resolve(domain, 'TXT')]
    except:
        records['TXT'] = []

    try:
        records['CNAME'] = [cname.to_text()
                            for cname in dns.resolver.resolve(domain, 'CNAME')]
    except:
        records['CNAME'] = []

    try:
        records['SOA'] = [soa.to_text()
                          for soa in dns.resolver.resolve(domain, 'SOA')]
    except:
        records['SOA'] = []

    try:
        records['DS'] = [ds.to_text()
                         for ds in dns.resolver.resolve(domain, 'DS')]
    except:
        records['DS'] = []

    try:
        records['DNSKEY'] = [dnskey.to_text()
                             for dnskey in dns.resolver.resolve(domain, 'DNSKEY')]
    except:
        records['DNSKEY'] = []
    return records


def analyze_spf(txt_records):
    """Analyze SPF record."""
    spf_details = {
        "wild_card": False,
        "soft_fail": False,
        "malformed": [],
        "spf_record": None,
    }
    for record in txt_records:
        if record.startswith('"v=spf1'):
            spf_details['spf_record'] = record
            if '~all' in record:
                spf_details['soft_fail'] = True
            if '*' in record:
                spf_details['wild_card'] = True
            if not re.match(r'^"v=spf1 [a-zA-Z0-9\-\.\~\/\=\: ]+"$', record):
                spf_details['malformed'].append(record)
    return spf_details


def analyze_dmarc(txt_records):
    """Analyze DMARC record."""
    for record in txt_records:
        if record.startswith('"v=DMARC1'):
            return record
    return None


def calculate_dns_health(dns_data):
    """Calculate DNS health score."""
    total_points = 35
    score = 0

    # High Importance (5 points each)
    if not dns_data['A']:
        score += 5  # Missing A record
    if not dns_data['MX']:
        score += 5  # Missing MX record
    if len(dns_data['NS']) < 2:
        score += 5  # Fewer than 2 NS records

    spf_details = analyze_spf(dns_data['TXT'])
    if not spf_details['spf_record']:
        score += 5  # Missing SPF
    elif spf_details['soft_fail'] or spf_details['wild_card']:
        score += 3  # Partial deduction for weak SPF

    if not analyze_dmarc(dns_data['TXT']):
        score += 5  # Missing DMARC record

    if not dns_data['DS'] or not dns_data['DNSKEY']:
        score += 5  # Missing DNSSEC
        
    if not dns_data['AAAA']:
        score += 1  # Missing AAAA (IPv6)
    if len(dns_data['CNAME']) > 1:
        score += 1  # Misconfigured CNAME

    scaled_score = (score / total_points) * 10
    return round(scaled_score, 1)


def categorize_health_score(score):
    if score >= 9:
        return "Critical"
    elif 7 <= score < 9:
        return "High Severity"
    elif 4 <= score < 7:
        return "Medium severity"
    elif 2 <= score < 4:
        return "Good"
    else:
        return "Excelent"


async def get_virustotal_reputation(ip):
    """Check IP reputation using VirusTotal API."""
    try:
        url = f"https://www.virustotal.com/api/v3/ip_addresses/{ip}"
        headers = {"x-apikey": VIRUSTOTAL_API_KEY}
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers)
            data = response.json()
        if "data" in data:
            return {
                "MaliciousVotes": data["data"]["attributes"]["last_analysis_stats"]["malicious"],
                "SuspiciousVotes": data["data"]["attributes"]["last_analysis_stats"]["suspicious"],
            }
        return {}
    except Exception as e:
        print(f"[ERROR] VirusTotal API Error: {e}")
        return {}


async def get_abuseipdb_reputation(ip):
    """Check IP reputation using AbuseIPDB API."""
    try:
        url = "https://api.abuseipdb.com/api/v2/check"
        headers = {
            "Key": ABUSEIPDB_API_KEY,
            "Accept": "application/json"
        }
        params = {"ipAddress": ip, "maxAgeInDays": 365, "verbose": ""}
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers, params=params)
            data = response.json()
        if "data" in data:
            report_details = {
                "IPAddress": data["data"].get("ipAddress", "Unknown"),
                "IsPublic": data["data"].get("isPublic", "Unknown"),
                "IPVersion": data["data"].get("ipVersion", "Unknown"),
                "IsWhitelisted": data["data"].get("isWhitelisted", "Unknown"),
                "AbuseConfidenceScore": data["data"].get("abuseConfidenceScore", 0),
                "CountryCode": data["data"].get("countryCode", "Unknown"),
                "CountryName": data["data"].get("countryName", "Unknown"),
                "UsageType": data["data"].get("usageType", "Unknown"),
                "ISP": data["data"].get("isp", "Unknown"),
                "Domain": data["data"].get("domain", "Unknown"),
                "Hostnames": data["data"].get("hostnames", []),
                "IsTOR": data["data"].get("isTor", False),
                "TotalReports": data["data"].get("totalReports", 0),
                "NumberofDistinct Users": data["data"].get("numDistinctUsers", 0),
                "LastReportedAt": data["data"].get("lastReportedAt", "Unknown"),
            }
            if "reports" in data["data"]:
                report_details["DetailedReports"] = [
                    {
                        "ReportedAt": report.get("reportedAt", "Unknown"),
                        "Comment": report.get("comment", "No Comment"),
                        "Categories": report.get("categories", []),
                        "ReporterID": report.get("reporterId", "Unknown"),
                        "ReporterCountryCode": report.get("reporterCountryCode", "Unknown"),
                        "ReporterCountryName": report.get("reporterCountryName", "Unknown"),
                    }
                    for report in data["data"].get("reports", [])
                ]
            return report_details
        else:
            return {}
    except Exception as e:
        print(f"[ERROR] AbuseIPdb API Error: {e}")
        return {}


def get_ip_from_domain(domain):
    """Resolve IP address from domain."""
    try:
        return socket.gethostbyname(domain)
    except socket.gaierror:
        return None


def generate_bar_chart(abuseipdb_data):
    # Extract detailed reports
    reports = abuseipdb_data.get("DetailedReports", [])
    if not reports:
        print("[INFO] No detailed reports found for bar chart generation.")
        return []

    # Aggregate report counts by country
    country_counts = {}
    for report in reports:
        country_name = report.get("ReporterCountryName", "Unknown")
        country_counts[country_name] = country_counts.get(country_name, 0) + 1

    # Sort countries by report count in descending order
    sorted_country_counts = sorted(
        country_counts.items(), key=lambda x: x[1], reverse=True)

    # Keep the top 7 countries and group the rest under "Others"
    top_countries = sorted_country_counts[:7]
    others_count = sum(count for _, count in sorted_country_counts[7:])
    bar_chart_data = [{"key": country, "value": count}
                      for country, count in top_countries]
    if others_count > 0:
        bar_chart_data.append({"key": "Others", "value": others_count})

    return bar_chart_data

def prepare_stat_data_from_reputation_with_labels(abuseipdb_data):
    output_file = 'chart_data.json'
    # Mapping of IDs to category names for better visualization
    category_labels = {
        1: "dns_compromise",
        2: "dns_poisoning",
        3: "fraud_orders",
        4: "ddos_attack",
        5: "ftp_bruteforce",
        6: "ping_of_death",
        7: "phishing",
        8: "fraud_voip",
        9: "open_proxy",
        10: "web_spam",
        11: "email_spam",
        12: "blog_spam",
        13: "vpn_ip",
        14: "port_scan",
        15: "hacking",
        16: "sql_injection",
        17: "spoofing",
        18: "brute_force",
        19: "bad_web_bot",
        20: "exploited_host",
        21: "web_app_attack",
        22: "ssh",
        23: "iot_targeted"
    }

    # Prepare a dictionary to store monthly sums for each category
    monthly_data = defaultdict(lambda: defaultdict(int))

    # Parse detailed reports
    detailed_reports = abuseipdb_data.get('DetailedReports', [])
    if not detailed_reports:
        print("[INFO] No detailed reports found for chart data preparation.")
        return

    for report in detailed_reports:
        reported_date = datetime.fromisoformat(report['ReportedAt'])
        month = reported_date.month
        for category_id in report.get('Categories', []):
            category_name = category_labels.get(
                category_id, f"unknown_category_{category_id}")
            monthly_data[month][category_name] += 1

    chart_data = []
    for month, categories in sorted(monthly_data.items()):
        chart_data.append(dict(categories))

    # Save the chart data to a JSON file
    with open(output_file, 'w') as json_file:
        json.dump(chart_data, json_file, indent=4)

    return chart_data


def generate_line_chart(abuseipdb_data):
    """Generate a line chart of the cumulative sum of reports per month."""
    reports = abuseipdb_data.get("DetailedReports", [])
    if not reports:
        print("[INFO] No detailed reports found for line chart generation.")
        return

    # Initialize a dictionary to count reports per month
    month_counts = defaultdict(int)

    # Extract the month and year from each report
    for report in reports:
        reported_at = report.get("ReportedAt")
        if reported_at:
            report_date = datetime.strptime(reported_at, "%Y-%m-%dT%H:%M:%S%z")
            month_year = report_date.strftime("%Y-%m")  # Format as "YYYY-MM"
            month_counts[month_year] += 1

    # Sort the counts by month
    sorted_months = sorted(month_counts.keys())
    cumulative_counts = []
    cumulative_sum = 0

    for month in sorted_months:
        cumulative_sum += month_counts[month]
        cumulative_counts.append(cumulative_sum)

    # Create line chart data in the new format
    line_chart_data = [{"key": i + 1, "value": count} for i, count in enumerate(cumulative_counts)]

    # Save the cumulative data to JSON in the new format
    cumulative_json_file = "cumulative_reports_data.json"
    with open(cumulative_json_file, 'w') as json_file:
        json.dump(line_chart_data, json_file, indent=4)
    print(f"[INFO] Cumulative data saved to {cumulative_json_file}")

    return line_chart_data


def calculate_reputation_score(reports):
    total_points = 10  # Max score
    score = 0

    vt_data = reports.get("virustotal", {})
    if vt_data:
        score += vt_data.get("MaliciousVotes", 0) * \
            0.5  # Deduct 0.5 per malicious vote
        score += vt_data.get("SuspiciousVotes", 0) * \
            0.25  # Deduct 0.25 per suspicious vote

    abuse_data = reports.get("abuseipdb", {})
    if abuse_data:
        # Deduct 0.05 per confidence score
        score += abuse_data.get("AbuseConfidenceScore", 0) * 0.05
        score += abuse_data.get("TotalReports", 0) * \
            0.02  # Deduct 0.02 per report

    # Ensure score stays within [0, 10]
    score = max(0, min(score, total_points))
    return round(score, 1)


def categorize_reputation_score(score):
    if score >= 9.0:
        return "Critical"
    elif 7.0 <= score < 9.0:
        return "High Severity"
    elif 4.0 <= score < 7.0:
        return "Medium severity"
    elif 2.0 <= score < 4.0:
        return "Good"
    else:
        return "Excelent"

async def get_ip_reputation(domain):
    """Aggregate IP reputation data from multiple sources."""
    ip = get_ip_from_domain(domain)
    if not ip:
        return {"error": "Unable to resolve domain to an IP"}

    virustotal_data = await get_virustotal_reputation(ip)
    abuseipdb_data = await get_abuseipdb_reputation(ip)

    # Generate and save the bar chart (formerly pie chart)
    bar_chart = generate_bar_chart(abuseipdb_data)

    # Generate the line chart as before
    line_chart = generate_line_chart(abuseipdb_data)

    # Prepare and save the stat data (formerly chart data)
    stat_data = prepare_stat_data_from_reputation_with_labels(abuseipdb_data)

    reports = {
        "virustotal": virustotal_data,
        "abuseipdb": abuseipdb_data,
    }
    reputation_score = calculate_reputation_score(reports)

    return {
        "Domain": domain,
        "IP": ip,
        "Risk_Factor": reputation_score,
        "Health_Status": categorize_reputation_score(reputation_score),
        "VirusTotal": virustotal_data,
        "AbuseIPDB": abuseipdb_data,
        "StatData": stat_data,
        "LineChart": line_chart,
        "BarChart": bar_chart
    }