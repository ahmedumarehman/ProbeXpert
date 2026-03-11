import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import Cookies from 'js-cookie';
import './ResultOverview.css';

function ResultOverview() {
    const { scanId } = useParams();
    const containerRef = useRef(null);
    const iframeRef = useRef(null);
    const [iframeHeight, setIframeHeight] = useState('100vh');
    const [bearerToken, setBearerToken] = useState(Cookies.get("token"));

    useEffect(() => {
        // Function to handle escape key
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
            }
        };

        // Function to update iframe height
        const updateIframeHeight = () => {
            if (containerRef.current && iframeRef.current) {
                const windowHeight = window.innerHeight;
                const containerTop = containerRef.current.getBoundingClientRect().top;
                const newHeight = windowHeight - containerTop;
                setIframeHeight(`${newHeight}px`);
            }
        };

        // Add event listeners
        window.addEventListener('keydown', handleKeyDown, true);
        window.addEventListener('resize', updateIframeHeight);

        // Initial height setup
        updateIframeHeight();

        // Cleanup
        return () => {
            window.removeEventListener('keydown', handleKeyDown, true);
            window.removeEventListener('resize', updateIframeHeight);
        };
    }, []);

    // Function to handle iframe load
    const handleIframeLoad = () => {
        if (iframeRef.current) {
            const iframeWindow = iframeRef.current.contentWindow;
            if (iframeWindow) {
                // Try to inject script to prevent escape key from exiting kiosk mode
                try {
                    iframeWindow.postMessage({ type: 'disable-escape' }, '*');
                } catch (error) {
                    console.warn('Could not inject escape key handler into iframe');
                }
            }
        }
    };

    return (
        <div ref={containerRef} className="result-overview" style={{ height: '95vh', overflow: 'hidden' }}>
            <iframe
                ref={iframeRef}
                src={`http://localhost:3030/d/aeer5uzx6bvuoc/new-dashboard-2?orgId=1&var-bearerToken=${bearerToken}&var-scanId=${scanId}&from=now-6h&to=now&timezone=browser&kiosk`}
                width="100%"
                height={iframeHeight}
                frameBorder="0"
                onLoad={handleIframeLoad}
                style={{
                    border: 'none',
                    margin: 0,
                    padding: 0,
                    display: 'block',
                    backgroundColor: '#ffffff',
                    height: '100%'
                }}
                title="Grafana Dashboard"
            />
        </div>
    );
}

export default ResultOverview;