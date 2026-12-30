import { BadRequestException, Body, Controller, Get, Inject, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { firstValueFrom } from "rxjs";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";

@ApiTags("chat")
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller("chat")
export class ChatController {
  constructor(@Inject("CHAT_SERVICE") private readonly client: ClientProxy, @Inject("ORGANIZATION_SERVICE") private readonly organizations: ClientProxy, @Inject("PROJECT_SERVICE") private readonly projects: ClientProxy) {}

  @Post("conversations")
  async createConversation(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    if (body.type === "organization") {
      const response = await firstValueFrom(this.organizations.send("getOrganizationById", { organizationId: body.organizationId, actorId: req.user }));
      const organization = response?.data;
      if (!organization || (organization.admin !== req.user && !organization.members?.includes(req.user))) throw new BadRequestException("Organization membership is required.");
      return firstValueFrom(this.client.send("chat.conversation.create", { type: "organization", name: body.name, organizationId: body.organizationId, memberIds: [...(organization.members ?? []), organization.admin].filter(Boolean), ownerId: req.user }));
    }
    if (body.type === "project") {
      const response = await firstValueFrom(this.projects.send("getProjectById", { projectId: body.projectId, actorId: req.user }));
      const project = response?.data;
      if (!project || (!project.members?.includes(req.user) && project.ownerId !== req.user)) throw new BadRequestException("Project membership is required.");
      return firstValueFrom(this.client.send("chat.conversation.create", { type: "project", name: body.name ?? project.projectName, projectId: body.projectId, organizationId: project.organization?.organizationId, memberIds: project.members, ownerId: req.user }));
    }
    if (body.type === "direct") throw new BadRequestException("Direct conversations are not enabled for this workspace.");
    throw new BadRequestException("Choose an organization or project conversation.");
  }

  @Get("conversations")
  listConversations(@Req() req: IAuthReq) {
    return firstValueFrom(this.client.send("chat.conversation.list", { userId: req.user }));
  }

  @Post("conversations/:conversationId/messages")
  sendMessage(@Req() req: IAuthReq, @Param("conversationId") conversationId: string, @Body("content") content: string, @Body("replyTo") replyTo?: string) {
    return firstValueFrom(this.client.send("chat.message.send", { conversationId, senderId: req.user, content, replyTo }));
  }

  @Get("conversations/:conversationId/messages")
  listMessages(@Req() req: IAuthReq, @Param("conversationId") conversationId: string, @Query("page") page?: string, @Query("limit") limit?: string) {
    return firstValueFrom(this.client.send("chat.message.list", {
      conversationId,
      userId: req.user,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 50,
    }));
  }

  @Post("messages/:messageId")
  editMessage(@Req() req: IAuthReq, @Param("messageId") messageId: string, @Body("content") content: string) {
    return firstValueFrom(this.client.send("chat.message.edit", { messageId, userId: req.user, content }));
  }
}
