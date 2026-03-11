from collections import defaultdict
from typing import Dict, List, Any


def calculate_risk_weights() -> Dict[str, float]:
    """Return the risk weights for different risk levels."""
    return {
        'Informational': 0.25,
        'Low': 3,
        'Medium': 5,
        'High': 10
    }


def get_risk_level(score: float) -> str:
    """Determine the risk level based on the normalized score."""
    if score >= 8:
        return "Critical"
    elif score >= 6:
        return "High"
    elif score >= 4:
        return "Medium"
    elif score >= 2:
        return "Low"
    else:
        return "Minimal"


def process_alerts(alerts: List[Dict[str, Any]]) -> Dict[str, Any]:
    try:
        if not alerts:
            return {
                'error': 'No alerts provided',
                'status': 'error'
            }

        # Risk weights
        risk_weights = calculate_risk_weights()

        # Group alerts by name, risk, and confidence
        unique_alerts = defaultdict(int)
        for alert in alerts:
            key = (alert.get('name', 'N/A'), alert.get('risk', 'N/A'),
                   alert.get('confidence', 'N/A'))
            unique_alerts[key] += 1

        # Sort by risk level (High -> Medium -> Low -> Informational)
        risk_order = {'High': 0, 'Medium': 1, 'Low': 2, 'Informational': 3}
        sorted_alerts = sorted(unique_alerts.items(),
                               key=lambda x: (risk_order.get(x[0][1], 4), x[0][0]))

        # Calculate weighted risk score
        total_weighted_score = 0
        total_alerts = 0
        alert_details = []

        for (name, risk, confidence), count in sorted_alerts:
            weight = risk_weights.get(risk, 0)
            total_weighted_score += weight * count
            total_alerts += count

            alert_details.append({
                'name': name,
                'risk': risk,
                'confidence': confidence,
                'count': count,
                'weight': weight
            })

        # Calculate normalized risk score (0-10 scale)
        max_possible_score = sum(risk_weights.values()) * total_alerts
        normalized_score = (total_weighted_score / max_possible_score) * 100

        risk_level = get_risk_level(normalized_score)

        return {
            'risk': {
                'score': round(normalized_score, 2),
                'level': risk_level
            }
        }

    except Exception as e:
        return {
            'risk': {
                'score': 0,
                'level': None
            }
        }
