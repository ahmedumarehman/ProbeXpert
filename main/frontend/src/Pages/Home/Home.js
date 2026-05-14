import React from 'react';
import Header from '../../Components/Header/Header';
import './Home.css';

const HomePage = () => {
    return (
        <div className="home-page">
            <Header />

            {/* ═══ HERO SECTION ═══ */}
            <section className="hero-section">
                <div className="hero-bg-grid" />
                <div className="hero-glow hero-glow-1" />
                <div className="hero-glow hero-glow-2" />
                <div className="hero-content">
                    <div className="hero-badge">
                        <span className="hero-badge-dot" />
                        Next-Gen Security Platform
                    </div>
                    <h1 className="hero-title">
                        Comprehensive<br />
                        <span className="text-gradient-hero">Vulnerability Assessment</span><br />
                        Platform
                    </h1>
                    <p className="hero-subtitle">
                        Discover vulnerabilities across your entire attack surface. 
                        Sentinal360 combines endpoint scanning, application security, 
                        DNS health checks, and IP reputation analysis in one unified platform.
                    </p>
                    <div className="hero-actions">
                        <a href="/register" className="btn-hero-primary">
                            Start Free Scan
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M3 8h10m0 0L9 4m4 4L9 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                        </a>
                        <a href="/login" className="btn-hero-secondary">
                            View Dashboard
                        </a>
                    </div>
                    <div className="hero-stats">
                        <div className="hero-stat">
                            <span className="hero-stat-number">50K+</span>
                            <span className="hero-stat-label">Vulnerabilities Found</span>
                        </div>
                        <div className="hero-stat-divider" />
                        <div className="hero-stat">
                            <span className="hero-stat-number">99.9%</span>
                            <span className="hero-stat-label">Uptime SLA</span>
                        </div>
                        <div className="hero-stat-divider" />
                        <div className="hero-stat">
                            <span className="hero-stat-number">6</span>
                            <span className="hero-stat-label">Scan Plugins</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══ FEATURES SECTION ═══ */}
            <section className="features-section">
                <div className="features-container">
                    <div className="section-header">
                        <span className="section-tag">Capabilities</span>
                        <h2 className="section-title">Everything you need to<br /><span className="text-gradient-hero">secure your infrastructure</span></h2>
                    </div>
                    <div className="features-grid">
                        <div className="feature-card">
                            <div className="feature-icon feature-icon-cyan">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round"/></svg>
                            </div>
                            <h3>Endpoint Security</h3>
                            <p>Deep vulnerability scanning powered by OpenVAS. Detect CVEs, misconfigurations, and security weaknesses across your network.</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon feature-icon-purple">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                            </div>
                            <h3>Application Scanning</h3>
                            <p>OWASP ZAP-powered web application scanning. Identify XSS, SQL injection, CSRF, and other application-layer risks.</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon feature-icon-orange">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.21 15.89A10 10 0 1 1 8 2.83" strokeLinecap="round"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
                            </div>
                            <h3>DNS Health & IP Rep</h3>
                            <p>Analyze DNS configuration health and IP reputation scores. Detect blacklisted IPs and DNS misconfigurations before they impact you.</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon feature-icon-green">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4" strokeLinecap="round"/></svg>
                            </div>
                            <h3>Subdomain Discovery</h3>
                            <p>Automatically enumerate subdomains to expand your attack surface visibility. Find shadow IT and forgotten assets.</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon feature-icon-cyan">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" strokeLinecap="round" strokeLinejoin="round"/></svg>
                            </div>
                            <h3>Plugin Architecture</h3>
                            <p>Extend scanning capabilities with a modular plugin system. Add custom Docker-based scanners to meet your specific needs.</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon feature-icon-purple">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                            </div>
                            <h3>Unified Reporting</h3>
                            <p>Grafana-powered dashboards with real-time scan progress, risk scoring, and exportable reports for compliance needs.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══ CTA SECTION ═══ */}
            <section className="cta-section">
                <div className="cta-glow" />
                <div className="cta-content">
                    <h2>Ready to secure your infrastructure?</h2>
                    <p>Get started with Sentinal360 in minutes. No complex setup required.</p>
                    <div className="cta-actions">
                        <a href="/register" className="btn-hero-primary">Create Free Account</a>
                        <a href="/login" className="btn-hero-secondary">Sign In</a>
                    </div>
                </div>
            </section>

            {/* ═══ FOOTER ═══ */}
            <footer className="home-footer">
                <div className="footer-content">
                    <p>&copy; {new Date().getFullYear()} Sentinal360. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}

export default HomePage;
