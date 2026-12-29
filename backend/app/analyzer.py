# backend/app/analyzer.py
def _diff_fields(old: dict, new: dict, section: str, changes: list, direction: str):
    """Compare field dicts for one section (request or response) and append changes."""
    for name in old.keys() - new.keys():
        severity = "breaking"
        if direction == "request" and not old[name]["required"]:
            severity = "non_breaking"  # removing an optional request field is safe
        changes.append({"type": "field_removed", "section": section, "field": name, "severity": severity})

    for name in new.keys() - old.keys():
        severity = "breaking" if (direction == "request" and new[name]["required"]) else "non_breaking"
        changes.append({"type": "field_added", "section": section, "field": name, "severity": severity})

    for name in old.keys() & new.keys():
        if old[name]["type"] != new[name]["type"]:
            changes.append({
                "type": "type_changed", "section": section, "field": name,
                "from": old[name]["type"], "to": new[name]["type"], "severity": "breaking",
            })
        if direction == "request" and not old[name]["required"] and new[name]["required"]:
            changes.append({
                "type": "became_required", "section": section, "field": name, "severity": "breaking",
            })


def compare_operations(old_ops: dict, new_ops: dict) -> dict:
    old_keys, new_keys = set(old_ops), set(new_ops)
    result = {
        "added_endpoints": sorted(new_keys - old_keys),
        "removed_endpoints": sorted(old_keys - new_keys),
        "modified_endpoints": [],
    }

    for key in sorted(old_keys & new_keys):
        old, new = old_ops[key], new_ops[key]
        changes = []
        _diff_fields(old["request_fields"], new["request_fields"], "request", changes, "request")
        _diff_fields(old["response_fields"], new["response_fields"], "response", changes, "response")
        if changes:
            result["modified_endpoints"].append({"endpoint": key, "changes": changes})

    # Removed endpoints are breaking by definition
    result["summary"] = {
        "breaking": len(result["removed_endpoints"])
        + sum(1 for e in result["modified_endpoints"] for c in e["changes"] if c["severity"] == "breaking"),
        "non_breaking": len(result["added_endpoints"])
        + sum(1 for e in result["modified_endpoints"] for c in e["changes"] if c["severity"] == "non_breaking"),
    }
    return result