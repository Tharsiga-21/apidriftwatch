# Apps that read from the API. Each app lists the fields it uses per endpoint.
SAMPLE_DEPENDENCIES = [
    {"app": "Food Ordering App", "uses": {"GET /restaurant": ["delivery_time", "restaurant_name"]}},
    {"app": "Review App", "uses": {"GET /restaurant": ["name", "rating"]}},
]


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