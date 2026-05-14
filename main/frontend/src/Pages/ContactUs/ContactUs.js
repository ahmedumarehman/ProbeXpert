import React, { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import './ContactUs.css';

function ContactUs() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: ''
    });

    const [submitted, setSubmitted] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (formData.name && formData.email && formData.subject && formData.message) {
            setSubmitted(true);
            setFormData({
                name: '',
                email: '',
                subject: '',
                message: ''
            });
            setTimeout(() => setSubmitted(false), 5000);
        }
    };

    const contactEmails = [
        {
            email: 'i221580@nu.edu.pk',
        },
        {
            email: 'i221730@nu.edu.pk',
        },
        {
            email: 'i221578@nu.edu.pk',
        }
    ];

    return (
        <div className="contact-page">
            <Container fluid className="contact-container py-5">
                <Row className="mb-5">
                    <Col lg={10} className="mx-auto">
                        <div className="contact-header mb-5">
                            <h1 className="contact-title">Get in Touch</h1>
                            <div className="title-underline"></div>
                            <p className="contact-subtitle">Use these official team emails for project communication</p>
                        </div>

                        <Row className="g-4">
                            <Col lg={6}>
                                <Card className="contact-form-card">
                                    <Card.Body className="p-5">
                                        <h3 className="form-title mb-4">Send us a Message</h3>
                                        
                                        {submitted && (
                                            <Alert variant="success" className="mb-4">
                                                Thank you! Your message has been received. We'll get back to you soon.
                                            </Alert>
                                        )}

                                        <Form onSubmit={handleSubmit}>
                                            <Form.Group className="mb-4">
                                                <Form.Label className="form-label">Your Name</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="name"
                                                    placeholder="Enter your full name"
                                                    value={formData.name}
                                                    onChange={handleChange}
                                                    className="form-input"
                                                    required
                                                />
                                            </Form.Group>

                                            <Form.Group className="mb-4">
                                                <Form.Label className="form-label">Your Email</Form.Label>
                                                <Form.Control
                                                    type="email"
                                                    name="email"
                                                    placeholder="your@email.com"
                                                    value={formData.email}
                                                    onChange={handleChange}
                                                    className="form-input"
                                                    required
                                                />
                                            </Form.Group>

                                            <Form.Group className="mb-4">
                                                <Form.Label className="form-label">Subject</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="subject"
                                                    placeholder="What is this about?"
                                                    value={formData.subject}
                                                    onChange={handleChange}
                                                    className="form-input"
                                                    required
                                                />
                                            </Form.Group>

                                            <Form.Group className="mb-4">
                                                <Form.Label className="form-label">Message</Form.Label>
                                                <Form.Control
                                                    as="textarea"
                                                    name="message"
                                                    placeholder="Your message here..."
                                                    rows={5}
                                                    value={formData.message}
                                                    onChange={handleChange}
                                                    className="form-input"
                                                    required
                                                />
                                            </Form.Group>

                                            <Button type="submit" className="submit-btn w-100">
                                                Send Message
                                            </Button>
                                        </Form>
                                    </Card.Body>
                                </Card>
                            </Col>

                            <Col lg={6}>
                                <Card className="contact-info-card mb-4">
                                    <Card.Body className="p-5">
                                        <h3 className="info-title mb-4">Official Emails</h3>
                                        
                                        <div className="info-box mb-4">
                                            <h5 className="info-label">📍 Organization</h5>
                                            <p className="info-text">FAST - National University of Computer and Emerging Sciences</p>
                                        </div>

                                        <div className="info-box mb-4">
                                            <h5 className="info-label">📧 Team Emails</h5>
                                            <div className="email-list">
                                                {contactEmails.map((contact, index) => (
                                                    <div key={index} className="email-item">
                                                        <a href={`mailto:${contact.email}`} className="email-link">
                                                            {contact.email}
                                                        </a>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </Card.Body>
                                </Card>

                                <Card className="response-time-card">
                                    <Card.Body className="p-4">
                                        <h5 className="response-title">⏱️ Response Time</h5>
                                        <p className="response-text">
                                            We typically respond to all inquiries within 24-48 hours during business days.
                                        </p>
                                    </Card.Body>
                                </Card>
                            </Col>
                        </Row>
                    </Col>
                </Row>
            </Container>
        </div>
    );
}

export default ContactUs;
