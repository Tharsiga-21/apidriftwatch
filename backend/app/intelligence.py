# backend/app/intelligence.py
"""DriftWatch Intelligence: rule-based explanations for detected API changes.

Each rule is keyed on the change type, the section it applies to and its
severity, as calculated by analyzer.py. Nothing here calls an external
service, so the same input always gives the same output.
"""

# (type, section, severity) -> (title, explanation, action)
# Placeholders {field}, {from} and {to} are filled in from the change.
RULES = {
    ("field_removed", "response", "breaking"): (
        "Response field removed",
        "The '{field}' field was removed from the response. Applications that read it may fail or show missing data.",
        "Update every consumer that reads '{field}' to handle its absence.",
    ),
    ("field_removed", "request", "breaking"): (
        "Required request field removed",
        "The required request field '{field}' was removed. Clients may still send it, and code that depends on its value needs review.",
        "Confirm how the server now treats requests without '{field}', then update client code that depends on it.",
    ),
    ("field_removed", "request", "non_breaking"): (
        "Optional request field removed",
        "The optional request field '{field}' is no longer used. Clients that still send it will have it ignored.",
        "Remove '{field}' from client code when convenient.",
    ),
    ("field_added", "response", "non_breaking"): (
        "Response field added",
        "The new response field '{field}' gives clients more data. Clients that ignore unknown fields are not affected.",
        "Let consumers use '{field}' when they need it.",
    ),
    ("field_added", "request", "breaking"): (
        "Required request field added",
        "Requests that do not include '{field}' will now be rejected, so existing clients may fail.",
        "Update every client to send '{field}', or make it optional before releasing.",
    ),
    ("field_added", "request", "non_breaking"): (
        "Optional request field added",
        "Clients can send '{field}' if they need it. Existing requests keep working.",
        "No action needed for existing clients.",
    ),
    ("type_changed", "response", "breaking"): (
        "Response field type changed",
        "'{field}' changed from {from} to {to}. Code that parses or calculates with the old type may fail or produce wrong results.",
        "Update consumers to handle {to} values for '{field}', and test with real data.",
    ),
    ("type_changed", "request", "breaking"): (
        "Request field type changed",
        "Clients sending '{field}' as {from} will be rejected or misread, because the server now expects {to}.",
        "Update clients to send {to} values for '{field}'.",
    ),
    ("became_required", "request", "breaking"): (
        "Request field became required",
        "'{field}' is now required. Requests that omit it will be rejected.",
        "Make sure every client sends '{field}' before releasing.",
    ),
    ("possible_rename", "response", "breaking"): (
        "Possible field rename",
        "'{field}' appears to have been renamed to '{to}'. Consumers that read '{field}' will get no value.",
        "Confirm the rename is intended, then update consumers to read '{to}'.",
    ),
    ("possible_rename", "request", "breaking"): (
        "Possible request field rename",
        "Clients sending '{field}' will have it ignored or rejected. They should send '{to}' instead.",
        "Update clients to send '{to}', and confirm the old name is no longer accepted.",
    ),
    ("parameter_removed", "parameter", "breaking"): (
        "Required parameter removed",
        "The required parameter '{field}' was removed. Clients that rely on it to filter or select results may receive different data.",
        "Check which clients send '{field}' and confirm they still get the results they expect.",
    ),
    ("parameter_removed", "parameter", "non_breaking"): (
        "Optional parameter removed",
        "The optional parameter '{field}' was removed. Clients that still send it will have it ignored.",
        "Remove '{field}' from client code when convenient.",
    ),
    ("parameter_added", "parameter", "breaking"): (
        "Required parameter added",
        "Requests that do not include the required parameter '{field}' will be rejected.",
        "Update every client to send '{field}' before releasing.",
    ),
    ("parameter_added", "parameter", "non_breaking"): (
        "Optional parameter added",
        "Clients can use the optional parameter '{field}'. Existing requests are unaffected.",
        "No action needed for existing clients.",
    ),
    ("parameter_type_changed", "parameter", "breaking"): (
        "Parameter type changed",
        "'{field}' changed from {from} to {to}. Clients sending the old type may be rejected.",
        "Update clients to send {to} values for '{field}'.",
    ),
    ("parameter_became_required", "parameter", "breaking"): (
        "Parameter became required",
        "'{field}' is now required. Requests that omit it will be rejected.",
        "Make sure every client sends '{field}' before releasing.",
    ),
}

