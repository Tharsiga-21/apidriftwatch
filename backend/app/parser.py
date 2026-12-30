# backend/app/parser.py
import json
import yaml

HTTP_METHODS = {"get", "post", "put", "patch", "delete"}


def load_specification(content: bytes, filename: str) -> dict:
    """Parse an uploaded OpenAPI file (JSON or YAML) into a dict."""
    text = content.decode("utf-8")
    if filename.lower().endswith(".json"):
        spec = json.loads(text)
    else:
        spec = yaml.safe_load(text)

    if not isinstance(spec, dict) or "paths" not in spec:
        raise ValueError(f"'{filename}' is not a valid OpenAPI specification (missing 'paths').")
    return spec


def resolve_ref(node, spec):
    """Follow local $ref pointers such as '#/components/schemas/User'."""
    seen = 0
    while isinstance(node, dict) and "$ref" in node and seen < 20:
        target = spec
        for part in node["$ref"].lstrip("#/").split("/"):
            target = target.get(part, {}) if isinstance(target, dict) else {}
        node = target
        seen += 1
    return node if isinstance(node, dict) else {}


def unwrap_array(schema, spec) -> dict:
    """For array responses such as a list of restaurants, use the item schema."""
    schema = resolve_ref(schema, spec)
    if schema.get("type") == "array":
        return resolve_ref(schema.get("items", {}), spec)
    return schema


def extract_schema_fields(schema, spec, prefix="", depth=0, max_depth=5) -> dict:
    """Return {field_name: {"type": ..., "required": bool}} for an object schema.

    Nested objects are flattened with dotted names, such as 'address.city'.
    Array items are shown as 'tags[].name'. Recursion stops at max_depth.
    """
    schema = resolve_ref(schema, spec)
    fields = {}
    required = set(schema.get("required", []))
    for name, prop in schema.get("properties", {}).items():
        full_name = f"{prefix}{name}"
        prop = resolve_ref(prop, spec)
        field_type = prop.get("type", "unknown")
        fields[full_name] = {"type": field_type, "required": name in required}

        if depth >= max_depth:
            continue
        if field_type == "object" and "properties" in prop:
            fields.update(extract_schema_fields(
                prop, spec, prefix=f"{full_name}.", depth=depth + 1, max_depth=max_depth))
        elif field_type == "array":
            items = resolve_ref(prop.get("items", {}), spec)
            if "properties" in items:
                fields.update(extract_schema_fields(
                    items, spec, prefix=f"{full_name}[].", depth=depth + 1, max_depth=max_depth))
    return fields


def extract_operations(spec: dict) -> dict:
    """Return {"GET /users": {...}, ...} with parameters and body/response fields."""
    operations = {}
    for path, path_item in spec.get("paths", {}).items():
        for method, op in path_item.items():
            if method.lower() not in HTTP_METHODS or not isinstance(op, dict):
                continue

            key = f"{method.upper()} {path}"
            parameters = {}
            for param in op.get("parameters", []):
                param = resolve_ref(param, spec)
                parameters[f"{param.get('in')}:{param.get('name')}"] = {
                    "required": param.get("required", False),
                    "type": resolve_ref(param.get("schema", {}), spec).get("type", "unknown"),
                }

            request_fields = {}
            body = resolve_ref(op.get("requestBody", {}), spec)
            json_body = body.get("content", {}).get("application/json", {})
            if json_body.get("schema"):
                request_fields = extract_schema_fields(
                    unwrap_array(json_body["schema"], spec), spec)

            response_fields = {}
            ok = resolve_ref(op.get("responses", {}).get("200", {}), spec)
            json_resp = ok.get("content", {}).get("application/json", {})
            if json_resp.get("schema"):
                response_fields = extract_schema_fields(
                    unwrap_array(json_resp["schema"], spec), spec)

            operations[key] = {
                "parameters": parameters,
                "request_fields": request_fields,
                "response_fields": response_fields,
            }
    return operations