import React from 'react'
import logo from './images/file.svg'
import commandLine from './images/command-line.png'
import target from './images/target (1).png'
import security from './images/security.png'
import securityAudit from './images/security-audit.png'
import logoDark from './images/sentinal360-logo-dark.svg'
import logoLight from './images/sentinal360-logo-light.svg'


function DashboardIcon() {
    return (
        <svg className="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-1slccg-MuiSvgIcon-root" focusable="false" aria-hidden="true" viewBox="0 0 24 24" data-testid="DashboardIcon">
            <path d="M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z" fill='#FFF'></path>
        </svg>
    )
}

function CompanyIcon() {
    return (
        <svg viewBox="0 0 32 32" className="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-1slccg-MuiSvgIcon-root">
            <path d="M18.012 4A1 1 0 0 1 19 5v22a1 1 0 0 1-.987 1H7a1 1 0 0 1-1-1V10.401a3 3 0 0 1 1.975-2.82l9.683-3.521c.106-.038.215-.058.324-.06h.015zM21 12.198l3.182 1.363A3.001 3.001 0 0 1 26 16.319V27a1 1 0 0 1-1 1h-4.171c.111-.313.171-.649.171-1zM14.013 21A1 1 0 0 0 14 19h-3a1 1 0 0 0 0 2h3zm0-4A1 1 0 0 0 14 15h-3a1 1 0 0 0 0 2h3zm0-4A1 1 0 0 0 14 11h-3a1 1 0 0 0 0 2h3z" fill="#ffffff" opacity="1" data-original="#000000" class=""></path>
        </svg>
    )
}

function PluginIcon() {
    return (
        <svg className="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-1slccg-MuiSvgIcon-root" focusable="false" aria-hidden="true" viewBox="0 0 32 32" data-testid="PluginIcon">
            <path d="M27 15h-2v-5a3 3 0 0 0-3-3h-5V5a4 4 0 0 0-8 0v2H4a3 3 0 0 0-3 3v6a1 1 0 0 0 1 1h3a2 2 0 0 1 0 4H2a1 1 0 0 0-1 1v6a3 3 0 0 0 3 3h6a1 1 0 0 0 1-1v-3a2 2 0 0 1 4 0v3a1 1 0 0 0 1 1h6a3 3 0 0 0 3-3v-5h2a4 4 0 0 0 0-8z" fill="#FFFFFF" opacity="1" data-original="#000000"></path>
        </svg>
    )
}

function ScanIcon() {
    return (
        <svg className="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-1slccg-MuiSvgIcon-root" viewBox="0 0 32 32"><path d="M24.001 13c0-6.065-4.934-11-11-11S2 6.935 2 13s4.935 11 11 11c6.067 0 11.001-4.935 11.001-11zm-11 9c-4.963 0-9-4.037-9-9s4.037-9 9-9c4.962 0 9 4.037 9 9s-4.038 9-9 9z" fill="#FFFFFF" opacity="1" data-original="#000000" className=""></path><path d="m29.088 24.672-3.38-3.379a.988.988 0 0 0-1.165-.165l-1.53-1.53a12.088 12.088 0 0 1-3.414 3.414l1.53 1.53a.988.988 0 0 0 .165 1.165l3.38 3.379c.589.59 1.372.914 2.206.914.834 0 1.618-.324 2.208-.914a3.126 3.126 0 0 0 0-4.414zM16 14h-2a1 1 0 1 0 0 2h2a1 1 0 1 0 0-2zM12.708 12.293l-2-2a1 1 0 1 0-1.415 1.414L10.586 13l-1.293 1.293a1 1 0 1 0 1.415 1.414l2-2a1 1 0 0 0 0-1.414z" fill="#FFFFFF" opacity="1" data-original="#000000" className=""></path><path d="M13 5a8 8 0 1 0 8.001 8 8 8 0 0 0-8-8zm5.001 12a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v8z" fill="#FFFFFF" opacity="1" data-original="#000000"></path></svg>
    )
}

