import React from 'react';
import { Carousel } from 'react-bootstrap';
import first from './images/1.jpeg';
import second from './images/2.jpeg';
import './HomeCarousel.css';

function HomeCarousel() {
    return (
        <div>
            <Carousel>
                <Carousel.Item>
                    <img className="d-block w-100" src={first} alt="Enhanced Domain Security" />
                    <Carousel.Caption>
                        <h3>Enhanced Domain Security</h3>
                        <p>Comprehensive vulnerability scanning for domains to ensure top-notch security.</p>
                        <a href="/domain-security" className="btn btn-primary c2a-button">Learn More</a>
                    </Carousel.Caption>
                </Carousel.Item>

                <Carousel.Item>
                    <img className="d-block w-100" src={second} alt="Extend Your Capabilities" />
                    <Carousel.Caption>
                        <h3>Extend Your Capabilities</h3>
                        <p>Manage and integrate plugins that augment your security assessments.</p>
                        <a href="/plugins" className="btn btn-primary c2a-button">Explore Plugins</a>
                    </Carousel.Caption>
                </Carousel.Item>
            </Carousel>
        </div>
    )
}

export default HomeCarousel;
