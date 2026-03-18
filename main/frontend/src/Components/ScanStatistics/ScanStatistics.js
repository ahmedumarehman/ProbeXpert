import React from 'react';
import './ScanStatistics.css';

const ScanStatistics = ({ totalIPsScanned, totalVulnerabilities, latestScanDate }) => {
    return (
        <div className="scan-statistics-wrap">
            <div className="scan-statistics">
                <div className="stat-card green">
                    <h4>Total IPs Scanned</h4>
                    <p>{totalIPsScanned}</p>
                </div>
                <div className="stat-card red">
                    <h4>Total Vulnerabilities</h4>
                    <p>{totalVulnerabilities}</p>
                </div>
            </div>
            <div className="scan-footer-wrap mt-3">
                <span className="scan-footer-label">Latest scan</span>
                <strong className="scan-footer-value">{latestScanDate}</strong>
            </div>
        </div>
    );
};

export default ScanStatistics;
