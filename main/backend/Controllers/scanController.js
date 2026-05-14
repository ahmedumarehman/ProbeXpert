const mongoose = require('mongoose');
const Scan = require('../Models/Scan');
const Target = require('../Models/Target');
const User = require('../Models/User');
const {
  Result,
  DnsResult,
  DetailedReport,
  AbuseIPDB,
  StatData,
  LineChart,
  BarChart,
  IpReputationResult,
  Vulnerability,
  IpVariable,
  VulnerabilityVariable,
  RiskFactor,
  IpRiskTable,
  ApplicationSecurity,
  ApplicationAlerts,
  ApplicationReports
} = require("../Models/Result");
const axios = require('axios');

function toFiniteNumber(value) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
}

function getApplicationRiskScore(applicationSecurity) {
  if (!applicationSecurity || typeof applicationSecurity !== 'object') {
    return null;
  }

  const directScore = toFiniteNumber(applicationSecurity?.risk?.score);
  if (directScore !== null) return directScore;

  const nestedScore = toFiniteNumber(applicationSecurity?.risk?.risk?.score);
  if (nestedScore !== null) return nestedScore;

  const legacyRiskScore = toFiniteNumber(applicationSecurity?.Risk?.risk?.score);
  if (legacyRiskScore !== null) return legacyRiskScore;

  const legacyDirectScore = toFiniteNumber(applicationSecurity?.Risk?.score);
  if (legacyDirectScore !== null) return legacyDirectScore;

  return null;
}

function calculateApplicationRiskFromAlerts(alerts = []) {
  if (!Array.isArray(alerts) || alerts.length === 0) {
    return null;
  }

  const riskWeights = {
    informational: 0.25,
    low: 3,
    medium: 5,
    high: 10,
  };

  const totalAlerts = alerts.length;
  if (!totalAlerts) {
    return null;
  }

  const totalWeightedScore = alerts.reduce((sum, alert) => {
    const key = String(alert?.risk || '').trim().toLowerCase();
    return sum + (riskWeights[key] || 0);
  }, 0);

  const maxPossibleScore = Object.values(riskWeights).reduce((a, b) => a + b, 0) * totalAlerts;
  if (!maxPossibleScore) {
    return null;
  }

  const score = Number(((totalWeightedScore / maxPossibleScore) * 100).toFixed(2));

  let level = 'Minimal';
  if (score >= 8) level = 'Critical';
  else if (score >= 6) level = 'High';
  else if (score >= 4) level = 'Medium';
  else if (score >= 2) level = 'Low';

  return { score, level };
}

/**
 * addScan
 * Uses the previously set req.target and req.result to create a new Scan document.
 */
