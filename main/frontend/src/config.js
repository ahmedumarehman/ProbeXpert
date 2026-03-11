// Central API configuration
// Change these values to match your server IPs / deployment environment

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:8000';
const GRAFANA_BASE = process.env.REACT_APP_GRAFANA_BASE || 'http://localhost:3030';

export { API_BASE, GRAFANA_BASE };
