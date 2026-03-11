import React from 'react';
import { Container, Row, Col, Card, Table } from 'react-bootstrap';
import { PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const ScanHistory = () => {
    // Example data
    const scans = [
        { id: 1, domain: 'example.com', date: '2022-09-01', status: 'Completed', details: 'No issues found' },
        { id: 2, domain: 'testsite.com', date: '2022-09-05', status: 'Error', details: 'Timeout during scan' },
    ];

    const statusColors = { Completed: '#4CAF50', Error: '#F44336', Running: '#FFC107' };

    const scanStatusData = [
        { name: 'Completed', value: 10, fill: statusColors['Completed'] },
        { name: 'Error', value: 3, fill: statusColors['Error'] },
        { name: 'Running', value: 1, fill: statusColors['Running'] },
    ];

    return (
        <Container className='mt-4'>
            <Row>
                <Col md={8}>
                    <div className='global-card'>
                        <Card.Body>
                            <Card.Title>Scan History</Card.Title>
                            <Table striped bordered hover>
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Domain</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {scans.map((scan) => (
                                        <tr key={scan.id}>
                                            <td>{scan.id}</td>
                                            <td>{scan.domain}</td>
                                            <td>{scan.date}</td>
                                            <td>{scan.status}</td>
                                            <td>{scan.details}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </div>
                </Col>
                <Col md={4}>
                    <div className='global-card'>
                        <Card.Title>Scan Status Distribution</Card.Title>
                        <PieChart width={400} height={300}>
                            <Pie
                                data={scanStatusData}
                                cx={200}
                                cy={150}
                                labelLine={false}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            >
                                {scanStatusData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </div>
                </Col>
            </Row>
        </Container>
    );
}

export default ScanHistory;
