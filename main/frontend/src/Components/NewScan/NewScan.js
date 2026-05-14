import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, ProgressBar, Card, Alert, Badge } from 'react-bootstrap';
import './NewScan.css';
import axios from 'axios';
import { SecurityAuditIcon, SecurityIcon, TargetIcon } from '../Icons/Icons';
import Cookies from "js-cookie";

const validateTarget = (value) => {
    const target = value.trim().toLowerCase();
    const domainRegex = /^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,63}$/i;
    const ipRegex = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

    if (!target) {
        return 'Enter a domain or IP address to scan.';
    }

    if (!domainRegex.test(target) && !ipRegex.test(target)) {
        return 'Use a valid target like nadra.gov.pk or 8.8.8.8.';
    }

    return '';
};

function NewScan() {
    const [err, setErr] = useState("");
    const [domain, setDomain] = useState('');
    const [scanType, setScanType] = useState('Shallow');
    const [progress, setProgress] = useState(0);
    const [previousScans, setPreviousScans] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isStopping, setIsStopping] = useState(false);
    const [validationError, setValidationError] = useState('');
    const [nowTs, setNowTs] = useState(Date.now());

    const buildAuthHeaders = () => {
        const token = Cookies.get("token");
        if (!token || token === "undefined" || token === "null") {
            return null;
        }

        return {
            Authorization: `Bearer ${token}`,
        };
    };

    useEffect(() => {
        const timer = setInterval(() => setNowTs(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);

    const formatElapsed = (start, end) => {
        if (!start || !end) return '0:00';
        const elapsedMs = Math.max(0, new Date(end).getTime() - new Date(start).getTime());
        const totalSeconds = Math.floor(elapsedMs / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        if (hours > 0) {
            return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }
        return `${minutes}:${String(seconds).padStart(2, '0')}`;
    };

    useEffect(() => {
        const fetchScans = async () => {
            const headers = buildAuthHeaders();
            if (!headers) return;

            try {
                const response = await axios.get('http://localhost:8000/api/v1/scans/getScans', { headers });
                const scans = response.data.data || [];
                setPreviousScans(scans);
            } catch (error) {
                console.error("Error fetching scans:", error);
            }
        };

        let pollingInterval = setInterval(fetchScans, 5000); // Poll every 5 seconds

        // Initial fetch
        fetchScans();

        // Cleanup on unmount
        return () => {
            if (pollingInterval) {
                clearInterval(pollingInterval);
            }
        };
    }, []); // This effect runs once on mount

    const getPreviousScans = async () => {
        try {
            const token = Cookies.get("token"); // Get token from cookie
            const response = await axios.get(
                `http://localhost:8000/api/v1/scans/getScans`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            setPreviousScans(response.data.data);
        } catch (error) {
            console.error('Failed to fetch previous scans', error);
        }
    }

    const handleSubmit = async (event) => {
        event.preventDefault();
        const targetError = validateTarget(domain);
        setValidationError(targetError);
        if (targetError) {
            setErr('');
            return;
        }

        const p = {
            target: domain.trim().toLowerCase(),
            scanType
        };
        setProgress(0);
        setErr('');
        setIsSubmitting(true);
        const authHeaders = buildAuthHeaders();
        if (!authHeaders) {
            setErr('Please log in again before starting a scan.');
            setIsSubmitting(false);
            return;
        }
        try {
            await axios.post(
                "http://localhost:8000/api/v1/scans/initiateScan",
                p,
                {
                    headers: {
                        "Content-Type": "application/json",
                        ...authHeaders,
                    },
                }
            );
            setDomain(p.target);
            getPreviousScans();
        } catch (error) {
            setErr(error.response?.data.error || error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleStopScan = async (scanId) => {
        if (!scanId) return;
        setIsStopping(true);
        try {
            const authHeaders = buildAuthHeaders();
            if (!authHeaders) {
                setErr('Please log in again before stopping a scan.');
                return;
            }
            await axios.delete(`http://localhost:8000/api/v1/scans/cancelScan/${scanId}`, {
                headers: authHeaders,
            });
            setErr('');
            await getPreviousScans();
        } catch (error) {
            setErr(error.response?.data?.error || error.message);
        } finally {
            setIsStopping(false);
        }
    };

    const activeScan = previousScans[0];
    const totalScans = previousScans.length;
    const completedScans = previousScans.filter((scan) => scan.progress === 100).length;
    const runningScan = previousScans.find((scan) => scan.progress < 100);
    const stageDisplayOrder = ['BaseScan', 'FnFScan', 'DiscoveryScan', 'HostScan', 'SystemScan'];
    const stageLabelMap = {
        BaseScan: 'Base',
        FnFScan: 'Full & Fast',
        DiscoveryScan: 'Discovery',
        HostScan: 'Host',
        SystemScan: 'System',
    };

    const getStageProgress = (stageData) => {
        if (!stageData || typeof stageData !== 'object') return 0;
        const status = (stageData.Status || '').toLowerCase();
        const rawProgress = Number(stageData.Progress);

        if (status === 'done') return 100;
        if (Number.isFinite(rawProgress)) {
            if (rawProgress < 0) return 100;
            if (rawProgress > 100) return 100;
            if (rawProgress < 0) return 0;
            return rawProgress;
        }
        return 0;
    };

    const getStageStatus = (stageData) => {
        if (!stageData || typeof stageData !== 'object') return 'Queued';
        const status = (stageData.Status || '').trim();
        return status || 'Queued';
    };

    const activeScanStages = stageDisplayOrder.map((stageKey) => {
        const stageData = activeScan?.scanStages?.[stageKey] || null;
        return {
            key: stageKey,
            label: stageLabelMap[stageKey],
            progress: getStageProgress(stageData),
            status: getStageStatus(stageData),
        };
    });

    const activeScanElapsed = activeScan
        ? formatElapsed(
            activeScan.createdAt,
            (activeScan.progress || 0) >= 100 ? (activeScan.updatedAt || activeScan.createdAt) : nowTs
        )
        : '0:00';

    return (
        <Container fluid className='scan-page'>
            <div className='scan-hero global-card'>
                <div>
                    <Badge bg="transparent" className='scan-hero-badge'>Threat Intelligence Workflow</Badge>
                    <h2 className='mt-3 mb-2'>Launch a smarter vulnerability scan</h2>
                    <p className='scan-hero-text'>
                        Start a new assessment with cleaner validation, live progress visibility, and a clearer summary of recent scan activity.
                    </p>
                </div>
                <div className='scan-metrics'>
                    <div className='scan-metric-card'>
                        <span className='scan-metric-label'>Recent scans</span>
                        <strong>{totalScans}</strong>
                    </div>
                    <div className='scan-metric-card'>
                        <span className='scan-metric-label'>Completed</span>
                        <strong>{completedScans}</strong>
                    </div>
                    <div className='scan-metric-card'>
                        <span className='scan-metric-label'>Live progress</span>
                        <strong>{runningScan ? `${runningScan.progress}%` : 'Idle'}</strong>
                    </div>
                </div>
            </div>

            <Row className='mt-4'>
                <Col md={7}>
                    <div className='global-card scan-panel'>
                        <Form onSubmit={handleSubmit}>
                            <div className='local-card scan-form-card'>
                                <div className='scan-section-head'>
                                    <div>
                                        <h4>Target configuration</h4>
                                        <p>Enter a fully qualified domain name or a public IP address.</p>
                                    </div>
                                    <Badge bg="transparent" className={`scan-type-pill ${scanType.toLowerCase()}`}>
                                        {scanType} Scan
                                    </Badge>
                                </div>

                                <Form.Group controlId="domainToScan" className='mb-4'>
                                    <Form.Label>Domain or IP to scan</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Example: nadra.gov.pk"
                                        value={domain}
                                        onChange={e => {
                                            const value = e.target.value;
                                            setDomain(value);
                                            if (validationError) {
                                                setValidationError(validateTarget(value));
                                            }
                                        }}
                                        isInvalid={Boolean(validationError)}
                                        required
                                    />
                                    <Form.Text id="passwordHelpBlock" muted>
                                        Deep scans take longer and may rely on multiple plugins. Use a real domain like scanme.nmap.org or nadra.gov.pk.
                                    </Form.Text>
                                    {validationError && <div className='scan-inline-error'>{validationError}</div>}
                                </Form.Group>
                                <Form.Group controlId="scanTypeSelect">
                                    <Form.Label>Scan Type</Form.Label>
                                    <Form.Control
                                        as="select"
                                        value={scanType}
                                        onChange={e => setScanType(e.target.value)}
                                        required
                                    >
                                        <option value="Shallow">Shallow Scan</option>
                                        <option value="Deep">Deep Scan</option>
                                    </Form.Control>
                                    <Form.Text id="passwordHelpBlock" muted>
                                        Shallow is faster. Deep adds broader plugin coverage and takes longer to finish.
                                    </Form.Text>
                                </Form.Group>

                                <div className='scan-checklist'>
                                    <div className='scan-check-item'><span>01</span> Validate target format</div>
                                    <div className='scan-check-item'><span>02</span> Initialize orchestrator</div>
                                    <div className='scan-check-item'><span>03</span> Collect plugin findings</div>
                                </div>
                            </div>
                            <div className='d-flex gap-2 mt-3 mb-4'>
                                <Button variant="primary" type="submit" className='start-scan-btn flex-grow-1' disabled={isSubmitting || Boolean(runningScan)}>
                                    {isSubmitting ? 'Launching Scan...' : 'Start Scan'}
                                </Button>
                                {runningScan && (
                                    <Button
                                        variant="danger"
                                        className='stop-scan-btn'
                                        disabled={isStopping}
                                        onClick={() => handleStopScan(runningScan._id)}
                                        type="button"
                                    >
                                        {isStopping ? 'Stopping...' : '⏹ Stop Scan'}
                                    </Button>
                                )}
                            </div>
                        </Form>
                        <div className='local-card scan-progress-card'>
                            <div className='scan-progress-head'>
                                <div>
                                    <h5>Scan Progress</h5>
                                    <p>{activeScan ? `Tracking ${activeScan.target?.domainOrIP || 'latest target'}` : 'No scan started yet.'}</p>
                                </div>
                                <div className='scan-progress-value'>
                                    {activeScan ? `${activeScan.progress || 0}%` : '0%'}
                                </div>
                            </div>
                            <ProgressBar animated={Boolean(activeScan && activeScan.progress < 100)} now={activeScan?.progress || 0} />
                            <div className='scan-progress-meta'>
                                <span>Status</span>
                                <strong>
                                    {!activeScan ? 'Ready'
                                        : activeScan.progress === 100 ? 'Completed'
                                            : activeScan.progress > 0 ? 'Running'
                                                : 'Queued'}
                                </strong>
                            </div>
                            <div className='scan-progress-meta'>
                                <span>Elapsed</span>
                                <strong>{activeScanElapsed}</strong>
                            </div>

                            {activeScan && activeScan.scanType === 'Deep' && (
                                <div className='scan-stage-progress'>
                                    <div className='scan-stage-progress-head'>Deep Task Progress</div>
                                    {activeScanStages.map((stage) => (
                                        <div className='scan-stage-item' key={stage.key}>
                                            <div className='scan-stage-meta'>
                                                <span>{stage.label}</span>
                                                <span>{stage.status} • {Math.round(stage.progress)}%</span>
                                            </div>
                                            <ProgressBar
                                                animated={stage.progress > 0 && stage.progress < 100}
                                                now={stage.progress}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        {err !== "" && (<Alert variant='danger' className='mt-4'>
                            {err}
                        </Alert>)}
                    </div>
                </Col>
                <Col md={5}>
                    <div className='global-card scan-sidebar'>
                        <Card className='scan-side-card'>
                            <Card.Body>
                                <Card.Title>Support Area</Card.Title>
                                <Card.Text>
                                    <p><TargetIcon /> Enter the domain you'd like to scan.</p>
                                    <p><SecurityAuditIcon /> A shallow scan detects basic vulnerabilities.</p>
                                    <p><SecurityIcon /> A deep scan provides a comprehensive analysis.</p>
                                </Card.Text>
                            </Card.Body>
                        </Card>
                        <Card className="mt-3 scan-side-card">
                            <Card.Body>
                                <Card.Title>Recent Scans</Card.Title>
                                {!previousScans.length && (
                                    <p className='scan-empty-state'>No scans yet. Launch one to see live history here.</p>
                                )}
                                {previousScans && previousScans.map((previousScan) => (
                                    <div className='recent-scan-item' key={previousScan._id}>
                                        <div className='recent-scan-head'>
                                            <div>
                                                <strong>{previousScan.target?.domainOrIP || 'Unknown Domain'}</strong>
                                                <span>{previousScan.scanType || 'Scan'} assessment</span>
                                                <span style={{ display: 'block', fontSize: '0.8rem', opacity: 0.8 }}>
                                                    Elapsed: {formatElapsed(
                                                        previousScan.createdAt,
                                                        (previousScan.progress || 0) >= 100
                                                            ? (previousScan.updatedAt || previousScan.createdAt)
                                                            : nowTs
                                                    )}
                                                </span>
                                            </div>
                                            <Badge bg="transparent" className={`recent-scan-status ${previousScan.progress === 100 ? 'done' : 'running'}`}>
                                                {previousScan.progress === 100 ? 'Done' : `${previousScan.progress || 0}%`}
                                            </Badge>
                                        </div>

                                        <ProgressBar animated={previousScan.progress < 100} now={previousScan.progress || 0} />

                                        <div className='recent-scan-actions'>
                                            {previousScan.progress === 100 ? (
                                                <Button variant="outline-primary" size="sm" href={`/px-admin/results/${previousScan._id}`}>View results</Button>
                                            ) : (
                                                <>
                                                    <span className='recent-scan-hint'>Progress updates every few seconds</span>
                                                    <Button
                                                        variant="outline-danger"
                                                        size="sm"
                                                        disabled={isStopping}
                                                        onClick={() => handleStopScan(previousScan._id)}
                                                    >
                                                        {isStopping ? 'Stopping...' : 'Stop'}
                                                    </Button>
                                                </>
                                            )}
                                            <Button
                                                variant="link"
                                                className='recent-rerun-btn'
                                                onClick={() => {
                                                    setDomain(previousScan.target?.domainOrIP || '');
                                                    setScanType(previousScan.scanType || 'Shallow');
                                                    setValidationError('');
                                                }}
                                            >
                                                Rerun
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </Card.Body>
                        </Card>
                    </div>
                </Col>
            </Row >
        </Container >
    );
}

export default NewScan;
