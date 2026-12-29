TEST_SUGGESTIONS = {
    "field_removed": "Check that every client reading this field handles it being missing.",
    "field_added": "Confirm existing clients ignore the new field without errors.",
    "type_changed": "Test clients with the new data type, such as parsing a string where a number was expected.",
    "became_required": "Test requests that omit this field, since they will now be rejected.",
}


def suggest_tests(comparison: dict) -> list:
    """Return one test suggestion per change, plus one per removed endpoint."""
    suggestions = []
    for modified in comparison["modified_endpoints"]:
        for change in modified["changes"]:
            suggestions.append({
                "endpoint": modified["endpoint"],
                "field": change["field"],
                "test": TEST_SUGGESTIONS.get(change["type"], "Run existing tests for this endpoint."),
            })
    for endpoint in comparison["removed_endpoints"]:
        suggestions.append({
            "endpoint": endpoint,
            "field": None,
            "test": "Confirm no client still calls this endpoint before deploying.",
        })
    return suggestions