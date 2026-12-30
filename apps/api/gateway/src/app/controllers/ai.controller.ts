import { Body, Controller, ForbiddenException, Get, Inject, Param, Post, Req, Res, UseGuards } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { firstValueFrom } from "rxjs";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";
import type { Response } from "express";

@ApiTags("ai")
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller("ai")
export class AiController {
  constructor(
    @Inject("AI_SERVICE") private readonly client: ClientProxy,
    @Inject("ORGANIZATION_SERVICE") private readonly organizations: ClientProxy,
    @Inject("PROJECT_SERVICE") private readonly projects: ClientProxy,
    @Inject("TASK_SERVICE") private readonly tasks: ClientProxy,
    @Inject("AUTH_SERVICE") private readonly auth: ClientProxy,
  ) {}

  private dataOf(value: unknown): unknown {
    return value && typeof value === "object" && "data" in value ? (value as { data: unknown }).data : value;
  }

  private recordOf(value: unknown): Record<string, unknown> {
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  }

  private listOf(value: unknown): Array<Record<string, unknown>> {
    return Array.isArray(value) ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item)) : [];
  }

  private async getAuthorizedContext(userId: string, organizationId: unknown, projectId: unknown) {
    if (typeof organizationId !== "string" || !organizationId.trim()) throw new ForbiddenException("Choose an organization you belong to.");
    const organizationValue = this.dataOf(await firstValueFrom(this.organizations.send("getOrganizationById", { organizationId, actorId: userId })));
    if (!organizationValue || typeof organizationValue !== "object") throw new ForbiddenException("Organization access is required.");
    const organization = this.recordOf(organizationValue);
    const profile = this.recordOf(this.dataOf(await firstValueFrom(this.auth.send("getProfile", { id: userId }))));
    const superAdmin = profile?.platformRole === "SUPER_ADMIN";
    const organizationAdmin = organization.admin === userId;
    const role = superAdmin ? "SUPER_ADMIN" : organizationAdmin ? "ORGANIZATION_ADMIN" : "EMPLOYEE";
    let projects: Array<Record<string, unknown>> = [];
    if (projectId !== undefined && projectId !== null) {
      if (typeof projectId !== "string") throw new ForbiddenException("Invalid project scope.");
      const project = this.recordOf(this.dataOf(await firstValueFrom(this.projects.send("getProjectById", { projectId, actorId: userId }))));
      const projectOrganization = this.recordOf(project.organization).organizationId;
      const projectMembers = Array.isArray(project.members) ? project.members : [];
      if (!project.id || projectOrganization !== organizationId || (!projectMembers.includes(userId) && project.ownerId !== userId)) throw new ForbiddenException("Project access is required.");
      projects = [project];
    } else if (organizationAdmin || superAdmin) {
      const result = this.dataOf(await firstValueFrom(this.projects.send("getAllProjectByOrganization", { organizationId, actorId: userId })));
      projects = this.listOf(result);
    } else {
      const result = this.dataOf(await firstValueFrom(this.projects.send("getAllProjectByOrganization", { organizationId, actorId: userId })));
      projects = this.listOf(result).filter((project) => (Array.isArray(project.members) && project.members.includes(userId)) || project.ownerId === userId);
    }
    const projectSummaries = await Promise.all(projects.map(async (project) => {
      const taskResult = this.dataOf(await firstValueFrom(this.tasks.send("getAllTaskByProjectId", { projectId: project.id, actorId: userId })));
      const roleMap = this.recordOf(project.memberRoles);
      const projectManager = project.ownerId === userId || ["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(String(roleMap[userId] ?? ""));
      const visibleTasks = this.listOf(taskResult).filter((task) => organizationAdmin || superAdmin || projectManager || (Array.isArray(task.members) && task.members.includes(userId)));
      return { id: project.id, name: project.projectName, description: project.description, status: project.status, priority: project.priority, deadline: project.deadLine, tasks: visibleTasks.map((task) => ({ id: task.id, title: task.taskTitle, description: task.description, status: task.status, priority: task.priority, dueDate: task.dueDate, assignedToCurrentUser: Array.isArray(task.members) && task.members.includes(userId), assigneeCount: Array.isArray(task.members) ? task.members.length : 0 })) };
    }));
    return { organization: { id: organization.id, name: organization.organizationName, description: organization.description, memberCount: (Array.isArray(organization.members) ? organization.members.length : 0) + 1 }, role, projects: projectSummaries };
  }

  @Post("chat")
  async chat(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    const context = await this.getAuthorizedContext(req.user, body.organizationId, body.projectId);
    const allowedProjectIds = (context.projects as Array<{ id: string }>).map((project) => project.id).filter((id): id is string => typeof id === "string");
    return firstValueFrom(this.client.send("ai.chat", { message: body.message, conversationId: body.conversationId, organizationId: (context.organization as { id: string }).id, projectId: body.projectId, allowedProjectIds, userId: req.user, authorizedContext: context }));
  }

  @Post("chat/stream")
  async streamChat(@Req() req: IAuthReq, @Body() body: Record<string, unknown>, @Res() res: Response) {
    const context = await this.getAuthorizedContext(req.user, body.organizationId, body.projectId);
    const allowedProjectIds = (context.projects as Array<{ id: string }>).map((project) => project.id).filter((id): id is string => typeof id === "string");
    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    const stream = this.client.send("ai.chat.stream", { message: body.message, conversationId: body.conversationId, organizationId: (context.organization as { id: string }).id, projectId: body.projectId, allowedProjectIds, userId: req.user, authorizedContext: context });
    const subscription = stream.subscribe({
      next: (event: unknown) => { if (!res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`); },
      error: (error: unknown) => {
        const message = error instanceof Error ? error.message : "Nexus AI could not complete the response.";
        if (!res.writableEnded) { res.write(`event: error\ndata: ${JSON.stringify({ message })}\n\n`); res.end(); }
      },
      complete: () => { if (!res.writableEnded) res.end(); },
    });
    res.on("close", () => subscription.unsubscribe());
  }

  @Get("conversations")
  list(@Req() req: IAuthReq) {
    return firstValueFrom(this.client.send("ai.conversation.list", { userId: req.user }));
  }

  @Get("conversations/:conversationId")
  get(@Req() req: IAuthReq, @Param("conversationId") conversationId: string) {
    return firstValueFrom(this.client.send("ai.conversation.get", { userId: req.user, conversationId }));
  }

  @Post("conversations/:conversationId/delete")
  delete(@Req() req: IAuthReq, @Param("conversationId") conversationId: string) {
    return firstValueFrom(this.client.send("ai.conversation.delete", { userId: req.user, conversationId }));
  }

  @Post("web-search")
  webSearch(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    return firstValueFrom(this.client.send("ai.webSearch", { ...body, userId: req.user }));
  }

  @Post("rag/search")
  async ragSearch(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    const context = await this.getAuthorizedContext(req.user, body.organizationId, body.projectId);
    return firstValueFrom(this.client.send("ai.rag.search", { query: body.query, organizationId: (context.organization as { id: string }).id, projectId: body.projectId, userId: req.user }));
  }

  @Post("rag/ingest")
  async ingest(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    const context = await this.getAuthorizedContext(req.user, body.organizationId, body.projectId);
    if (context.role !== "ORGANIZATION_ADMIN" && context.role !== "SUPER_ADMIN") throw new ForbiddenException("Only an organization administrator can index organization knowledge.");
    return firstValueFrom(this.client.send("ai.rag.ingest", { name: body.name, text: body.text, documentType: body.documentType, organizationId: (context.organization as { id: string }).id, projectId: body.projectId, userId: req.user }));
  }

  @Post("rag/documents/:documentId/delete")
  deleteDocument(@Req() req: IAuthReq, @Param("documentId") documentId: string, @Body("organizationId") organizationId: string) {
    return firstValueFrom(this.client.send("ai.rag.delete", { userId: req.user, documentId, organizationId }));
  }
}
