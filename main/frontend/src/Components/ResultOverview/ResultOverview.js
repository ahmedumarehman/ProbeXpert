import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Cookies from 'js-cookie';
import axios from 'axios';
import { Alert, Badge, Button, Card, Col, Container, ListGroup, Row, Table } from 'react-bootstrap';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import './ResultOverview.css';
import { API_BASE } from '../../config';
import logoDark from '../Icons/images/sentinal360-logo-dark.svg';

const REPORT_COLOR = [15, 23, 42];
const ACCENT_COLOR = [6, 182, 212];

const toDisplayValue = (value, fallback = 'N/A') => {
    if (value === null || value === undefined || value === '') return fallback;
    if (typeof value === 'number' && Number.isFinite(value)) return value.toFixed(2).replace(/\.00$/, '');
    return String(value);
};

const formatPdfDate = (value) => {
    if (!value) return 'N/A';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleString();
};

const getBestText = (...values) => {
    const match = values.find((value) => value !== undefined && value !== null && String(value).trim() !== '');
    return match !== undefined && match !== null ? String(match) : 'N/A';
};

const getScanTypeDescription = (scanType) => {
    const normalized = String(scanType || '').toLowerCase();
    if (normalized === 'shallow') return 'A Shallow scan gives a faster, broad check of the target and helps spot obvious issues early.';
    if (normalized === 'deep') return 'A Deep scan performs a more detailed inspection and usually reveals more issues, but it takes longer.';
    if (normalized === 'individual') return 'An Individual scan focuses on a specific part of the target instead of checking everything at once.';
    return 'The scan type describes how broad and detailed the security check was.';
};

const getRiskMeaning = (value) => {
    const num = Number(value) || 0;
    if (num >= 7) return 'High concern: needs quick attention.';
    if (num >= 4) return 'Moderate concern: should be reviewed.';
    if (num > 0) return 'Low concern: worth monitoring.';
    return 'No notable risk was recorded.';
};

