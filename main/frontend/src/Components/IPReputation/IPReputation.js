import React, { useEffect, useState } from 'react';
import { Card, ListGroup, Row, Col, Table, Badge } from 'react-bootstrap';
import { Radar, Line } from 'react-chartjs-2';
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend, CategoryScale, LinearScale } from 'chart.js';
import { LineChart } from '@mui/x-charts';
import CircularProgress from '../CircularProgress/CircularProgress';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend, CategoryScale, LinearScale);

function IPReputation({ ipData }) {
    return (
        <Card className="mb-3">
            {ipData && <Card.Header>IP Reputation for {ipData.IP}</Card.Header>}
            <ListGroup variant="flush">
                {ipData && <ListGroup.Item>AbuseIPDB Score: {ipData.AbuseIPDB['Abuse Confidence Score']}</ListGroup.Item>}
                {ipData && <ListGroup.Item>ISP: {ipData.AbuseIPDB.ISP}</ListGroup.Item>}
                {ipData && <ListGroup.Item>Health Status: <Badge variant={ipData.Health_Score > 50 ? "danger" : "success"}>{ipData.Health_Status}</Badge></ListGroup.Item>}
                {ipData && <ListGroup.Item>Country: {ipData.AbuseIPDB['Country Name']}</ListGroup.Item>}
                {ipData && <ListGroup.Item>Last Reported: {ipData.AbuseIPDB['Last Reported At']}</ListGroup.Item>}
                <Row>
                    <Col md={6}>
                        <div className="p-3">
                            {ipData && <CircularProgress
                                lightColor={(100 - ipData.AbuseIPDB['Abuse Confidence Score'] > 60) ? "#cde4d0" : "#F1C3B6"}
                                darkColor={(100 - ipData.AbuseIPDB['Abuse Confidence Score'] > 60) ? "#8daa91" : "#E07A5F"}
                                percentage={100 - ipData.AbuseIPDB['Abuse Confidence Score']}
                                radius={150}
                                stroke={70}
                                font_size={"3rem"}
                            />}
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="p-3">
                            {ipData && ipData["Line Chart"] && <LineChart
                                xAxis={[{ data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }]}
                                series={[
                                    {
                                        data: ipData["Line Chart"],
                                    },
                                ]}
                                width={600}
                                height={400}
                                sx={{ "& .MuiChartsLegend-series text,.MuiChartsAxis-tickContainer text": { fill: "black !important" }, "& .MuiChartsAxis-line, .MuiChartsAxis-tick": { stroke: "black !important" } }}
                            />}
                        </div>
                    </Col>
                </Row>
            </ListGroup>
        </Card>
    );
}

export default IPReputation;
