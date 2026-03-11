import React, { useContext, useState, useEffect } from 'react';
import {
    Container,
    Row,
    Col,
    Form,
    Button,
    Table,
    Alert
} from 'react-bootstrap';
import axios from 'axios';
import Cookies from 'js-cookie';
import { UserContext } from '../../Contexts/UserProvider';
import { useNavigate } from 'react-router-dom';

function Plugins() {
    const { user } = useContext(UserContext);
    const token = Cookies.get('token');
    const navigate = useNavigate();
    const samplePlugins = [
        {
            id: 1,
            name: "OpenVAS",
            version: "1.0.0",
            author: "Muhammad Faheem",
            description: "Extensive vulnerability scanner for Endpoint security",
            active: true,
        },
        {
            id: 2,
            name: "ZAP Proxy",
            version: "1.1.0",
            author: "Muhammad Faheem",
            description: "Application vulnerability scanning.",
            active: false
        }
    ];


    // Example state for installed plugins
    const [plugins, setPlugins] = useState([]);
    const [bulkAction, setBulkAction] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState('');

    // Fetch installed plugins on mount (example)
    useEffect(() => {
        const fetchPlugins = async () => {
            try {
                const resp = await axios.get('http://139.59.54.146:8000/api/v1/plugins', {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
                setPlugins(resp.data.plugins || []);
            } catch (err) {
                setError(err.response?.data?.error || err.message);
            }
        };

        fetchPlugins();
    }, [token]);

    // Handler for “Bulk actions > Apply”
    const handleBulkApply = () => {
        // e.g., Deactivate or Delete selected plugins
        // Implement your logic based on `bulkAction` (Deactivate, Delete, etc.)
        console.log('Applying bulk action:', bulkAction);
    };

    return (
        <Container>
            <h2 className="mt-4 mb-3">Plugins
                <Button className='button-get-started' onClick={() => navigate('/px-admin/plugins/add-plugin')}>
                    Add New
                </Button>
            </h2>

            {/* Global card around the listing */}
            <div className="global-card">
                {/* Top row for Bulk Actions and Search */}
                <div className="local-card mb-3">
                    <Row className='mb-3'>
                        <Col md={6}>
                            <Form.Group className="d-flex align-items-center">
                                <Form.Select
                                    style={{ maxWidth: '200px' }}
                                    value={bulkAction}
                                    onChange={(e) => setBulkAction(e.target.value)}
                                    className="me-2"
                                >
                                    <option value="">Bulk actions</option>
                                    <option value="deactivate">Deactivate</option>
                                    <option value="delete">Delete</option>
                                </Form.Select>
                                <Button className='button-get-started' onClick={handleBulkApply}>
                                    Apply
                                </Button>
                            </Form.Group>
                        </Col>

                        <Col md={6} className="text-end">
                            <Form.Control
                                type="text"
                                placeholder="Search installed plugins…"
                                style={{ maxWidth: '250px', display: 'inline-block' }}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </Col>
                    </Row>
                    {error && <Alert variant="danger">{error}</Alert>}

                    <Table responsive hover>
                        <thead>
                            <tr>
                                <th>
                                    {/* Master checkbox for all */}
                                    <Form.Check type="checkbox" />
                                </th>
                                <th>Plugin</th>
                                <th>Description</th>
                            </tr>
                        </thead>
                        <tbody>
                            {samplePlugins
                                .filter((p) =>
                                    p.name.toLowerCase().includes(searchTerm.toLowerCase())
                                )
                                .map((plugin) => (
                                    <tr key={plugin.id}>
                                        <td>
                                            <Form.Check type="checkbox" />
                                        </td>
                                        <td>
                                            {/* Plugin Name / Quick Actions */}
                                            <strong>{plugin.name}</strong>
                                            <div className="text-muted">
                                                Version {plugin.version} | By {plugin.author}
                                                {' | '}
                                                {/* Example quick links */}
                                                {plugin.active ? (
                                                    <a href="#deactivate" className="me-2">
                                                        Deactivate
                                                    </a>
                                                ) : (
                                                    <a href="#activate" className="me-2">
                                                        Activate
                                                    </a>
                                                )}
                                                <a href="#delete" className="me-2">
                                                    Delete
                                                </a>
                                                {plugin.updateAvailable && (
                                                    <span className="text-danger">
                                                        {' '}
                                                        | Update Required
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <p>{plugin.description}</p>
                                            {plugin.updateAvailable && (
                                                <div className="alert alert-warning p-2">
                                                    There is a new version of <strong>{plugin.name}</strong> available.{' '}
                                                    <a href="#view-details">View version {plugin.newVersion} details</a>{' '}
                                                    or <a href="#update-now">update now</a>.
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </Table>
                </div>
            </div>
        </Container>
    );
}

export default Plugins;