const addPageHeader = (doc, title, subtitle) => {
    doc.setFillColor(...REPORT_COLOR);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(title, 14, 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(subtitle, 14, 18);
    doc.setDrawColor(...ACCENT_COLOR);
    doc.setLineWidth(0.6);
    doc.line(14, 24, 196, 24);
};

const addSectionTitle = (doc, title, y) => {
    doc.setTextColor(...REPORT_COLOR);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(title, 14, y);
    doc.setDrawColor(...ACCENT_COLOR);
    doc.setLineWidth(0.4);
    doc.line(14, y + 2, 196, y + 2);
    return y + 8;
};

const addWrappedText = (doc, text, x, y, maxWidth, options = {}) => {
    const lines = doc.splitTextToSize(String(text || ''), maxWidth);
    doc.setTextColor(options.color || 51, options.color || 65, options.color || 85);
    doc.setFont('helvetica', options.fontStyle || 'normal');
    doc.setFontSize(options.fontSize || 10);
    doc.text(lines, x, y);
    return y + lines.length * (options.lineHeight || 5) + 1;
};

const svgUrlToDataUrl = async (url) => {
    try {
        const response = await fetch(url);
        const svgText = await response.text();
        return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgText)))}`;
    } catch {
        return null;
    }
};

const ensurePageSpace = (doc, y, requiredSpace = 26) => {
    if (y > 280 - requiredSpace) {
        doc.addPage();
        addPageHeader(doc, 'Sentinal360 Security Report', 'Plain-language summary of the scan results');
        return 34;
    }
    return y;
};

const normalizeRiskLevel = (value) => String(value || 'Informational').trim();

const getEndpointName = (entry) => getBestText(entry?.Name, entry?.['NVT Name'], entry?.NVT, entry?.Title, entry?.Summary, 'Finding');

const getEndpointSeverity = (entry) => getBestText(entry?.Severity, entry?.Threat, entry?.['Risk Level'], 'N/A');

const getEndpointPort = (entry) => getBestText(entry?.Port, entry?.PortNumber, 'N/A');

const isRealSecurityFinding = (entry) => {
    const name = String(entry?.Name || '').toLowerCase();
    const severity = String(entry?.Severity || '').toLowerCase();
    const logWords = ['reporting', 'consolidation', 'hostname determination', 'traceroute', 'log', 'informational'];
    const isLog = logWords.some(word => name.includes(word)) || severity === 'log' || severity === 'informational';
    return !isLog;
};

const getEndpointExplanation = (entry) => {
    const severity = String(entry?.Severity || '').toLowerCase();
    if (severity === 'critical' || severity === 'high') {
        return 'This is a serious security issue that could be exploited. Address immediately.';
    }
    if (severity === 'medium') {
        return 'This is a moderate issue that could be used in attacks. Schedule for remediation.';
    }
    if (severity === 'low') {
        return 'This is a minor issue with limited impact. Monitor and fix when possible.';
    }
    return 'This is informational. No immediate action required.';
};

const getAlertTitle = (alert, index) => getBestText(alert?.name, alert?.alert, alert?.description, `Alert ${index + 1}`);

const getAlertDescription = (alert) => getBestText(alert?.description, alert?.solution, alert?.evidence, 'No extra details were stored for this alert.');

const getSeverityLabel = (level) => {
    const normalized = String(level || '').toLowerCase();
    if (normalized === 'critical') return 'CRITICAL – Fix immediately';
    if (normalized === 'high') return 'HIGH – Fix soon';
    if (normalized === 'medium') return 'MEDIUM – Plan to fix';
    if (normalized === 'low') return 'LOW – Monitor';
    return 'INFORMATIONAL';
};

const getTopRisks = (alerts, dnsEntries, ipEntries, endpointEntries) => {
    const risks = [];
    const criticalAlerts = alerts.filter(a => String(a?.risk || '').toLowerCase() === 'critical' || String(a?.risk || '').toLowerCase() === 'high');
    if (criticalAlerts.length > 0) {
        risks.push({
            title: `${criticalAlerts.length} High-Risk Application Alert${criticalAlerts.length > 1 ? 's' : ''}`,
            priority: 1,
            action: 'Review and patch vulnerable components',
        });
    }
    const badDns = dnsEntries.filter(d => Number(d?.Risk_Factor) > 5);
    if (badDns.length > 0) {
        risks.push({
            title: `${badDns.length} DNS Configuration Issue${badDns.length > 1 ? 's' : ''}`,
            priority: 2,
            action: 'Review DNS records for consistency and security',
        });
    }
    const badIps = ipEntries.filter(ip => String(ip?.Health_Status || '').toLowerCase() !== 'excellent' && String(ip?.Health_Status || '').toLowerCase() !== 'good');
    if (badIps.length > 0) {
        risks.push({
            title: `${badIps.length} IP Reputation Issue${badIps.length > 1 ? 's' : ''}`,
            priority: 3,
            action: 'Investigate IP reputation and resolve issues',
        });
    }
    if (endpointEntries.length > 0) {
        const realEndpointFindings = endpointEntries.filter(isRealSecurityFinding);
        if (realEndpointFindings.length > 0) {
            risks.push({
                title: `${realEndpointFindings.length} Endpoint Security Finding${realEndpointFindings.length > 1 ? 's' : ''}`,
                priority: 4,
                action: 'Review endpoint findings and plan remediation',
            });
        }
    }
    return risks.sort((a, b) => a.priority - b.priority).slice(0, 3);
};

function ResultOverview() {
    const { scanId } = useParams();
    const navigate = useNavigate();
    const [resolvedScanId, setResolvedScanId] = useState(scanId || '');
    const [scanData, setScanData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        setResolvedScanId(scanId || '');
    }, [scanId]);

    useEffect(() => {
        if (scanId) return;

        const fetchLatestScanId = async () => {
            try {
                const token = Cookies.get("token");
                if (!token) return;

                const response = await axios.get('http://localhost:8000/api/v1/scans/getScans', {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                const scans = response?.data?.data || [];
                if (scans.length > 0 && scans[0]?._id) {
                    const latestId = scans[0]._id;
                    setResolvedScanId(latestId);
                    navigate(`/px-admin/results/${latestId}`, { replace: true });
                }
            } catch (error) {
                console.error('Error fetching latest scan for results view:', error);
            }
        };

        fetchLatestScanId();
    }, [scanId, navigate]);

    useEffect(() => {
        if (!resolvedScanId) return;

        const fetchScanDetails = async () => {
            try {
                setLoading(true);
                setError('');
                const token = Cookies.get('token');
                const response = await axios.get(`${API_BASE}/api/v1/scans/getScan/${resolvedScanId}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                setScanData(response?.data?.data || null);
            } catch (fetchError) {
                console.error('Error fetching scan details:', fetchError);
                setError(fetchError.response?.data?.message || 'Unable to load scan results right now.');
            } finally {
                setLoading(false);
            }
        };

        fetchScanDetails();
    }, [resolvedScanId]);

    const results = scanData?.results;
    const targetLabel = scanData?.target?.domainOrIP || 'Unknown target';
    const subdomains = results?.subdomains || [];
    const dnsEntries = results?.dnsHealth || [];
    const ipEntries = results?.ipReputation || [];
    const endpointEntries = results?.endpointSecurity || [];
    const appSecurity = results?.applicationSecurity;
    const applicationAlerts = appSecurity?.alerts || [];
    const riskFactors = scanData?.riskFactors || {};
    const networkStatus = results?.networkSecurity?.status;
    const networkReason = results?.networkSecurity?.reason;
    const networkEnrichmentUnavailable = String(networkStatus || '').toLowerCase() === 'unavailable';

    const applicationRiskBreakdown = useMemo(() => {
        return applicationAlerts.reduce((acc, alert) => {
            const level = (alert?.risk || 'Informational').toLowerCase();
            acc[level] = (acc[level] || 0) + 1;
            return acc;
        }, {});
    }, [applicationAlerts]);

    const dnsRecordCount = useMemo(() => {
        return dnsEntries.reduce((sum, entry) => {
            const records = entry?.Dns_Records || {};
            return sum + Object.values(records).reduce((inner, value) => inner + (Array.isArray(value) ? value.length : 0), 0);
        }, 0);
    }, [dnsEntries]);

    const ipReputationVisuals = useMemo(() => {
        const isResolved = (entry) => {
            const health = (entry?.Health_Status || '').trim().toLowerCase();
            const risk = Number(entry?.Risk_Factor);
            return health && health !== 'n/a' && Number.isFinite(risk);
        };

        const resolvedCount = ipEntries.filter(isResolved).length;
        const unresolvedCount = Math.max(ipEntries.length - resolvedCount, 0);

        const coverageData = [
            { name: 'Resolved', value: resolvedCount },
            { name: 'Unresolved', value: unresolvedCount },
        ].filter((item) => item.value > 0);

        const riskBars = ipEntries.slice(0, 10).map((entry, index) => ({
            name: entry.IP || entry.Domain || `IP ${index + 1}`,
            risk: Number.isFinite(Number(entry.Risk_Factor)) ? Number(entry.Risk_Factor) : 0,
            health: entry?.Health_Status && entry.Health_Status !== 'N/A' ? entry.Health_Status : 'Unresolved',
        }));

        const healthBreakdown = ipEntries.reduce((acc, entry) => {
            const health = (entry?.Health_Status || 'Unresolved').trim();
            const label = health && health !== 'N/A' ? health : 'Unresolved';
            acc[label] = (acc[label] || 0) + 1;
            return acc;
        }, {});

        return {
            resolvedCount,
            unresolvedCount,
            coverageData,
            riskBars,
            healthBreakdown,
        };
    }, [ipEntries]);

    const coverageColors = ['#22c55e', '#94a3b8'];
    const healthBreakdownEntries = Object.entries(ipReputationVisuals.healthBreakdown);

    const summaryCards = [
        { label: 'Progress', value: `${scanData?.progress ?? 0}%` },
        { label: 'Overall Risk', value: (riskFactors.overall ?? 0).toFixed(2) },
        { label: 'Subdomains', value: subdomains.length },
        { label: 'Endpoint Findings', value: endpointEntries.length },
        { label: 'DNS Records', value: dnsRecordCount },
        { label: 'App Alerts', value: applicationAlerts.length },
    ];

    const handleDownloadPdf = async () => {
        if (!scanData || !results) return;

        const doc = new jsPDF('p', 'mm', 'a4');
        const targetName = targetLabel || 'Unknown target';
        const scanDate = formatPdfDate(scanData?.updatedAt || scanData?.createdAt);
        const scanType = scanData?.scanType || 'Unknown';
        const overallRisk = toDisplayValue(riskFactors.overall ?? 0);
        const topSubdomains = subdomains.slice(0, 15);
        const topEndpoints = endpointEntries.slice(0, 10);
        const topDns = dnsEntries.slice(0, 10);
        const topIps = ipEntries.slice(0, 10);
        const topAlerts = applicationAlerts.slice(0, 8);
        const resolvedIps = ipReputationVisuals.resolvedCount;
        const unresolvedIps = ipReputationVisuals.unresolvedCount;
        const logoDataUrl = await svgUrlToDataUrl(logoDark);
        const topRisks = getTopRisks(applicationAlerts, dnsEntries, ipEntries, endpointEntries);

        doc.setFillColor(8, 15, 31);
        doc.rect(0, 0, 210, 297, 'F');
        doc.setFillColor(...REPORT_COLOR);
        doc.roundedRect(12, 12, 186, 273, 6, 6, 'F');
        doc.setDrawColor(...ACCENT_COLOR);
        doc.setLineWidth(0.7);
        doc.roundedRect(12, 12, 186, 273, 6, 6, 'S');

        if (logoDataUrl) {
            try {
                doc.addImage(logoDataUrl, 'SVG', 56, 24, 98, 55);
            } catch {
                // If SVG rendering fails, continue without the logo.
            }
        }

        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(24);
        doc.text('Security Scan Report', 105, 92, { align: 'center' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(12);
        doc.text('A plain-language summary of the scan results', 105, 102, { align: 'center' });

        doc.setDrawColor(...ACCENT_COLOR);
        doc.setLineWidth(0.5);
        doc.line(34, 110, 176, 110);

        doc.setFontSize(13);
        doc.text(targetName, 105, 124, { align: 'center' });
        doc.setFontSize(10);
        doc.setTextColor(203, 213, 225);
        doc.text(`Scan ID: ${resolvedScanId}`, 105, 133, { align: 'center' });
        doc.text(`Type: ${scanType}  •  Updated: ${scanDate}`, 105, 140, { align: 'center' });

        doc.setFillColor(15, 23, 42);
        doc.roundedRect(26, 154, 158, 56, 4, 4, 'F');
        doc.setTextColor(226, 232, 240);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('Quick take', 34, 166);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.text(doc.splitTextToSize('This report groups the most important findings into short summaries so a non-technical reader can quickly understand what was found and what it may mean.', 142), 34, 174);

        doc.setFillColor(15, 23, 42);
        doc.roundedRect(26, 218, 158, 35, 4, 4, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('Main message', 34, 230);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.text(doc.splitTextToSize(getRiskMeaning(riskFactors.overall), 142), 34, 238);

        doc.addPage();
        addPageHeader(doc, 'Sentinal360 Security Report', 'Plain-language summary of the scan results');

        let y = 38;
        y = addSectionTitle(doc, 'Executive Summary', y);
        y = addWrappedText(doc, `Overall Risk Level: ${getRiskMeaning(riskFactors.overall)}`, 14, y, 180, { fontSize: 11, fontStyle: 'bold' });
        const realEndpointsCountSummary = endpointEntries.filter(isRealSecurityFinding).length;
        y = addWrappedText(doc, `This scan found ${realEndpointsCountSummary} actual endpoint security issues, ${applicationAlerts.length} application alerts, and ${dnsEntries.length} DNS records requiring review.`, 14, y + 2, 180);

        if (topRisks.length > 0) {
            y = ensurePageSpace(doc, y + 4, 50);
            y = addSectionTitle(doc, 'Critical Actions – Address First', y);
            topRisks.forEach((risk, idx) => {
                const color = idx === 0 ? [220, 38, 38] : idx === 1 ? [245, 158, 11] : [59, 130, 246];
                doc.setFillColor(...color);
                doc.roundedRect(14, y - 2, 182, 8, 2, 2, 'F');
                doc.setTextColor(255, 255, 255);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(9);
                doc.text(`${idx + 1}. ${risk.title}`, 18, y + 2);
                doc.setTextColor(51, 65, 85);
                doc.setFont('helvetica', 'normal');
                y = addWrappedText(doc, `→ Action: ${risk.action}`, 18, y + 7, 170, { fontSize: 9 });
            });
        }

        y = ensurePageSpace(doc, y + 2, 30);
        y = addWrappedText(doc, targetName, 14, y, 180, { fontSize: 18, fontStyle: 'bold', color: 15 });
        y = addWrappedText(doc, `Scan ID: ${resolvedScanId}`, 14, y, 180, { fontSize: 10 });
        y = addWrappedText(doc, `Scan type: ${scanType} | Updated: ${scanDate}`, 14, y, 180, { fontSize: 10 });
        y = addWrappedText(doc, getScanTypeDescription(scanType), 14, y + 2, 180, { fontSize: 10 });

        y = ensurePageSpace(doc, y + 2, 40);
        y = addSectionTitle(doc, 'Quick summary', y);

        autoTable(doc, {
            startY: y,
            margin: { left: 14, right: 14 },
            theme: 'grid',
            head: [['Item', 'Value', 'What it means']],
            body: [
                ['Scan status', String(scanData?.status || (scanData?.progress >= 100 ? 'Completed' : 'Running')), 'Shows whether the scan finished or is still in progress.'],
                ['Overall risk', overallRisk, getRiskMeaning(riskFactors.overall)],
                ['Progress', `${scanData?.progress ?? 0}%`, 'How much of the scan has finished.'],
                ['Subdomains', String(subdomains.length), 'Separate site addresses found under the main domain.'],
                ['DNS records', String(dnsRecordCount), 'Configuration records used by the domain to work correctly.'],
                ['Endpoint findings', String(endpointEntries.filter(isRealSecurityFinding).length), 'Actual security issues found (excludes scan process logs).'],
                ['Application alerts', String(applicationAlerts.length), 'Web application warnings or possible weaknesses.'],
                ['IP reputation entries', String(ipEntries.length), `Resolved: ${resolvedIps} | Unresolved: ${unresolvedIps}`],
                ['Network view', networkEnrichmentUnavailable ? 'Unavailable' : 'Available', networkEnrichmentUnavailable ? `The network enrichment step did not return extra detail.${networkReason ? ` ${networkReason}` : ''}` : 'The scan returned a usable network risk summary.'],
            ],
            styles: { fontSize: 9, cellPadding: 3, valign: 'top' },
            headStyles: { fillColor: REPORT_COLOR, textColor: 255, fontStyle: 'bold' },
            columnStyles: { 0: { cellWidth: 35 }, 1: { cellWidth: 25 }, 2: { cellWidth: 98 } },
            didDrawPage: (data) => {
                y = data.cursor.y + 4;
            },
        });

        y = ensurePageSpace(doc, y + 2, 50);
        y = addSectionTitle(doc, 'Risk breakdown', y);
        autoTable(doc, {
            startY: y,
            margin: { left: 14, right: 14 },
            theme: 'grid',
            head: [['Category', 'Risk score', 'Plain-language note']],
            body: [
                ['Network', toDisplayValue(riskFactors.network ?? 0), 'Shows risk from network-level checks.'],
                ['Application', toDisplayValue(riskFactors.application ?? 0), 'Shows risk from web app alerts and findings.'],
                ['DNS', toDisplayValue(riskFactors.dns ?? 0), 'Shows risk from domain name settings and records.'],
                ['IP Reputation', toDisplayValue(riskFactors.ipReputation ?? 0), 'Shows how trustworthy the IP addresses look online.'],
            ],
            styles: { fontSize: 9, cellPadding: 3, valign: 'top' },
            headStyles: { fillColor: REPORT_COLOR, textColor: 255, fontStyle: 'bold' },
            columnStyles: { 0: { cellWidth: 35 }, 1: { cellWidth: 25 }, 2: { cellWidth: 98 } },
            didDrawPage: (data) => {
                y = data.cursor.y + 4;
            },
        });

        y = ensurePageSpace(doc, y + 2, 56);
        y = addSectionTitle(doc, 'What each term means', y);
        y = addWrappedText(doc, 'Overall risk: A combined score showing how serious the scan looks overall.', 14, y, 180);
        y = addWrappedText(doc, 'Subdomains: Smaller site addresses under the main domain, such as login or api sections.', 14, y, 180);
        y = addWrappedText(doc, 'DNS health: Checks whether the domain records are set up correctly and consistently.', 14, y, 180);
        y = addWrappedText(doc, 'IP reputation: Checks whether the server IP appears safe or suspicious based on external services.', 14, y, 180);
        y = addWrappedText(doc, 'Endpoint findings: Observations from service or port scans that may expose weaknesses.', 14, y, 180);
        y = addWrappedText(doc, 'Application alerts: Web security warnings such as input handling, headers, or access control issues.', 14, y, 180);

        if (topAlerts.length > 0) {
            y = ensurePageSpace(doc, y + 4, 50);
            y = addSectionTitle(doc, 'Application alerts', y);
            y = addWrappedText(doc, `Alert mix: ${(Object.entries(applicationRiskBreakdown).map(([level, count]) => `${level} ${count}`).join(' • ')) || 'No application alerts were stored.'}`, 14, y, 180, { fontSize: 9 });
            const alertTableBody = topAlerts.map((alert, index) => [
                getAlertTitle(alert, index),
                getSeverityLabel(normalizeRiskLevel(alert?.risk)),
                getAlertDescription(alert),
            ]);
            autoTable(doc, {
                startY: y,
                margin: { left: 14, right: 14 },
                theme: 'grid',
                head: [['Alert', 'Severity & Action', 'Details']],
                body: alertTableBody,
                styles: { fontSize: 8.5, cellPadding: 3, valign: 'top' },
                headStyles: { fillColor: REPORT_COLOR, textColor: 255, fontStyle: 'bold' },
                columnStyles: { 0: { cellWidth: 40 }, 1: { cellWidth: 35 }, 2: { cellWidth: 83 } },
                didDrawPage: (data) => {
                    y = data.cursor.y + 4;
                },
            });
        }

        if (topDns.length > 0) {
            y = ensurePageSpace(doc, y + 4, 50);
            y = addSectionTitle(doc, 'DNS health', y);
            autoTable(doc, {
                startY: y,
                margin: { left: 14, right: 14 },
                theme: 'grid',
                head: [['Domain', 'Health', 'Risk']],
                body: topDns.map((entry) => [
                    getBestText(entry?.Domain),
                    getBestText(entry?.Health_Status),
                    toDisplayValue(entry?.Risk_Factor ?? 0),
                ]),
                styles: { fontSize: 8.5, cellPadding: 3, valign: 'top' },
                headStyles: { fillColor: REPORT_COLOR, textColor: 255, fontStyle: 'bold' },
                columnStyles: { 0: { cellWidth: 65 }, 1: { cellWidth: 35 }, 2: { cellWidth: 58 } },
                didDrawPage: (data) => {
                    y = data.cursor.y + 4;
                },
            });
        }

        if (topIps.length > 0) {
            y = ensurePageSpace(doc, y + 4, 50);
            y = addSectionTitle(doc, 'IP reputation', y);
            autoTable(doc, {
                startY: y,
                margin: { left: 14, right: 14 },
                theme: 'grid',
                head: [['IP', 'Health', 'Risk']],
                body: topIps.map((entry) => [
                    getBestText(entry?.IP),
                    getBestText(entry?.Health_Status),
                    toDisplayValue(entry?.Risk_Factor ?? 0),
                ]),
                styles: { fontSize: 8.5, cellPadding: 3, valign: 'top' },
                headStyles: { fillColor: REPORT_COLOR, textColor: 255, fontStyle: 'bold' },
                columnStyles: { 0: { cellWidth: 65 }, 1: { cellWidth: 35 }, 2: { cellWidth: 58 } },
                didDrawPage: (data) => {
                    y = data.cursor.y + 4;
                },
            });
        }

        const realEndpoints = topEndpoints.filter(isRealSecurityFinding);
        if (realEndpoints.length > 0) {
            y = ensurePageSpace(doc, y + 4, 50);
            y = addSectionTitle(doc, 'Top endpoint findings', y);
            y = addWrappedText(doc, `Found ${realEndpoints.length} actual security findings (filtered from scan process logs).`, 14, y, 180, { fontSize: 9 });
            autoTable(doc, {
                startY: y,
                margin: { left: 14, right: 14 },
                theme: 'grid',
                head: [['Finding', 'Severity', 'What It Means']],
                body: realEndpoints.map((entry) => [
                    getEndpointName(entry),
                    getSeverityLabel(getEndpointSeverity(entry)),
                    getEndpointExplanation(entry),
                ]),
                styles: { fontSize: 8, cellPadding: 3, valign: 'top' },
                headStyles: { fillColor: REPORT_COLOR, textColor: 255, fontStyle: 'bold' },
                columnStyles: { 0: { cellWidth: 50 }, 1: { cellWidth: 35 }, 2: { cellWidth: 83 } },
                didDrawPage: (data) => {
                    y = data.cursor.y + 4;
                },
            });
        } else if (topEndpoints.length > 0) {
            y = ensurePageSpace(doc, y + 4, 20);
            y = addSectionTitle(doc, 'Endpoint findings', y);
            y = addWrappedText(doc, `The endpoint scan completed successfully. All findings were process logs or informational data, with no actual security vulnerabilities detected.`, 14, y, 180, { fontSize: 9 });
        }

        if (topSubdomains.length > 0) {
            y = ensurePageSpace(doc, y + 4, 40);
            y = addSectionTitle(doc, 'Discovered subdomains', y);
            const wrappedSubdomains = topSubdomains.map((item) => `• ${item}`);
            y = addWrappedText(doc, wrappedSubdomains.join('\n'), 14, y, 180, { fontSize: 9 });
        }

        y = ensurePageSpace(doc, y + 4, 40);
        y = addSectionTitle(doc, 'How to read this report', y);
        y = addWrappedText(doc, 'A higher risk score means the scan found more issues worth reviewing. Low scores are not always perfect, but they usually mean fewer signals of concern.', 14, y, 180);
        y = addWrappedText(doc, 'Unresolved IP reputation entries do not always mean a problem; they can also mean the lookup service did not return a clear answer.', 14, y, 180);
        y = addWrappedText(doc, 'Use this PDF as a management-friendly summary. The live web page has the full interactive tables and charts.', 14, y, 180);

        y = ensurePageSpace(doc, y + 4, 50);
        y = addSectionTitle(doc, 'Recommended Next Steps', y);
        y = addWrappedText(doc, `1. Review the "Critical Actions" section above and assign each task to a team member.`, 14, y, 180);
        y = addWrappedText(doc, `2. Set target dates for remediating each issue based on severity.`, 14, y, 180);
        y = addWrappedText(doc, `3. Re-run this scan after remediation to confirm fixes.`, 14, y, 180);
        y = addWrappedText(doc, `4. Schedule monthly or quarterly scans to monitor for new issues.`, 14, y, 180);
        y = addWrappedText(doc, `5. Refer to the full interactive dashboard for detailed findings and evidence.`, 14, y, 180);

        y = ensurePageSpace(doc, y + 4, 30);
        doc.setDrawColor(...ACCENT_COLOR);
        doc.setLineWidth(0.3);
        doc.line(14, y, 196, y);
        y = addWrappedText(doc, `Report Generated: ${new Date().toLocaleString()} | Powered by Sentinal360`, 14, y + 3, 180, { fontSize: 8 });

        doc.save(`${String(targetName).replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}_security_report.pdf`);
    };

    return (
        <Container fluid className="result-overview py-3">
            {!resolvedScanId ? (
                <div style={{ padding: '1rem' }}>No scan found yet. Run a scan first to view results.</div>
            ) : loading ? (
                <div style={{ padding: '1rem' }}>Loading results...</div>
            ) : error ? (
                <Alert variant="danger">{error}</Alert>
            ) : !scanData ? (
                <div style={{ padding: '1rem' }}>Scan not found.</div>
            ) : !results ? (
                <div className="global-card mb-3">
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                        <div>
                            <Badge bg="transparent" className="dashboard-hero-badge">Scan Results</Badge>
                            <h2 className="mt-3 mb-2">{targetLabel}</h2>
                            <p className="mb-1">Scan ID: {resolvedScanId}</p>
                            <p className="mb-0">Scan type: {scanData?.scanType || 'Unknown'} • Updated: {scanData?.updatedAt ? new Date(scanData.updatedAt).toLocaleString() : 'N/A'}</p>
                        </div>
                        <Badge bg="transparent" className={`recent-scan-status ${(scanData?.progress || 0) >= 100 ? 'done' : 'running'}`}>
                            {(scanData?.progress || 0) >= 100 ? 'Completed' : `${scanData?.progress || 0}%`}
                        </Badge>
                    </div>
                    <Alert variant="warning" className="mt-3">
                        <strong>Results not yet available.</strong> The scan completed but no plugin results were received. This can happen if the scan was stopped early or the plugins did not produce output. Try running a new scan for <strong>{targetLabel}</strong>.
                    </Alert>
                </div>
            ) : (
                <>
                    <div className="global-card mb-3">
                        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                            <div>
                                <Badge bg="transparent" className="dashboard-hero-badge">Native Results View</Badge>
                                <h2 className="mt-3 mb-2">{targetLabel}</h2>
                                <p className="mb-1">Scan ID: {resolvedScanId}</p>
                                <p className="mb-0">Scan type: {scanData?.scanType || 'Unknown'} • Updated: {scanData?.updatedAt ? new Date(scanData.updatedAt).toLocaleString() : 'N/A'}</p>
                            </div>
                            <div className="d-flex flex-column align-items-end gap-2">
                                <Badge bg="transparent" className={`recent-scan-status ${(scanData?.progress || 0) >= 100 ? 'done' : 'running'}`}>
                                    {(scanData?.progress || 0) >= 100 ? 'Completed' : `${scanData?.progress || 0}%`}
                                </Badge>
                                <Button
                                    variant="info"
                                    className="fw-semibold text-dark"
                                    onClick={handleDownloadPdf}
                                    disabled={!results}
                                >
                                    Download PDF
                                </Button>
                            </div>
                        </div>
                    </div>

                    <Row className="g-3 mb-3">
                        {summaryCards.map((card) => (
                            <Col md={4} lg={2} key={card.label}>
                                <div className="global-card h-100">
                                    <div className="scan-metric-label">{card.label}</div>
                                    <h3 className="mt-2 mb-0">{card.value}</h3>
                                </div>
                            </Col>
                        ))}
                    </Row>

                    <Row className="g-3">
                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>Risk Breakdown</Card.Title>
                                    <ListGroup variant="flush">
                                        <ListGroup.Item>Network: {(riskFactors.network ?? 0).toFixed(2)}</ListGroup.Item>
                                        <ListGroup.Item>Application: {(riskFactors.application ?? 0).toFixed(2)}</ListGroup.Item>
                                        <ListGroup.Item>DNS: {(riskFactors.dns ?? 0).toFixed(2)}</ListGroup.Item>
                                        <ListGroup.Item>IP Reputation: {(riskFactors.ipReputation ?? 0).toFixed(2)}</ListGroup.Item>
                                    </ListGroup>
                                    {networkEnrichmentUnavailable && (
                                        <Alert variant="warning" className="mt-3 mb-0">
                                            <strong>Network enrichment unavailable.</strong>
                                            {networkReason ? ` ${networkReason}` : ''}
                                        </Alert>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>Application Alert Levels</Card.Title>
                                    {applicationAlerts.length === 0 ? (
                                        <div>No application alerts were stored for this scan.</div>
                                    ) : (
                                        <ListGroup variant="flush">
                                            {Object.entries(applicationRiskBreakdown).map(([level, count]) => (
                                                <ListGroup.Item key={level} className="d-flex justify-content-between">
                                                    <span className="text-capitalize">{level}</span>
                                                    <strong>{count}</strong>
                                                </ListGroup.Item>
                                            ))}
                                        </ListGroup>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>DNS Health</Card.Title>
                                    {dnsEntries.length === 0 ? (
                                        <div>No DNS results available.</div>
                                    ) : (
                                        <Table responsive hover>
                                            <thead>
                                                <tr>
                                                    <th>Domain</th>
                                                    <th>Health</th>
                                                    <th>Risk</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {dnsEntries.map((entry, index) => (
                                                    <tr key={`${entry.Domain}-${index}`}>
                                                        <td>{entry.Domain}</td>
                                                        <td>{entry.Health_Status || 'N/A'}</td>
                                                        <td>{entry.Risk_Factor ?? 0}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>IP Reputation</Card.Title>
                                    <div className="ip-reputation-summary mb-3">
                                        <div className="ip-reputation-summary-item">
                                            <span className="label">Resolved</span>
                                            <strong>{ipReputationVisuals.resolvedCount}</strong>
                                        </div>
                                        <div className="ip-reputation-summary-item">
                                            <span className="label">Unresolved</span>
                                            <strong>{ipReputationVisuals.unresolvedCount}</strong>
                                        </div>
                                        <div className="ip-reputation-summary-item">
                                            <span className="label">Total</span>
                                            <strong>{ipEntries.length}</strong>
                                        </div>
                                    </div>

                                    <Row className="g-3 mb-3">
                                        <Col md={6}>
                                            <div className="ip-chart-box">
                                                <div className="ip-chart-title">Coverage</div>
                                                {ipReputationVisuals.coverageData.length === 0 ? (
                                                    <div className="ip-empty-state">No IP reputation data available.</div>
                                                ) : (
                                                    <ResponsiveContainer width="100%" height={220}>
                                                        <PieChart>
                                                            <Pie
                                                                data={ipReputationVisuals.coverageData}
                                                                dataKey="value"
                                                                nameKey="name"
                                                                innerRadius={55}
                                                                outerRadius={82}
                                                                paddingAngle={4}
                                                            >
                                                                {ipReputationVisuals.coverageData.map((entry, index) => (
                                                                    <Cell key={`coverage-${entry.name}-${index}`} fill={coverageColors[index % coverageColors.length]} />
                                                                ))}
                                                            </Pie>
                                                            <Tooltip />
                                                            <Legend />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                )}
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="ip-chart-box">
                                                <div className="ip-chart-title">Risk Scores</div>
                                                {ipReputationVisuals.riskBars.length === 0 ? (
                                                    <div className="ip-empty-state">No IP reputation data available.</div>
                                                ) : (
                                                    <ResponsiveContainer width="100%" height={220}>
                                                        <BarChart data={ipReputationVisuals.riskBars}>
                                                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                                            <XAxis dataKey="name" hide />
                                                            <YAxis allowDecimals={false} />
                                                            <Tooltip />
                                                            <Bar dataKey="risk" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                )}
                                            </div>
                                        </Col>
                                    </Row>

                                    <div className="ip-reputation-note mb-3">
                                        {ipReputationVisuals.resolvedCount === 0
                                            ? 'No usable IP reputation data was returned in this scan. The chart highlights that the lookup was unresolved for every IP.'
                                            : 'Resolved entries are summarized above. Unresolved entries are shown so you can explain data gaps clearly.'}
                                    </div>

                                    {healthBreakdownEntries.length > 0 && (
                                        <div className="ip-health-breakdown mb-3">
                                            {healthBreakdownEntries.map(([label, count]) => (
                                                <Badge key={label} bg="transparent" className="ip-health-badge">
                                                    {label}: {count}
                                                </Badge>
                                            ))}
                                        </div>
                                    )}

                                    {ipEntries.length === 0 ? (
                                        <div>No IP reputation results available.</div>
                                    ) : (
                                        <Table responsive hover>
                                            <thead>
                                                <tr>
                                                    <th>IP</th>
                                                    <th>Health</th>
                                                    <th>Risk</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {ipEntries.slice(0, 10).map((entry, index) => (
                                                    <tr key={`${entry.IP}-${index}`}>
                                                        <td className="ip-white-cell">{entry.IP}</td>
                                                        <td>{entry.Health_Status || 'N/A'}</td>
                                                        <td>{entry.Risk_Factor ?? 0}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>Discovered Subdomains</Card.Title>
                                    {subdomains.length === 0 ? (
                                        <div>No subdomains discovered.</div>
                                    ) : (
                                        <ListGroup variant="flush">
                                            {subdomains.slice(0, 15).map((subdomain, index) => (
                                                <ListGroup.Item key={`${subdomain}-${index}`}>{subdomain}</ListGroup.Item>
                                            ))}
                                        </ListGroup>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card className="scan-side-card h-100">
                                <Card.Body>
                                    <Card.Title>Top Endpoint Findings</Card.Title>
                                    {endpointEntries.length === 0 ? (
                                        <div>No endpoint findings were stored for this scan.</div>
                                    ) : (
                                        <Table responsive hover>
                                            <thead>
                                                <tr>
                                                    <th>Name</th>
                                                    <th>Severity</th>
                                                    <th>Port</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {endpointEntries.slice(0, 10).map((entry, index) => (
                                                    <tr key={`${entry._id || entry.Name || 'finding'}-${index}`}>
                                                        <td>{entry.Name || entry["NVT Name"] || entry.NVT || entry.Title || entry.Summary || 'Finding'}</td>
                                                        <td>{entry.Severity || entry.Threat || entry["Risk Level"] || 'N/A'}</td>
                                                        <td>{entry.Port || entry.PortNumber || entry["Port"] || 'N/A'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </>
            )}
        </Container>
    );
}

export default ResultOverview;