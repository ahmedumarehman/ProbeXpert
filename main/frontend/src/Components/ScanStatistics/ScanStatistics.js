import React from 'react';
import './ScanStatistics.css'; // Optional: external CSS file for custom styling

const ScanStatistics = ({ totalIPsScanned, totalVulnerabilities, latestScanDate }) => {
    return (
        <>
            <div className="scan-statistics">
                <div className="stat-card green">
                    <h4>Total IP Scanned</h4>
                    <p>{totalIPsScanned}</p>
                </div>
                <div className="stat-card red">
                    <h4>Total Vulnerabilities</h4>
                    <p>{totalVulnerabilities}</p>
                </div>
            </div>
            <div>
                <p className="scan-footer text-right mt-4">
                    Latest scan on {latestScanDate}
                </p>
            </div>
        </>
    );
};

export default ScanStatistics;
