def _diff_fields(old: dict, new: dict, section: str, changes: list, direction: str):
    """Compare field dicts for one section (request or response) and append changes."""
    removed = sorted(old.keys() - new.keys())
    added = sorted(new.keys() - old.keys())
    renamed_from, renamed_to = set(), set()

    # A rename is only a guess, so pair fields only when exactly one field of
    # that type was removed and exactly one was added.
    for field_type in sorted({old[r]["type"] for r in removed}):
        rem = [r for r in removed if old[r]["type"] == field_type]
        add = [a for a in added if new[a]["type"] == field_type]
        if len(rem) == 1 and len(add) == 1:
            renamed_from.add(rem[0])
            renamed_to.add(add[0])
            changes.append({
                "type": "possible_rename", "section": section,
                "field": rem[0], "to": add[0], "severity": "breaking",
            })

    for name in removed:
        if name in renamed_from:
            continue
        severity = "breaking"
        if direction == "request" and not old[name]["required"]:
            severity = "non_breaking"  # removing an optional request field is safe
        changes.append({"type": "field_removed", "section": section, "field": name, "severity": severity})

    for name in added:
        if name in renamed_to:
            continue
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


def _diff_parameters(old: dict, new: dict, changes: list):
    """Compare query, path and header parameters for one endpoint."""
    for key in old.keys() - new.keys():
        severity = "breaking" if old[key]["required"] else "non_breaking"
        changes.append({"type": "parameter_removed", "section": "parameter", "field": key, "severity": severity})

    for key in new.keys() - old.keys():
        severity = "breaking" if new[key]["required"] else "non_breaking"
        changes.append({"type": "parameter_added", "section": "parameter", "field": key, "severity": severity})

    for key in old.keys() & new.keys():
        if old[key]["type"] != new[key]["type"]:
            changes.append({
                "type": "parameter_type_changed", "section": "parameter", "field": key,
                "from": old[key]["type"], "to": new[key]["type"], "severity": "breaking",
            })
        if not old[key]["required"] and new[key]["required"]:
            changes.append({
                "type": "parameter_became_required", "section": "parameter", "field": key,
                "severity": "breaking",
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
        _diff_parameters(old["parameters"], new["parameters"], changes)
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