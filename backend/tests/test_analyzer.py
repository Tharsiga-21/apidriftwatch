from app.analyzer import compare_operations


def _op(params=None):
    return {"parameters": params or {}, "request_fields": {}, "response_fields": {}}


def test_removed_required_parameter_is_breaking():
    old = {"GET /items": _op({"query:limit": {"required": True, "type": "integer"}})}
    new = {"GET /items": _op({})}
    change = compare_operations(old, new)["modified_endpoints"][0]["changes"][0]
    assert change["type"] == "parameter_removed"
    assert change["severity"] == "breaking"


def test_added_optional_parameter_is_safe():
    old = {"GET /items": _op({})}
    new = {"GET /items": _op({"query:page": {"required": False, "type": "integer"}})}
    assert compare_operations(old, new)["summary"]["breaking"] == 0