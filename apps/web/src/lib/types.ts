export type ProjectStatus = "PLANNING" | "ACTIVE" | "ON_HOLD" | "COMPLETED";
export type TaskStatus = "PROGRESS" | "REVIEWING" | "DONE";
export type Priority = "LOW" | "MEDIUM" | "HIGH";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  profilePic: string;
  platformRole?: "SUPER_ADMIN" | "USER";
}

export interface Organization {
  id: string;
  organizationName: string;
  organizationEmail: string;
  description: string;
  slogan: string;
  logo: string;
  admin: string;
  members: string[];
  isSuspended: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  projectName: string;
  description: string;
  status: ProjectStatus;
  priority: Priority;
  deadLine: string;
  members: string[];
  organization: { organizationId: string; organizationName: string };
  ownerId?: string;
  memberRoles?: Record<string, string>;
  createdAt: string;
}

export interface Task {
  id: string;
  taskTitle: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  members: string[];
  dependencies: string[];
  projectId: string;
  createdAt: string;
  comments?: Array<{ id: string; from: string; message: string; createdAt: string }>;
}

export interface ProjectMember {
  id: string;
  fullName: string;
  email: string;
  profilePic: string;
  role?: string;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
  data?: Record<string, unknown>;
}
