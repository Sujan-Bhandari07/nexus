import { Inject, InternalServerErrorException, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Args, Context, ID, Int, Mutation, Query, Resolver } from "@nestjs/graphql";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { JsonScalar } from "./json.scalar";
import { OrganizationSubscriptionGraph } from "./subscription.model";

type GqlContext = { req: { cookies?: Record<string, string>; user?: string } };
const JSONType = () => JsonScalar;

@Resolver()
export class WorkspaceResolver {
  constructor(
    @Inject("AUTH_SERVICE") private readonly auth: ClientProxy,
    @Inject("ORGANIZATION_SERVICE") private readonly organizations: ClientProxy,
    @Inject("PROJECT_SERVICE") private readonly projects: ClientProxy,
    @Inject("TASK_SERVICE") private readonly tasks: ClientProxy,
    @Inject("NOTIFICATION_SERVICE") private readonly notifications: ClientProxy,
    @Inject("CHAT_SERVICE") private readonly chats: ClientProxy,
    @Inject("PAYMENT_SERVICE") private readonly payments: ClientProxy,
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {}

  private actor(context: GqlContext): string {
    const token = context.req.cookies?.token;
    if (!token) throw new UnauthorizedException("Please log in first.");
    try {
      const actorId = this.jwt.verify<{ id?: string }>(token).id;
      if (actorId) return actorId;
    } catch {
      throw new UnauthorizedException("Invalid authentication.");
    }
    throw new UnauthorizedException("Invalid authentication.");
  }

  @Query(() => JSONType(), { name: "me" })
  async me(@Context() context: GqlContext) {
    return firstValueFrom(this.auth.send("getProfile", { id: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "searchUsers" })
  searchUsers(@Args("query") query: string, @Context() context: GqlContext) {
    this.actor(context);
    return firstValueFrom(this.auth.send("searchUsers", { query, limit: 20 }));
  }

  @Mutation(() => JSONType())
  updateProfile(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.auth.send("updateProfile", { ...input, id: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "organizations" })
  async organizationList(@Context() context: GqlContext) {
    const actorId = this.actor(context);
    const profile = await firstValueFrom(this.auth.send("getProfile", { id: actorId }));
    return firstValueFrom(this.organizations.send("getAllOrganization", {
      actorId,
      isSuperAdmin: profile?.data?.platformRole === "SUPER_ADMIN",
    }));
  }

  @Query(() => JSONType(), { name: "organization" })
  organization(@Args("organizationId", { type: () => ID }) organizationId: string, @Context() context: GqlContext) {
    return firstValueFrom(this.organizations.send("getOrganizationById", { organizationId, actorId: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "organizationInvitations" })
  organizationInvitations(@Args("organizationId", { type: () => ID }) organizationId: string, @Context() context: GqlContext) {
    return firstValueFrom(this.organizations.send("listInvitations", { organizationId, actorId: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "projects" })
  projectList(@Args("organizationId", { type: () => ID }) organizationId: string, @Context() context: GqlContext) {
    return firstValueFrom(this.projects.send("getAllProjectByOrganization", { organizationId, actorId: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "project" })
  project(@Args("projectId", { type: () => ID }) projectId: string, @Context() context: GqlContext) {
    return firstValueFrom(this.projects.send("getProjectById", { projectId, actorId: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "projectMembers" })
  projectMembers(@Args("projectId", { type: () => ID }) projectId: string, @Context() context: GqlContext) {
    return firstValueFrom(this.projects.send("getProjectMembers", { projectId, actorId: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "organizationMembers" })
  async organizationMembers(@Args("organizationId", { type: () => ID }) organizationId: string, @Context() context: GqlContext) {
    const organizationResponse = await firstValueFrom(this.organizations.send("getOrganizationById", { organizationId, actorId: this.actor(context) }));
    const organization = organizationResponse?.data;
    if (!organization) return [];
    return firstValueFrom(this.auth.send("get_members_project", { membersIds: Array.from(new Set([...(organization.members ?? []), organization.admin])) }));
  }

  @Query(() => JSONType(), { name: "tasks" })
  taskList(@Args("projectId", { type: () => ID }) projectId: string, @Context() context: GqlContext) {
    return firstValueFrom(this.tasks.send("getAllTaskByProjectId", { projectId, actorId: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "notifications" })
  notificationList(@Args("input", { type: JSONType, nullable: true }) input: Record<string, unknown> | undefined, @Context() context: GqlContext) {
    return firstValueFrom(this.notifications.send("notification.list", { ...input, userId: this.actor(context), page: input?.page ?? 1, limit: input?.limit ?? 20 }));
  }

  @Query(() => JSONType(), { name: "unreadNotificationCount" })
  unreadNotificationCount(@Context() context: GqlContext) {
    return firstValueFrom(this.notifications.send("notification.unreadCount", { userId: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "chats" })
  chatList(@Context() context: GqlContext) {
    return firstValueFrom(this.chats.send("chat.conversation.list", { userId: this.actor(context) }));
  }

  @Query(() => JSONType(), { name: "chatMessages" })
  chatMessages(@Args("chatId", { type: () => ID }) chatId: string, @Args("page", { type: () => Int, nullable: true }) page: number | undefined, @Args("limit", { type: () => Int, nullable: true }) limit: number | undefined, @Context() context: GqlContext) {
    return firstValueFrom(this.chats.send("chat.message.list", { conversationId: chatId, userId: this.actor(context), page: page ?? 1, limit: limit ?? 50 }));
  }

  @Query(() => JSONType(), { name: "subscriptionPlans" })
  subscriptionPlans(@Context() context: GqlContext) {
    this.actor(context);
    return firstValueFrom(this.organizations.send("getActiveSubscriptionPlans", {}));
  }

  @Query(() => OrganizationSubscriptionGraph, { name: "organizationSubscription", nullable: true })
  async organizationSubscription(@Args("organizationId", { type: () => ID }) organizationId: string, @Context() context: GqlContext) {
    const response = await firstValueFrom(this.organizations.send("getOrganizationSubscription", { organizationId, actorId: this.actor(context) }));
    if (!response?.success) throw new InternalServerErrorException("The organization service could not load subscription details.");
    const subscription = response.data;
    if (!subscription) return null;
    if (subscription.organizationId !== organizationId) {
      throw new InternalServerErrorException("The organization service returned a subscription for a different organization.");
    }
    return subscription;
  }

  @Query(() => JSONType(), { name: "paymentHistory" })
  async paymentHistory(@Args("organizationId", { type: () => ID }) organizationId: string, @Context() context: GqlContext) {
    const actorId = this.actor(context);
    await firstValueFrom(this.organizations.send("getOrganizationSubscription", { organizationId, actorId }));
    return firstValueFrom(this.payments.send("getPaymentHistory", { organizationId }));
  }

  @Mutation(() => JSONType())
  async initiatePayment(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    const actorId = this.actor(context);
    const organizationId = String(input.organizationId ?? "");
    const planId = String(input.planId ?? "");
    const transactionUUID = String(input.transactionUUID ?? "");
    if (!organizationId || !planId || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(transactionUUID)) {
      throw new Error("A valid organization, plan, and transaction UUID are required.");
    }
    const planResponse = await firstValueFrom(this.organizations.send("getSubscriptionCheckoutPlan", { organizationId, planId, actorId }));
    const amount = planResponse?.data?.plan?.priceAmount;
    if (typeof amount !== "string") throw new Error("The organization service returned an invalid plan price.");
    const frontend = new URL(this.config.getOrThrow<string>("FRONTEND_URL").split(",")[0].trim());
    const returnUrl = (result: "success" | "failure") => {
      const url = new URL("/billing/return", frontend);
      url.searchParams.set("transactionUUID", transactionUUID);
      url.searchParams.set("result", result);
      return url.toString();
    };
    return firstValueFrom(this.payments.send("generateSignature", {
      senderID: actorId, amount, transactionUUID, organizationId, planId,
      successUrl: returnUrl("success"), failureUrl: returnUrl("failure"),
    }));
  }

  @Mutation(() => JSONType())
  async verifyPayment(@Args("transactionUUID") transactionUUID: string, @Context() context: GqlContext) {
    const actorId = this.actor(context);
    const response = await firstValueFrom(this.payments.send("verifyPayment", { transactionUUID, actorId }));
    const payment = response?.data?.payment;
    if (payment?.status !== "SUCCESS") return response;
    if (!payment.organizationId || !payment.planId) throw new Error("The verified payment is not linked to a subscription.");
    const activated = await firstValueFrom(this.organizations.send("activateOrganizationSubscription", {
      organizationId: payment.organizationId, planId: payment.planId,
      transactionUUID: payment.transactionUUID, actorId,
    }));
    return { success: true, message: "Payment verified and subscription activated.", data: { payment, subscription: activated.data } };
  }

  @Mutation(() => JSONType())
  createProject(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.projects.send("createProject", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  updateProject(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.projects.send("updateProject", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  addProjectMembers(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.projects.send("addProjectMembers", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  updateProjectMemberRole(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.projects.send("updateProjectMemberRole", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  removeProjectMember(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.projects.send("removeProjectMember", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  createTask(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.tasks.send("createTask", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  assignTask(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.tasks.send("assignTask", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  updateTask(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.tasks.send("updateTask", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  deleteTask(@Args("taskId", { type: () => ID }) taskId: string, @Context() context: GqlContext) {
    return firstValueFrom(this.tasks.send("deleteTask", { taskId, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  createTaskComment(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.tasks.send("createComment", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  createOrganizationInvitation(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.organizations.send("createInvitation", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  updateOrganization(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.organizations.send("updateOrganization", { ...input, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  deleteOrganization(@Args("organizationId", { type: () => ID }) organizationId: string, @Context() context: GqlContext) {
    return firstValueFrom(this.organizations.send("deleteOrganization", { organizationId, actorId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  markNotificationRead(@Args("notificationId", { type: () => ID }) notificationId: string, @Context() context: GqlContext) {
    return firstValueFrom(this.notifications.send("notification.read", { userId: this.actor(context), notificationId }));
  }

  @Mutation(() => JSONType())
  markAllNotificationsRead(@Context() context: GqlContext) {
    return firstValueFrom(this.notifications.send("notification.readAll", { userId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  sendMessage(@Args("chatId", { type: () => ID }) chatId: string, @Args("content") content: string, @Context() context: GqlContext) {
    return firstValueFrom(this.chats.send("chat.message.send", { conversationId: chatId, senderId: this.actor(context), content }));
  }

  @Mutation(() => JSONType())
  createChat(@Args("input", { type: JSONType }) input: Record<string, unknown>, @Context() context: GqlContext) {
    return firstValueFrom(this.chats.send("chat.conversation.create", { ...input, ownerId: this.actor(context) }));
  }

  @Mutation(() => JSONType())
  editMessage(@Args("messageId", { type: () => ID }) messageId: string, @Args("content") content: string, @Context() context: GqlContext) {
    return firstValueFrom(this.chats.send("chat.message.edit", { messageId, userId: this.actor(context), content }));
  }
}
