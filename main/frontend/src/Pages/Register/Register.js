import React, { useState, useContext } from "react";
import { Alert } from "react-bootstrap";
import axios from "axios";
import Cookies from "js-cookie";
import { UserContext } from "../../Contexts/UserProvider";
import { useNavigate, Link } from "react-router-dom";
import "../Login/Login.css";

const Register = () => {
    const { refreshUserData } = useContext(UserContext);
    const [validations, setValidations] = useState({
        characters: false,
        capital: false,
        small: false,
        number: false,
        special: false,
    });
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loggingIn, setLoggingIn] = useState(false);
    const navigate = useNavigate();
    const [user, setUser] = useState({
        fullname: "",
        email: "",
        password: "",
        passwordConfirm: ""
    });

    const handleChange = (e) => {
        setUser({ ...user, [e.target.name]: e.target.value });
        if (e.target.name === "password") {
            setValidations({
                characters: e.target.value.length >= 8,
                capital: /[A-Z]/.test(e.target.value),
                small: /[a-z]/.test(e.target.value),
                number: /[0-9]/.test(e.target.value),
                special: /[^A-Za-z0-9]/.test(e.target.value),
            });
        }
    };

    const handleChangePassword = (e) => {
        e.preventDefault();
        const { name, value } = e.target;
        setUser({ ...user, [name]: value });
        if (user.password === value) {
            setError("");
        } else {
            setError("Passwords do not match");
        }
    };

    const register = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");
        setLoggingIn(true);

        const { fullname, email, password, passwordConfirm } = user;
        if (!fullname || !email || !password || !passwordConfirm) {
            setError("Please fill all the fields");
            setLoggingIn(false);
            return;
        }
        if (!validations.characters || !validations.capital || !validations.small || !validations.number || !validations.special) {
            setError("Please choose a strong password");
            setLoggingIn(false);
            return;
        }

        try {
            const url = `http://localhost:8000/api/v1/users/register`;
            const response = await axios.post(url, user, {
                headers: { "Content-Type": "application/json" },
            });
            if (response.status === 201) {
                Cookies.set("token", response.data.token, { expires: 7, path: "/" });
                refreshUserData();
                navigate("/");
            }
        } catch (error) {
            setError(error.response?.data?.message || "Registration failed");
        } finally {
            setLoggingIn(false);
        }
    };

    return (
        <div className="auth-page">
            {/* Left branding panel */}
            <div className="auth-branding">
                <div className="auth-branding-glow" />
                <div className="auth-branding-content">
                    <Link to="/" className="auth-logo-link">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </svg>
                        Sentinal360
                    </Link>
                    <h2>Join the platform</h2>
                    <p>Create your account and start securing your infrastructure with enterprise-grade vulnerability scanning.</p>
                    <div className="auth-features">
                        <div className="auth-feature">
                            <span className="auth-feature-icon">
                                <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                            </span>
                            Automated vulnerability assessments
                        </div>
                        <div className="auth-feature">
                            <span className="auth-feature-icon">
                                <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                            </span>
                            Full-spectrum security scanning
                        </div>
                        <div className="auth-feature">
                            <span className="auth-feature-icon">
                                <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                            </span>
                            Team collaboration &amp; reporting
                        </div>
                    </div>
                </div>
            </div>

            {/* Right form panel */}
            <div className="auth-form-panel">
                <div className="auth-form-container">
                    <div className="auth-form-header">
                        <h1>Create account</h1>
                        <p>Fill in your details to get started</p>
                    </div>

                    {error && <Alert variant="danger" className="mb-3">{error}</Alert>}
                    {message && <Alert variant="success" className="mb-3">{message}</Alert>}

                    <form className="auth-form" onSubmit={register}>
                        <div className="auth-field">
                            <label htmlFor="reg-fullname">Full Name</label>
                            <input id="reg-fullname" name="fullname" value={user.fullname} onChange={handleChange} required type="text" placeholder="John Doe" className="form-control" />
                        </div>

                        <div className="auth-field">
                            <label htmlFor="reg-email">Email address</label>
                            <input id="reg-email" name="email" value={user.email} onChange={handleChange} required type="email" placeholder="you@company.com" className="form-control" />
                        </div>

                        <div className="auth-field">
                            <label htmlFor="reg-password">Password</label>
                            <input id="reg-password" name="password" value={user.password} onChange={handleChange} required type="password" placeholder="Create a strong password" className="form-control" />
                            {user.password !== "" && (
                                <ul className="auth-validation-list">
                                    <li className={validations.characters ? "valid" : "invalid"}>
                                        {validations.characters ? "✔" : "✖"} 8+ characters
                                    </li>
                                    <li className={validations.capital ? "valid" : "invalid"}>
                                        {validations.capital ? "✔" : "✖"} Uppercase
                                    </li>
                                    <li className={validations.small ? "valid" : "invalid"}>
                                        {validations.small ? "✔" : "✖"} Lowercase
                                    </li>
                                    <li className={validations.number ? "valid" : "invalid"}>
                                        {validations.number ? "✔" : "✖"} Number
                                    </li>
                                    <li className={validations.special ? "valid" : "invalid"}>
                                        {validations.special ? "✔" : "✖"} Special char
                                    </li>
                                </ul>
                            )}
                        </div>

                        <div className="auth-field">
                            <label htmlFor="reg-confirm">Confirm Password</label>
                            <input id="reg-confirm" name="passwordConfirm" value={user.passwordConfirm} onChange={handleChangePassword} required type="password" placeholder="Confirm your password" className="form-control" />
                        </div>

                        <button className="auth-submit-btn" type="submit" disabled={loggingIn}>
                            {loggingIn ? (
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                            ) : null}
                            {loggingIn ? "Creating account..." : "Create Account"}
                        </button>
                    </form>

                    <div className="auth-footer">
                        <p>Already have an account? <Link to="/login">Sign in</Link></p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
