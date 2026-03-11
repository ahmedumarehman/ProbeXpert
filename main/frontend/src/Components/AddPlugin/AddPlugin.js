import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../../Contexts/UserProvider';
import {
    Form,
    Alert,
    Button,
    Card,
    Col,
    Container,
    Row,
    Accordion,
    InputGroup
} from 'react-bootstrap';
import axios from 'axios';
import Cookies from 'js-cookie';

function AddPlugin({ pluginMetaData }) {
    const { user } = useContext(UserContext);
    const navigate = useNavigate();

    // Basic plugin metadata
    const [pluginMeta, setPluginMeta] = useState(
        pluginMetaData || {
            name: '',
            description: '',
            version: '',
            author: '',
            pluginType: 'application'
        }
    );

    // Docker settings
    const [dockerOption, setDockerOption] = useState('registry'); // 'registry' or 'local'
    const [dockerImage, setDockerImage] = useState('');
    const [dockerRegistryType, setDockerRegistryType] = useState('dockerhub');
    const [dockerUsername, setDockerUsername] = useState('');
    const [dockerPassword, setDockerPassword] = useState('');
    const [localFile, setLocalFile] = useState(null);

    // Advanced plugin settings
    const [envVars, setEnvVars] = useState([{ key: '', value: '' }]);
    const [resourceLimits, setResourceLimits] = useState({ cpu: '', memory: '' });
    const [tags, setTags] = useState('');

    const [err, setErr] = useState('');

    // Handle changes for basic plugin fields
    const handleMetaChange = (e) => {
        setPluginMeta({ ...pluginMeta, [e.target.name]: e.target.value });
    };

    // Environment variables
    const handleEnvVarChange = (index, field, value) => {
        const newEnvVars = [...envVars];
        newEnvVars[index][field] = value;
        setEnvVars(newEnvVars);
    };

    const addEnvVar = () => {
        setEnvVars([...envVars, { key: '', value: '' }]);
    };

    const removeEnvVar = (index) => {
        const newEnvVars = envVars.filter((_, i) => i !== index);
        setEnvVars(newEnvVars);
    };

    // Submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErr('');

        // Convert comma‐separated tags to array
        const tagArray = tags
            .split(',')
            .map((t) => t.trim())
            .filter((t) => !!t);

        const token = Cookies.get('token');

        // Build final data object
        const postData = {
            ...pluginMeta,
            dockerOption,
            dockerImage,
            dockerRegistryType,
            dockerUsername,
            dockerPassword,
            // If localFile uploading is actually implemented, you'd handle it here
            // with multipart/form-data, not pure JSON.
            envVars,
            resourceLimits,
            tags: tagArray,
        };

        try {
            // Example endpoint — adjust as needed
            const resp = await axios.post('http://localhost:8000/api/v1/plugins', postData, {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
            });

            console.log('Plugin added:', resp.data);
            // navigate('/plugins'); // or show a success message
        } catch (error) {
            console.error(error);
            setErr(error.response?.data?.error || error.message);
        }
    };

    return (
        <Container>
            <h2 className="mt-4 mb-3">Add Plugin</h2>

            {/* Single form wrapping both columns */}
            <Form onSubmit={handleSubmit}>
                <Row>
                    {/* Left Column: Plugin Meta & Docker Info */}
                    <Col md={7}>
                        <div className='global-card'>
                            {/* Plugin Meta Data Card */}
                            <div className='local-card mb-4'>
                                <h4>Plugin Meta Data</h4>
                                <hr />
                                {/* Name */}
                                <Form.Group as={Row} controlId="pluginName" className="mb-3">
                                    <Form.Label column sm="3"><strong>Name</strong></Form.Label>
                                    <Col sm="9">
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            placeholder="Enter plugin name"
                                            value={pluginMeta.name}
                                            onChange={handleMetaChange}
                                            required
                                        />
                                    </Col>
                                </Form.Group>

                                {/* Description */}
                                <Form.Group as={Row} controlId="pluginDescription" className="mb-3">
                                    <Form.Label column sm="3"><strong>Description</strong></Form.Label>
                                    <Col sm="9">
                                        <Form.Control
                                            as="textarea"
                                            rows={2}
                                            name="description"
                                            placeholder="Enter description"
                                            value={pluginMeta.description}
                                            onChange={handleMetaChange}
                                            required
                                        />
                                    </Col>
                                </Form.Group>

                                {/* Author */}
                                <Form.Group as={Row} controlId="pluginAuthor" className="mb-3">
                                    <Form.Label column sm="3"><strong>Author</strong></Form.Label>
                                    <Col sm="9">
                                        <Form.Control
                                            type="text"
                                            name="author"
                                            placeholder="Enter author name"
                                            value={pluginMeta.author}
                                            onChange={handleMetaChange}
                                            required
                                        />
                                    </Col>
                                </Form.Group>

                                {/* Version */}
                                <Form.Group as={Row} controlId="pluginVersion" className="mb-3">
                                    <Form.Label column sm="3"><strong>Version</strong></Form.Label>
                                    <Col sm="9">
                                        <Form.Control
                                            type="text"
                                            name="version"
                                            placeholder="Enter version"
                                            value={pluginMeta.version}
                                            onChange={handleMetaChange}
                                            required
                                        />
                                    </Col>
                                </Form.Group>

                                {/* Plugin Type */}
                                <Form.Group as={Row} controlId="pluginType" className="mb-3">
                                    <Form.Label column sm="3"><strong>Plugin Type</strong></Form.Label>
                                    <Col sm="9">
                                        <Form.Select
                                            name="pluginType"
                                            value={pluginMeta.pluginType}
                                            onChange={handleMetaChange}
                                        >
                                            <option value="application">Application Scanning</option>
                                            <option value="endpoint">Endpoint Scanning</option>
                                            <option value="network">Network Scanning</option>
                                            <option value="dns">DNS Health</option>
                                            <option value="ipreputation">IP Reputation</option>
                                        </Form.Select>
                                    </Col>
                                </Form.Group>
                            </div>

                            {/* Docker Image Source Card */}
                            <div className="local-card">
                                <h4>Docker Image Source</h4>
                                <hr />

                                {/* Radio for Pulling from Registry */}
                                <Form.Group as={Row} controlId="dockerOptionRegistry" className="mb-3">
                                    <Form.Label column sm="3">
                                        <strong>Option</strong>
                                    </Form.Label>
                                    <Col sm="9">
                                        <Form.Check
                                            type="radio"
                                            label="Pull from Registry"
                                            name="dockerOption"
                                            id="dockerRegistry"
                                            checked={dockerOption === 'registry'}
                                            onChange={() => setDockerOption('registry')}
                                        />
                                    </Col>
                                </Form.Group>

                                {dockerOption === 'registry' && (
                                    <>
                                        <Form.Group as={Row} controlId="dockerImage" className="mb-3">
                                            <Form.Label column sm="3">
                                                <strong>Image Tag</strong>
                                            </Form.Label>
                                            <Col sm="9">
                                                <Form.Control
                                                    type="text"
                                                    placeholder="myrepo/nmap:latest"
                                                    value={dockerImage}
                                                    onChange={(e) => setDockerImage(e.target.value)}
                                                />
                                            </Col>
                                        </Form.Group>

                                        <Form.Group as={Row} controlId="registryType" className="mb-3">
                                            <Form.Label column sm="3">
                                                <strong>Registry Type</strong>
                                            </Form.Label>
                                            <Col sm="9">
                                                <Form.Select
                                                    value={dockerRegistryType}
                                                    onChange={(e) => setDockerRegistryType(e.target.value)}
                                                >
                                                    <option value="dockerhub">Docker Hub</option>
                                                    <option value="ghcr">GitHub Container Registry</option>
                                                    <option value="private">Private Registry</option>
                                                </Form.Select>
                                            </Col>
                                        </Form.Group>

                                        <Form.Group as={Row} controlId="dockerUsername" className="mb-3">
                                            <Form.Label column sm="3">
                                                <strong>Username</strong>
                                            </Form.Label>
                                            <Col sm="9">
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Enter username"
                                                    value={dockerUsername}
                                                    onChange={(e) => setDockerUsername(e.target.value)}
                                                />
                                            </Col>
                                        </Form.Group>

                                        <Form.Group as={Row} controlId="dockerPassword" className="mb-3">
                                            <Form.Label column sm="3">
                                                <strong>Password/Token</strong>
                                            </Form.Label>
                                            <Col sm="9">
                                                <Form.Control
                                                    type="password"
                                                    placeholder="Enter password/token"
                                                    value={dockerPassword}
                                                    onChange={(e) => setDockerPassword(e.target.value)}
                                                />
                                            </Col>
                                        </Form.Group>
                                    </>
                                )}

                                {/* Radio for Uploading Local Docker Image */}
                                <Form.Group as={Row} controlId="dockerOptionLocal" className="mb-3">
                                    <Form.Label column sm="3">
                                        <strong>Option</strong>
                                    </Form.Label>
                                    <Col sm="9">
                                        <Form.Check
                                            type="radio"
                                            label="Upload Local Docker Image"
                                            name="dockerOption"
                                            id="dockerLocal"
                                            checked={dockerOption === 'local'}
                                            onChange={() => setDockerOption('local')}
                                        />
                                    </Col>
                                </Form.Group>

                                {dockerOption === 'local' && (
                                    <Form.Group as={Row} controlId="localFile" className="mb-3">
                                        <Form.Label column sm="3">
                                            <strong>Local Image</strong>
                                        </Form.Label>
                                        <Col sm="9">
                                            <Form.Control
                                                type="file"
                                                onChange={(e) => setLocalFile(e.target.files[0])}
                                            />
                                        </Col>
                                    </Form.Group>
                                )}
                            </div>
                        </div>

                        {err !== '' && (
                            <Alert variant="danger" className="mt-4">
                                {err}
                            </Alert>
                        )}
                    </Col>

                    {/* Right Column: Advanced Settings */}
                    <Col md={5}>
                        <div className="global-card">
                            <Accordion>
                                <Accordion.Item eventKey="0">
                                    <Accordion.Header>
                                        <h4 className="mb-0">Advance Plugin Settings</h4>
                                    </Accordion.Header>
                                    <Accordion.Body>
                                        <h5>Environment Variables</h5>
                                        {envVars.map((item, index) => (
                                            <Form.Group as={Row} className="mb-2" key={index}>
                                                <Form.Label column sm="3">
                                                    <strong>Variable {index + 1}</strong>
                                                </Form.Label>
                                                <Col sm="9">
                                                    <InputGroup>
                                                        <Form.Control
                                                            placeholder="KEY"
                                                            value={item.key}
                                                            onChange={(e) =>
                                                                handleEnvVarChange(index, 'key', e.target.value)
                                                            }
                                                        />
                                                        <Form.Control
                                                            placeholder="Value"
                                                            value={item.value}
                                                            onChange={(e) =>
                                                                handleEnvVarChange(index, 'value', e.target.value)
                                                            }
                                                        />
                                                        <Button
                                                            variant="outline-danger"
                                                            onClick={() => removeEnvVar(index)}
                                                        >
                                                            X
                                                        </Button>
                                                    </InputGroup>
                                                </Col>
                                            </Form.Group>
                                        ))}
                                        <Button variant="outline-primary" size="sm" onClick={addEnvVar}>
                                            + Add Variable
                                        </Button>

                                        <hr />

                                        <h5>Resource Limits</h5>
                                        <Form.Group as={Row} className="mb-3">
                                            <Form.Label column sm="3">
                                                <strong>CPU (cores)</strong>
                                            </Form.Label>
                                            <Col sm="9">
                                                <Form.Control
                                                    type="text"
                                                    placeholder="e.g. 0.5"
                                                    value={resourceLimits.cpu}
                                                    onChange={(e) =>
                                                        setResourceLimits({ ...resourceLimits, cpu: e.target.value })
                                                    }
                                                />
                                            </Col>
                                        </Form.Group>

                                        <Form.Group as={Row} className="mb-3">
                                            <Form.Label column sm="3">
                                                <strong>Memory (MB)</strong>
                                            </Form.Label>
                                            <Col sm="9">
                                                <Form.Control
                                                    type="text"
                                                    placeholder="e.g. 256"
                                                    value={resourceLimits.memory}
                                                    onChange={(e) =>
                                                        setResourceLimits({
                                                            ...resourceLimits,
                                                            memory: e.target.value,
                                                        })
                                                    }
                                                />
                                            </Col>
                                        </Form.Group>
                                    </Accordion.Body>
                                </Accordion.Item>
                            </Accordion>
                        </div>
                        {/* Single Submit Button for the entire form */}
                        <Button variant="primary" type="submit" className="mt-3 start-scan-btn">
                            Add Plugin
                        </Button>
                    </Col>
                </Row>

            </Form>
        </Container>
    );
}

export default AddPlugin;
