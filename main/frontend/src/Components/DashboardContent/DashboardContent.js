import React, { useEffect, useState } from 'react';
import { Badge, Button, Col, Container, Row } from 'react-bootstrap';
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
  const [latestScanId, setLatestScanId] = useState('');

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
      const scansResponse = await axios.get(
        'http://localhost:8000/api/v1/scans/getScans',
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
      const scans = scansResponse?.data?.data || [];
      setLatestScanId(scans[0]?._id || '');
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

  const totalNotifications = notifications.length;
  const activeFindings = vulnerabilities.reduce((sum, v) => sum + v.value, 0);
  const criticalAndHigh = vulnerabilities[0].value + vulnerabilities[1].value;

  return (
    <Container fluid className="dashboard-content-page">
      <div className="global-card dashboard-hero mt-3">
        <div>
          <Badge bg="transparent" className="dashboard-hero-badge">Security Operations Center</Badge>
          <h2 className="mt-3 mb-2">Dashboard</h2>
          <p className="dashboard-hero-text mb-0">
            Review current scan posture, monitor high-severity findings, and jump straight to action with a cleaner operational overview.
          </p>
        </div>
        <div className="dashboard-hero-metrics">
          <div className="hero-metric-card">
            <span>Findings</span>
            <strong>{activeFindings}</strong>
          </div>
          <div className="hero-metric-card">
            <span>Critical + High</span>
            <strong>{criticalAndHigh}</strong>
          </div>
          <div className="hero-metric-card">
            <span>Alerts</span>
            <strong>{totalNotifications}</strong>
          </div>
        </div>
      </div>

      <Row>
        {/* Quick Actions */}
        <Col md={4}>
          <div className="global-card mt-3 dashboard-card quick-actions-card">
            <h3>Quick Actions</h3>
            <p className="dashboard-card-subtitle">Run a fresh assessment or move directly to results.</p>
            <Button className="quick-action-button first mb-3" href="/px-admin/scans/new-scan">
              Start New Scan
            </Button>
            <Button className="quick-action-button last" href={latestScanId ? `/px-admin/results/${latestScanId}` : '/px-admin/results/overview'}>
              Open Results Overview
            </Button>
          </div>
        </Col>

        {/* Scan in Progress */}
        <Col md={4}>
          <div className="global-card scan-in-progress mt-3 dashboard-card">
            <h3 className="mb-2">Live Scan Status</h3>
            <p className="dashboard-card-subtitle mb-4">Current orchestrator progress from active pipelines.</p>
            <CircularProgress
              darkColor="#8590C8"
              lightColor="#C2CAF2"
              percentage={scanProgress}
              radius={100}
              stroke={35}
              font_size="2rem"
            />
            <div className="scan-progress-label mt-4">
              <span>Status</span>
              <strong>{scanProgress >= 100 ? 'Completed' : scanProgress > 0 ? 'Running' : 'Idle'}</strong>
            </div>
          </div>
        </Col>

        {/* Notifications */}
        <Col md={4}>
          <div className="global-card mt-3 notifications dashboard-card">
            <h3>Notifications and Alerts</h3>
            <p className="dashboard-card-subtitle mb-3">Latest events requiring attention from scans and plugins.</p>
            <div className="not-cards">
              {notifications.length === 0 && (
                <div className="dashboard-empty">No alerts right now.</div>
              )}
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
          <div className="global-card mt-3 notifications dashboard-card">
            <h3>Detected Vulnerabilities</h3>
            <p className="dashboard-card-subtitle mb-3">Severity distribution across the latest analyzed assets.</p>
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
          <div className="global-card mt-3 notifications dashboard-card">
            <h3>System Overview</h3>
            <p className="dashboard-card-subtitle mb-3">Overall scan activity and latest platform health snapshot.</p>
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