async function addScan(req, res, next) {
  try {
    // Validate required inputs.
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }
    if (!req.target || !req.target._id) {
      return res.status(400).json({ error: 'No target available to create scan' });
    }
    if (!req.body.scanType) {
      return res.status(400).json({ error: 'No scan type provided' });
    }

    // Check if the user already has a running scan.
    // Auto-release stale scans that haven't been updated for SCAN_STALE_MINUTES.
    const runningScans = await Scan.find({
      user: req.user._id,
      progress: { $lt: 100 }
    }).sort({ updatedAt: -1 });

    const staleMinutes = Number(process.env.SCAN_STALE_MINUTES || 60);
    const staleMs = Number.isFinite(staleMinutes) && staleMinutes > 0
      ? staleMinutes * 60 * 1000
      : 0;

    let existingRunningScan = null;
    for (const scan of runningScans) {
      const ageMs = Date.now() - new Date(scan.updatedAt).getTime();
      const isStale = staleMs > 0 && ageMs > staleMs;

      if (isStale) {
        scan.progress = 100;
        scan.status = 'Cancelled';
        await scan.save();
      } else {
        existingRunningScan = scan;
        break;
      }
    }

    if (existingRunningScan) {
      return res.status(409).json({ error: 'A scan is already in progress. Please wait until it finishes.' });
    }

    // Retrieve the latest scan for this target, sorting by the most recent update.
    const latestScan = await Scan.findOne({ target: req.target._id, scanType: req.body.scanType }).sort({ updatedAt: -1 });
    const scanCooldownHours = Number(process.env.SCAN_COOLDOWN_HOURS || 0);
    const scanCooldownMs = Number.isFinite(scanCooldownHours) && scanCooldownHours > 0
      ? scanCooldownHours * 60 * 60 * 1000
      : 0;

    if (latestScan) {
      // If the scan is still running, pass it along.
      if (latestScan.progress < 100) {
        req.scan = latestScan;
        return next();
      }
      
      // If cooldown is configured, block rescans until the cooldown period expires.
      const timeSinceLastScan = Date.now() - new Date(latestScan.updatedAt).getTime();
      if (scanCooldownMs > 0 && timeSinceLastScan < scanCooldownMs) {
        return res.status(409).json({ error: `A scan for this target was completed recently. Please wait ${scanCooldownHours} hour(s) before scanning again.` });
      }
    }


    // Create a scan record in the local database.
    const scan = await Scan.create({
      user: req.user._id,
      scanType: req.body.scanType,
      target: req.target._id
    });

    // Prepare data for the external scan request.
    const scanData = {
      id: scan._id.toString(),
      target: req.target.domainOrIP,
      ports: req.body.scanType // or actual ports if needed.
    };

    // Initiate the external scan via a POST request.
    try {
      const response = await axios.post('http://localhost:8001/api/start-scan', scanData);
      console.log('Scan initiated successfully:', response.data);
      req.scan = scan;
      return next();
    } catch (externalError) {
      // On external error, you might consider cleaning up by deleting the partially created scan.
      const errorMsg = externalError.response?.data?.error || externalError.message || 'Error initiating external scan';
      return res.status(502).json({ error: errorMsg });
    }
  } catch (err) {
    console.log(err);
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
}

/**
 * stopScan
 * Force-marks a running scan as cancelled (progress = 100) so the user can start a new one.
 */
