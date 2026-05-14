const mongoose = require("mongoose");

/* ======================================
   1. DNS RESULTS
   ====================================== */
const dnsRecordsSchema = new mongoose.Schema({
  A: [String],
  AAAA: [String],
  MX: [String],
  NS: [String],
  TXT: [String],
  CNAME: [String],
  SOA: [String],
  DS: [String],
  DNSKEY: [String]
}, { _id: false });

const dnsResultSchema = new mongoose.Schema({
  Domain: { type: String, required: true },
  Dns_Records: dnsRecordsSchema,
  Risk_Factor: { type: Number },
  Health_Status: { type: String }
}, { collection: "dns_results" });
const DnsResult = mongoose.model("DnsResult", dnsResultSchema);

/* ======================================
   2. DETAILED REPORTS (for AbuseIPDB)
   ====================================== */
const detailedReportSchema = new mongoose.Schema({
  ReportedAt: { type: Date },
  Comment: { type: String },
  Categories: [{ type: Number }],
  ReporterID: { type: Number },
  ReporterCountryCode: { type: String },
  ReporterCountryName: { type: String }
}, { collection: "detailed_reports" });
const DetailedReport = mongoose.model("DetailedReport", detailedReportSchema);

/* ======================================
   3. ABUSEIPDB
   ====================================== */
const abuseIPDBSchema = new mongoose.Schema({
  IPAddress: { type: String },
  IsPublic: { type: Boolean },
  IPVersion: { type: Number },
  IsWhitelisted: { type: Boolean },
  AbuseConfidenceScore: { type: Number },
  CountryCode: { type: String },
  CountryName: { type: String },
  UsageType: { type: String },
  ISP: { type: String },
  Domain: { type: String },
  Hostnames: [{ type: String }],
  IsTOR: { type: Boolean },
  TotalReports: { type: Number },
  NumberofDistinctUsers: { type: Number },
  LastReportedAt: { type: Date },
  DetailedReports: [{ type: mongoose.Schema.Types.ObjectId, ref: "DetailedReport" }]
}, { collection: "abuseipdb" });
const AbuseIPDB = mongoose.model("AbuseIPDB", abuseIPDBSchema);

/* ======================================
   4. VIRUSTOTAL (Embedded)
   ====================================== */
const virusTotalSchema = new mongoose.Schema({
  MaliciousVotes: { type: Number },
  SuspiciousVotes: { type: Number }
}, { _id: false }); // small, so we keep it embedded

/* ======================================
   5. STAT DATA, LINE CHART, BAR CHART (Separate Collections)
   ====================================== */
const statDataSchema = new mongoose.Schema({}, { strict: false, collection: "stat_datas" });
const StatData = mongoose.model("StatData", statDataSchema);

const lineChartSchema = new mongoose.Schema({
  key: { type: Number },
  value: { type: Number }
}, { collection: "line_charts" });
const LineChart = mongoose.model("LineChart", lineChartSchema);

const barChartSchema = new mongoose.Schema({
  key: { type: String },
  value: { type: Number }
}, { collection: "bar_charts" });
const BarChart = mongoose.model("BarChart", barChartSchema);

/* ======================================
   6. IP REPUTATION RESULTS (Separate Collection)
   ====================================== */
const ipReputationResultSchema = new mongoose.Schema({
  Domain: { type: String },
  IP: { type: String },
  Risk_Factor: { type: Number },
  Health_Status: { type: String },
  VirusTotal: virusTotalSchema, // embedded
  // Instead of embedding AbuseIPDB details, we reference a document from AbuseIPDB
  "AbuseIPDB": { type: mongoose.Schema.Types.ObjectId, ref: "AbuseIPDB" },
  "StatData": [{ type: mongoose.Schema.Types.ObjectId, ref: "StatData" }],
  "LineChart": [{ type: mongoose.Schema.Types.ObjectId, ref: "LineChart" }],
  "BarChart": [{ type: mongoose.Schema.Types.ObjectId, ref: "BarChart" }]
}, { collection: "ip_reputation_results" });
const IpReputationResult = mongoose.model("IpReputationResult", ipReputationResultSchema);

