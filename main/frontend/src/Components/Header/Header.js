import React, { useContext, useState } from 'react';
import { Button, Container, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import { Sentinal360IconDark } from '../Icons/Icons';
import './Header.css';
import { UserContext } from '../../Contexts/UserProvider';
import Cookies from 'js-cookie'

function Header() {
    const { user, refreshUserData } = useContext(UserContext);
    const [expanded, setExpanded] = useState(false);

    return (
        <Navbar expand="lg" sticky="top" expanded={expanded} className='navbar-main'>
            <Container>
                <Navbar.Brand href="/"><Sentinal360IconDark /></Navbar.Brand>
                <Navbar.Toggle aria-controls="basic-navbar-nav" onClick={() => setExpanded(!expanded)} />
                <Navbar.Collapse id="basic-navbar-nav" className='header'>
                    <Nav className="nav-links-group">
                        <NavDropdown title="PRODUCTS" id="navbarProductsDropdown">
                            <NavDropdown.Item href="/px-admin">Sentinal360 Platform</NavDropdown.Item>
                        </NavDropdown>
                        <NavDropdown title="COMPANY" id="navbarCompanyDropdown">
                            <NavDropdown.Item href="/px-admin/company/about">About</NavDropdown.Item>
                            <NavDropdown.Item href="/px-admin/company/partners">Partners</NavDropdown.Item>
                            <NavDropdown.Item href="/px-admin/company/contact-us">Contact Us</NavDropdown.Item>
                        </NavDropdown>
                    </Nav>
                    <Nav className="nav-auth-group">
                        {user ? (
                            <>
                                <Nav.Link href="/px-admin" className="nav-dashboard-link">Dashboard</Nav.Link>
                                <Button 
                                    variant="outline" 
                                    className="btn-nav-logout" 
                                    onClick={() => { Cookies.remove("token", { path: "/" }); refreshUserData() }}
                                >
                                    Logout
                                </Button>
                            </>
                        ) : (
                            <>
                                <Nav.Link href="/login" className="nav-auth-link">Login</Nav.Link>
                                <Button variant="primary" className="btn-nav-cta" href="/register">
                                    Get Started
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
