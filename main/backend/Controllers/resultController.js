const mongoose = require('mongoose');
const {
  Result,
  IpReputationResult,
  Vulnerability
} = require("../Models/Result");
const Scan = require("../Models/Scan");

/**
 * addResults
 * Creates a new (initially empty) Result document and attaches it to req.result.
 */
async function addResults(req, res, next) {
  try {
    // Create a new Result document with empty arrays/objects.
    const result = await Result.create({
      endpointSecurity: [],
      networkSecurity: {},
      ipReputation: [],
      dnsHealth: [],
      subdomains: []
    });
    req.result = result;
    return next();
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
}

/**
 * GET /api/v1/results/dashboard
 * Returns data needed for the dashboard.
 */
const getAllResults = async (req, res) => {
  try {
    // 1. Count total IPs scanned (or unique IP addresses).
    const totalIPsScanned = await IpReputationResult.countDocuments({});

    // 2. Count vulnerabilities by severity.
    const criticalCount = await Vulnerability.countDocuments({ Severity: 'Critical' });
    const highCount = await Vulnerability.countDocuments({ Severity: 'High' });
    const mediumCount = await Vulnerability.countDocuments({ Severity: 'Medium' });
    const lowCount = await Vulnerability.countDocuments({ Severity: 'Low' });
    const totalVulnerabilities = criticalCount + highCount + mediumCount + lowCount;

    // 3. Find the latest scan date (if any results exist).
    const latestResult = await Scan.findOne().sort({ createdAt: -1 });
    const latestScanDate = latestResult ? latestResult.createdAt : null;

    const currentScanProgress = await Scan.findOne({user: req.user._id}).sort({createdAt: -1});

    // 4. (Optional) Gather “notifications” or “scan progress” if needed.
    // This is just an example placeholder; replace with your real data source.
    const notifications = [
      { label: 'Critical vulnerability', description: 'Detected on 192.168.1.2', type: 'alert' },
      { label: 'Update available', description: 'NMAP plugin update available', type: 'info' }
    ];
    // const scanInProgressPercentage = 76; // Example placeholder

    // 5. Send JSON response to the front-end.
    return res.status(200).json({
      totalIPsScanned,
      vulnerabilities: {
        critical: criticalCount,
        high: highCount,
        medium: mediumCount,
        low: lowCount,
        total: totalVulnerabilities
      },
      latestScanDate,
      notifications,
      scanProgress: (currentScanProgress && currentScanProgress.progress) || -1
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = {
    addResults,
    getAllResults
};
