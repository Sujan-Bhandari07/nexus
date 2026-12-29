import { describe, expect, it } from "vitest";
import { canAssignTasks, isOrganizationAdmin } from "@nexus/shared";

describe("authorization utilities", () => {
  it("allows organization admins", () => {
    expect(isOrganizationAdmin({ userId: "u1", organizationRole: "ORGANIZATION_ADMIN" })).toBe(true);
  });

  it("does not grant admin access to organization members", () => {
    expect(isOrganizationAdmin({ userId: "u1", organizationRole: "ORGANIZATION_MEMBER" })).toBe(false);
  });

  it("allows project managers to assign tasks", () => {
    expect(canAssignTasks({ userId: "u1", projectRole: "PROJECT_MANAGER" })).toBe(true);
  });

  it("does not allow project members to assign tasks", () => {
    expect(canAssignTasks({ userId: "u1", projectRole: "PROJECT_MEMBER" })).toBe(false);
  });
});