GENERAL_ACTIONS = [
    "Check all dependent applications listed for each breaking change.",
    "Run regression tests before deployment.",
]

RELEASE_BY_RISK = {
    "none": "Safe to release",
    "low": "Safe to release, with the notes below",
    "medium": "Review required",
    "high": "Do not release until affected applications are updated",
}


def _display_name(field: str) -> str:
    """Show 'query:limit' as 'limit'."""
    return field.split(":", 1)[-1]


def _affected_apps(impact: dict, endpoint: str, field: str | None) -> list:
    apps = set()
    for item in impact.get("affected_apps", []):
        if item["endpoint"] != endpoint:
            continue
        if field is None or f"'{field}'" in item["reason"]:
            apps.add(item["app"])
    return sorted(apps)


def _explain_change(endpoint: str, change: dict, impact: dict) -> dict:
    key = (change["type"], change["section"], change["severity"])
    if key in RULES:
        title, explain, action = RULES[key]
        values = {
            "field": _display_name(change["field"]),
            "from": change.get("from", ""),
            "to": change.get("to", ""),
        }
        explanation = explain.format(**values)
        actions = [action.format(**values)]
    else:
        # No rule yet: say so, rather than hiding the change
        title = change["type"].replace("_", " ").capitalize()
        explanation = "This change needs manual review."
        actions = ["Review this change manually."]

    return {
        "endpoint": endpoint,
        "severity": change["severity"],
        "title": title,
        "explanation": explanation,
        "recommended_actions": actions,
        "affected_apps": _affected_apps(impact, endpoint, change["field"]),
    }


def _endpoint_finding(endpoint: str, removed: bool, impact: dict) -> dict:
    if removed:
        return {
            "endpoint": endpoint,
            "severity": "breaking",
            "title": "Endpoint removed",
            "explanation": f"{endpoint} no longer exists. Any client that calls it will receive an error.",
            "recommended_actions": [
                f"Confirm no client still calls {endpoint}, or keep it available during a transition."
            ],
            "affected_apps": _affected_apps(impact, endpoint, None),
        }
    return {
        "endpoint": endpoint,
        "severity": "non_breaking",
        "title": "Endpoint added",
        "explanation": f"{endpoint} is new. Existing clients are not affected.",
        "recommended_actions": ["No action needed for existing clients."],
        "affected_apps": [],
    }


def build_intelligence(comparison: dict, impact: dict, risk: dict) -> dict:
    findings = []
    for endpoint in comparison["removed_endpoints"]:
        findings.append(_endpoint_finding(endpoint, removed=True, impact=impact))
    for endpoint in comparison["added_endpoints"]:
        findings.append(_endpoint_finding(endpoint, removed=False, impact=impact))
    for modified in comparison["modified_endpoints"]:
        for change in modified["changes"]:
            findings.append(_explain_change(modified["endpoint"], change, impact))

    breaking = comparison["summary"]["breaking"]
    non_breaking = comparison["summary"]["non_breaking"]
    if breaking:
        plural = "" if breaking == 1 else "s"
        headline = f"{breaking} breaking change{plural} detected"
    elif non_breaking:
        headline = "Only non-breaking changes detected"
    else:
        headline = "No changes detected"

    return {
        "headline": headline,
        "release_recommendation": (
            "Review required"
            if breaking and risk["level"] in ("none", "low")
            else RELEASE_BY_RISK.get(risk["level"], "Review required")
        ),
        "findings": findings,
        "general_actions": GENERAL_ACTIONS if breaking else [],
    }