function ResultsIcon() {
    return (
        <svg className="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-1slccg-MuiSvgIcon-root" viewBox="0 0 512 512"><path fillRule="evenodd" d="M89 118.26h141.2V78.1c0-7.03-7.19-12.97-15.71-12.97h-9.95c-3.21 0-5.86-2.53-5.99-5.75-.75-17.7-18.22-32.1-38.95-32.1s-38.2 14.4-38.95 32.1c-.14 3.21-2.78 5.75-5.99 5.75h-9.95C96.19 65.13 89 71.07 89 78.1zm277.39 267.77c-1.33 1.51-2.69 2.97-4.09 4.39l18.64 16.39-4.83 5.5a6 6 0 0 0-1.48 4.34c.1 1.59.83 3.07 2.03 4.12l85.33 75.03a5.98 5.98 0 0 0 3.96 1.49c1.66 0 3.32-.69 4.5-2.04l17.58-20a6 6 0 0 0-.55-8.47l-85.33-75.02a6.008 6.008 0 0 0-8.47.54l-4.83 5.49-18.64-16.38c-1.22 1.57-2.5 3.12-3.82 4.62zm22.68 29.69 9.66-10.98 76.32 67.09-9.66 10.99zM226.67 263.2c17.16-19.52 41.18-29.49 65.33-29.49 20.39 0 40.86 7.11 57.34 21.6 17.44 15.33 27.86 36.53 29.35 59.7s-6.13 45.53-21.46 62.96-36.53 27.86-59.7 29.35-45.53-6.13-62.97-21.46-27.86-36.53-29.35-59.7c-1.49-23.16 6.13-45.53 21.46-62.96zm118.59 37.84a6.005 6.005 0 0 0 5.63 3.94c.69 0 1.38-.12 2.06-.37a6.004 6.004 0 0 0 3.57-7.7c-6.32-17.25-18.99-31-35.65-38.73-16.67-7.72-35.35-8.5-52.6-2.17-3.11 1.14-4.71 4.59-3.57 7.7s4.59 4.7 7.7 3.57c14.24-5.22 29.66-4.58 43.42 1.79 13.77 6.38 24.22 17.74 29.44 31.97zM157.4 267.93h23.2c3.31 0 6 2.69 6 6 0 3.32-2.69 6-6 6h-23.2c-3.31 0-6-2.69-6-6s2.69-6 6-6zm-22.43-7.59v79.16c0 3.31-2.69 6-6 6H49.81c-3.31 0-6-2.69-6-6v-79.16c0-3.31 2.69-6 6-6h79.16c3.31 0 6 2.69 6 6zM49.81 367.37h79.16c3.31 0 6 2.69 6 6v79.15c0 3.32-2.69 6-6 6H49.81c-3.31 0-6-2.68-6-6v-79.15c0-3.31 2.69-6 6-6zm167.85-112.1c-17.45 19.84-26.12 45.29-24.43 71.66 1.7 26.37 13.56 50.5 33.4 67.94 18.21 16.01 41.14 24.64 65.17 24.63 2.15 0 4.32-.06 6.48-.2.46-.03.92-.07 1.38-.11v51.29c0 8.16-6.64 14.8-14.8 14.8H34.32c-8.16 0-14.8-6.64-14.8-14.8V118.8c0-8.16 6.64-14.8 14.8-14.8H77v20.26c0 3.32 2.69 6 6 6h153.2c3.31 0 6-2.69 6-6V104h42.67c8.16 0 14.8 6.64 14.8 14.8v103.21c-29.98-2.31-60.67 8.99-82.01 33.26zm-82.69-107.96c0-3.32-2.69-6-6-6H49.81c-3.31 0-6 2.69-6 6v79.15c0 3.31 2.69 6 6 6h79.16c3.31 0 6-2.69 6-6zm95.52 271.23H157.4c-3.31 0-6 2.69-6 6 0 3.32 2.69 6 6 6h73.09c3.31 0 6-2.68 6-6 0-3.31-2.69-6-6-6zm-58.98-110.5H157.4c-3.31 0-6 2.69-6 6s2.69 6 6 6h14.11c3.31 0 6-2.69 6-6 0-3.32-2.69-6-6-6zm-20.11 76.39c0 3.31 2.69 6 6 6h32.07c3.31 0 6-2.69 6-6 0-3.32-2.69-6-6-6H157.4c-3.31 0-6 2.69-6 6zm119.63-174.9c3.31 0 6-2.69 6-6s-2.69-6-6-6H157.4c-3.31 0-6 2.69-6 6s2.69 6 6 6zm-113.63-40.1h113.63c3.31 0 6-2.69 6-6s-2.69-6-6-6H157.4c-3.31 0-6 2.69-6 6s2.69 6 6 6zm-34.43 209.95H55.81v67.15h67.15v-67.15zm-60.9 25.96a5.998 5.998 0 0 0-2.01 8.24l15.47 25.44a5.975 5.975 0 0 0 4.9 2.88c.08.01.15.01.23.01a6 6 0 0 0 4.87-2.5l32.93-45.91c1.93-2.69 1.31-6.44-1.38-8.37s-6.44-1.32-8.37 1.38l-27.64 38.54-10.75-17.69a5.978 5.978 0 0 0-8.25-2.02zm60.9-139H55.81v67.15h67.15v-67.15zm-60.9 25.96a5.998 5.998 0 0 0-2.01 8.24l15.47 25.45a5.999 5.999 0 0 0 4.9 2.88c.08 0 .15.01.23.01a6 6 0 0 0 4.87-2.5l32.93-45.91c1.93-2.69 1.31-6.44-1.38-8.37s-6.44-1.32-8.37 1.38L81.07 312l-10.75-17.69c-1.72-2.83-5.42-3.74-8.25-2.01zm60.9-138.99H55.81v67.15h67.15v-67.15zm-60.9 25.95a5.998 5.998 0 0 0-2.01 8.24l15.47 25.45a6.023 6.023 0 0 0 4.9 2.88h.23a6 6 0 0 0 4.87-2.5l32.93-45.9c1.93-2.69 1.31-6.44-1.38-8.37s-6.44-1.31-8.37 1.38l-27.64 38.53-10.75-17.69a6.004 6.004 0 0 0-8.25-2.02z" clipRule="evenodd" fill="#FFFFFF" opacity="1" data-original="#000000" className=""></path></svg>
    )
}

