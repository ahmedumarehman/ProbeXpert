import React, { useEffect, useState } from 'react';
import { Button, Col, Container, Row } from 'react-bootstrap';
import './DashboardContent.css';
import CircularProgress from '../CircularProgress/CircularProgress';
import NotificationCard from '../Notification/NotificationCard';
import { Box } from '@mui/material';
import { PieChart } from '@mui/x-charts/PieChart';
import ScanStatistics from '../ScanStatistics/ScanStatistics';
import axios from 'axios';
import Cookies from 'js-cookie';

function DashboardContent() {
  // State for data returned from the back-end
  const [scanProgress, setScanProgress] = useState(0); // Example placeholder
  const [notifications, setNotifications] = useState([]); // Example placeholder

  // State for vulnerabilities
  const [vulnerabilities, setVulnerabilities] = useState([
    { label: 'Critical', value: 0, color: '#CA4949' },
    { label: 'High', value: 0, color: '#9149CA' },
    { label: 'Medium', value: 0, color: '#498CCA' },
    { label: 'Low', value: 0, color: '#5AE257' },
  ]);

  // State for overall system overview
  const [systemOverview, setSystemOverview] = useState({
    totalIPsScanned: 0,
    totalVulnerabilities: 0,
    latestScanDate: '',
  });

  // Fetch data on mount
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = Cookies.get('token'); // If you’re using JWT in cookies
      const response = await axios.get(
        'http://localhost:8000/api/v1/results/dashboard',
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = response.data;
      // data example:
      // {
      //   totalIPsScanned: 92,
      //   vulnerabilities: {
      //     critical: 5,
      //     high: 8,
      //     medium: 15,
      //     low: 10,
      //     total: 38
      //   },
      //   latestScanDate: "2024-09-20T12:34:56.000Z"
      // }

      // Update vulnerabilities state for the PieChart
      setVulnerabilities([
        { label: 'Critical', value: data.vulnerabilities.critical, color: '#CA4949' },
        { label: 'High', value: data.vulnerabilities.high, color: '#9149CA' },
        { label: 'Medium', value: data.vulnerabilities.medium, color: '#498CCA' },
        { label: 'Low', value: data.vulnerabilities.low, color: '#5AE257' },
      ]);

      // Update system overview
      setSystemOverview({
        totalIPsScanned: data.totalIPsScanned,
        totalVulnerabilities: data.vulnerabilities.total,
        latestScanDate: data.latestScanDate,
      });
      

      // If your API returns notifications or scanProgress, set them here
      setNotifications(data.notifications || []);
      setScanProgress(data.scanProgress);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  // PieChart configuration
  const pieParams = {
    height: 200,
    margin: { right: 5 },
    slotProps: { legend: { hidden: true } },
  };

  return (
    <Container>
      <h2 className="mt-4 mb-3">Dashboard</h2>
      <Row>
        {/* Quick Actions */}
        <Col md={4}>
          <div className="global-card mt-3">
            <h3>Quick Actions Panel</h3>
            <Button className="quick-action-button first mb-4" href="/px-admin/scans/new-scan">
              Start Scan
            </Button>
            {/* <Button className="quick-action-button last" href="/px-admin/results/overview">
              View Results
            </Button> */}
          </div>
        </Col>

        {/* Scan in Progress */}
        <Col md={4}>
          <div className="global-card scan-in-progress mt-3">
            <h3 className="mb-5">Scan in Progress</h3>
            <CircularProgress
              darkColor="#8590C8"
              lightColor="#C2CAF2"
              percentage={scanProgress}
              radius={100}
              stroke={35}
              font_size="2rem"
            />
          </div>
        </Col>

        {/* Notifications */}
        <Col md={4}>
          <div className="global-card mt-3 notifications">
            <h3>Notifications and Alerts</h3>
            <div className="not-cards">
              {notifications.map((not, idx) => (
                <NotificationCard
                  key={idx}
                  label={not.label}
                  description={not.description}
                  type={not.type}
                />
              ))}
            </div>
          </div>
        </Col>

        {/* Detected Vulnerabilities (Pie Chart) */}
        <Col md={4}>
          <div className="global-card mt-3 notifications">
            <h3>Detected Vulnerabilities</h3>
            <Box flexGrow={1}>
              <PieChart
                series={[
                  {
                    data: vulnerabilities,
                    startAngle: 360,
                    endAngle: 0,
                    cornerRadius: 3,
                  },
                ]}
                {...pieParams}
              />
            </Box>
            <div className="severity-counts mt-4">
              <span className="severity critical">
                Critical: {vulnerabilities[0].value}
              </span>
              <span className="severity high">
                High: {vulnerabilities[1].value}
              </span>
              <span className="severity medium">
                Medium: {vulnerabilities[2].value}
              </span>
              <span className="severity low">
                Low: {vulnerabilities[3].value}
              </span>
            </div>
          </div>
        </Col>

        {/* System Overview */}
        <Col md={4}>
          <div className="global-card mt-3 notifications">
            <h3>System Overview</h3>
            <ScanStatistics
              totalIPsScanned={systemOverview.totalIPsScanned}
              totalVulnerabilities={systemOverview.totalVulnerabilities}
              latestScanDate={
                systemOverview.latestScanDate
                  ? new Date(systemOverview.latestScanDate).toLocaleString()
                  : 'N/A'
              }
            />
          </div>
        </Col>
      </Row>
    </Container>
  );
}

export default DashboardContent;
