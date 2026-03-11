import React, { useContext, useState } from 'react';
import { Button, Container, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import { ProbeXpertIconDark } from '../Icons/Icons';
import './Header.css';
import { UserContext } from '../../Contexts/UserProvider';
import Cookies from 'js-cookie'

function Header() {
    const { user, refreshUserData } = useContext(UserContext);
    const [expanded, setExpanded] = useState(false);

    return (
        <Navbar expand="lg" sticky="top" expanded={expanded} className='navbar-main'>
            <Container>
                <Navbar.Brand href="/"><ProbeXpertIconDark /></Navbar.Brand>
                <Navbar.Toggle aria-controls="basic-navbar-nav" onClick={() => setExpanded(!expanded)} />
                <Navbar.Collapse id="basic-navbar-nav" className='header'>
                    <Nav className="nav-links-group">
                        <NavDropdown title="PRODUCTS" id="navbarProductsDropdown">
                            <NavDropdown.Item href="/px-admin">ProbeXpert Platform</NavDropdown.Item>
                        </NavDropdown>
                        <NavDropdown title="COMPANY" id="navbarCompanyDropdown">
                            <NavDropdown.Item href="/company">About</NavDropdown.Item>
                            <NavDropdown.Item href="/partners">Partners</NavDropdown.Item>
                            <NavDropdown.Item href="/contact">Contact Us</NavDropdown.Item>
                        </NavDropdown>
                    </Nav>
                    <Nav className="nav-auth-group">
                        {user ? (
                            <>
                                <Nav.Link href="/px-admin" className="nav-dashboard-link">Dashboard</Nav.Link>
                                <Button 
                                    variant="outline" 
                                    className="btn-nav-logout" 
                                    onClick={() => { Cookies.remove("token"); refreshUserData() }}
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
