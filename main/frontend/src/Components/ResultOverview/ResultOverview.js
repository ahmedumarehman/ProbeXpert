import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Cookies from 'js-cookie';
import axios from 'axios';
import { Alert, Badge, Card, Col, Container, ListGroup, Row, Table } from 'react-bootstrap';
import './ResultOverview.css';
import { API_BASE } from '../../config';

function ResultOverview() {
    const { scanId } = useParams();
    const navigate = useNavigate();
    const [resolvedScanId, setResolvedScanId] = useState(scanId || '');
    const [scanData, setScanData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        setResolvedScanId(scanId || '');
    }, [scanId]);

    useEffect(() => {
        if (scanId) return;

        const fetchLatestScanId = async () => {
            try {
                const token = Cookies.get("token");
                if (!token) return;

                const response = await axios.get('http://localhost:8000/api/v1/scans/getScans', {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                const scans = response?.data?.data || [];
                if (scans.length > 0 && scans[0]?._id) {
                    const latestId = scans[0]._id;
                    setResolvedScanId(latestId);
                    navigate(`/px-admin/results/${latestId}`, { replace: true });
                }
            } catch (error) {
                console.error('Error fetching latest scan for results view:', error);
            }
        };

        fetchLatestScanId();
    }, [scanId, navigate]);

    useEffect(() => {
        if (!resolvedScanId) return;

        const fetchScanDetails = async () => {
            try {
                setLoading(true);
                setError('');
                const token = Cookies.get('token');
                const response = await axios.get(`${API_BASE}/api/v1/scans/getScan/${resolvedScanId}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                setScanData(response?.data?.data || null);
            } catch (fetchError) {
                console.error('Error fetching scan details:', fetchError);
                setError(fetchError.response?.data?.message || 'Unable to load scan results right now.');
            } finally {
                setLoading(false);
            }
        };

        fetchScanDetails();
    }, [resolvedScanId]);

    const results = scanData?.results;
    const targetLabel = scanData?.target?.domainOrIP || 'Unknown target';
    const subdomains = results?.subdomains || [];
    const dnsEntries = results?.dnsHealth || [];
    const ipEntries = results?.ipReputation || [];
    const endpointEntries = results?.endpointSecurity || [];
    const appSecurity = results?.applicationSecurity;
    const applicationAlerts = appSecurity?.alerts || [];
    const riskFactors = scanData?.riskFactors || {};

    const applicationRiskBreakdown = useMemo(() => {
        return applicationAlerts.reduce((acc, alert) => {
            const level = (alert?.risk || 'Informational').toLowerCase();
            acc[level] = (acc[level] || 0) + 1;
            return acc;
        }, {});
    }, [applicationAlerts]);

    const dnsRecordCount = useMemo(() => {
        return dnsEntries.reduce((sum, entry) => {
            const records = entry?.Dns_Records || {};
            return sum + Object.values(records).reduce((inner, value) => inner + (Array.isArray(value) ? value.length : 0), 0);
        }, 0);
    }, [dnsEntries]);

    const summaryCards = [
        { label: 'Progress', value: `${scanData?.progress ?? 0}%` },
        { label: 'Overall Risk', value: (riskFactors.overall ?? 0).toFixed(2) },
        { label: 'Subdomains', value: subdomains.length },
        { label: 'Endpoint Findings', value: endpointEntries.length },
        { label: 'DNS Records', value: dnsRecordCount },
        { label: 'App Alerts', value: applicationAlerts.length },
    ];

    return (
        <Container fluid className="result-overview py-3">
            {!resolvedScanId ? (
                <div style={{ padding: '1rem' }}>No scan found yet. Run a scan first to view results.</div>
            ) : loading ? (
                <div style={{ padding: '1rem' }}>Loading results...</div>
            ) : error ? (
                <Alert variant="danger">{error}</Alert>
            ) : !scanData ? (
                <div style={{ padding: '1rem' }}>Scan not found.</div>
            ) : !results ? (
                <div className="global-card mb-3">
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                        <div>
                            <Badge bg="transparent" className="dashboard-hero-badge">Scan Results</Badge>
                            <h2 className="mt-3 mb-2">{targetLabel}</h2>
                            <p className="mb-1">Scan ID: {resolvedScanId}</p>
                            <p className="mb-0">Scan type: {scanData?.scanType || 'Unknown'} • Updated: {scanData?.updatedAt ? new Date(scanData.updatedAt).toLocaleString() : 'N/A'}</p>
                        </div>
                        <Badge bg="transparent" className={`recent-scan-status ${(scanData?.progress || 0) >= 100 ? 'done' : 'running'}`}>
                            {(scanData?.progress || 0) >= 100 ? 'Completed' : `${scanData?.progress || 0}%`}
                        </Badge>
                    </div>
                    <Alert variant="warning" className="mt-3">
                        <strong>Results not yet available.</strong> The scan completed but no plugin results were received. This can happen if the scan was stopped early or the plugins did not produce output. Try running a new scan for <strong>{targetLabel}</strong>.
                    </Alert>
                </div>
            ) : (
                <>
                    <div className="global-card mb-3">
                        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                            <div>
                                <Badge bg="transparent" className="dashboard-hero-badge">Native Results View</Badge>
                                <h2 className="mt-3 mb-2">{targetLabel}</h2>
                                <p className="mb-1">Scan ID: {resolvedScanId}</p>
                                <p className="mb-0">Scan type: {scanData?.scanType || 'Unknown'} • Updated: {scanData?.updatedAt ? new Date(scanData.updatedAt).toLocaleString() : 'N/A'}</p>
                            </div>
                            <Badge bg="transparent" className={`recent-scan-status ${(scanData?.progress || 0) >= 100 ? 'done' : 'running'}`}>
                                {(scanData?.progress || 0) >= 100 ? 'Completed' : `${scanData?.progress || 0}%`}
                            </Badge>
                        </div>
                    </div>

                    <Row className="g-3 mb-3">
                        {summaryCards.map((card) => (
                            <Col md={4} lg={2} key={card.label}>
                                <div className="global-card h-100">
                                    <div className="scan-metric-label">{card.label}</div>
                                    <h3 className="mt-2 mb-0">{card.value}</h3>
                                </div>
                            </Col>
                        ))}
                    </Row>

                    <Row className="g-3">
                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>Risk Breakdown</Card.Title>
                                    <ListGroup variant="flush">
                                        <ListGroup.Item>Network: {(riskFactors.network ?? 0).toFixed(2)}</ListGroup.Item>
                                        <ListGroup.Item>Application: {(riskFactors.application ?? 0).toFixed(2)}</ListGroup.Item>
                                        <ListGroup.Item>DNS: {(riskFactors.dns ?? 0).toFixed(2)}</ListGroup.Item>
                                        <ListGroup.Item>IP Reputation: {(riskFactors.ipReputation ?? 0).toFixed(2)}</ListGroup.Item>
                                    </ListGroup>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>Application Alert Levels</Card.Title>
                                    {applicationAlerts.length === 0 ? (
                                        <div>No application alerts were stored for this scan.</div>
                                    ) : (
                                        <ListGroup variant="flush">
                                            {Object.entries(applicationRiskBreakdown).map(([level, count]) => (
                                                <ListGroup.Item key={level} className="d-flex justify-content-between">
                                                    <span className="text-capitalize">{level}</span>
                                                    <strong>{count}</strong>
                                                </ListGroup.Item>
                                            ))}
                                        </ListGroup>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>DNS Health</Card.Title>
                                    {dnsEntries.length === 0 ? (
                                        <div>No DNS results available.</div>
                                    ) : (
                                        <Table responsive hover>
                                            <thead>
                                                <tr>
                                                    <th>Domain</th>
                                                    <th>Health</th>
                                                    <th>Risk</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {dnsEntries.map((entry, index) => (
                                                    <tr key={`${entry.Domain}-${index}`}>
                                                        <td>{entry.Domain}</td>
                                                        <td>{entry.Health_Status || 'N/A'}</td>
                                                        <td>{entry.Risk_Factor ?? 0}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>IP Reputation</Card.Title>
                                    {ipEntries.length === 0 ? (
                                        <div>No IP reputation results available.</div>
                                    ) : (
                                        <Table responsive hover>
                                            <thead>
                                                <tr>
                                                    <th>IP</th>
                                                    <th>Health</th>
                                                    <th>Risk</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {ipEntries.slice(0, 10).map((entry, index) => (
                                                    <tr key={`${entry.IP}-${index}`}>
                                                        <td className="ip-white-cell">{entry.IP}</td>
                                                        <td>{entry.Health_Status || 'N/A'}</td>
                                                        <td>{entry.Risk_Factor ?? 0}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>Discovered Subdomains</Card.Title>
                                    {subdomains.length === 0 ? (
                                        <div>No subdomains discovered.</div>
                                    ) : (
                                        <ListGroup variant="flush">
                                            {subdomains.slice(0, 15).map((subdomain, index) => (
                                                <ListGroup.Item key={`${subdomain}-${index}`}>{subdomain}</ListGroup.Item>
                                            ))}
                                        </ListGroup>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>Top Endpoint Findings</Card.Title>
                                    {endpointEntries.length === 0 ? (
                                        <div>No endpoint findings were stored for this scan.</div>
                                    ) : (
                                        <Table responsive hover>
                                            <thead>
                                                <tr>
                                                    <th>Name</th>
                                                    <th>Severity</th>
                                                    <th>Port</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {endpointEntries.slice(0, 10).map((entry, index) => (
                                                    <tr key={`${entry._id || entry.Name || 'finding'}-${index}`}>
                                                        <td>{entry.Name || entry.NVT || entry.Title || 'Finding'}</td>
                                                        <td>{entry.Severity || entry.Threat || 'N/A'}</td>
                                                        <td>{entry.Port || entry.PortNumber || 'N/A'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </>
            )}
        </Container>
    );
}

export default ResultOverview;