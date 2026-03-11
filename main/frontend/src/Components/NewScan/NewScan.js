import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Form, Button, ProgressBar, Card, Alert } from 'react-bootstrap';
import './NewScan.css';
import axios from 'axios';
import { ChevronDown, ChevronUp, CommandIcon, SecurityAuditIcon, SecurityIcon, TargetIcon } from '../Icons/Icons';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../../Contexts/UserProvider';
import Cookies from "js-cookie";

function NewScan() {
    const { user } = useContext(UserContext);
    const [err, setErr] = useState("");
    const [domain, setDomain] = useState('');
    const [scanResults, setScanResults] = useState({});
    const [scanType, setScanType] = useState('Shallow');
    const [showDetails, setShowDetails] = useState(false);
    const [progress, setProgress] = useState(0);
    const [previousScans, setPreviousScans] = useState([]);

    const navigate = useNavigate();

    useEffect(() => {
        const getScanProgress = async () => {
            try {
                const token = Cookies.get("token");
                if (previousScans && previousScans.length > 0) {
                    const firstScanId = previousScans[0]._id;
                    await axios.get(
                        `http://localhost:8000/api/v1/scans/getScan/${firstScanId}`,
                        {
                            headers: {
                                Authorization: `Bearer ${token}`,
                            },
                        }
                    );
                }
                const response = await axios.get('http://localhost:8000/api/v1/scans/getScans', {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const { data } = response;
                // Only fetch details of the first scan if it exists
                // data.data is the array of scans
                // The code below previously attempted to set progress from a single endpoint, 
                // but the endpoint returns an array. If you want the first scan's progress:
                console.log(data);
                if (data && data.data && data.data.length > 0 && typeof data.data[0].progress === 'number') {
                    setProgress(data.data[0].progress);
                }
            } catch (error) {
                console.error('Error fetching scan progress:', error);
            }
        };

        const interval = setInterval(() => {
            if (progress < 100) {
                getScanProgress();
            } else {
                clearInterval(interval);
            }
        }, 5000);

        getPreviousScans();
        return () => clearInterval(interval);
    }, [progress]);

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

            // Only fetch details of the first scan if it exists
            if (response.data.data && response.data.data.length > 0) {
                const firstScanId = response.data.data[0]._id;
                await axios.get(
                    `http://localhost:8000/api/v1/scans/getScan/${firstScanId}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );
            }
        } catch (error) {
            console.error('Failed to fetch previous scans', error);
        }
    }

    const handleSubmit = async (event) => {
        event.preventDefault();
        const p = {
            target: domain,
            scanType
        };
        setProgress(0);
        const token = Cookies.get("token");
        try {
            await axios.post(
                "http://localhost:8000/api/v1/scans/initiateScan",
                p,
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            getPreviousScans();
        } catch (error) {
            // console.error('Failed to submit form', error.response?.data || error.message);
            setErr(error.response?.data.error || error.message);
        }
    };

    return (
        <Container>
            <h2 className='mt-4 mb-3'>New Scan</h2>
            <Row>
                <Col md={7}>
                    <div className='global-card'>
                        <Form onSubmit={handleSubmit}>
                            <div className='local-card'>
                                <Form.Group controlId="domainToScan" className='mb-3'>
                                    <Form.Label>Domain to Scan</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Enter domain here"
                                        value={domain}
                                        onChange={e => setDomain(e.target.value)}
                                        required
                                    />
                                    <Form.Text id="passwordHelpBlock" muted>
                                        E.g. scanme.nmap.org
                                    </Form.Text>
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
                                        Deep scan/Shallow scan
                                    </Form.Text>
                                </Form.Group>
                            </div>
                            <Button variant="primary" type="submit" className='mt-3 mb-4 start-scan-btn'>
                                Start Scan
                            </Button>
                        </Form>
                        <div className='local-card scan-progress'>
                            <h5 className='d-inline-block'>Scan Progress</h5>
                            {previousScans[0] && <h5 className='d-inline-block float-end'>{previousScans[0].progress}%</h5>}
                            {previousScans && previousScans.length > 0 && (
                                <ProgressBar animated now={previousScans[0].progress || 0} />
                            )}
                        </div>
                        {err !== "" && (<Alert variant='danger' className='mt-4'>
                            {err}
                        </Alert>)}
                    </div>
                </Col>
                <Col md={5}>
                    <div className='global-card'>
                        <Card>
                            <Card.Body>
                                <Card.Title>Support Area</Card.Title>
                                <Card.Text>
                                    <p><TargetIcon /> Enter the domain you'd like to scan.</p>
                                    <p><SecurityAuditIcon /> A shallow scan detects basic vulnerabilities.</p>
                                    <p><SecurityIcon /> A deep scan provides a comprehensive analysis.</p>
                                </Card.Text>
                            </Card.Body>
                        </Card>
                        <Card className="mt-3">
                            <Card.Body>
                                <Card.Title>Recent Scans</Card.Title>
                                {/* List recent scans */}
                                {previousScans && previousScans.map((previousScan) => (
                                    <div className='d-flex justify-content-between align-items-center  scan-progress' key={previousScan._id}>
                                        <span>{previousScan.target?.domainOrIP || 'Unknown Domain'}</span>
                                        {previousScan.progress === 100 ? (
                                            <Button variant="link" href={`/px-admin/results/${previousScan._id}`}>View results</Button>
                                        ) : (
                                            <ProgressBar style={{ "width": "30%", "display": "inline-block" }} animated now={previousScan.progress || 0} label={`${previousScan.progress}%`} />
                                        )}
                                        <span>
                                            <Button
                                                variant="link"
                                                onClick={() => {
                                                    setDomain(previousScan.target?.domainOrIP || '');
                                                    setScanType(previousScan.scanType || 'Shallow');
                                                }}
                                            >
                                                Rerun
                                            </Button>
                                        </span>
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
