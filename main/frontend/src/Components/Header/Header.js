import React, { useContext, useState } from 'react';
import { Button, Container, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import './Header.css';
import { UserContext } from '../../Contexts/UserProvider';
import Cookies from 'js-cookie';

function Header() {
    const { user, refreshUserData } = useContext(UserContext);
    const [expanded, setExpanded] = useState(false);

    const closeMenu = () => setExpanded(false);

    const handleLogout = () => {
        Cookies.remove('token', { path: '/' });
        refreshUserData();
        closeMenu();
    };

    return (
        <Navbar
            expand="lg"
            sticky="top"
            expanded={expanded}
            className="navbar-main"
            onToggle={(next) => setExpanded(next)}
        >
            <Container className="header-container">
                <Navbar.Brand href="/" className="brand-wrap" onClick={closeMenu}>
                    <span className="brand-logo-mark" aria-hidden="true">
                        PX
                    </span>
                    <span className="brand-wordmark">
                        <strong>ProbeXpert</strong>
                        <small>SECURITY ASSESSMENT</small>
                    </span>
                </Navbar.Brand>

                <Navbar.Toggle aria-controls="basic-navbar-nav" aria-label="Toggle navigation">
                    <span className="custom-toggler">
                        <span />
                        <span />
                        <span />
                    </span>
                </Navbar.Toggle>

                <Navbar.Collapse id="basic-navbar-nav" className="header">
                    <Nav className="nav-links-group">
                        <NavDropdown title="PLATFORM" id="navbarPlatformDropdown">
                            <NavDropdown.Item href="/px-admin" onClick={closeMenu}>
                                Security Platform
                            </NavDropdown.Item>
                            <NavDropdown.Item href="/px-admin/scans/new-scan" onClick={closeMenu}>
                                New Scan
                            </NavDropdown.Item>
                            <NavDropdown.Item href="/px-admin/results" onClick={closeMenu}>
                                Results
                            </NavDropdown.Item>
                        </NavDropdown>

                        <Nav.Link href="/px-admin/company/about" onClick={closeMenu}>
                            ABOUT
                        </Nav.Link>

                        <Nav.Link href="/px-admin/company/contact-us" onClick={closeMenu}>
                            CONTACT
                        </Nav.Link>
                    </Nav>

                    <Nav className="nav-auth-group">
                        {user ? (
                            <>
                                <Nav.Link href="/px-admin" className="nav-dashboard-link" onClick={closeMenu}>
                                    <span className="nav-status-dot" />
                                    Dashboard
                                </Nav.Link>
                                <Button
                                    variant="outline"
                                    className="btn-nav-logout"
                                    onClick={handleLogout}
                                >
                                    Logout
                                </Button>
                            </>
                        ) : (
                            <>
                                <Nav.Link href="/login" className="nav-auth-link" onClick={closeMenu}>
                                    Sign in
                                </Nav.Link>
                                <Button
                                    variant="primary"
                                    className="btn-nav-cta"
                                    href="/register"
                                    onClick={closeMenu}
                                >
                                    Get Started
                                    <span aria-hidden="true">→</span>
                                </Button>
                            </>
                        )}
                    </Nav>
                </Navbar.Collapse>
            </Container>
        </Navbar>
    );
}

export default Header;
