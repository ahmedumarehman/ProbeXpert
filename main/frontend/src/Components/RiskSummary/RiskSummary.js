import React from 'react';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { BsArrowClockwise, BsBarChart, BsGraphUp, BsCloud } from 'react-icons/bs';
import './RiskSummary.css'; // Assuming you have a CSS file for custom styles

const RiskSummary = ({ scanResults }) => {
    return (
        <Container className="risk-summary-container">
            {/* Security Status Row */}
            <Row className="security-status-bar align-items-center">
                <Col md={8} className="status-text">
                    <p className="mb-0">
                        <span className="icon-circle">⚠️</span>
                        This organization is {scanResults && scanResults.endpointSecurity && scanResults.endpointSecurity["Overall Average Risk Factor (%)"].toFixed(2)} at risk
                    </p>
                </Col>
                <Col md={4} className="text-end">
                    <Button variant="link" href='/px-admin/scans/new-scan' className="action-btn">
                        <BsArrowClockwise /> Rescan
                    </Button>
                </Col>
            </Row>

            {/* Domain Info Row */}
            <Row className="domain-info-bar align-items-center">
                <Col md={8}>
                    <div className="domain-name">
                        {scanResults && <h5>nu.edu.pk</h5>}
                        <span className="badge bg-success">top-1M</span>
                    </div>
                </Col>
                <Col md={4} className="text-end">
                    <div className="last-scan">
                        <span>Last Scan Date</span>
                        {scanResults && <strong>{new Date(scanResults.updatedAt).toLocaleDateString()}</strong>}
                    </div>
                    <div className="domain-logo">
                        <BsBarChart />
                    </div>
                </Col>
            </Row>
        </Container>
    );
};

export default RiskSummary;
