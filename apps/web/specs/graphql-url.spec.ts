import { describe, expect, it } from "vitest";
import { getGraphQLUrl } from "../src/lib/api";

describe("GraphQL endpoint URL", () => {
  it("uses the Gateway GraphQL path outside the REST API prefix", () => {
    expect(getGraphQLUrl("https://nexus.example/api/")).toBe(
      "https://nexus.example/graphql",
    );
  });

  it("supports API base URLs without an /api suffix", () => {
    expect(getGraphQLUrl("https://nexus.example/")).toBe(
      "https://nexus.example/graphql",
    );
  });
});
