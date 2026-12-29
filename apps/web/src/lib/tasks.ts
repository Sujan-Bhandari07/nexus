import { api, type ApiResponse } from "./api";
import { graphqlRequest, unwrapGraphQL } from "./graphql";
import type { Project, ProjectMember, Task, UserProfile } from "./types";

export async function fetchProjects(organizationId: string): Promise<Project[]> {
  const result = await graphqlRequest<{ projects: unknown }>(
    "query Projects($organizationId: ID!) { projects(organizationId: $organizationId) }",
    { organizationId },
  );
  return unwrapGraphQL<Project[]>(result.projects) ?? [];
}

export async function fetchProject(projectId: string): Promise<Project> {
  const result = await graphqlRequest<{ project: unknown }>(
    "query Project($projectId: ID!) { project(projectId: $projectId) }",
    { projectId },
  );
  const project = unwrapGraphQL<Project | undefined>(result.project);
  if (!project) throw new Error("Project could not be loaded.");
  return project;
}

export async function fetchProjectMembers(projectId: string): Promise<ProjectMember[]> {
  const result = await graphqlRequest<{ projectMembers: unknown }>(
    "query ProjectMembers($projectId: ID!) { projectMembers(projectId: $projectId) }",
    { projectId },
  );
  const members = unwrapGraphQL<ProjectMember[]>(result.projectMembers) ?? [];
  const project = await fetchProject(projectId);
  return members.map((member) => ({
    ...member,
    role: member.id === project.ownerId ? "PROJECT_OWNER" : project.memberRoles?.[member.id] ?? "PROJECT_MEMBER",
  }));
}

export async function fetchOrganizationMembers(organizationId: string): Promise<ProjectMember[]> {
  const result = await graphqlRequest<{ organizationMembers: unknown }>(
    "query OrganizationMembers($organizationId: ID!) { organizationMembers(organizationId: $organizationId) }",
    { organizationId },
  );
  return unwrapGraphQL<ProjectMember[]>(result.organizationMembers) ?? [];
}

export async function fetchProjectTasks(projectId: string): Promise<Task[]> {
  const result = await graphqlRequest<{ tasks: unknown }>(
    "query Tasks($projectId: ID!) { tasks(projectId: $projectId) }",
    { projectId },
  );
  return unwrapGraphQL<Task[]>(result.tasks) ?? [];
}

export async function fetchCurrentProfile(): Promise<UserProfile> {
  const { data } = await api.get<ApiResponse<UserProfile>>("/auth/getProfile");
  if (!data.success || !data.data?.id) {
    throw new Error(data.message || "Your profile could not be loaded.");
  }
  return data.data;
}

export function getProjectRole(project: Project | undefined, userId: string | undefined) {
  if (!project || !userId) return null;
  if (project.ownerId === userId) return "PROJECT_OWNER";
  return project.memberRoles?.[userId] ?? null;
}

export function canManageProjectTasks(role: string | null) {
  return ["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(role ?? "");
}

export function toDateTimeLocal(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocal(value: string) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) {
    throw new Error("Enter a valid due date and time.");
  }
  return date.toISOString();
}

export function getMemberInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}
