export type PlatformRole = "SUPER_ADMIN" | "USER";
export type OrganizationRole = "ORGANIZATION_ADMIN" | "ORGANIZATION_MEMBER";
export type ProjectRole = "PROJECT_OWNER" | "PROJECT_ADMIN" | "PROJECT_MANAGER" | "PROJECT_MEMBER";

export interface AuthorizationContext {
  userId: string;
  platformRole?: PlatformRole;
  organizationRole?: OrganizationRole;
  projectRole?: ProjectRole;
}

export function isOrganizationAdmin(context: AuthorizationContext): boolean {
  return context.organizationRole === "ORGANIZATION_ADMIN" ||
    context.platformRole === "SUPER_ADMIN";
}

export function canManageProject(context: AuthorizationContext): boolean {
  return ["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(context.projectRole ?? "");
}

export function canAssignTasks(context: AuthorizationContext): boolean {
  return ["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(context.projectRole ?? "");
}

export function canManageOrganization(context: AuthorizationContext): boolean {
  return isOrganizationAdmin(context);
}
