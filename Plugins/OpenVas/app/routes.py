import os
from flask import Blueprint, request, jsonify
from dotenv import load_dotenv
from .service import export_report_json, list_all_scans, initiate_scan, get_progress, is_valid_ip_or_domain

load_dotenv()
main = Blueprint('main', __name__)

# Get username and password from environment variables
username = os.getenv('OPENVAS_USERNAME')
password = os.getenv('OPENVAS_PASSWORD')
shallow = os.getenv('IANA_TCP')
deep = os.getenv('IANA_TCP_UDP')


@main.route('/api/export-csv-report', methods=['POST'])
def export_xml_report_route():
    data = request.json
    if not data or 'report_id' not in data:
        return jsonify({"error": "report_id is required"}), 400

    report_id = data['report_id']

    try:
        json_report = export_report_json(report_id, username, password)

        if "error" in json_report:
            return jsonify(json_report), 500

        return jsonify(json_report), 200
    except Exception as e:
        return jsonify({"error": f"An unexpected error occurred: {str(e)}"}), 500

# ----------------------------------------------------------------------------------------------


@main.route('/api/list-scans', methods=['GET'])
def list_scans_route():
    result = list_all_scans(username, password)

    if isinstance(result, dict) and "error" in result:
        return jsonify({'error': result['error']}), 500
    return jsonify({'scans': result}), 200

# ----------------------------------------------------------------------------------------------


@main.route('/api/initiate-scan', methods=['POST'])
def initiate_scan_route():
    data = request.json
    required_fields = ['targets', 'ports',
                       'task_name', 'target_name', 'scan_config']
    missing_fields = [field for field in required_fields if field not in data]
    if missing_fields:
        return jsonify({'error': f"Missing required fields: {', '.join(missing_fields)}"}), 400

    targets = data['targets']
    port = data['ports']
    target_name = data['target_name']
    task_name = data['task_name']
    scan_conf = data['scan_config']

    # Check if `targets` is valid
    if isinstance(targets, str):
        targets = [targets]  # Convert single host to a list
    elif not isinstance(targets, list) or not all(is_valid_ip_or_domain(t) for t in targets):
        return jsonify({'error': "'targets' must be a valid IP/domain or a list of IPs/domains."}), 400

    # Determine port configuration
    if port == "Shallow":
        ports = shallow
    elif port == "Deep":
        ports = deep
    else:
        ports = port

    # scan configs
    if scan_conf == "FnF":
        scan_config = "Full and fast"
    elif scan_conf == "Discovery":
        scan_config = "Discovery"
    elif scan_conf == "Host":
        scan_config = "Host Discovery"
    elif scan_conf == "System":
        scan_config = "System Discovery"
    else:
        scan_config = "Full and fast"

    # Initiate scan for the targets (single or multiple in one task)
    result = initiate_scan(username, password, targets,
                           ports, target_name, task_name, scan_config)
    if "error" in result:
        return jsonify({'error': result['error']}), 500

    return jsonify(result), 200


# ----------------------------------------------------------------------------------------------
@main.route('/api/get-progress', methods=['POST'])
def get_scan_progress():
    data = request.json
    required_fields = ['Task_id']
    missing_fields = [field for field in required_fields if field not in data]
    if missing_fields:
        return jsonify({'error': f"Missing required fields: {','.join(missing_fields)}"}), 400
    task_id = data['Task_id']
    result = get_progress(username, password, task_id)

    if "error" in result:
        return jsonify({'error': result['error']}), 500

    return jsonify(result), 200

# ----------------------------------------------------------------------------------------------
