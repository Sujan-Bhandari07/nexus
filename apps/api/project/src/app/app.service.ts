import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import {
  EmailNotificationEvent,
  ICreateProject,
  IGetAllProjectByOrganization,
  IGetProjectById,
  IGetProjectMembers,
  IUpdateProject,
  publishEmailNotification,
  success,
} from "@nexus/shared";
import { PrismaService } from "./prisma/prisma.service";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { Logger } from "@nestjs/common";
import { parseProjectDeadline } from "./project-date";

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(private readonly prisma: PrismaService,
    @Inject("AUTH_SERVICE") private readonly authClient:ClientProxy,
    @Inject("ORGANIZATION_SERVICE") private readonly organizationClient:ClientProxy,
    @Inject("NOTIFICATION_SERVICE") private readonly notificationClient: ClientProxy,
  ) {}

  async createProject(data: ICreateProject) {
    const deadLine = parseProjectDeadline(data.deadLine);
    const actorId = (data as ICreateProject & { actorId?: string }).actorId;
    if (!actorId) throw new NotFoundException("Authenticated user is required.");
    const organizationResult = await firstValueFrom(this.organizationClient.send("getOrganizationById", {
      organizationId: data.organization.organizationId,
      actorId,
    }));
    const organizationRecord = organizationResult?.data;
    if (!organizationRecord) throw new NotFoundException("Organization not found.");
    if (organizationRecord.admin !== actorId) {
      throw new ServiceUnavailableException("Organization administrator permission is required.");
    }
    const { projectName, description, organization } = data;
    const newProject = await this.prisma.project.create({
      data: {
        projectName,
        description,
        deadLine,
        status: data.status,
        priority: data.priority,
        organization,
        ownerId: actorId,
        members: [actorId],
        memberRoles: { [actorId]: "PROJECT_OWNER" },
      },
    });
    if (!newProject) {
      throw new InternalServerErrorException("Something went wrong.");
    }
    this.publishEmail({
      eventId: `project-created:${newProject.id}`,
      type: "PROJECT_CREATED",
      recipientUserId: actorId,
      data: { projectName: newProject.projectName, projectId: newProject.id },
    });
    return success("Project created successfully", newProject);
  }

  async getAllProjectByOrganization(
    data: IGetAllProjectByOrganization & { actorId: string },
  ) {
    if (!data.actorId) {
      throw new NotFoundException("Authenticated user is required.");
    }
    await firstValueFrom(this.organizationClient.send("getOrganizationById", {
      organizationId: data.organizationId,
      actorId: data.actorId,
    }));
    const projectsOfOrganization = await this.prisma.project.findMany({
      where: {
        organization: {
          path: ["organizationId"],
          equals: data.organizationId,
        },
      },
    });

    if (projectsOfOrganization.length === 0) {
      return success("No projects found.", []);
    }
    if (!projectsOfOrganization) {
      throw new NotFoundException("Projects not found");
    }

    return success("Projects found.", projectsOfOrganization);
  }

  async getProjectById(data: IGetProjectById) {
    const project = await this.prisma.project.findUnique({
      where: {
        id: data.projectId,
      },
    });

    if (!project) {
      throw new NotFoundException("Project not found");
    }
    const actorId = (data as IGetProjectById & { actorId?: string }).actorId;
    if (actorId && !project.members.includes(actorId) && project.ownerId !== actorId) {
      throw new ServiceUnavailableException("Project membership is required.");
    }
    return success("Project found .", project);
  }

  async updateProject(data: IUpdateProject) {
    const actorId = (data as IUpdateProject & { actorId?: string }).actorId;
    const project = await this.prisma.project.findUnique({
      where: {
        id: data.projectId,
      },
    });
    if (!project) {
      throw new NotFoundException("Project not found.");
    }
    const updatedPayload: Record<string, string | Date> = {};
    if (data.projectName) {
      updatedPayload.projectName = data.projectName;
    }
    if (data.deadLine !== undefined) {
      updatedPayload.deadLine = parseProjectDeadline(data.deadLine);
    }
    if (data.description) {
      updatedPayload.description = data.description;
    }

    if (data.status) {
      updatedPayload.status = data.status;
    }

    if (data.priority) {
      updatedPayload.priority = data.priority;
    }

    const updatedProject = await this.prisma.project.update({
      where: {
        id: data.projectId,
      },
      data: updatedPayload,
    });
    if (!updatedPayload) {
      throw new ServiceUnavailableException("Pls try again.");
    }
    const changes = Object.keys(updatedPayload).map((field) =>
      field === "deadLine"
        ? "deadline"
        : field === "projectName"
          ? "project name"
          : field,
    );
    if (changes.length > 0) {
      for (const recipientUserId of project.members) {
        if (recipientUserId === actorId) continue;
        this.publishEmail({
          eventId: `project-updated:${updatedProject.id}:${updatedProject.updatedAt.toISOString()}:${recipientUserId}`,
          type: "PROJECT_UPDATED",
          recipientUserId,
          actorUserId: actorId,
          data: {
            projectName: updatedProject.projectName,
            projectId: updatedProject.id,
            changes,
          },
        });
      }
    }
    return success("Project updated successfully.", updatedProject);
  }

  async getProjectMembers(data:IGetProjectMembers & { actorId: string }){
const project = await this.prisma.project.findUnique({
  where:{
    id:data.projectId
  },
  select:{
    members:true,
    ownerId:true,
  }
})
if(!project){
  throw new NotFoundException("Project not found.")
}
if (!data.actorId || (!project.members.includes(data.actorId) && project.ownerId !== data.actorId)) {
  throw new ServiceUnavailableException("Project membership is required.");
}
if(project.members.length<1){
  return success("No members.",[])
}
const members = await firstValueFrom(this.authClient.send("get_members_project",{
  membersIds:project.members
}))
if(!members){
  throw new ServiceUnavailableException("Pls try again.")
}

return success("Members of a project.",members)


  }

  async getPlatformProjectCount(actorId: string) {
    const profile = await firstValueFrom(this.authClient.send("getProfile", { id: actorId })) as { data?: { platformRole?: string } };
    if (profile?.data?.platformRole !== "SUPER_ADMIN") throw new ServiceUnavailableException("Super Admin access is required.");
    return { count: await this.prisma.project.count() };
  }

  private getProjectRole(project: { ownerId: string | null; memberRoles: unknown }, actorId: string): string | null {
    if (project.ownerId === actorId) return "PROJECT_OWNER";
    const roles = (project.memberRoles ?? {}) as Record<string, string>;
    return roles[actorId] ?? null;
  }

  private requireProjectManagement(project: { ownerId: string | null; memberRoles: unknown }, actorId: string) {
    const role = this.getProjectRole(project, actorId);
    if (!["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(role ?? "")) {
      throw new ServiceUnavailableException("Project management permission is required.");
    }
  }

  async deleteProject(data: { projectId: string; actorId: string }) {
    const project = await this.prisma.project.findUnique({ where: { id: data.projectId } });
    if (!project) throw new NotFoundException("Project not found.");
    if (project.ownerId !== data.actorId) {
      throw new ServiceUnavailableException("Only the project owner can delete the project.");
    }
    await this.prisma.project.delete({ where: { id: data.projectId } });
    return success("Project deleted successfully.");
  }

  async addProjectMember(data: { projectId: string; actorId: string; memberId: string; role?: string }) {
    const project = await this.prisma.project.findUnique({ where: { id: data.projectId } });
    if (!project) throw new NotFoundException("Project not found.");
    this.requireProjectManagement(project, data.actorId);
    const organizationId = (project.organization as { organizationId?: string }).organizationId;
    const organizationResult = await firstValueFrom(this.organizationClient.send("getOrganizationById", { organizationId, actorId: data.actorId }));
    if (!organizationResult?.data?.members?.includes(data.memberId) && organizationResult?.data?.admin !== data.memberId) {
      throw new ServiceUnavailableException("Project members must belong to the parent organization.");
    }
    const allowedRoles = ["PROJECT_ADMIN", "PROJECT_MANAGER", "PROJECT_MEMBER"];
    const role = allowedRoles.includes(data.role ?? "") ? data.role! : "PROJECT_MEMBER";
    const members = Array.from(new Set([...project.members, data.memberId]));
    const memberRoles = {
      ...((project.memberRoles ?? {}) as Record<string, string>),
      [data.memberId]: role,
    };
    const alreadyMember = project.members.includes(data.memberId);
    const updated = await this.prisma.project.update({
      where: { id: data.projectId },
      data: { members, memberRoles },
    });
    if (!alreadyMember) {
      this.publishMemberNotification(`project-member-added:${updated.id}:${data.memberId}`, data.memberId, data.actorId, "PROJECT_MEMBER_ADDED", "You were added to a project", updated.projectName, updated.id);
      this.publishEmail({
        eventId: `project-member-added:${updated.id}:${data.memberId}:${updated.updatedAt.toISOString()}`,
        type: "PROJECT_MEMBER_ADDED",
        recipientUserId: data.memberId,
        actorUserId: data.actorId,
        data: { projectName: updated.projectName, projectId: updated.id },
      });
    }
    return success("Project member added.", updated);
  }

  async addProjectMembers(data: { projectId: string; actorId: string; members: Array<{ memberId: string; role?: string }> }) {
    if (!Array.isArray(data.members) || data.members.length === 0) {
      throw new ServiceUnavailableException("Select at least one project member.");
    }
    const project = await this.prisma.project.findUnique({ where: { id: data.projectId } });
    if (!project) throw new NotFoundException("Project not found.");
    this.requireProjectManagement(project, data.actorId);
    const organizationId = (project.organization as { organizationId?: string }).organizationId;
    const organizationResult = await firstValueFrom(this.organizationClient.send("getOrganizationById", { organizationId, actorId: data.actorId }));
    const eligible = new Set<string>([...(organizationResult?.data?.members ?? []), organizationResult?.data?.admin].filter(Boolean));
    const requested = Array.from(new Map(data.members.map((member) => [member.memberId, member])).values());
    if (requested.some((member) => !eligible.has(member.memberId))) {
      throw new ServiceUnavailableException("All project members must belong to the parent organization.");
    }
    const allowedRoles = ["PROJECT_ADMIN", "PROJECT_MANAGER", "PROJECT_MEMBER"];
    const memberRoles = { ...((project.memberRoles ?? {}) as Record<string, string>) };
    for (const member of requested) {
      if (member.memberId === project.ownerId) continue;
      memberRoles[member.memberId] = allowedRoles.includes(member.role ?? "") ? member.role! : "PROJECT_MEMBER";
    }
    const members = Array.from(new Set([...project.members, ...requested.map((member) => member.memberId)]));
    const updated = await this.prisma.project.update({ where: { id: data.projectId }, data: { members, memberRoles } });
    for (const member of requested) {
      if (!project.members.includes(member.memberId)) {
        this.publishMemberNotification(`project-member-added:${updated.id}:${member.memberId}`, member.memberId, data.actorId, "PROJECT_MEMBER_ADDED", "You were added to a project", updated.projectName, updated.id);
        this.publishEmail({
          eventId: `project-member-added:${updated.id}:${member.memberId}:${updated.updatedAt.toISOString()}`,
          type: "PROJECT_MEMBER_ADDED", recipientUserId: member.memberId, actorUserId: data.actorId,
          data: { projectName: updated.projectName, projectId: updated.id },
        });
      }
    }
    return success("Project members added.", updated);
  }

  async updateProjectMemberRole(data: { projectId: string; actorId: string; memberId: string; role: string }) {
    const project = await this.prisma.project.findUnique({ where: { id: data.projectId } });
    if (!project) throw new NotFoundException("Project not found.");
    this.requireProjectManagement(project, data.actorId);
    if (!project.members.includes(data.memberId) || data.memberId === project.ownerId) {
      throw new NotFoundException("Project member not found.");
    }
    if (!["PROJECT_ADMIN", "PROJECT_MANAGER", "PROJECT_MEMBER"].includes(data.role)) {
      throw new ServiceUnavailableException("Invalid project role.");
    }
    const memberRoles = { ...((project.memberRoles ?? {}) as Record<string, string>), [data.memberId]: data.role };
    const updated = await this.prisma.project.update({ where: { id: data.projectId }, data: { memberRoles } });
    if (data.role === "PROJECT_MANAGER" && ((project.memberRoles ?? {}) as Record<string, string>)[data.memberId] !== data.role) {
      this.publishMemberNotification(`project-manager:${updated.id}:${data.memberId}:${updated.updatedAt.toISOString()}`, data.memberId, data.actorId, "PROJECT_MANAGER_ASSIGNED", "You are now a project manager", updated.projectName, updated.id);
    }
    return success("Project member role updated.", updated);
  }

  private publishEmail(event: EmailNotificationEvent): void {
    publishEmailNotification(this.notificationClient, this.logger, event);
  }

  private publishMemberNotification(eventId: string, recipientUserId: string, actorUserId: string, type: string, title: string, message: string, projectId: string): void {
    this.notificationClient.emit("notification.create", { eventId, userId: recipientUserId, type, title, message, data: { projectId, actorUserId } }).subscribe({ error: () => this.logger.warn(`Unable to publish ${type} notification ${eventId}.`) });
  }

  async removeProjectMember(data: { projectId: string; actorId: string; memberId: string }) {
    const project = await this.prisma.project.findUnique({ where: { id: data.projectId } });
    if (!project) throw new NotFoundException("Project not found.");
    this.requireProjectManagement(project, data.actorId);
    if (project.ownerId === data.memberId) {
      throw new ServiceUnavailableException("The project owner cannot be removed.");
    }
    const memberRoles = { ...((project.memberRoles ?? {}) as Record<string, string>) };
    delete memberRoles[data.memberId];
    const updated = await this.prisma.project.update({
      where: { id: data.projectId },
      data: {
        members: project.members.filter((memberId) => memberId !== data.memberId),
        memberRoles,
      },
    });
    if (project.members.includes(data.memberId)) this.publishMemberNotification(`project-member-removed:${updated.id}:${data.memberId}:${updated.updatedAt.toISOString()}`, data.memberId, data.actorId, "PROJECT_MEMBER_REMOVED", "You were removed from a project", project.projectName, updated.id);
    return success("Project member removed.", updated);
  }
}
