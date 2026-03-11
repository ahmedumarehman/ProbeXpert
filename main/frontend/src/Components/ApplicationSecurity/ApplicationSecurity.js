import React, { useContext, useState } from 'react';
import { Accordion, Card, Table, Badge } from 'react-bootstrap';

function ApplicationSecurity({ scanId }) {

    return (
        <div className="container mt-3">
            <iframe title='application-results' src="http://localhost:3000/d/aeer5uzx6bvuoc/new-dashboard-2?orgId=1&var-bearerToken=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY3YzY5YzZiMzJkYWYxOTQ4ZGYzMGViYSIsImlhdCI6MTc0MTA2OTQyMCwiZXhwIjoxNzQxMTU1ODIwfQ.tviwT8xCixGuu6sFOS8ZpeFPbMg6-Eoy8j5h-9Ac2HE&var-scanId=679e06304d29f5ae9e7b21b3&from=now-6h&to=now&timezone=browser&kiosk" width="100%" height="300" frameborder="0"></iframe>
            {/* <Accordion defaultActiveKey="0">
                {scanResults.site.map((site, index) => (
                    <Card key={index}>
                        <Accordion.Collapse eventKey={String(index)}>
                            <Card.Body>
                                <Table striped bordered hover size="sm">
                                    <thead>
                                        <tr>
                                            <th>Alert</th>
                                            <th>Risk</th>
                                            <th>Confidence</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {site.alerts.map((alert, alertIndex) => (
                                            <>
                                                <tr key={alertIndex} onClick={() => handleRowClick(alertIndex)}>
                                                    <td>{alert.alert}</td>
                                                    <td>
                                                        <Badge variant={alert.riskcode <= "2" ? "warning" : (alert.riskcode === "3" ? "danger" : "secondary")}>{alert.riskdesc}</Badge>
                                                    </td>
                                                    <td>{(alert.confidence === "0" ? "Low" : (alert.confidence === "1" ? "Medium" : (alert.confidence >= "2" ? "High" : "Unknown")))}</td>
                                                </tr>
                                                {activeIndices.includes(alertIndex) && (
                                                    <>
                                                        <tr>
                                                            <th>Description</th>
                                                            <th>Solution</th>
                                                            <th>Instances</th>
                                                        </tr>
                                                        <tr>
                                                            <td dangerouslySetInnerHTML={{ __html: alert.desc }} />
                                                            <td dangerouslySetInnerHTML={{ __html: alert.solution }} />
                                                            <td>
                                                                {alert.instances.map((instance, instanceIndex) => (
                                                                    <div key={instanceIndex}>
                                                                        URI: {instance.uri}<br />
                                                                        Method: {instance.method}<br />
                                                                        Evidence: {instance.evidence}
                                                                    </div>
                                                                ))}
                                                            </td>
                                                        </tr>
                                                    </>
                                                )}
                                            </>
                                        ))}
                                    </tbody>
                                </Table>
                            </Card.Body>
                        </Accordion.Collapse>
                    </Card>
                ))}
            </Accordion> */}
        </div>
    );
}

export default ApplicationSecurity;
