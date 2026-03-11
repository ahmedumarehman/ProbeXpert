import os
import time
import logging
import json
import requests
from dotenv import load_dotenv
from zapv2 import ZAPv2
from .RiskFactor import process_alerts

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s - %(levelname)s - %(message)s")

# Fetch API key and ZAP host
ZAP_API_KEY = os.getenv("ZAP_API_KEY")
ZAP_HOST = os.getenv("ZAP_HOST", "http://127.0.0.1")  # Default ZAP Proxy URL

# Initialize ZAP API
zap = ZAPv2(apikey=ZAP_API_KEY, proxies={
            'http': f'{ZAP_HOST}:8080', 'https': f'{ZAP_HOST}:8080'})


def wait_for_completion(status_function, sleep_time=5):
    while True:
        status = status_function()
        logging.info(f"Progress: {status}%")
        if int(status) >= 100:
            break
        time.sleep(sleep_time)


def check_connection():
    logging.info(f"Checking connection to OWASP ZAP at {ZAP_HOST}...")
    try:
        version = zap.core.version  # Test API connection
        logging.info(f"Connected to OWASP ZAP! Version: {version}")
        return True
    except Exception as e:
        logging.error(f"Error: Could not connect to OWASP ZAP: {e}")
        return False


def apply_zap_optimizations():
    try:
        logging.info("Increasing max parse size for Spider to 50MB...")
        zap.spider.set_option_max_parse_size_bytes(
            "50000000")

        logging.info("Increasing Spider scan timeout to 3 minutes...")
        zap.spider.set_option_max_duration(2)

        logging.info(
            "Increasing Active Scan rule execution time to 3 minutes...")
        zap.ascan.set_option_max_rule_duration_in_mins(
            3)
        
        logging.info(
            "Increasing number of concurrent attack threads for Active Scan...")
        zap.ascan.set_option_thread_per_host(
            10)

        logging.info("Reducing request rate to avoid blocking...")
        zap.ascan.set_option_delay_in_ms(200)

        logging.info("Enabling all Passive and Active Scan rules...")
        zap.pscan.enable_all_scanners()
        zap.ascan.enable_all_scanners()

        logging.info("Configuring Spider to ignore malformed URLs...")
        zap.spider.set_option_handle_parameters(
            "ignore")

        logging.info("Ignoring invalid sitemap.xml files...")
        zap.spider.set_option_parse_sitemap_xml(False)
        
        logging.info(
            "Increasing max response body size for Active Scan via API...")
        zap_host = "http://127.0.0.1:8080"
        zap_api_key = os.getenv("ZAP_API_KEY")

        params = {"apikey": zap_api_key, "Integer": "30000000"}
        response = requests.get(
            f"{zap_host}/JSON/ascan/action/setOptionMaxRuleDurationInMins/", params=params)

        if response.status_code == 200:
            logging.info(
                "Active Scan max response body size successfully updated!")
        else:
            logging.warning(
                f"Failed to update Active Scan response body size. API response: {response.text}")

    except Exception as e:
        logging.error(f"Failed to apply ZAP optimizations: {e}")


def filter_urls(url_list):
    """Filter out empty or malformed URLs before sending them to ZAP."""
    filtered_urls = [url for url in url_list if url.startswith(
        "http") and "://" in url]
    return filtered_urls


def run_zap_scan(target_url: str):

    if not check_connection():
        return {"Domain": target_url, "error": "OWASP ZAP is not reachable"}

    apply_zap_optimizations()

    try:
        logging.info(f"🔗 Accessing target URL: {target_url}")
        zap.urlopen(target_url)
        time.sleep(3)
        
        valid_urls = filter_urls([target_url])

        if not valid_urls:
            logging.warning(
                "No valid URLs found for scanning. Skipping Spider.")
            return {"error": "No valid URLs to scan."}

        # ===========================
        # 1. Passive Scan
        # ===========================
        logging.info(
            "Running Passive Scan (Security Headers, Cookies, etc.)")

        # ===========================
        # 2. Spider Scan (Quick URL Discovery)
        # ===========================
        logging.info(f"Starting Spider Scan on {target_url}")
        scan_id = zap.spider.scan(target_url, recurse=True, subtreeonly=False)
        wait_for_completion(lambda: zap.spider.status(scan_id))
        logging.info("Spider Scan completed.")

        # Retrieve discovered URLs from Spider
        spider_urls = zap.spider.results(scan_id)

        # ===========================
        # 3. AJAX Spider Scan (JavaScript Crawling)
        # ===========================
        logging.info(f"Starting AJAX Spider Scan on {target_url}")
        zap.ajaxSpider.scan(target_url)
        while zap.ajaxSpider.status != 'stopped':
            logging.info(f"AJAX Spider Status: {zap.ajaxSpider.status}")
            time.sleep(10)
        logging.info("AJAX Spider Scan completed.")

        # Retrieve discovered URLs from AJAX Spider
        ajax_spider_urls = zap.ajaxSpider.results()
        
        logging.info("Excluding large files from Active Scan...")
        zap.ascan.exclude_from_scan(".*\.pdf")  # Ignore PDF files
        zap.ascan.exclude_from_scan(".*\.jpg")  # Ignore images
        zap.ascan.exclude_from_scan(".*\.css")  # Ignore CSS files
        zap.ascan.exclude_from_scan(".*\.js")   # Ignore JavaScript files

        # ===========================
        # 4. Active Scan (Attack Testing)
        # ===========================
        logging.info("Starting Active Scan (SQLi, XSS, RCE, etc.)")
        scan_id = zap.ascan.scan(target_url, recurse=True)
        wait_for_completion(lambda: zap.ascan.status(scan_id))
        logging.info("Active Scan completed.")

        # ===========================
        # Retrieve Vulnerabilities & Generate Report
        # ===========================
        logging.info("Retrieving vulnerability alerts...")
        alerts = zap.core.alerts()

        logging.info("Generating JSON security report...")
        json_report = json.loads(zap.core.jsonreport())

        risk = process_alerts(alerts)

        return {
            "Domain": target_url,
            "Risk": risk,
            "Discovered URLs": list(set(spider_urls + ajax_spider_urls)),
            "Alerts": alerts,
            "Report": json_report
        }

    except requests.exceptions.RequestException as e:
        logging.error(f"Error during scan: {e}")
        return {"Domain": target_url, "error": f"Scan failed: {e}"}