function ProfileIcon() {
    return (
        <svg className="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-1slccg-MuiSvgIcon-root" viewBox="0 0 512 512"><path d="M256 0c-74.439 0-135 60.561-135 135s60.561 135 135 135 135-60.561 135-135S330.439 0 256 0zM423.966 358.195C387.006 320.667 338.009 300 286 300h-60c-52.008 0-101.006 20.667-137.966 58.195C51.255 395.539 31 444.833 31 497c0 8.284 6.716 15 15 15h420c8.284 0 15-6.716 15-15 0-52.167-20.255-101.461-57.034-138.805z" fill="#FFFFFF" opacity="1" data-original="#000000"></path></svg>
    )
}

function CommandIcon(props) {
    return (
        <img src={commandLine} alt='Command Line' />
    )
}

function ChevronDown() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="#333333" className="bi bi-chevron-down" viewBox="0 0 16 16">
            <path fillRule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708" />
        </svg>
    )
}
function ChevronUp() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="#333333" className="bi bi-chevron-up" viewBox="0 0 16 16">
            <path fillRule="evenodd" d="M7.646 4.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1-.708.708L8 5.707l-5.646 5.647a.5.5 0 0 1-.708-.708z" />
        </svg>
    )
}

function Sentinal360Icon() {
    return (
        <img src={logoLight} style={{ width: "150px", height: "auto", objectFit: "contain" }} alt='Sentinal360 Logo' />
    )
}

function Sentinal360IconDark() {
    return (
        <img src={logoDark} style={{ width: "150px", height: "auto", objectFit: "contain" }} alt='Sentinal360 Logo Dark' />
    )
}

function TargetIcon() {
    return (
        <img src={target} alt='Target' />
    )
}

function SecurityIcon() {
    return (
        <img src={security} alt='Security' />
    )
}

function SecurityAuditIcon() {
    return (
        <img src={securityAudit} alt='Security Audit' />
    )
}

export { DashboardIcon, PluginIcon, ScanIcon, ResultsIcon, ProfileIcon, Sentinal360Icon, Sentinal360IconDark, CommandIcon, ChevronDown, ChevronUp, TargetIcon, SecurityIcon, SecurityAuditIcon, CompanyIcon };
