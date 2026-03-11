import React, { useState } from 'react'
import { Card, Col, ListGroup, Row } from 'react-bootstrap'
import CircularProgress from '../CircularProgress/CircularProgress'
import { Bar } from 'react-chartjs-2';

function DNSResults({ scanResults }) {
    const [selectedRecordType, setSelectedRecordType] = useState(null);
    const chartOptions = {
        plugins: {
            tooltip: {
                enabled: true,
                callbacks: {
                    title: (tooltipItems) => {
                        return tooltipItems[0].label;
                    },
                    label: (tooltipItem) => {
                        setSelectedRecordType(tooltipItem.label);
                        return `Count: ${tooltipItem.raw}`;
                    }
                }
            },
            legend: {
                display: false
            },
            title: {
                display: true,
                text: 'DNS Record Types'
            },
        },
    };

    const chartData = {
        labels: [],
        datasets: [{
            label: '# of Records',
            data: [],
            backgroundColor: 'rgba(141, 170, 145, 0.5)',
        }]
    };

    if (scanResults) {
        const dnsRecords = scanResults.dnsHealth.Dns_Records;
        chartData.labels = Object.keys(dnsRecords);
        chartData.datasets[0].data = chartData.labels.map(label => dnsRecords[label].length);
    }
    return (
        <>
            <ListGroup variant="flush" className='mb-4'>
                <ListGroup.Item>Target: {scanResults.dnsHealth.Domain}</ListGroup.Item>
                <ListGroup.Item>Health Status: {scanResults.dnsHealth["Health_Status"]}</ListGroup.Item>
            </ListGroup>
            <Row>
                <Col md={4}>
                    <Card>
                        <Card.Header>DNS Health Score</Card.Header>
                        <Card.Body>
                            {scanResults && (
                                <CircularProgress darkColor="#8590C8" lightColor="#C2CAF2" percentage={scanResults.dnsHealth.Health_Score * 10} radius={100} stroke={35} font_size={"2rem"} />
                            )}
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={8}>
                    <Card>
                        <Card.Header>No. of DNS Records</Card.Header>
                        <Card.Body>
                            <Bar data={chartData} options={chartOptions} />
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
            {selectedRecordType && scanResults && (
                <Row className="mt-3">
                    <Col md={12}>
                        <Card>
                            <ListGroup variant="flush">
                                {scanResults.dnsHealth.Dns_Records[selectedRecordType].map((record, index) => (
                                    <ListGroup.Item key={index}>
                                        {record}
                                    </ListGroup.Item>
                                ))}
                            </ListGroup>
                        </Card>
                    </Col>
                </Row>
            )}
        </>
    )
}

export default DNSResults