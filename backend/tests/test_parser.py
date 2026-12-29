from app.parser import load_specification, extract_operations

SPEC = b"""
openapi: 3.0.0
paths:
  /users:
    get:
      responses:
        "200":
          description: OK
          content:
            application/json:
              schema:
                type: object
                properties:
                  name:
                    type: string
                  address:
                    type: object
                    required: [city]
                    properties:
                      city:
                        type: string
                      zip:
                        type: string
"""


def test_nested_fields_are_extracted_with_dotted_names():
    ops = extract_operations(load_specification(SPEC, "spec.yaml"))
    fields = ops["GET /users"]["response_fields"]
    assert "name" in fields
    assert fields["address.city"] == {"type": "string", "required": True}
    assert fields["address.zip"] == {"type": "string", "required": False}