from app.parser import load_specification, extract_operations

LIST_SPEC = b"""
openapi: 3.0.3
paths:
  /restaurants:
    get:
      responses:
        "200":
          description: OK
          content:
            application/json:
              schema:
                type: array
                items:
                  type: object
                  properties:
                    restaurant_name:
                      type: string
"""


def test_array_response_fields_are_read_from_items():
    ops = extract_operations(load_specification(LIST_SPEC, "spec.yaml"))
    assert "restaurant_name" in ops["GET /restaurants"]["response_fields"]