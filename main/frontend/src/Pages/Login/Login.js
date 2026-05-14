import React, { useState, useContext } from "react";
import { Form, Button, Alert } from "react-bootstrap";
import axios from "axios";
import Cookies from "js-cookie";
import { UserContext } from "../../Contexts/UserProvider";
import { useNavigate } from "react-router-dom";
import './Login.css'

const Login = () => {
    const { refreshUserData } = useContext(UserContext);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loggingIn, setLoggingIn] = useState(false);
    const navigate = useNavigate();
    const [credentials, setCredentials] = useState({
        email: "",
        password: "",
    });

    const handleChange = (e) => {
        setCredentials({ ...credentials, [e.target.name]: e.target.value });
    };

    const login = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");
        setLoggingIn(true);

        const { email, password } = credentials;
        if (!email || !password) {
            setError("Please fill all the fields");
            setLoggingIn(false);
            return;
        }

        try {
            const url = `http://localhost:8000/api/v1/users/login`;
            const response = await axios.post(url, { email, password }, {
                headers: { "Content-Type": "application/json" },
            });

            if (response.status === 200) {
                Cookies.set("token", response.data.token, { expires: 7, path: "/" });
                refreshUserData();
                navigate('/');
            }
        } catch (error) {
            setError(error.response?.data?.message || "Login failed");
        } finally {
            setLoggingIn(false);
        }
    };

    return (
        <div className="auth-page">
            {/* Left - Branding Panel */}
            <div className="auth-branding">
                <div className="auth-branding-glow" />
                <div className="auth-branding-content">
                    <a href="/" className="auth-logo-link">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span>Sentinal360</span>
                    </a>
                    <h2>Welcome back</h2>
                    <p>Sign in to access your vulnerability assessment dashboard, manage scans, and review security reports.</p>
                    <div className="auth-features">
                        <div className="auth-feature">
                            <div className="auth-feature-icon">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" strokeLinecap="round"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                            </div>
                            <span>Real-time scan monitoring</span>
                        </div>
                        <div className="auth-feature">
                            <div className="auth-feature-icon">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" strokeLinecap="round"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                            </div>
                            <span>Multi-plugin vulnerability detection</span>
                        </div>
                        <div className="auth-feature">
                            <div className="auth-feature-icon">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" strokeLinecap="round"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                            </div>
                            <span>Comprehensive risk reporting</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right - Form Panel */}
            <div className="auth-form-panel">
                <div className="auth-form-container">
                    <div className="auth-form-header">
                        <h1>Sign In</h1>
                        <p>Enter your credentials to continue</p>
                    </div>

                    <Form onSubmit={login} className="auth-form">
                        <Form.Group className="auth-field">
                            <Form.Label>Email Address</Form.Label>
                            <Form.Control 
                                name="email" 
                                value={credentials.email} 
                                onChange={handleChange} 
                                type="email" 
                                placeholder="name@company.com" 
                            />
                        </Form.Group>

                        <Form.Group className="auth-field">
                            <div className="auth-field-header">
                                <Form.Label>Password</Form.Label>
                                <a href="/forgot-password" className="auth-forgot-link">Forgot password?</a>
                            </div>
                            <Form.Control 
                                name="password" 
                                value={credentials.password} 
                                onChange={handleChange} 
                                type="password" 
                                placeholder="Enter your password" 
                            />
                        </Form.Group>

                        <Button className="auth-submit-btn" type="submit" disabled={loggingIn}>
                            {loggingIn ? (
                                <span className="spinner-border spinner-border-sm me-2" role="status" />
                            ) : null}
                            {loggingIn ? "Signing in..." : "Sign In"}
                        </Button>

                        {error && <Alert variant="danger" className="mt-3">{error}</Alert>}
                        {message && <Alert variant="success" className="mt-3">{message}</Alert>}
                    </Form>

                    <div className="auth-footer">
                        <p>Don't have an account? <a href="/register">Create one</a></p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
