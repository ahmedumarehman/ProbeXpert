import React from 'react';
import './CircularProgress.css';

const CircularProgress = ({ percentage, radius, stroke, font_size, lightColor, darkColor }) => {
    const safePercentage = Number.isFinite(Number(percentage)) ? Math.max(0, Math.min(100, Number(percentage))) : 0;
    const normalizedRadius = radius - stroke / 2;
    const circumference = normalizedRadius * 2 * Math.PI;
    const strokeDashoffset = circumference - (safePercentage / 100) * circumference;

    return (
        <svg
            width={radius * 2}
            height={radius * 2}
            className='circular-progress'
        >
            {/* Background Circle */}
            <circle
                className='background-circle'
                stroke={lightColor} // Optional: Light background color for the unfilled part
                fill="transparent"
                strokeWidth={stroke}
                r={normalizedRadius}
                cx={radius}
                cy={radius}
            />
            {/* Foreground Circle (Progress) */}
            <circle
                stroke={darkColor} // Optional: Progress color
                fill="transparent"
                strokeWidth={stroke}
                strokeDasharray={`${circumference} ${circumference}`}
                style={{ strokeDashoffset }}
                strokeLinecap="round" // For rounded edges
                r={normalizedRadius}
                cx={radius}
                cy={radius}
            />
            {/* Percentage Text */}
            <text
                x="50%"
                y="50%"
                dy=".3em"
                textAnchor="middle"
                fontSize={font_size}
                className="progress-text"
            >
                {`${safePercentage.toFixed(safePercentage % 1 === 0 ? 0 : 1)}%`}
            </text>
        </svg>
    );
};

export default CircularProgress;
