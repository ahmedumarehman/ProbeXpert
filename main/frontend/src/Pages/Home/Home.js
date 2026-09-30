import React from 'react';
import Header from '../../Components/Header/Header';
import './Home.css';

const ArrowIcon = () => (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path
            d="M3.5 9h11m0 0-4.5-4.5M14.5 9l-4.5 4.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const ShieldIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M12 3 20 6v5c0 5.2-3.2 8.4-8 10-4.8-1.6-8-4.8-8-10V6l8-3Z" />
        <path d="m8.5 12 2.2 2.2 4.8-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const GlobeIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.3 2.5 3.5 5.5 3.5 9s-1.2 6.5-3.5 9c-2.3-2.5-3.5-6.5-3.5-9S9.7 5.5 12 3Z" />
    </svg>
);

const RadarIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 3.5V12l6.5 6.5M4.8 19.2 12 12" strokeLinecap="round" />
    </svg>
);

const CodeIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const StackIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
    </svg>
);

const ReportIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M5 3h10l4 4v14H5V3Z" />
        <path d="M14 3v5h5M8 12h8M8 16h6" strokeLinecap="round" />
    </svg>
);

const HomePage = () => {
    const features = [
        {
            icon: <ShieldIcon />,
            tone: 'cyan',
            eyebrow: '01',
            title: 'Network Vulnerability',
            description: 'OpenVAS-powered assessment to identify exposed services, vulnerabilities, and security weaknesses.',
        },
        {
            icon: <GlobeIcon />,
            tone: 'purple',
            eyebrow: '02',
            title: 'Web Application Security',
            description: 'OWASP ZAP-based application scanning for common web security risks and attack-surface visibility.',
        },
        {
            icon: <RadarIcon />,
            tone: 'orange',
            eyebrow: '03',
            title: 'Attack Surface Discovery',
            description: 'Discover subdomains, inspect DNS information, and expand visibility across internet-facing assets.',
        },
        {
            icon: <ShieldIcon />,
            tone: 'green',
            eyebrow: '04',
            title: 'IP & DNS Intelligence',
            description: 'Analyze IP and DNS information to surface configuration issues and useful security context.',
        },
        {
            icon: <CodeIcon />,
            tone: 'cyan',
            eyebrow: '05',
            title: 'Modular Scanner Architecture',
            description: 'Use independent scanner services that can be extended without redesigning the core platform.',
        },
        {
            icon: <ReportIcon />,
            tone: 'purple',
            eyebrow: '06',
            title: 'Centralized Results',
            description: 'Bring scan findings into one interface for review, investigation, and report generation.',
        },
    ];

    return (
        <div className="home-page">
            <Header />

            <main>
                <section className="hero-section">
                    <div className="hero-bg-grid" />
                    <div className="hero-noise" />
                    <div className="hero-glow hero-glow-1" />
                    <div className="hero-glow hero-glow-2" />
                    <div className="hero-scan-line" />

                    <div className="hero-content">
                        <div className="hero-badge">
                            <span className="hero-badge-dot" />
                            Unified Vulnerability Assessment
                        </div>

                        <div className="hero-kicker">
                            <span className="hero-kicker-line" />
                            <span>DISCOVER • ASSESS • REPORT</span>
                            <span className="hero-kicker-line" />
                        </div>

                        <h1 className="hero-title">
                            See your attack surface.
                            <span className="text-gradient-hero"> Find what matters.</span>
                        </h1>

                        <p className="hero-subtitle">
                            ProbeXpert brings network, web application, DNS, IP, and subdomain
                            assessment into one security-focused platform.
                        </p>

                        <div className="hero-actions">
                            <a href="/register" className="btn-hero-primary">
                                Start a Security Scan
                                <ArrowIcon />
                            </a>
                            <a href="/login" className="btn-hero-secondary">
                                Open Dashboard
                            </a>
                        </div>

                        <div className="hero-proof">
                            <div className="hero-proof-item">
                                <span className="hero-proof-dot" />
                                Modular scanner services
                            </div>
                            <div className="hero-proof-item">
                                <span className="hero-proof-dot" />
                                Docker-ready architecture
                            </div>
                            <div className="hero-proof-item">
                                <span className="hero-proof-dot" />
                                Centralized findings
                            </div>
                        </div>
                    </div>

                    <div className="hero-terminal" aria-hidden="true">
                        <div className="terminal-header">
                            <div className="terminal-dots">
                                <span />
                                <span />
                                <span />
                            </div>
                            <span className="terminal-title">probxpert / security-engine</span>
                            <span className="terminal-status">ONLINE</span>
                        </div>
                        <div className="terminal-body">
                            <div><span className="terminal-muted">$</span> <span className="terminal-command">scan</span> --target example.com</div>
                            <div className="terminal-row"><span className="terminal-ok">✓</span> Subdomain discovery <span>completed</span></div>
                            <div className="terminal-row"><span className="terminal-ok">✓</span> DNS & IP analysis <span>completed</span></div>
                            <div className="terminal-row"><span className="terminal-warn">!</span> Application scan <span>in progress</span></div>
                            <div className="terminal-progress"><span /></div>
                        </div>
                    </div>

                    <div className="hero-stats">
                        <div className="hero-stat">
                            <span className="hero-stat-number">4+</span>
                            <span className="hero-stat-label">Core scanner services</span>
                        </div>
                        <div className="hero-stat-divider" />
                        <div className="hero-stat">
                            <span className="hero-stat-number">5</span>
                            <span className="hero-stat-label">Service endpoints</span>
                        </div>
                        <div className="hero-stat-divider" />
                        <div className="hero-stat">
                            <span className="hero-stat-number">1</span>
                            <span className="hero-stat-label">Unified platform</span>
                        </div>
                    </div>
                </section>

                <section className="features-section" id="capabilities">
                    <div className="section-orb section-orb-left" />
                    <div className="features-container">
                        <div className="section-header">
                            <div className="section-label">
                                <span>CAPABILITIES</span>
                            </div>
                            <h2 className="section-title">
                                Security visibility from
                                <span className="text-gradient-hero"> one place.</span>
                            </h2>
                            <p className="section-description">
                                A modular assessment workflow designed to turn multiple security
                                checks into one understandable view of your attack surface.
                            </p>
                        </div>

                        <div className="features-grid">
                            {features.map((feature) => (
                                <article className="feature-card" key={feature.eyebrow}>
                                    <div className={`feature-icon feature-icon-${feature.tone}`}>
                                        {feature.icon}
                                    </div>
                                    <div className="feature-number">{feature.eyebrow}</div>
                                    <h3>{feature.title}</h3>
                                    <p>{feature.description}</p>
                                    <span className="feature-arrow" aria-hidden="true">↗</span>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="workflow-section">
                    <div className="workflow-container">
                        <div className="workflow-copy">
                            <div className="section-label">
                                <span>HOW IT WORKS</span>
                            </div>
                            <h2 className="section-title">
                                From target to
                                <span className="text-gradient-hero"> actionable findings.</span>
                            </h2>
                            <p className="section-description">
                                ProbeXpert orchestrates multiple scanning capabilities through a
                                single workflow, giving you a clear path from target discovery to
                                results.
                            </p>
                        </div>

                        <div className="workflow-steps">
                            <div className="workflow-step">
                                <span className="workflow-step-number">01</span>
                                <div>
                                    <h3>Define the target</h3>
                                    <p>Add the asset or domain you want to assess.</p>
                                </div>
                            </div>
                            <div className="workflow-connector" />
                            <div className="workflow-step">
                                <span className="workflow-step-number">02</span>
                                <div>
                                    <h3>Run the scanners</h3>
                                    <p>Use the available modules for discovery and assessment.</p>
                                </div>
                            </div>
                            <div className="workflow-connector" />
                            <div className="workflow-step">
                                <span className="workflow-step-number">03</span>
                                <div>
                                    <h3>Review the findings</h3>
                                    <p>Inspect centralized results and prioritize investigation.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="cta-section">
                    <div className="cta-glow" />
                    <div className="cta-grid" />
                    <div className="cta-content">
                        <div className="cta-badge">READY TO EXPLORE?</div>
                        <h2>Make your attack surface visible.</h2>
                        <p>
                            Start exploring ProbeXpert and bring your security assessment workflow
                            into one focused interface.
                        </p>
                        <div className="cta-actions">
                            <a href="/register" className="btn-hero-primary">
                                Create an Account
                                <ArrowIcon />
                            </a>
                            <a href="/login" className="btn-hero-secondary">
                                Sign In
                            </a>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="home-footer">
                <div className="footer-inner">
                    <div className="footer-brand">
                        <span className="footer-brand-mark">PX</span>
                        <div>
                            <strong>ProbeXpert</strong>
                            <span>Security assessment platform</span>
                        </div>
                    </div>
                    <p>&copy; {new Date().getFullYear()} ProbeXpert. Built for security assessment and research.</p>
                </div>
            </footer>
        </div>
    );
};

export default HomePage;
