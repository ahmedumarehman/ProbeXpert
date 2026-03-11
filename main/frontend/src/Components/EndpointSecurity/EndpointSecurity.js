import React, { useEffect, useState } from 'react'
import { BarChart } from '@mui/x-charts/BarChart';
import VulnerabilityTable from '../VulnerabilityTable/VulnerabilityTable'
import { createTheme, useTheme, ThemeProvider } from '@mui/material/styles';

function EndpointSecurity({ scanData }) {
    const [chartData, setChartData] = useState([]);
    const theme = useTheme();

    const newTheme = createTheme({ palette: { mode: 'light' } });

    useEffect(() => {
        const preparedData = prepareChartData(scanData);
        setChartData(preparedData);
        console.log(chartData);
    }, [scanData]);

    const prepareChartData = (scanData) => {
        const results = {};

        // Initialize and aggregate data per IP
        if (scanData.endpointSecurity) {
            scanData.endpointSecurity["Risk Factors"].forEach(entry => {
                if (!results[entry.IP]) {
                    results[entry.IP] = {
                        totalRisk: 0,
                        countVulnerabilities: 0,
                        uniquePorts: new Set()
                    };
                }

                results[entry.IP].totalRisk += entry["Risk Factor"];
                results[entry.IP].countVulnerabilities += 1;
                results[entry.IP].uniquePorts.add(entry.Port);
            });
        }

        return Object.keys(results).map(ip => ({
            ip,
            hostname: scanData.endpointSecurity["IP Variables"][ip]["Hostname"],
            TotalVulnerabilities: results[ip].countVulnerabilities,
            TotalPorts: results[ip].uniquePorts.size,
            AverageRiskFactor: parseFloat(((results[ip].totalRisk / results[ip].countVulnerabilities) * 100).toFixed(2))
        }));
    };

    return (
        <>
            {chartData && (
                <ThemeProvider theme={newTheme}>
                    <BarChart
                        xAxis={[{ scaleType: 'band', data: chartData.map((cd => `${cd.hostname}`)) }]}
                        series={[{ label: "Average Risk", data: chartData.map(cd => cd.AverageRiskFactor) }, { label: "Open Ports", data: chartData.map(cd => cd.TotalPorts) }, { label: "Total Vulnerabilities", data: chartData.map(cd => cd.TotalVulnerabilities) }]}
                        width={1200}
                        height={300}
                        className='endpoint-security-bar-chart'
                        sx={{ "& .MuiChartsLegend-series text,.MuiChartsAxis-tickContainer text": { fill: "black !important" }, "& .MuiChartsAxis-line, .MuiChartsAxis-tick": { stroke: "black !important" } }}
                    />
                </ThemeProvider>
            )}
            {scanData && <VulnerabilityTable data={scanData.endpointSecurity} />}
        </>
    )
}

export default EndpointSecurity