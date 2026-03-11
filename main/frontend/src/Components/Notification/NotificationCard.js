import React from 'react';
import './NotificationCard.css'; // Assuming styles are in this file

const NotificationCard = ({ label, description, type }) => {
    // Define conditional styles based on the 'type' prop
    const cardStyles = {
        alert: {
            backgroundColor: '#F1C3B6', // Light red
            borderColor: '#E07A5F', // Slightly darker red
            icon: '⚠️', // Alert icon
        },
        normal: {
            backgroundColor: '#C2CAF2', // Light blue
            borderColor: '#498CCA', // Slightly darker blue
            icon: '⚙️', // Gear icon
        }
    };

    // Get styles based on type
    const selectedStyles = type === 'alert' ? cardStyles.alert : cardStyles.normal;

    return (
        <div
            className="notification-card mb-4"
            style={{
                backgroundColor: selectedStyles.backgroundColor,
                borderRadius: '0 12px',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            }}
        >
            <div>
                <div>
                    <h3 style={{ margin: '0', fontSize: '1.25rem', fontWeight: '400', borderBottom: `4px solid ${selectedStyles.borderColor}` }}>
                        {selectedStyles.icon}&emsp;{label}
                    </h3>
                    <p style={{ margin: '0' }}>
                        {description}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default NotificationCard;
