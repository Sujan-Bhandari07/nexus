import { Kind, parse } from "graphql";
import { describe, expect, it } from "vitest";
import { JsonScalar } from "./json.scalar";

describe("JsonScalar", () => {
  const scalar = new JsonScalar();

  it("parses nested JSON literals and serializes the same value", () => {
    const document = parse(
      'query { value(input: { label: "sample", values: [1, true, null] }) }',
    );
    const operation = document.definitions[0];
    if (operation.kind !== Kind.OPERATION_DEFINITION) {
      throw new Error("Expected a query operation.");
    }
    const field = operation.selectionSet.selections[0];
    if (field.kind !== Kind.FIELD) {
      throw new Error("Expected a query field.");
    }
    const value = field.arguments?.[0]?.value;
    if (!value) throw new Error("Expected a JSON input value.");

    const parsed = scalar.parseLiteral(value);
    expect(parsed).toEqual({ label: "sample", values: [1, true, null] });
    expect(scalar.serialize(parsed)).toEqual(parsed);
  });

  it("accepts JSON variables without changing their shape", () => {
    const value = { nested: ["value", 2, false] };
    expect(scalar.parseValue(value)).toBe(value);
  });
});
