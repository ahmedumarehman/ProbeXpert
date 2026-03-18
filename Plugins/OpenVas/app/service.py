import subprocess
from tabulate import tabulate
import re
import json
from gvm.protocols.gmp import Gmp
from gvm.connections import UnixSocketConnection
from gvm.errors import GvmError
from lxml import etree  # Importing the XML parsing library
import xml.etree.ElementTree as ET
from gvm.transforms import EtreeCheckCommandTransform
import sys
from base64 import b64decode
from pathlib import Path
import csv


path = '/run/gvmd/gvmd.sock' 


def csv_to_json(csv_filename):
    try:
        data = []
        with open(csv_filename, mode='r') as csv_file:
            csv_reader = csv.DictReader(csv_file)
            for row in csv_reader:
                data.append(row)

        print(f"Done. JSON created from CSV: {csv_filename}")
        return data  # Return the JSON data
    except Exception as e:
        print(f"Failed to convert CSV to JSON: {e}")
        return {"error": f"Failed to convert CSV to JSON: {e}"}


def export_report_json(report_id, username, password):
    try:
        connection = UnixSocketConnection(path=path)
        transform = EtreeCheckCommandTransform()
        with Gmp(connection=connection, transform=transform) as gmp:
            response = gmp.authenticate(username, password)
            if response.get("status") != "200":
                return {"error": "Authentication failed. Please check your credentials."}

            print("Authentication successful.")

            csv_report_format_id = "c1645568-627a-11e3-a660-406186ea4fc5"
            csv_filename = "report.csv"

            response = gmp.get_report(
                report_id=report_id,
                report_format_id=csv_report_format_id,
                ignore_pagination=True,
                details=True
            )
            report_element = response.find("report")
            if report_element is None:
                return {"error": "No report element found in response."}

            content = report_element.find("report_format").tail
            if not content:
                return {"error": "Requested report is empty or tools for generating it are missing."}

            binary_base64_encoded_csv = content.encode("ascii")
            binary_csv = b64decode(binary_base64_encoded_csv)

            csv_path = Path(csv_filename).expanduser()
            csv_path.write_bytes(binary_csv)

            print(f"CSV report saved: {csv_path}")
            json_data = csv_to_json(csv_filename)
            csv_path.unlink(missing_ok=True)

            return json_data
    except GvmError as e:
        print(f"Failed to export report: {e}")
        return {"error": f"Failed to export report: {e}"}
    except Exception as e:
        print(f"An unexpected error occurred: {e}")
        return {"error": f"An unexpected error occurred: {e}"}

# ----------------------------------------------------------------------------------------------


def list_all_scans(username, password):
    try:
        connection = UnixSocketConnection(path=path)
        with Gmp(connection=connection) as gmp:
            gmp.authenticate(username, password)
            response = gmp.get_tasks(filter_string="rows=-1")
            root = etree.fromstring(response)
            tasks = []

            for task in root.xpath("//task"):
                task_name = "".join(task.xpath("name/text()"))
                task_id = task.get("id")
                status = "".join(task.xpath("status/text()"))
                report_id = task.xpath("last_report/report/@id")
                report_id = report_id[0] if report_id else None

                tasks.append({
                    "name": task_name,
                    "id": task_id,
                    "status": status,
                    "report_id": report_id
                })

            return tasks
    except GvmError as e:
        return {"error": f"Failed to list scans: {str(e)}"}
    except Exception as e:
        return {"error": f"An unexpected error occurred: {str(e)}"}

# ----------------------------------------------------------------------------------------------


def list_scanners(gmp):
    response_xml = gmp.get_scanners(filter_string="rows=-1")
    scanners_xml = response_xml.xpath("scanner")

    heading = ["#", "Name", "Id", "Host"]
    rows = []
    number_rows = 0
    print("Listing scanners.\n")
    for scanner in scanners_xml:
        number_rows += 1
        row_number = str(number_rows)
        name = "".join(scanner.xpath("name/text()"))
        scanner_id = scanner.get("id")
        host = "".join(scanner.xpath("host/text()"))
        rows.append([row_number, name, scanner_id, host])
    print(tabulate(rows, headers=heading))
    for scanner in rows:
        if "OpenVAS Default" in scanner[1]:
            return scanner[2]
    return None

