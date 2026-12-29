SEVERITY_WEIGHT = {"breaking": 10, "non_breaking": 1}


def calculate_risk(comparison: dict, impact: dict) -> dict:
    """Score the change from 0 to 100 and map it to a level."""
    score = 0
    for modified in comparison["modified_endpoints"]:
        for change in modified["changes"]:
            score += SEVERITY_WEIGHT.get(change["severity"], 0)
    score += SEVERITY_WEIGHT["breaking"] * len(comparison["removed_endpoints"])
    score += 5 * len({a["app"] for a in impact["affected_apps"]})
    score = min(score, 100)

    if score == 0:
        level = "none"
    elif score <= 20:
        level = "low"
    elif score <= 50:
        level = "medium"
    else:
        level = "high"
    return {"score": score, "level": level}