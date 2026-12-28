from app.intelligence import build_intelligence


def _comparison(changes, breaking, non_breaking):
    return {
        "added_endpoints": [],
        "removed_endpoints": [],
        "modified_endpoints": [{"endpoint": "GET /restaurant", "changes": changes}] if changes else [],
        "summary": {"breaking": breaking, "non_breaking": non_breaking},
    }


def test_removed_response_field_gets_explained_and_linked_to_app():
    comparison = _comparison(
        [{"type": "field_removed", "section": "response", "field": "delivery_time", "severity": "breaking"}],
        breaking=1, non_breaking=0,
    )
    impact = {"affected_apps": [
        {"app": "Food Ordering App", "endpoint": "GET /restaurant", "reason": "field_removed on 'delivery_time'"}
    ]}
    result = build_intelligence(comparison, impact, {"score": 27, "level": "medium"})

    assert result["headline"] == "1 breaking change detected"
    finding = result["findings"][0]
    assert finding["title"] == "Response field removed"
    assert "delivery_time" in finding["explanation"]
    assert finding["affected_apps"] == ["Food Ordering App"]
    assert result["release_recommendation"] == "Review required"


def test_optional_response_field_added_is_non_breaking():
    comparison = _comparison(
        [{"type": "field_added", "section": "response", "field": "cuisine", "severity": "non_breaking"}],
        breaking=0, non_breaking=1,
    )
    result = build_intelligence(comparison, {"affected_apps": []}, {"score": 1, "level": "low"})

    assert result["headline"] == "Only non-breaking changes detected"
    assert result["findings"][0]["severity"] == "non_breaking"
    assert result["general_actions"] == []


def test_high_risk_blocks_release():
    comparison = _comparison(
        [{"type": "field_removed", "section": "response", "field": "status", "severity": "breaking"}],
        breaking=1, non_breaking=0,
    )
    result = build_intelligence(comparison, {"affected_apps": []}, {"score": 80, "level": "high"})
    assert result["release_recommendation"] == "Do not release until affected applications are updated"


def test_parameter_name_is_shown_without_prefix():
    comparison = _comparison(
        [{"type": "parameter_removed", "section": "parameter", "field": "query:limit", "severity": "breaking"}],
        breaking=1, non_breaking=0,
    )
    finding = build_intelligence(comparison, {"affected_apps": []}, {"score": 10, "level": "low"})["findings"][0]
    assert "limit" in finding["explanation"]
    assert "query:" not in finding["explanation"]