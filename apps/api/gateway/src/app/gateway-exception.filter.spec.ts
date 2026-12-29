import { ArgumentsHost, ConflictException } from "@nestjs/common";
import { GraphQLError } from "graphql";
import { describe, expect, it, vi } from "vitest";
import { GatewayExceptionFilter } from "@nexus/filters";

describe("GatewayExceptionFilter", () => {
  it("returns GraphQL errors without treating the GraphQL context as an Express response", () => {
    const status = vi.fn();
    const host = {
      getType: () => "graphql",
      switchToHttp: () => ({ getResponse: () => ({ status }) }),
    } as unknown as ArgumentsHost;

    expect(() => new GatewayExceptionFilter().catch(
      new ConflictException("A pending invitation already exists for this email."),
      host,
    )).toThrowError(GraphQLError);
    expect(status).not.toHaveBeenCalled();
  });

  it("keeps Express status responses for HTTP requests", () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const host = {
      getType: () => "http",
      switchToHttp: () => ({ getResponse: () => ({ status }) }),
    } as unknown as ArgumentsHost;

    new GatewayExceptionFilter().catch(new ConflictException("Invitation exists."), host);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({ success: false, message: "Invitation exists." });
  });
});
