import { Body, Controller, Get, Inject, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";
import { SuperAdminGuard } from "../guards/super-admin.guard";

@Controller("super-admin")
@UseGuards(AuthGuard, SuperAdminGuard)
export class SuperAdminController {
  constructor(
    @Inject("AUTH_SERVICE") private readonly auth: ClientProxy,
    @Inject("ORGANIZATION_SERVICE") private readonly organizations: ClientProxy,
    @Inject("PROJECT_SERVICE") private readonly projects: ClientProxy,
    @Inject("TASK_SERVICE") private readonly tasks: ClientProxy,
    @Inject("PAYMENT_SERVICE") private readonly payments: ClientProxy,
    @Inject("AI_SERVICE") private readonly ai: ClientProxy,
  ) {}

  @Get("overview")
  async overview(@Req() req: IAuthReq) {
    const [users, organization, projects, tasks, payments] = await Promise.all([
      firstValueFrom(this.auth.send("auth.admin.stats", { actorId: req.user })),
      firstValueFrom(this.organizations.send("organization.admin.overview", { actorId: req.user })),
      firstValueFrom(this.projects.send("project.admin.count", { actorId: req.user })),
      firstValueFrom(this.tasks.send("task.admin.count", { actorId: req.user })),
      firstValueFrom(this.payments.send("payment.admin.list", { actorId: req.user })),
    ]);
    return { users, organization, projectCount: projects.count, taskCount: tasks.count, payments };
  }

  @Get("users")
  users(@Req() req: IAuthReq, @Query("query") query?: string, @Query("role") role?: string, @Query("page") page?: string, @Query("limit") limit?: string) {
    return firstValueFrom(this.auth.send("auth.admin.users", { actorId: req.user, query, role, page: page ? Number(page) : 1, limit: limit ? Number(limit) : 25 }));
  }

  @Get("organizations")
  organizationsList(@Req() req: IAuthReq, @Query("query") query?: string, @Query("status") status?: string, @Query("page") page?: string, @Query("limit") limit?: string) {
    return firstValueFrom(this.organizations.send("organization.admin.list", { actorId: req.user, query, status, page: page ? Number(page) : 1, limit: limit ? Number(limit) : 25 }));
  }

  @Get("payments")
  paymentList(@Req() req: IAuthReq) {
    return firstValueFrom(this.payments.send("payment.admin.list", { actorId: req.user }));
  }

  @Get("ai/conversations")
  aiConversations(@Req() req: IAuthReq) {
    return firstValueFrom(this.ai.send("ai.conversation.list", { userId: req.user }));
  }

  @Get("ai/conversations/:conversationId")
  aiConversation(@Req() req: IAuthReq, @Param("conversationId") conversationId: string) {
    return firstValueFrom(this.ai.send("ai.conversation.get", { userId: req.user, conversationId }));
  }

  @Post("ai/chat")
  async aiChat(@Req() req: IAuthReq, @Body("message") message: string, @Body("conversationId") conversationId?: string) {
    const [users, organization, projects, tasks, payments] = await Promise.all([
      firstValueFrom(this.auth.send("auth.admin.stats", { actorId: req.user })),
      firstValueFrom(this.organizations.send("organization.admin.overview", { actorId: req.user })),
      firstValueFrom(this.projects.send("project.admin.count", { actorId: req.user })),
      firstValueFrom(this.tasks.send("task.admin.count", { actorId: req.user })),
      firstValueFrom(this.payments.send("payment.admin.list", { actorId: req.user })),
    ]);
    return firstValueFrom(this.ai.send("ai.chat", { userId: req.user, message, conversationId, authorizedContext: { role: "SUPER_ADMIN", users, organization, projectCount: projects.count, taskCount: tasks.count, verifiedRevenue: payments.revenue } }));
  }
}
