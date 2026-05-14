import React, { useContext, useEffect, useState } from 'react';
import { CompanyIcon, DashboardIcon, PluginIcon, Sentinal360Icon, ProfileIcon, ResultsIcon, ScanIcon } from '../../Components/Icons/Icons';
import { createTheme } from '@mui/material/styles';
import { AppProvider } from '@toolpad/core/AppProvider';
import { DashboardLayout } from '@toolpad/core/DashboardLayout';
import Search from '../../Components/Search/Search';
import { Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import DashboardContent from '../../Components/DashboardContent/DashboardContent';
import NewScan from '../../Components/NewScan/NewScan';
import ResultOverview from '../../Components/ResultOverview/ResultOverview';
import Uauamnmt from '../../Components/Uauamnmt/Uauamnmt';
import ScanHistory from '../../Components/ScanHistory/ScanHistory';
import { UserContext } from '../../Contexts/UserProvider';
import AddPlugin from '../../Components/AddPlugin/AddPlugin';
import Plugins from '../../Components/Plugins/Plugins';
import Companies from '../../Components/Companies/Companies';
import About from '../About/About';
import Partners from '../Partners/Partners';
import ContactUs from '../ContactUs/ContactUs';

const customTheme = createTheme({
    cssVariables: {
        colorSchemeSelector: 'data-toolpad-color-scheme',
    },
    colorSchemes: {
        light: {
            palette: {
                mode: 'dark',
                primary: { main: '#06b6d4' },
                background: {
                    default: '#0a0e1a',
                    paper: '#111827',
                },
                text: {
                    primary: '#e2e8f0',
                    secondary: '#94a3b8',
                },
                divider: 'rgba(148,163,184,0.12)',
            },
        },
    },
    breakpoints: {
        values: {
            xs: 0,
            sm: 600,
            md: 600,
            lg: 1200,
            xl: 1536,
        },
    },
    typography: {
        fontFamily: '"Inter", "Segoe UI", sans-serif',
    },
    components: {
        MuiDrawer: {
            styleOverrides: {
                paper: {
                    backgroundColor: '#0f1629',
                    borderRight: '1px solid rgba(148,163,184,0.08)',
                },
            },
        },
        MuiListItemButton: {
            styleOverrides: {
                root: {
                    borderRadius: '8px',
                    margin: '2px 8px',
                    '&.Mui-selected': {
                        backgroundColor: 'rgba(6,182,212,0.12)',
                        '&:hover': { backgroundColor: 'rgba(6,182,212,0.18)' },
                    },
                    '&:hover': { backgroundColor: 'rgba(148,163,184,0.08)' },
                },
            },
        },
    },
});

function Dashboard() {
    const { user } = useContext(UserContext);
    const navigate = useNavigate();
    const [isCollapsed, setIsCollapsed] = useState(false);

    useEffect(() => {
        if (!user) {
            navigate("/login");
        }
    });

    // Define navigation for admin role
    const adminNavigation = [
        {
            segment: 'px-admin/dashboard',
            title: 'Dashboard',
            icon: <DashboardIcon />,
            children: [
                { segment: 'home', title: 'Home' },
                { segment: 'data-insights', title: 'Data Insights' },
                { segment: 'update-log', title: 'Update Log' }
            ],
        },
        {
            segment: 'px-admin/scans',
            title: 'Scans',
            icon: <ScanIcon />,
            children: [
                { segment: 'new-scan', title: 'New Scan' },
                { segment: 'scan-history', title: 'Scan History' },
                { segment: 'settings', title: 'Settings' }
            ],
        },
        {
            segment: 'px-admin/plugins',
            title: 'Plugins',
            icon: <PluginIcon />,
            children: [
                { segment: 'installed-plugins', title: 'Installed Plugins' },
                { segment: 'browse-plugins', title: 'Browse Plugins' },
                { segment: 'add-plugin', title: 'Add Plugin' },
            ],
        },
        {
            segment: 'px-admin/results',
            title: 'Results',
            icon: <ResultsIcon />,
            children: [
                { segment: 'report', title: 'Report' }
            ],
        },
        {
            segment: 'px-admin/profile',
            title: 'Profile',
            icon: <ProfileIcon />,
            children: [
                { segment: 'user-info', title: 'User Info' },
                { segment: 'security-settings', title: 'Security Settings' },
                { segment: 'api-keys', title: 'API Keys' },
                { segment: 'account-activity', title: 'Account Activity' },
            ],
        },
        {
            segment: 'px-admin/company',
            title: 'Company',
            icon: <CompanyIcon />,
            children: [
                { segment: 'px-admin/company/about', title: 'About' },
                { segment: 'px-admin/company/partners', title: 'Partners' },
                { segment: 'px-admin/company/contact-us', title: 'Contact Us' },
            ],
        },
    ];

    const userNavigation = [
        {
            segment: 'px-admin/dashboard/home',
            title: 'Dashboard',
            icon: <DashboardIcon />,
            children: [
                { segment: '', title: 'Home' },
            ],
        },
        {
            segment: 'px-admin/companies/all-companies',
            title: 'Companies',
            icon: <CompanyIcon />,
            children: [
                { segment: '', title: 'All Companies' },
            ],
        },
        {
            segment: 'px-admin/scans/new-scan',
            title: 'Scans',
            icon: <ScanIcon />,
            children: [
                { segment: '', title: 'New Scan' }
            ],
        },
        {
            segment: 'px-admin/results',
            title: 'Results',
            icon: <ResultsIcon />,
            children: [],
        },
        {
            segment: 'px-admin/company',
            title: 'Company',
            icon: <CompanyIcon />,
            children: [
                { segment: 'px-admin/company/about', title: 'About' },
                { segment: 'px-admin/company/partners', title: 'Partners' },
                { segment: 'px-admin/company/contact-us', title: 'Contact Us' },
            ],
        },
    ];

    const [NAVIGATION, setNAVIGATION] = useState(user?.role === 'admin' ? adminNavigation : userNavigation);

    const handleToggleCollapse = () => {
        setIsCollapsed(!isCollapsed);
    };

    return (
        <AppProvider
            navigation={NAVIGATION.map(item => ({
                ...item,
                element: (
                    <NavLink to={`/${item.segment}`} className={isCollapsed ? 'collapsed-nav' : ''}>
                        {item.icon}
                        {!isCollapsed && <span className="nav-title">{item.title}</span>}
                    </NavLink>
                ),
                children: item.children?.map(subItem => ({
                    ...subItem,
                    element: (
                        <NavLink to={`/${subItem.segment}`} className={isCollapsed ? 'collapsed-nav' : ''}>
                            {!isCollapsed && subItem.title}
                        </NavLink>
                    )
                }))
            }))}
            branding={{ logo: <Sentinal360Icon />, title: "" }}
            theme={customTheme}
        >
            <DashboardLayout 
                slots={{ 
                    toolbarActions: Search,
                    sidebarHeader: (
                        <div className="d-flex justify-content-end p-2">
                            <button 
                                className="btn btn-link text-light" 
                                onClick={handleToggleCollapse}
                            >
                                {isCollapsed ? '☰' : '←'}
                            </button>
                        </div>
                    )
                }}
            >
                <Routes>
                    <Route path="/" element={<DashboardContent />} />
                    <Route path="/dashboard/home" element={<DashboardContent />} />
                    <Route path="/companies/all-companies" element={<Companies />} />
                    <Route path="/scans/new-scan" element={<NewScan />} />
                    <Route path="/scans/scan-history" element={<ScanHistory />} />
                    <Route path="/results" element={<ResultOverview />} />
                    <Route path="/results/overview" element={<ResultOverview />} />
                    <Route path="/results/:scanId" element={<ResultOverview />} />
                    <Route path="/plugins/add-plugin" element={<AddPlugin />} />
                    <Route path="/plugins/installed-plugins" element={<Plugins />} />
                    <Route path="/px-admin/company" element={<About />} />
                    <Route path="/px-admin/company/about" element={<About />} />
                    <Route path="/px-admin/company/partners" element={<Partners />} />
                    <Route path="/px-admin/company/contact-us" element={<ContactUs />} />
                    <Route path="/*" element={<Uauamnmt />} />
                </Routes>
            </DashboardLayout>
        </AppProvider>
    );
}

export default Dashboard;
