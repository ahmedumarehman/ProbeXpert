import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Modal,
  Alert,
  Card,
  Badge,
  InputGroup,
  Dropdown
} from 'react-bootstrap';
import axios from 'axios';
import Cookies from 'js-cookie';
import { Link } from 'react-router-dom';
import { FaSearch, FaFilter, FaDownload, FaPlus, FaChartLine, FaShieldAlt, FaBuilding } from 'react-icons/fa';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import './Companies.css';

const validateDomainOrIp = (value) => {
  const target = value.trim().toLowerCase();
  const domainRegex = /^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,63}$/i;
  const ipRegex = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

  if (!target) return 'Enter a domain or IP address.';
  if (!domainRegex.test(target) && !ipRegex.test(target)) {
    return 'Use a valid target like nadra.gov.pk or 8.8.8.8.';
  }
  return '';
};

function Companies() {
  const [companies, setCompanies] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [newCompanyDomain, setNewCompanyDomain] = useState('');
  const [error, setError] = useState('');
  const [scanPrompt, setScanPrompt] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [addValidationError, setAddValidationError] = useState('');
  const [isAddingCompany, setIsAddingCompany] = useState(false);

  // Fetch companies (targets) from API
  const fetchCompanies = async () => {
    try {
      const token = Cookies.get('token');
      const res = await axios.get('http://localhost:8000/api/v1/targets', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCompanies(res.data.data || []);
    } catch (err) {
      console.error('Error fetching companies:', err);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  // Handle the Add Company flow
  const handleAddCompany = async () => {
    setError('');
    setScanPrompt('');
    const validation = validateDomainOrIp(newCompanyDomain);
    setAddValidationError(validation);
    if (validation) return;

    try {
      setIsAddingCompany(true);
      const token = Cookies.get('token');
      const res = await axios.post(
        'http://localhost:8000/api/v1/targets',
        {
          domain: newCompanyDomain.trim().toLowerCase(),
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      // On success, close modal, clear inputs and refresh the companies list
      setShowAddModal(false);
      setNewCompanyDomain('');
      setAddValidationError('');
      fetchCompanies();
    } catch (err) {
      // If target already exists, backend returns 409 with a scanUrl
      if (err.response && err.response.status === 409) {
        setScanPrompt(err.response.data.scanUrl);
      } else {
        setError(err.response?.data?.error || 'Failed to add company');
      }
    } finally {
      setIsAddingCompany(false);
    }
  };

  const handleDeleteResult = async (scanId, companyName) => {
    const confirmed = window.confirm(`Delete the saved result for ${companyName}? This will remove the scan from the list.`);
    if (!confirmed) return;

    try {
      const token = Cookies.get('token');
      await axios.delete(`http://localhost:8000/api/v1/scans/deleteScan/${scanId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCompanies((prev) => prev.filter((company) => company.results !== scanId));
      await fetchCompanies();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete result');
    }
  };

  // Compute summary stats dynamically
  const totalVendors = companies.length;
  const monitoredVendors = companies.length;
  const maxVendorsAllowed = 10;
  const openSlots = maxVendorsAllowed - totalVendors;
  const averageRisk = companies.length
    ? (companies.reduce((sum, company) => sum + (company.riskFactors?.overall || 0), 0) / companies.length) * 10
    : 0;

  const getRiskColor = (risk) => {
    if (risk >= 70) return '#dc3545';
    if (risk >= 30) return '#ffc107';
    return '#28a745';
  };

  const filteredCompanies = companies.filter((c) => {
    const matchesSearch = c.domainOrIP.toLowerCase().includes(searchInput.toLowerCase());
    const matchesFilter = filterStatus === 'all' || 
      (filterStatus === 'high-risk' && c.riskFactors?.overall >= 70) ||
      (filterStatus === 'medium-risk' && c.riskFactors?.overall >= 30 && c.riskFactors?.overall < 70) ||
      (filterStatus === 'low-risk' && c.riskFactors?.overall < 30);
    return matchesSearch && matchesFilter;
  });

  return (
    <Container fluid className="companies-container">
      <Row className="mb-4">
        <Col>
          <div className="companies-hero global-card mt-3">
            <div>
              <Badge bg="transparent" className="companies-hero-badge">Vendor Attack Surface</Badge>
              <h2 className="mt-3 mb-2">Companies Dashboard</h2>
              <p className="companies-hero-text mb-0">
                Monitor vendor exposure, prioritize by risk, and jump to findings with a cleaner, actionable view.
              </p>
            </div>
          </div>
        </Col>
      </Row>

      {/* Stats Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="stats-card">
            <Card.Body>
              <div className="d-flex align-items-center">
                <div className="stats-icon">
                  <FaBuilding />
                </div>
                <div>
                  <h6 className="mb-0">Total Vendors</h6>
                  <h3 className="mb-0">{totalVendors}</h3>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stats-card">
            <Card.Body>
              <div className="d-flex align-items-center">
                <div className="stats-icon">
                  <FaShieldAlt />
                </div>
                <div>
                  <h6 className="mb-0">Monitored</h6>
                  <h3 className="mb-0">{monitoredVendors}</h3>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stats-card">
            <Card.Body>
              <div className="d-flex align-items-center">
                <div className="stats-icon">
                  <FaChartLine />
                </div>
                <div>
                  <h6 className="mb-0">Avg Risk</h6>
                  <h3 className="mb-0">{averageRisk.toFixed(1)}%</h3>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stats-card">
            <Card.Body>
              <div className="d-flex align-items-center">
                <div className="stats-icon">
                  <FaPlus />
                </div>
                <div>
                  <h6 className="mb-0">Open Slots</h6>
                  <h3 className="mb-2">{openSlots > 0 ? openSlots : 0}</h3>
                  <Button variant="primary" onClick={() => setShowAddModal(true)}>
                    Add Company
                  </Button>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Search and Filter Section */}
      <Card className="mb-4 search-filter-card">
        <Card.Body>
          <Row className="align-items-center">
            <Col md={4}>
              <InputGroup>
                <InputGroup.Text>
                  <FaSearch />
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Search companies..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={4}>
              <Dropdown>
                <Dropdown.Toggle variant="outline-secondary">
                  <FaFilter className="me-2" />
                  Filter by Risk
                </Dropdown.Toggle>
                <Dropdown.Menu>
                  <Dropdown.Item onClick={() => setFilterStatus('all')}>All</Dropdown.Item>
                  <Dropdown.Item onClick={() => setFilterStatus('high-risk')}>High Risk</Dropdown.Item>
                  <Dropdown.Item onClick={() => setFilterStatus('medium-risk')}>Medium Risk</Dropdown.Item>
                  <Dropdown.Item onClick={() => setFilterStatus('low-risk')}>Low Risk</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </Col>
            <Col md={4} className="text-end">
              <Button variant="outline-secondary">
                <FaDownload className="me-2" />
                Export
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Companies Grid */}
      <Row>
        {filteredCompanies.length === 0 ? (
          <Col>
            <Card className="text-center p-5 company-card">
              <h4>No companies found</h4>
              <p className="text-muted">
                Would you like to scan a domain?{' '}
                <Link to="/px-admin/scans/new-scan">Click here to start a scan</Link>
              </p>
            </Card>
          </Col>
        ) : (
          filteredCompanies.map((company) => (
            <Col md={6} lg={4} key={company._id} className="mb-4">
              <Card className="company-card h-100">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <h5 className="mb-0">{company.domainOrIP}</h5>
                    <Badge bg="secondary">
                      {company.lastScanDate
                        ? new Date(company.lastScanDate).toLocaleDateString()
                        : 'N/A'}
                    </Badge>
                  </div>
                  
                  {company && (
                    <div className="risk-section mb-3">
                      <div className="d-flex align-items-center justify-content-center mb-2">
                        <div style={{ width: 80, height: 80 }}>
                          <CircularProgressbar
                            value={company.riskFactors?.overall * 10 || 0}
                            text={`${(company.riskFactors?.overall * 10 || 0).toFixed(1)}%`}
                            styles={buildStyles({
                              pathColor: getRiskColor(company.riskFactors?.overall * 10 || 0),
                              textColor: getRiskColor(company.riskFactors?.overall * 10 || 0),
                            })}
                          />
                        </div>
                      </div>
                      <div className="risk-label-wrap">
                        <Badge bg="transparent" className={`risk-chip ${(company.riskFactors?.overall || 0) >= 7 ? 'high' : (company.riskFactors?.overall || 0) >= 3 ? 'medium' : 'low'}`}>
                          {(company.riskFactors?.overall || 0) >= 7 ? 'High Risk' : (company.riskFactors?.overall || 0) >= 3 ? 'Medium Risk' : 'Low Risk'}
                        </Badge>
                      </div>
                    </div>
                  )}
                  
                  <div className="d-grid">
                    {company.results && (
                      <div className="company-action-row">
                        <Button variant="outline-primary" as={Link} to={`/px-admin/results/${company.results}`}>
                          View Results
                        </Button>
                        <Button
                          variant="outline-danger"
                          onClick={() => handleDeleteResult(company.results, company.domainOrIP)}
                        >
                          Delete Results
                        </Button>
                      </div>
                    )}
                    {!company.results && (
                      <Button variant="outline-secondary" as={Link} to="/px-admin/scans/new-scan">
                        Start First Scan
                      </Button>
                    )}
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))
        )}
      </Row>

      {/* Add Company Modal */}
      <Modal show={showAddModal} onHide={() => setShowAddModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Add New Company</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3">
            <Form.Label>Company Domain</Form.Label>
            <Form.Control
              type="text"
              placeholder="Enter domain (e.g. example.com)"
              value={newCompanyDomain}
              onChange={(e) => {
                const value = e.target.value;
                setNewCompanyDomain(value);
                if (addValidationError) setAddValidationError(validateDomainOrIp(value));
              }}
              required
            />
            {addValidationError && <div className="add-company-error">{addValidationError}</div>}
          </Form.Group>
          {error && <Alert variant="danger">{error}</Alert>}
          {scanPrompt && (
            <Alert variant="warning">
              Target already exists.{' '}
              <Link to="/px-admin/scans/new-scan">Click here to scan this domain</Link>
            </Alert>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleAddCompany} disabled={isAddingCompany}>
            {isAddingCompany ? 'Adding...' : 'Add Company'}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default Companies;