async function stopScan(req, res) {
  try {
    const { scanId } = req.params;
    if (!scanId) return res.status(400).json({ error: 'Scan ID is required.' });

    const scan = await Scan.findOne({ _id: scanId, user: req.user._id });
    if (!scan) return res.status(404).json({ error: 'Scan not found or not yours.' });

    if (scan.progress >= 100) {
      return res.status(200).json({ message: 'Scan was already finished.', scan });
    }

    scan.progress = 100;
    scan.status = 'Cancelled';
    await scan.save();

    return res.status(200).json({ message: 'Scan stopped successfully.', scan });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
}

/**
 * deleteScan
 * Permanently removes a scan and its linked result document so it disappears from the UI.
 */
async function deleteScan(req, res) {
  try {
    const { scanId } = req.params;
    if (!scanId) return res.status(400).json({ error: 'Scan ID is required.' });

    const scan = await Scan.findOne({ _id: scanId, user: req.user._id });
    if (!scan) {
      return res.status(404).json({ error: 'Scan not found or not yours.' });
    }

    const targetId = scan.target;

    const scansForTarget = await Scan.find({ target: targetId, user: req.user._id });
    const resultIds = scansForTarget
      .map((item) => item.results)
      .filter(Boolean)
      .map((id) => id.toString());

    if (resultIds.length > 0) {
      await Result.deleteMany({ _id: { $in: resultIds } });
    }

    await Scan.deleteMany({ target: targetId, user: req.user._id });

    await User.findByIdAndUpdate(req.user._id, { $pull: { targets: targetId } }, { new: true });

    await Target.findByIdAndDelete(targetId);

    return res.status(200).json({ message: 'Scan and target removed successfully.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
}

/**
 * postResults
 * Processes scan results from the request body and updates the appropriate documents.
 */
const postResults = async (req, res) => {
  try {
    // Extract scan results from request body.
    const { scan_id, results } = req.body;
    if (!scan_id) {
      return res.status(400).json({ error: "Scan ID is required." });
    }
    if (!results) {
      return res.status(400).json({ error: "Scan results are required." });
    }

    // Find the scan document by scan_id.
    const scan = await Scan.findById(scan_id);
    if (!scan) {
      return res.status(404).json({ error: "Scan not found." });
    }

    // ---------------------------------------------------
    // 1. DNS HEALTH: Process the dns_health_check array.
    // Expected keys: Domain, Dns_Records, Risk_Factor, Health_Status.
    let dnsResultIds = [];
    if (results.dns_health_check && Array.isArray(results.dns_health_check)) {
      for (const dnsObj of results.dns_health_check) {
        const dnsDoc = await DnsResult.create(dnsObj);
        dnsResultIds.push(dnsDoc._id);
      }
    }

    // ---------------------------------------------------
    // 2. IP REPUTATION: Process the ip_reputation_check array.
    // Expected keys: Domain, IP, Risk_Factor, Health_Status, VirusTotal,
    // "AbuseIPDB", "Stat Data", "Line Chart", "Bar Chart".
    let ipReputationIds = [];
    if (results.ip_reputation_check && Array.isArray(results.ip_reputation_check)) {
      for (const ipRep of results.ip_reputation_check) {
        // Process AbuseIPDB if present.
        if (ipRep.AbuseIPDB) {
          // If DetailedReports exists (as an array), create each DetailedReport doc.
          if (ipRep.AbuseIPDB["DetailedReports"] && Array.isArray(ipRep.AbuseIPDB["DetailedReports"])) {
            const detailedReportsIds = [];
            for (const report of ipRep.AbuseIPDB["DetailedReports"]) {
              const detailedReportDoc = await DetailedReport.create(report);
              detailedReportsIds.push(detailedReportDoc._id);
            }
            // Overwrite the same key so that it now contains an array of ObjectIds.
            ipRep.AbuseIPDB["DetailedReports"] = detailedReportsIds;
          }
          const abuseDoc = await AbuseIPDB.create(ipRep.AbuseIPDB);
          ipRep.AbuseIPDB = abuseDoc._id;
        }
        // Process "LineChart": convert array of objects into LineChart docs.
        if (ipRep["LineChart"] && Array.isArray(ipRep["LineChart"])) {
          let lineChartIds = [];
          for (const item of ipRep["LineChart"]) {
            const lineChartDoc = await LineChart.create(item);
            lineChartIds.push(lineChartDoc._id);
          }
          ipRep["LineChart"] = lineChartIds;
        }
        // Process "StatData": convert array of objects into StatData docs.
        if (ipRep["StatData"] && Array.isArray(ipRep["StatData"])) {
          let statDataIds = [];
          for (const item of ipRep["StatData"]) {
            const statDataDoc = await StatData.create(item);
            statDataIds.push(statDataDoc._id);
          }
          ipRep["StatData"] = statDataIds;
        }
        // Process "BarChart": convert array of objects into BarChart docs.
        if (ipRep["BarChart"] && Array.isArray(ipRep["BarChart"])) {
          let barChartIds = [];
          for (const item of ipRep["BarChart"]) {
            const barChartDoc = await BarChart.create(item);
            barChartIds.push(barChartDoc._id);
          }
          ipRep["BarChart"] = barChartIds;
        }
        // Create the IpReputationResult document with the processed ipRep object.
        const ipRepDoc = await IpReputationResult.create(ipRep);
        ipReputationIds.push(ipRepDoc._id);
      }
    }

    // ---------------------------------------------------
    // 3. ENDPOINT SECURITY (Vulnerabilities):
    // Expected vulnerability objects now match the new keys.
    let vulnerabilityIds = [];
    if (results.endpoint && typeof results.endpoint === "object") {
      for (const [scanType, vulnArray] of Object.entries(results.endpoint)) {
        if (Array.isArray(vulnArray)) {
          for (const vuln of vulnArray) {
            // Create the Vulnerability document using the provided object.
            const vulnDoc = await Vulnerability.create(vuln);
            vulnerabilityIds.push(vulnDoc._id);
          }
        }
      }
    }

    // ---------------------------------------------------
    // 4. NETWORK SECURITY:
    // Map overall metrics using new key names.
    let networkSecurityData = {};
    if (results.network_risk && typeof results.network_risk === "object") {
      const networkOverallRisk = toFiniteNumber(results.network_risk["Overall Average Risk Factor (%)"]);
      if (networkOverallRisk !== null) {
        networkSecurityData["Overall Average Risk Factor (%)"] = networkOverallRisk;
      }

      const totalVulnerabilities = toFiniteNumber(results.network_risk["Total Vulnerabilities"]);
      if (totalVulnerabilities !== null) {
        networkSecurityData["Total Vulnerabilities"] = totalVulnerabilities;
      }

      const averageVulnerabilityTime = toFiniteNumber(results.network_risk["Average Vulnerability Time (AVT)"]);
      if (averageVulnerabilityTime !== null) {
        networkSecurityData["Average Vulnerability Time (AVT)"] = averageVulnerabilityTime;
      }

      if (results.network_risk.status) {
        networkSecurityData.status = String(results.network_risk.status);
      }
      if (results.network_risk.reason) {
        networkSecurityData.reason = String(results.network_risk.reason);
      }

      let ipVariableIds = [];
      if (results.network_risk["IP Variables"] && Array.isArray(results.network_risk["IP Variables"])) {
        for (const ipVar of results.network_risk["IP Variables"]) {
          const ipVarDoc = await IpVariable.create(ipVar);
          ipVariableIds.push(ipVarDoc._id);
        }
      }
      networkSecurityData["IP_Variables"] = ipVariableIds;

      let vulnerabilityVariableIds = [];
      if (results.network_risk["Vulnerability Variables"] && Array.isArray(results.network_risk["Vulnerability Variables"])) {
        for (const vulnVar of results.network_risk["Vulnerability Variables"]) {
          const vulnVarDoc = await VulnerabilityVariable.create(vulnVar);
          vulnerabilityVariableIds.push(vulnVarDoc._id);
        }
      }
      networkSecurityData["Vulnerability_Variables"] = vulnerabilityVariableIds;

      let riskFactorIds = [];
      if (results.network_risk["Risk Factors"] && Array.isArray(results.network_risk["Risk Factors"])) {
        for (const rf of results.network_risk["Risk Factors"]) {
          const riskFactorDoc = await RiskFactor.create(rf);
          riskFactorIds.push(riskFactorDoc._id);
        }
      }
      networkSecurityData["Risk_Factors"] = riskFactorIds;

      let ipRiskTableIds = [];
      if (results.network_risk["IP Risk Table"] && Array.isArray(results.network_risk["IP Risk Table"])) {
        for (const iprt of results.network_risk["IP Risk Table"]) {
          const ipRiskTableDoc = await IpRiskTable.create(iprt);
          ipRiskTableIds.push(ipRiskTableDoc._id);
        }
      }
      networkSecurityData["IP_Risk_Table"] = ipRiskTableIds;
    }

    // ---------------------------------------------------
    // 5. APPLICATION SECURITY:
    // Expected structure: { status, result: { Domain, risk, Alerts, Report } }
    let applicationSecurityDoc;
    if (results.application) {
      const appSec = results.application.result || results.application; // Note: support both wrapped and direct structures.
      let alertIds = [];
      if (appSec.Alerts && Array.isArray(appSec.Alerts)) {
        for (const alert of appSec.Alerts) {
          const alertDoc = await ApplicationAlerts.create(alert);
          alertIds.push(alertDoc._id);
        }
      }
      let reportIds = [];
      if (appSec.Report) {
        const reportDoc = await ApplicationReports.create(appSec.Report);
        reportIds.push(reportDoc._id);
      }
      const appRisk = appSec?.risk
        ?? appSec?.Risk
        ?? (() => {
          const fallbackRisk = calculateApplicationRiskFromAlerts(appSec?.Alerts || []);
          return fallbackRisk ? { risk: fallbackRisk } : undefined;
        })();

      const appSecData = {
        Domain: appSec.Domain,
        risk: appRisk ? appRisk : undefined,
        alerts: alertIds,
        reports: reportIds
      };
      applicationSecurityDoc = await ApplicationSecurity.create(appSecData);
    }

    // ---------------------------------------------------
    // 6. SUBDOMAINS:
    const subdomainsArray = results.subdomains || [];

    // ---------------------------------------------------
    // 7. Update the main Result document referenced by the scan.
    const updateFields = {
      endpointSecurity: vulnerabilityIds, // Array of Vulnerability ObjectIds.
      applicationSecurity: applicationSecurityDoc ? applicationSecurityDoc._id : undefined,
      ipReputation: ipReputationIds,
      dnsHealth: dnsResultIds,
      networkSecurity: networkSecurityData,
      subdomains: subdomainsArray
    };

    // Remove keys with undefined values.
    Object.keys(updateFields).forEach(key => {
      if (updateFields[key] === undefined) {
        delete updateFields[key];
      }
    });

    const updatedResults = await Result.create(updateFields);
    if (!updatedResults) {
      return res.status(404).json({ error: "Failed to update results." });
    }

    // ---------------------------------------------------
    // 8. Update the scan document progress to 100.
    const updatedScan = await Scan.findByIdAndUpdate(
      scan._id,
      { $set: { progress: 100, status: 'Completed', results: updatedResults._id } },
      { new: true }
    );

    // ---------------------------------------------------
    // 9. Send response with updated scan information.
    return res.status(200).json({
      message: "Scan and Results updated successfully",
      scan: updatedScan
    });
  } catch (error) {
    console.error("Error posting results:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Helper: findScanById
 * Loads a scan, populates user and target, and checks for authorization.
 */
async function findScanById(scanId, userId) {
  const scan = await Scan.findById(scanId)
    .populate('user', 'name email')
    .populate('target', 'domainOrIP riskFactor');
  if (!scan) {
    const err = new Error('Scan not found');
    err.statusCode = 404;
    throw err;
  }
  // if (scan.user._id.toString() !== userId.toString()) {
  //   const err = new Error('Not authorized');
  //   err.statusCode = 403;
  //   throw err;
  // }
  return scan;
}

/**
 * getScan
 * Retrieves a scan and returns it.
 */
async function getScan(req, res, next) {
  try {
    const { scanId } = req.params;
    const userId = req.user._id;

    const scan = await Scan.findById(scanId)
      .populate('user', 'name email')
      .populate('target', 'domainOrIP riskFactor')
      .populate({
        path: 'results',
        populate: [
          { path: 'endpointSecurity' },
          { path: 'dnsHealth' },
          { path: 'ipReputation' },
          { path: 'networkSecurity.IP_Variables' },
          { path: 'networkSecurity.Vulnerability_Variables' },
          { path: 'networkSecurity.Risk_Factors' },
          { path: 'networkSecurity.IP_Risk_Table' },
          {
            path: 'applicationSecurity',
            populate: [
              { path: 'alerts', model: 'ApplicationAlerts' },
              { path: 'reports', model: 'ApplicationReports' }
            ]
          }
        ]
      });

    if (!scan) {
      return res.status(404).json({ success: false, message: 'Scan not found' });
    }

    let scanStages = null;

    // Only poll external progress if the scan is still actively running (not cancelled or complete)
    if (scan.status !== 'Cancelled' && scan.progress < 100) {
      try {
        const response = await axios.post('http://localhost:8001/api/get-scan-progress', {
          id: scanId,
          target: scan.target.domainOrIP
        });

        // Update scan progress in database
        if (response.data && response.data.progress !== undefined) {
          await Scan.findByIdAndUpdate(scanId, {
            progress: response.data.progress
          });
          scan.progress = response.data.progress;
        }

        if (response.data?.scan_stages) {
          scanStages = response.data.scan_stages;
        }
      } catch (error) {
        console.error('Error getting scan progress:', error);
      }
    }

    // Calculate average risk factors
    let riskFactors = {
      network: 0,
      application: 0,
      dns: 0,
      ipReputation: 0,
      count: 0
    };

    // Network Security Risk
    const networkRiskValue = toFiniteNumber(scan.results?.networkSecurity?.["Overall Average Risk Factor (%)"]);
    if (networkRiskValue !== null) {
      riskFactors.network = networkRiskValue / 10;
      riskFactors.count++;
    }

    // Application Security Risk
    let applicationRiskScore = getApplicationRiskScore(scan.results?.applicationSecurity);
    if (applicationRiskScore === null) {
      const fallbackRisk = calculateApplicationRiskFromAlerts(scan.results?.applicationSecurity?.alerts || []);
      if (fallbackRisk) {
        applicationRiskScore = fallbackRisk.score;
      }
    }
    if (applicationRiskScore !== null) {
      riskFactors.application = applicationRiskScore;
      riskFactors.count++;
    }

    // DNS Health Risk
    if (scan.results?.dnsHealth?.length > 0) {
      const dnsRisks = scan.results.dnsHealth.map(dns => dns.Risk_Factor || 0);
      riskFactors.dns = dnsRisks.reduce((a, b) => a + b, 0) / dnsRisks.length;
      riskFactors.count++;
    }

    // IP Reputation Risk
    if (scan.results?.ipReputation?.length > 0) {
      const ipRisks = scan.results.ipReputation.map(ip => ip.Risk_Factor || 0);
      riskFactors.ipReputation = ipRisks.reduce((a, b) => a + b, 0) / ipRisks.length;
      riskFactors.count++;
    }

    // Calculate overall average risk factor
    const overallRiskFactor = riskFactors.count > 0
      ? (riskFactors.network + riskFactors.application + riskFactors.dns + riskFactors.ipReputation) / riskFactors.count
      : 0;

    // Add risk factors to the response
    const responseData = {
      success: true,
      data: {
        ...scan.toObject(),
        scanStages,
        riskFactors: {
          network: riskFactors.network,
          application: riskFactors.application,
          dns: riskFactors.dns,
          ipReputation: riskFactors.ipReputation,
          overall: overallRiskFactor
        }
      }
    };

    return res.status(200).json(responseData);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * getScanApplicationSecurity
 * Returns only the Application Security data for a scan.
 */
async function getScanApplicationSecurity(req, res, next) {
  try {
    const { scanId } = req.params;
    const scan = await findScanById(scanId, req.user._id);

    await scan.populate({
      path: 'results',
      select: 'applicationSecurity',
      populate: {
        path: 'applicationSecurity',
        populate: [
          { path: 'alerts', model: 'ApplicationAlerts', select: 'url alert method description risk confidence solution reference' },
          { path: 'reports', model: 'ApplicationReports', select: '' }
        ]
      }
    });

    return res.status(200).json({
      success: true,
      data: scan.results.applicationSecurity
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * getScanEndpointSecurity
 * Returns only the Endpoint Security (Vulnerabilities) data.
 */
async function getScanEndpointSecurity(req, res, next) {
  try {
    const { scanId } = req.params;
    const scan = await findScanById(scanId, req.user._id);

    await scan.populate({
      path: 'results',
      select: 'endpointSecurity',
      populate: {
        path: 'endpointSecurity',
        model: 'Vulnerability'
      }
    });

    return res.status(200).json({
      success: true,
      data: scan.results.endpointSecurity
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * getScanIPReputation
 * Returns only the IP Reputation data.
 */
async function getScanIPReputation(req, res, next) {
  try {
    const { scanId } = req.params;
    const scan = await findScanById(scanId, req.user._id);

    await scan.populate({
      path: 'results',
      select: 'ipReputation',
      populate: {
        path: 'ipReputation',
        model: 'IpReputationResult',
        populate: [
          {
            path: 'AbuseIPDB', model: 'AbuseIPDB',
            populate: [{
              path: 'DetailedReports',
              model: 'DetailedReport'
            }]
          },
          { path: 'StatData', model: 'StatData' },
          { path: 'LineChart', model: 'LineChart' },
          { path: 'BarChart', model: 'BarChart' }
        ]
      }
    });

    return res.status(200).json({
      success: true,
      data: scan.results.ipReputation
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * getScanDNSHealth
 * Returns only the DNS Health data.
 */
async function getScanDNSHealth(req, res, next) {
  try {
    const { scanId } = req.params;
    const scan = await findScanById(scanId, req.user._id);

    await scan.populate({
      path: 'results',
      select: 'dnsHealth',
      populate: {
        path: 'dnsHealth',
        model: 'DnsResult'
      }
    });

    return res.status(200).json({
      success: true,
      data: scan.results.dnsHealth
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * getScanNetworkSecurity
 * Returns only the Network Security data.
 */
async function getScanNetworkSecurity(req, res, next) {
  try {
    const { scanId } = req.params;
    const scan = await findScanById(scanId, req.user._id);

    // Populate the "results" field on the Scan.
    await scan.populate('results');
    const resultDoc = scan.results;
    if (!resultDoc) {
      return res.status(404).json({ success: false, message: "Results not found for this scan" });
    }

    // Populate each nested array inside networkSecurity individually using Result.populate.
    await Result.populate(resultDoc, {
      path: 'networkSecurity.IP_Variables',
      model: 'IpVariable',
      strictPopulate: false
    });
    await Result.populate(resultDoc, {
      path: 'networkSecurity.Vulnerability_Variables',
      model: 'VulnerabilityVariable',
      strictPopulate: false
    });
    await Result.populate(resultDoc, {
      path: 'networkSecurity.Risk_Factors',
      model: 'RiskFactor',
      strictPopulate: false
    });
    await Result.populate(resultDoc, {
      path: 'networkSecurity.IP_Risk_Table',
      model: 'IpRiskTable',
      strictPopulate: false
    });

    return res.status(200).json({
      success: true,
      data: resultDoc.networkSecurity
    });
  } catch (error) {
    return next(error);
  }
}


/**
 * getScans
 * Returns all scans for the authenticated user.
 */
async function getScans(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User authenticated' });
    }

    const scans = await Scan.find({ user: req.user._id })
      .populate('target', 'domainOrIP riskFactor')
      .sort({ createdAt: -1 });

    const scanStagesById = {};

    for (const scan of scans) {
      if (scan.progress >= 100 || scan.status === 'Cancelled' || !scan.target?.domainOrIP) continue;

      try {
        const response = await axios.post('http://localhost:8001/api/get-scan-progress', {
          id: scan._id,
          target: scan.target.domainOrIP
        });

        if (response.data && response.data.progress !== undefined) {
          scan.progress = response.data.progress;
          await Scan.findByIdAndUpdate(scan._id, {
            progress: response.data.progress
          });
        }

        if (response.data?.scan_stages) {
          scanStagesById[scan._id.toString()] = response.data.scan_stages;
        }
      } catch (error) {
        console.error(`Error refreshing scan progress for ${scan._id}:`, error.message);
      }
    }

    const scansPayload = scans.map((scan) => {
      const scanObject = scan.toObject();
      scanObject.scanStages = scanStagesById[scan._id.toString()] || null;
      return scanObject;
    });

    return res.status(200).json({
      success: true,
      data: scansPayload
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  stopScan,
  deleteScan,
  addScan,
  getScan,
  getScanApplicationSecurity,
  getScanEndpointSecurity,
  getScanIPReputation,
  getScanDNSHealth,
  getScanNetworkSecurity,
  getScans,
  postResults
};
