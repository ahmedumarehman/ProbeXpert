import React from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import './About.css';

function About() {
    return (
        <div className="about-page">
            <Container fluid className="about-container py-5">
                <Row className="mb-5">
                    <Col lg={8} className="mx-auto">
                        <div className="about-header mb-5">
                            <h1 className="about-title">About Sentinal360</h1>
                            <div className="title-underline"></div>
                            <p className="about-subtitle">
                                A Final Year Project built to turn security findings into clear, actionable guidance.
                            </p>
                        </div>

                        <Card className="about-card mb-4">
                            <Card.Body className="p-5">
                                <h2 className="section-title mb-4">What Sentinal360 Does</h2>
                                <p className="section-text">
                                    Sentinal360 is a unified vulnerability assessment platform that brings together endpoint scanning,
                                    application security checks, DNS analysis, IP reputation lookups, and reporting into one dashboard.
                                    It is designed to help teams quickly understand risk without needing to read raw scan output.
                                </p>
                            </Card.Body>
                        </Card>

                        <Card className="about-card mb-4">
                            <Card.Body className="p-5">
                                <h2 className="section-title mb-4">Why We Built It</h2>
                                <p className="section-text">
                                    The platform was created to solve three problems that appear in traditional security tools:
                                </p>
                                <ul className="mission-list">
                                    <li><strong>Too much technical noise:</strong> raw scan logs are hard for non-technical users to read.</li>
                                    <li><strong>Scattered security data:</strong> findings are usually spread across multiple tools.</li>
                                    <li><strong>No simple priorities:</strong> teams need to know what to fix first.</li>
                                </ul>
                            </Card.Body>
                        </Card>

                        <Card className="about-card mb-4">
                            <Card.Body className="p-5">
                                <h2 className="section-title mb-4">Key Highlights</h2>
                                <Row className="feature-grid">
                                    <Col md={6} className="mb-3">
                                        <div className="feature-box">
                                            <h4>Unified Security View</h4>
                                            <p>One place to review endpoint, web, DNS, and reputation findings.</p>
                                        </div>
                                    </Col>
                                    <Col md={6} className="mb-3">
                                        <div className="feature-box">
                                            <h4>Plain-Language Reports</h4>
                                            <p>Findings are summarized so anyone can understand the risk.</p>
                                        </div>
                                    </Col>
                                    <Col md={6} className="mb-3">
                                        <div className="feature-box">
                                            <h4>Priority-Based Actions</h4>
                                            <p>Critical issues are highlighted first so fixes can start immediately.</p>
                                        </div>
                                    </Col>
                                    <Col md={6} className="mb-3">
                                        <div className="feature-box">
                                            <h4>PDF Export</h4>
                                            <p>Professional reports can be saved and shared with management.</p>
                                        </div>
                                    </Col>
                                </Row>
                            </Card.Body>
                        </Card>

                        <Card className="about-card">
                            <Card.Body className="p-5">
                                <h2 className="section-title mb-4">Project Focus</h2>
                                <p className="section-text">
                                    Sentinal360 focuses on making security findings easier to interpret, easier to share,
                                    and easier to act on for technical and non-technical audiences alike.
                                </p>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </Container>
        </div>
    );
}

export default About;
