import React from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import './Partners.css';

function Partners() {
    const partners = [
        {
            name: 'Ahmed Umar',
            id: 'i22-1580',
            email: 'i221580@nu.edu.pk',
            role: 'Team Member'
        },
        {
            name: 'Syed Fassih',
            id: 'i22-1730',
            email: 'i221730@nu.edu.pk',
            role: 'Team Member'
        },
        {
            name: 'Ahmed Shahzad',
            id: 'i22-1578',
            email: 'i221578@nu.edu.pk',
            role: 'Team Member'
        }
    ];

    return (
        <div className="partners-page">
            <Container fluid className="partners-container py-5">
                <Row className="mb-5">
                    <Col lg={10} className="mx-auto">
                        <div className="partners-header mb-5">
                            <h1 className="partners-title">Team Members</h1>
                            <div className="title-underline"></div>
                            <p className="partners-subtitle">Project partners and official university identifiers</p>
                        </div>

                        <Row className="partners-grid">
                            {partners.map((partner, index) => (
                                <Col lg={4} md={6} sm={12} key={index} className="mb-4">
                                    <Card className="partner-card">
                                        <Card.Body className="d-flex flex-column h-100">
                                            <div className="partner-avatar">
                                                <div className="avatar-initials">
                                                    {partner.name.split(' ').map(n => n[0]).join('')}
                                                </div>
                                            </div>

                                            <h3 className="partner-name">{partner.name}</h3>
                                            <p className="partner-id">{partner.id}</p>
                                            <p className="partner-role">{partner.role}</p>
                                            <p className="partner-bio">University email and FYP project contact information.</p>

                                            <div className="partner-footer mt-auto">
                                                <a href={`mailto:${partner.email}`} className="partner-email">
                                                    <span className="email-icon">✉</span>
                                                    {partner.email}
                                                </a>
                                            </div>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            ))}
                        </Row>

                        <Card className="team-info-card mt-5">
                            <Card.Body className="p-5">
                                <h2 className="section-title mb-4">Team Details</h2>
                                <p className="section-text">
                                    Ahmed Umar (i22-1580), Syed Fassih (i22-1730), and Ahmed Shahzad (i22-1578) are the team
                                    members behind Sentinal360.
                                </p>
                                <p className="section-text">
                                    This page lists the official partner names and IDs used for the project submission and
                                    contact details.
                                </p>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </Container>
        </div>
    );
}

export default Partners;