/* ======================================
   7. VULNERABILITIES (Application/Endpoint Security)
   ====================================== */
// Instead of embedding vulnerabilityResultSchema in a parent document,
// we create a Vulnerability collection. We add a 'scanType' field to indicate which scan it belongs to.
const vulnerabilityResultSchema = new mongoose.Schema({
  "Affected Software/OS": { type: String },
  "BIDs": { type: String },
  "CERTs": { type: String },
  "CVEs": { type: String },
  "CVSS": { type: Number },
  "Hostname": { type: String },
  "IP": { type: String },
  "Impact": { type: String },
  "NVT Name": { type: String },
  "NVT OID": { type: String },
  "Other References": { type: String },
  "Port": { type: String },
  "Port Protocol": { type: String },
  "Product Detection Result": { type: String },
  "QoD": { type: Number },
  "Result ID": { type: String },
  "Severity": { type: String },
  "Solution": { type: String },
  "Solution Type": { type: String },
  "Specific Result": { type: String },
  "Summary": { type: String },
  "Task ID": { type: String },
  "Task Name": { type: String },
  "Timestamp": { type: Date },
  "Vulnerability Detection Method": { type: String },
  "Vulnerability Insight": { type: String }
}, { collection: "vulnerabilities" });
const Vulnerability = mongoose.model("Vulnerability", vulnerabilityResultSchema);

/* ======================================
   8. NETWORK SECURITY (Separate Collections for Nested Arrays)
   ====================================== */
// IP Variables
const ipVariableSchema = new mongoose.Schema({
  IP: { type: String },
  Hostname: { type: String },
  POE: { type: Number },
  POP: { type: Number }
}, { collection: "ip_variables" });
const IpVariable = mongoose.model("IpVariable", ipVariableSchema);

// Vulnerability Variables
const vulnerabilityVariableSchema = new mongoose.Schema({
  CVE: { type: String },
  TR: { type: Number },
  EP: { type: Number },
  CVSS: { type: Number },
  Published: { type: Date },
  "Last Modified": { type: Date },
  "Vuln Status": { type: String },
  Description: { type: String }
}, { collection: "vulnerability_variables" });
const VulnerabilityVariable = mongoose.model("VulnerabilityVariable", vulnerabilityVariableSchema);

// Risk Factors
const riskFactorSchema = new mongoose.Schema({
  IP: { type: String },
  Port: { type: Number, default: null },
  CVE: { type: String },
  "Risk Factor": { type: Number },
  "Risk Level": { type: String }
}, { collection: "risk_factors" });
const RiskFactor = mongoose.model("RiskFactor", riskFactorSchema);

// IP Risk Table
const ipRiskTableSchema = new mongoose.Schema({
  IP: { type: String },
  Hostname: { type: String },
  "Vulnerability Count": { type: Number },
  "Average Risk Factor (%)": { type: Number },
  "Risk Level": { type: String }
}, { collection: "ip_risk_tables" });
const IpRiskTable = mongoose.model("IpRiskTable", ipRiskTableSchema);

// Now, define a NetworkSecurity schema that references these collections.
const networkSecuritySchema = new mongoose.Schema({
  "Overall Average Risk Factor (%)": { type: Number },
  "Total Vulnerabilities": { type: Number },
  "Average Vulnerability Time (AVT)": { type: Number },
  "IP_Variables": [{ type: mongoose.Schema.Types.ObjectId, ref: "IpVariable" }],
  "Vulnerability_Variables": [{ type: mongoose.Schema.Types.ObjectId, ref: "VulnerabilityVariable" }],
  "Risk_Factors": [{ type: mongoose.Schema.Types.ObjectId, ref: "RiskFactor" }],
  "IP_Risk_Table": [{ type: mongoose.Schema.Types.ObjectId, ref: "IpRiskTable" }]
}, { _id: false, strict: false });

