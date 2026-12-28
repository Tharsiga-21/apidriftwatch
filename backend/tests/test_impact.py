from app.impact_analyzer import analyze_impact
from app.risk_scorer import calculate_risk
from app.test_generator import suggest_tests

COMPARISON = {
    "added_endpoints": [],
    "removed_endpoints": [],
    "modified_endpoints": [
        {"endpoint": "GET /restaurant", "changes": [
            {"type": "field_removed", "section": "response", "field": "delivery_time", "severity": "breaking"},
            {"type": "field_added", "section": "response", "field": "cuisine", "severity": "non_breaking"},
        ]}
    ],
    "summary": {"breaking": 1, "non_breaking": 1},
}


def test_food_app_affected_by_removed_field():
    apps = [a["app"] for a in analyze_impact(COMPARISON)["affected_apps"]]
    assert "Food Ordering App" in apps


def test_non_breaking_change_affects_no_apps():
    only_safe = {**COMPARISON, "modified_endpoints": [
        {"endpoint": "GET /restaurant", "changes": [COMPARISON["modified_endpoints"][0]["changes"][1]]}
    ]}
    assert analyze_impact(only_safe)["affected_apps"] == []


def test_risk_is_positive_for_breaking_change():
    risk = calculate_risk(COMPARISON, analyze_impact(COMPARISON))
    assert risk["score"] > 0
    assert risk["level"] in {"low", "medium", "high"}


def test_one_test_suggestion_per_change():
    assert len(suggest_tests(COMPARISON)) == 2