# ----------------------------------------------------------------------------------------------


def list_scan_configs(gmp, scan_config):
    response_xml = gmp.get_scan_configs(filter_string="rows=-1")
    configs_xml = response_xml.xpath("config")

    heading = ["#", "Name", "Id"]
    rows = []
    number_rows = 0

    print("Listing scan configurations.\n")

    for config in configs_xml:
        number_rows += 1
        row_number = str(number_rows)
        name = "".join(config.xpath("name/text()"))
        config_id = config.get("id")

        rows.append([row_number, name, config_id])

    print(tabulate(rows, headers=heading))

    target_config = str(scan_config).strip().lower()
    for config in rows:
        if target_config in config[1].strip().lower():
            return config[2]

    return None

# ----------------------------------------------------------------------------------------------


def create_target(gmp, name, hosts, ports):
    try:
        if len(ports) >= 30:
            response = gmp.create_target(
                name=name, hosts=hosts.split(','), port_list_id=ports)
        else:
            response = gmp.create_target(
                name=name, hosts=hosts.split(','), port_range=ports)
        target_id = response.xpath('.//@id')[0]
        return target_id
    except GvmError as e:
        print(f'Failed to create target: {e}')
        return None


# ----------------------------------------------------------------------------------------------
def create_task(gmp, name, scanner_id, target_id, config_id):
    try:
        response = gmp.create_task(
            name=name, scanner_id=scanner_id, target_id=target_id, config_id=config_id)
        task_id = response.xpath('.//@id')[0]
        return task_id
    except GvmError as e:
        print(f'Failed to create task: {e}')
        return None

# ----------------------------------------------------------------------------------------------


def start_task(gmp, task_id):
    try:
        gmp.start_task(task_id=task_id)
        print(f'Task {task_id} started successfully.')
    except GvmError as e:
        print(f'Failed to start task: {e}')

# ----------------------------------------------------------------------------------------------


def is_task_completed(gmp, task_id):
    response = gmp.get_task(task_id)
    status = response.find('.//status').text
    return status == 'Done'

# ----------------------------------------------------------------------------------------------


def get_report_id(gmp, task_id):
    response = gmp.get_task(task_id)
    report_id = response.find('.//last_report/report').get('id')
    return report_id

# ----------------------------------------------------------------------------------------------


def get_task_progress(gmp, task_id):
    response = gmp.get_task(task_id)
    progress = response.find('.//progress').text
    return int(progress)


def is_valid_ip_or_domain(target):
    domain_regex = re.compile(
        r'^(?!-)[A-Za-z0-9-]{1,63}(?<!-)\.?([A-Za-z0-9-]{1,63}\.)+[A-Za-z]{2,6}$'
    )
    ip_regex = re.compile(
        r'^(([0-9]{1,3}\.){3}[0-9]{1,3})$'
    )

    if ip_regex.match(target) or domain_regex.match(target):
        return True
    return False

# ----------------------------------------------------------------------------------------------


def get_existing_task_id(gmp, target_name):
    try:
        response = gmp.get_tasks(filter_string="rows=-1")
        tasks = response.xpath("//task")
        for task in tasks:
            name = "".join(task.xpath("name/text()"))
            task_id = task.get("id")
            if name == target_name:
                return task_id
    except Exception as e:
        print(f"Error while retrieving tasks: {e}")

    return None

# ----------------------------------------------------------------------------------------------


def get_existing_target_id(gmp, target_name):
    try:
        response = gmp.get_targets(filter_string="rows=-1")
        targets = response.xpath("//target")
        for target in targets:
            name = "".join(target.xpath("name/text()"))
            target_id = target.get("id")
            if name == target_name:
                return target_id

    except Exception as e:
        print(f"Error while retrieving targets: {e}")
    return None

