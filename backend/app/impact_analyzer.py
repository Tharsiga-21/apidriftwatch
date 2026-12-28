import json

# Used only when no dependency file is uploaded.
SAMPLE_DEPENDENCIES = [
    {"app": "Food Ordering App", "uses": {"GET /restaurant": ["delivery_time", "restaurant_name"]}},
    {"app": "Review App", "uses": {"GET /restaurant": ["name", "rating"]}},
]


def load_dependencies(content: bytes) -> list:
    """Read an uploaded dependency file and return the list of apps."""
    data = json.loads(content.decode("utf-8"))
    apps = data.get("apps") if isinstance(data, dict) else data
    if not isinstance(apps, list):
        raise ValueError("Dependency file must contain a list of apps under 'apps'.")
    for app in apps:
        if not isinstance(app, dict) or "app" not in app or "uses" not in app:
            raise ValueError("Each app needs 'app' and 'uses' fields.")
    return apps


def analyze_impact(comparison: dict, dependencies: list | None = None) -> dict:
    """Find which dependent apps are hit by breaking changes."""
    deps = dependencies if dependencies is not None else SAMPLE_DEPENDENCIES
    affected = []

    for endpoint in comparison["removed_endpoints"]:
        for app in deps:
            if endpoint in app["uses"]:
                affected.append({"app": app["app"], "endpoint": endpoint, "reason": "endpoint removed"})

    for modified in comparison["modified_endpoints"]:
        endpoint = modified["endpoint"]
        for change in modified["changes"]:
            if change["severity"] != "breaking":
                continue
            for app in deps:
                if change["field"] in app["uses"].get(endpoint, []):
                    affected.append({
                        "app": app["app"],
                        "endpoint": endpoint,
                        "reason": f"{change['type']} on '{change['field']}'",
                    })

    return {"affected_apps": affected}