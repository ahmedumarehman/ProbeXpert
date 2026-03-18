import React from 'react';
import './NotificationCard.css';

const NotificationCard = ({ label, description, type }) => {
    const tone = type === 'alert' ? 'alert' : 'normal';
    const icon = tone === 'alert' ? '⚠️' : 'ℹ️';

    return (
        <div className={`notification-card ${tone}`}>
            <div className="notification-header">
                <span className="notification-icon" aria-hidden="true">{icon}</span>
                <h4>{label}</h4>
            </div>
            <p>{description}</p>
        </div>
    );
};

export default NotificationCard;