# ----------------------------------------------------------------------------------------------


def get_progress(username, password, task_id):
    connection = UnixSocketConnection(path=path)
    transform = EtreeCheckCommandTransform()

    with Gmp(connection=connection, transform=transform) as gmp:
        gmp.authenticate(username, password)
        print("Authentication successful.")
        try:
            progress = get_task_progress(gmp, task_id)
            response = gmp.get_task(task_id)
            status = response.find('.//status').text
            report_id = None
            if is_task_completed(gmp, task_id):
                report_id = response.find('.//last_report/report').get('id')
            return {"Progress": progress, "Status": status, "Task_ID": task_id, "Report_ID": report_id}
        except GvmError as e:
            return {"error": f"An OpenVAS error occurred: {str(e)}"}
        except Exception as e:
            return {"error": f"An unexpected error occurred: {str(e)}"}

# ----------------------------------------------------------------------------------------------


def initiate_scan(username, password, targets, ports, target_name, task_name, scan_config):
    try:
        # Ensure targets is a list
        if not isinstance(targets, list):
            targets = [targets]

        # Validate each target
        if not all(is_valid_ip_or_domain(target) for target in targets):
            return {"error": "Invalid targets. Please provide valid IP addresses or domain names."}

        connection = UnixSocketConnection(path=path)
        transform = EtreeCheckCommandTransform()

        with Gmp(connection=connection, transform=transform) as gmp:
            gmp.authenticate(username, password)
            print("Authentication successful.")

            # Check if a task with the same name already exists
            existing_task_id = get_existing_task_id(gmp, task_name)
            if existing_task_id:
                if get_task_progress(gmp, existing_task_id) < 100:
                    progress = get_task_progress(gmp, existing_task_id)
                    response = gmp.get_task(existing_task_id)
                    status = response.find('.//status').text
                    report_id = None
                    if is_task_completed(gmp, existing_task_id):
                        report_id = response.find(
                            './/last_report/report').get('id')
                    return {"Progress": progress, "Status": status, "Task_ID": existing_task_id, "Report_ID": report_id}
                else:
                    print(
                        f"Task with name '{task_name}' already exists. Rescanning.")
                    start_task(gmp, existing_task_id)
                    return {
                        "task_id": existing_task_id,
                        "message": f"Rescan for task '{task_name}' initiated successfully."
                    }

            # Create or reuse a target with the provided hosts
            existing_target_id = get_existing_target_id(gmp, target_name)
            if existing_target_id:
                print(
                    f"Target '{target_name}' already exists. Reusing target.")
            else:
                # Create target with multiple hosts
                # Combine multiple hosts into a comma-separated string
                target_hosts = ",".join(targets)
                existing_target_id = create_target(
                    gmp, target_name, target_hosts, ports)
                if not existing_target_id:
                    return {"error": f"Failed to create target: {target_name}"}

            # Get scanner and scan config IDs
            scanner_id = list_scanners(gmp)
            if not scanner_id:
                return {"error": "No scanners found. Ensure OpenVAS is configured correctly."}

            config_id = list_scan_configs(gmp, scan_config)
            if not config_id:
                return {"error": "No scan configurations found. Ensure OpenVAS is configured correctly."}

            # Create and start the task
            task_id = create_task(gmp, task_name, scanner_id,
                                  existing_target_id, config_id)
            if not task_id:
                return {"error": f"Failed to create task: {task_name}"}

            start_task(gmp, task_id)

            return {
                "task_id": task_id,
                "task_name": task_name,
                "target_id": existing_target_id,
                "message": f"Scan initiated successfully."
            }

    except GvmError as e:
        return {"error": f"An OpenVAS error occurred: {str(e)}"}
    except Exception as e:
        return {"error": f"An unexpected error occurred: {str(e)}"}


# ----------------------------------------------------------------------------------------------
