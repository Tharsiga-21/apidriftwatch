from app.analyzer import compare_operations


def _op(response=None):
    return {"parameters": {}, "request_fields": {}, "response_fields": response or {}}


def _field(type_):
    return {"type": type_, "required": False}


def test_removed_required_parameter_is_breaking():
    old = {"GET /items": {"parameters": {"query:limit": {"required": True, "type": "integer"}},
                          "request_fields": {}, "response_fields": {}}}
    new = {"GET /items": _op()}
    change = compare_operations(old, new)["modified_endpoints"][0]["changes"][0]
    assert change["type"] == "parameter_removed"
    assert change["severity"] == "breaking"


def test_added_optional_parameter_is_safe():
    old = {"GET /items": _op()}
    new = {"GET /items": {"parameters": {"query:page": {"required": False, "type": "integer"}},
                          "request_fields": {}, "response_fields": {}}}
    assert compare_operations(old, new)["summary"]["breaking"] == 0


def test_removed_nested_field_is_reported():
    old = {"GET /u": _op({"address.zip": _field("string")})}
    new = {"GET /u": _op({})}
    change = compare_operations(old, new)["modified_endpoints"][0]["changes"][0]
    assert change["field"] == "address.zip"
    assert change["severity"] == "breaking"


def test_single_removed_and_added_field_of_same_type_is_possible_rename():
    old = {"GET /u": _op({"email": _field("string")})}
    new = {"GET /u": _op({"mail": _field("string")})}
    change = compare_operations(old, new)["modified_endpoints"][0]["changes"][0]
    assert change["type"] == "possible_rename"
    assert change["field"] == "email"
    assert change["to"] == "mail"


def test_ambiguous_rename_is_not_guessed():
    old = {"GET /u": _op({"a": _field("string"), "b": _field("string")})}
    new = {"GET /u": _op({"c": _field("string")})}
    types = {c["type"] for c in compare_operations(old, new)["modified_endpoints"][0]["changes"]}
    assert "possible_rename" not in types