/* ======================================
   9. APPLICATION SECURITY
   ====================================== */

// ApplicationAlerts model
const applicationAlertSchema = new mongoose.Schema({
  sourceid: { type: String, required: true },
  other: { type: String },
  method: { type: String },
  evidence: { type: String },
  pluginId: { type: String },
  cweid: { type: String },
  confidence: { type: String },
  sourceMessageId: { type: Number },
  wascid: { type: String },
  description: { type: String },
  messageId: { type: String },
  inputVector: { type: String },
  url: { type: String },
  tags: { type: Map, of: String },
  reference: { type: String },
  solution: { type: String },
  alert: { type: String },
  param: { type: String },
  attack: { type: String },
  name: { type: String },
  risk: { type: String },
  alertId: { type: String },
  alertRef: { type: String }
}, { collection: "application_alerts" });

const ApplicationAlerts = mongoose.model("ApplicationAlerts", applicationAlertSchema);

// ApplicationReports model

// Schema for instances within an alert (inside a site)
const instanceSchema = new mongoose.Schema({
  id: { type: String },
  uri: { type: String },
  method: { type: String },
  param: { type: String },
  attack: { type: String },
  evidence: { type: String },
  otherinfo: { type: String }
}, { _id: false });

// Schema for each alert inside a site
const reportAlertSchema = new mongoose.Schema({
  pluginid: { type: String },
  alertRef: { type: String },
  alert: { type: String },
  name: { type: String },
  riskcode: { type: String },
  confidence: { type: String },
  riskdesc: { type: String },
  desc: { type: String },
  instances: [instanceSchema],
  count: { type: String },
  solution: { type: String },
  otherinfo: { type: String },
  reference: { type: String },
  cweid: { type: String },
  wascid: { type: String },
  sourceid: { type: String }
}, { _id: false });

// Schema for each site within the report
const siteSchema = new mongoose.Schema({
  "@name": { type: String },
  "@host": { type: String },
  "@port": { type: String },
  "@ssl": { type: String },
  alerts: [reportAlertSchema]
}, { _id: false });

// Main ApplicationReports schema
const applicationReportSchema = new mongoose.Schema({
  "@programName": { type: String },
  "@version": { type: String },
  "@generated": { type: String },
  site: [siteSchema]
}, { collection: "application_reports" });

const ApplicationReports = mongoose.model("ApplicationReports", applicationReportSchema);
// For application security, the domainSchema becomes its own collection.

const riskSchema = new mongoose.Schema({
  score: { type: Number },
  level: { type: String }
}, { _id: false });

const domainSchema = new mongoose.Schema({
  Domain: { type: String, required: true },
  risk: riskSchema,
  alerts: [{ type: mongoose.Schema.Types.ObjectId, ref: "ApplicationAlerts" }],
  reports: [{ type: mongoose.Schema.Types.ObjectId, ref: "ApplicationReports" }]
}, { collection: "application_security" });
const ApplicationSecurity = mongoose.model("ApplicationSecurity", domainSchema);

/* ======================================
   10. MAIN RESULTS SCHEMA
   ====================================== */
const resultsSchema = new mongoose.Schema({
  endpointSecurity: [{ type: mongoose.Schema.Types.ObjectId, ref: "Vulnerability" }],
  applicationSecurity: { type: mongoose.Schema.Types.ObjectId, ref: "ApplicationSecurity" },
  ipReputation: [{ type: mongoose.Schema.Types.ObjectId, ref: "IpReputationResult" }],
  dnsHealth: [{ type: mongoose.Schema.Types.ObjectId, ref: "DnsResult" }],
  networkSecurity: networkSecuritySchema,
  subdomains: [{ type: String }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, { collection: "results" });
const Result = mongoose.model("Result", resultsSchema);

/* ======================================
   EXPORT MODELS
   ====================================== */
module.exports = {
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
};
