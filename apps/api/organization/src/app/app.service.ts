import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";
import {
  ICreateOrganization,
  IDeleteOrganizationById,
  IGetOrganizationById,
  IOrganizationLogoUpdate,
  IOrganizationUpdate,
  IToggleSuspendOrganizationById,
  IUpdateAdmin,
  InvitationStatus,
  InvitationResponseStatus,
  success,
} from "@nexus/shared";
import { MediaClient } from "@nexus/medias";
import { Prisma } from "./generated/prisma/client";
import { createHash, randomBytes } from "crypto";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import {
  EmailNotificationEvent,
  publishEmailNotification,
} from "@nexus/shared";

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaClient,
    @Inject("NOTIFICATION_SERVICE")
    private readonly notificationClient: ClientProxy,
    @Inject("AUTH_SERVICE") private readonly authClient: ClientProxy,
  ) {}

  private async requirePlatformAdmin(actorId: string) {
    const response = await firstValueFrom(this.authClient.send("getProfile", { id: actorId }));
    if (response?.data?.platformRole !== "SUPER_ADMIN") throw new ForbiddenException("Super Admin access is required.");
  }

  async getPlatformOverview(actorId: string) {
    await this.requirePlatformAdmin(actorId);
    const now = new Date();
    const [organizations, totalOrganizations, activeOrganizations, inactiveOrganizations, totalSubscriptions, activeSubscriptions, expiredSubscriptions, plans, subscriptions, payments, subscriptionRegistrations] = await Promise.all([
      this.prisma.organization.findMany({ where: { isDeleted: false }, select: { id: true, organizationName: true, organizationEmail: true, admin: true, members: true, isSuspended: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 10 }),
      this.prisma.organization.count({ where: { isDeleted: false } }),
      this.prisma.organization.count({ where: { isDeleted: false, isSuspended: false } }),
      this.prisma.organization.count({ where: { isDeleted: false, isSuspended: true } }),
      this.prisma.organizationSubscription.count(),
      this.prisma.organizationSubscription.count({ where: { status: "ACTIVE", currentPeriodEnd: { gt: now } } }),
      this.prisma.organizationSubscription.count({ where: { OR: [{ status: "EXPIRED" }, { currentPeriodEnd: { lte: now } }] } }),
      this.prisma.subscriptionPlan.findMany({ select: { id: true, name: true, priceAmount: true, intervalDays: true, active: true, _count: { select: { subscriptions: true } } } }),
      this.prisma.organizationSubscription.findMany({ include: { plan: true }, orderBy: { updatedAt: "desc" }, take: 10 }),
      this.prisma.organizationSubscriptionPayment.findMany({ include: { plan: true, organization: { select: { organizationName: true } } }, orderBy: { createdAt: "desc" }, take: 10 }),
      this.prisma.organizationSubscription.findMany({ where: { createdAt: { gte: new Date(now.getFullYear(), now.getMonth() - 11, 1) } }, select: { createdAt: true } }),
    ]);
    const registrationsByMonth = await this.prisma.organization.findMany({ where: { isDeleted: false, createdAt: { gte: new Date(now.getFullYear(), now.getMonth() - 11, 1) } }, select: { createdAt: true } });
    const subscriptionOrganizations = await this.prisma.organization.findMany({ where: { id: { in: subscriptions.map((item) => item.organizationId) } }, select: { id: true, organizationName: true } });
    const organizationNames = new Map(subscriptionOrganizations.map((item) => [item.id, item.organizationName]));
    const registrationTrend = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
      return { month: date.toISOString().slice(0, 7), count: registrationsByMonth.filter((item) => item.createdAt.getFullYear() === date.getFullYear() && item.createdAt.getMonth() === date.getMonth()).length };
    });
    const subscriptionTrend = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
      return { month: date.toISOString().slice(0, 7), count: subscriptionRegistrations.filter((item) => item.createdAt.getFullYear() === date.getFullYear() && item.createdAt.getMonth() === date.getMonth()).length };
    });
    const mrr = subscriptions.filter((item) => item.status === "ACTIVE" && item.currentPeriodEnd > now).reduce((sum, item) => sum + Number(item.plan.priceAmount) * 30 / Math.max(1, item.plan.intervalDays), 0);
    return { totalOrganizations, activeOrganizations, inactiveOrganizations, totalSubscriptions, activeSubscriptions, expiredSubscriptions, mrr: Number(mrr.toFixed(2)), organizations, subscriptions: subscriptions.map((item) => ({ ...item, organization: { organizationName: organizationNames.get(item.organizationId) ?? "Organization" } })), recentPayments: payments, planDistribution: plans.map((plan) => ({ planId: plan.id, planName: plan.name, count: plan._count.subscriptions })), registrationTrend, subscriptionTrend };
  }

  async getPlatformOrganizations(data: { actorId: string; query?: string; status?: string; page?: number; limit?: number }) {
    await this.requirePlatformAdmin(data.actorId);
    const page = Math.max(1, data.page ?? 1);
    const take = Math.min(100, Math.max(1, data.limit ?? 25));
    const where = { isDeleted: false, ...(data.status === "active" ? { isSuspended: false } : data.status === "suspended" ? { isSuspended: true } : {}), ...(data.query?.trim() ? { OR: [{ organizationName: { contains: data.query.trim(), mode: "insensitive" as const } }, { organizationEmail: { contains: data.query.trim(), mode: "insensitive" as const } }] } : {}) };
    const [items, total] = await Promise.all([
      this.prisma.organization.findMany({ where, select: { id: true, organizationName: true, organizationEmail: true, admin: true, members: true, isSuspended: true, createdAt: true, updatedAt: true }, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
      this.prisma.organization.count({ where }),
    ]);
    return { items, total, page, limit: take };
  }

  async createOrganization(data: ICreateOrganization) {
    const {
      logo,
      organizationEmail,
      organizationName,
      description,
      slogan,
      admin,
    } = data;
    const existingOrganization = await this.prisma.organization.findUnique({
      where: {
        organizationEmail,
      },
    });
    if (existingOrganization) {
      if (existingOrganization.admin === admin) {
        return success("Organization created successfully.", existingOrganization);
      }
      throw new ConflictException(
        "Organization already exist with same email id.Pls provide another email.",
      );
    }
    const logoURl = await this.media.upload(logo, "logo");
    if (!logoURl) {
      throw new InternalServerErrorException(
        "Something went wrong with media service.",
      );
    }
    let newOrganization: Awaited<
      ReturnType<typeof this.prisma.organization.create>
    >;
    try {
      newOrganization = await this.prisma.organization.create({
        data: {
          organizationEmail,
          organizationName,
          admin,
          description,
          slogan,
          logo: logoURl.url,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const existing = await this.prisma.organization.findUnique({
          where: { organizationEmail },
        });
        if (existing?.admin === admin) {
          return success("Organization created successfully.", existing);
        }
        throw new ConflictException(
          "Organization already exist with same email id.Pls provide another email.",
        );
      }
      throw error;
    }
    if (!newOrganization) {
      throw new InternalServerErrorException(
        "Couldnot create Organization.Pls try again.",
      );
    }
    this.publishEmail({
      eventId: `organization-created:${newOrganization.id}`,
      type: "ORGANIZATION_CREATED",
      recipientUserId: admin,
      data: {
        organizationName: newOrganization.organizationName,
        organizationId: newOrganization.id,
      },
    });
    return success("Organization created successfully.", newOrganization);
  }

  async getOrganizationById(
    data: IGetOrganizationById & { actorId: string },
  ) {
    const organization = await this.prisma.organization.findUnique({
      where: {
        id: data.organizationId,
      },
    });
    if (!organization || organization.isDeleted) {
      throw new NotFoundException("Organization not found");
    }
    this.requireOrganizationMember(organization, data.actorId);
    return success("Organization found", organization);
  }

  async getAllOrganization(actorId: string, isSuperAdmin = false) {
    if (!actorId) {
      throw new ForbiddenException("Authenticated user is required.");
    }
    const organizations = await this.prisma.organization.findMany({
      where: {
        isDeleted: false,
        ...(isSuperAdmin
          ? {}
          : { OR: [{ admin: actorId }, { members: { has: actorId } }] }),
      },
      orderBy: { updatedAt: "desc" },
    });
    if (organizations.length === 0) {
      return success("No organization found", []);
    }
    return success("Organizations found.", organizations);
  }

  async toggleSuspendOrganization(data: IToggleSuspendOrganizationById & { actorId: string }) {
    await this.requirePlatformAdmin(data.actorId);
    const organization = await this.prisma.organization.update({
      where: {
        id: data.organizationId,
      },
      data: {
        isSuspended: data.value,
      },
    });
    this.logger.warn(`Super Admin ${data.actorId} set organization ${data.organizationId} isSuspended=${data.value}.`);
    if (!organization) {
      throw new InternalServerErrorException("Something went wrong.");
    }

    return success(
      data.value
        ? "Organization suspended successfully."
        : "Organization unsuspended successfully.",
      organization,
    );
  }

  async deleteOrganization(
    data: IDeleteOrganizationById & { actorId: string },
  ) {
    const existing = await this.prisma.organization.findUnique({
      where: { id: data.organizationId },
    });
    if (!existing || existing.isDeleted) {
      throw new NotFoundException("Organization not found.");
    }
    this.requireOrganizationAdmin(existing, data.actorId);
    await this.prisma.organization.update({
      where: { id: data.organizationId },
      data: { isDeleted: true },
    });
    return success("Organization deleted successfully.");
  }

  async updateOrganization(
    data: IOrganizationUpdate & { actorId: string },
  ) {
    const { organizationId, organizationName, slogan, description } = data;
    const existing = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!existing || existing.isDeleted) {
      throw new NotFoundException("Organization not found.");
    }
    this.requireOrganizationAdmin(existing, data.actorId);
    const organization = await this.prisma.organization.update({
      where: {
        id: organizationId,
      },
      data: {
        organizationName,
        slogan,
        description,
      },
    });
    if (!organization) {
      throw new InternalServerErrorException("Couldnot update organization.");
    }
    return success("Organization updated successfully.", organization);
  }

  async updateOrganizationLogo(
    data: IOrganizationLogoUpdate & { actorId: string },
  ) {
    const existing = await this.prisma.organization.findUnique({
      where: { id: data.organizationId },
    });
    if (!existing || existing.isDeleted) {
      throw new NotFoundException("Organization not found.");
    }
    this.requireOrganizationAdmin(existing, data.actorId);
    const logoURL = await this.media.upload(data.logo, "logo");
    if (!logoURL) {
      throw new InternalServerErrorException("Media error occurred.");
    }
    const organization = await this.prisma.organization.update({
      where: {
        id: data.organizationId,
      },
      data: {
        logo: logoURL.url,
      },
    });
    if (!organization) {
      throw new InternalServerErrorException(
        "Couldnot update organization logo.",
      );
    }
    return success("Organization logo updated successfully.", organization);
  }

  async updateAdmin(data: IUpdateAdmin) {
    try {
      const organization = await this.prisma.organization.update({
        where: {
          id: data.organizationID,
        },
        data: {
          admin: data.newAdminID,
        },
      });
      return success("Organization admin updated successfully", organization);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        throw new NotFoundException("Organization not found.");
      }
    }
  }

  private hashInvitationToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private requireOrganizationAdmin(org: { admin: string }, actorId: string) {
    if (!actorId || org.admin !== actorId) {
      throw new ForbiddenException("Organization administrator permission is required.");
    }
  }

  private requireOrganizationMember(
    org: { admin: string; members: string[] },
    actorId: string,
  ) {
    if (!actorId || (org.admin !== actorId && !org.members.includes(actorId))) {
      throw new ForbiddenException("Organization membership is required.");
    }
  }

  private publishEmail(event: EmailNotificationEvent): void {
    publishEmailNotification(this.notificationClient, this.logger, event);
  }

  async createInvitation(data: { organizationId: string; email: string; actorId: string; role?: string }) {
    const invitationEmail = typeof data.email === "string"
      ? data.email.trim().toLowerCase()
      : "";
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invitationEmail)
    ) {
      throw new BadRequestException("A valid invitation email is required.");
    }
    const organization = await this.prisma.organization.findUnique({ where: { id: data.organizationId } });
    if (!organization) throw new NotFoundException("Organization not found.");
    this.requireOrganizationAdmin(organization, data.actorId);

    const subscription = await this.prisma.organizationSubscription.findUnique({
      where: { organizationId: data.organizationId },
      include: { plan: true },
    });
    if (subscription) {
      const activeMembers = new Set([organization.admin, ...organization.members]).size;
      const pendingInvitations = await this.prisma.organizationInvitation.count({
        where: { organizationId: data.organizationId, status: InvitationStatus.PENDING, expiresAt: { gt: new Date() } },
      });
      if (activeMembers + pendingInvitations >= subscription.plan.seatLimit) {
        throw new ConflictException("Organization seat limit has been reached.");
      }
    }

    const existing = await this.prisma.organizationInvitation.findFirst({
      where: { organizationId: data.organizationId, email: invitationEmail, status: InvitationStatus.PENDING },
    });
    if (existing) throw new ConflictException("A pending invitation already exists for this email.");

    const token = randomBytes(32).toString("hex");
    const invitation = await this.prisma.organizationInvitation.create({
      data: {
        organizationId: data.organizationId,
        email: invitationEmail,
        role: data.role || "ORGANIZATION_MEMBER",
        tokenHash: this.hashInvitationToken(token),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        invitedBy: data.actorId,
      },
    });
    this.publishEmail({
      eventId: `organization-invitation:${invitation.id}:${invitation.expiresAt.getTime()}`,
      type: "ORGANIZATION_INVITATION",
      recipientEmail: invitation.email.trim().toLowerCase(),
      actorUserId: data.actorId,
      data: {
        organizationName: organization.organizationName,
        invitationToken: token,
        expiresAt: invitation.expiresAt.toISOString(),
        role: invitation.role,
      },
    });
    return success("Invitation created.", { invitationId: invitation.id, expiresAt: invitation.expiresAt });
  }

  async listInvitations(data: { organizationId: string; actorId: string }) {
    const organization = await this.prisma.organization.findUnique({ where: { id: data.organizationId } });
    if (!organization) throw new NotFoundException("Organization not found.");
    this.requireOrganizationAdmin(organization, data.actorId);
    return this.prisma.organizationInvitation.findMany({
      where: { organizationId: data.organizationId },
      orderBy: { createdAt: "desc" },
    });
  }

  async validateInvitation(token: string) {
    if (!token) throw new ConflictException("Invitation token is required.");
    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { tokenHash: this.hashInvitationToken(token) },
    });
    if (!invitation) throw new NotFoundException("Invitation not found.");
    if (invitation.status !== InvitationStatus.PENDING) throw new ConflictException("Invitation is no longer pending.");
    if (invitation.expiresAt <= new Date()) {
      await this.prisma.organizationInvitation.update({
        where: { id: invitation.id },
        data: { status: InvitationStatus.EXPIRED },
      });
      throw new ConflictException("Invitation has expired.");
    }
    return success("Invitation is valid.", {
      invitationId: invitation.id,
      organizationId: invitation.organizationId,
      email: invitation.email.trim().toLowerCase(),
      role: invitation.role,
      expiresAt: invitation.expiresAt,
    });
  }

  async acceptInvitation(data: { token: string; actorId: string; actorEmail?: string }) {
    if (!data.token) throw new BadRequestException("Invitation token is required.");
    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { tokenHash: this.hashInvitationToken(data.token) },
      select: { id: true },
    });
    if (!invitation) throw new NotFoundException("Invitation not found.");
    return this.respondInvitation({
      invitationId: invitation.id,
      status: InvitationStatus.ACCEPTED,
      actorId: data.actorId,
      actorEmail: data.actorEmail,
    });
  }

  async rejectInvitation(data: { token: string; actorId: string; actorEmail?: string }) {
    if (!data.token) throw new BadRequestException("Invitation token is required.");
    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { tokenHash: this.hashInvitationToken(data.token) },
      select: { id: true },
    });
    if (!invitation) throw new NotFoundException("Invitation not found.");
    return this.respondInvitation({
      invitationId: invitation.id,
      status: InvitationStatus.REJECTED,
      actorId: data.actorId,
      actorEmail: data.actorEmail,
    });
  }

  async respondInvitation(data: {
    invitationId: string;
    status: InvitationResponseStatus;
    actorId: string;
    actorEmail?: string;
  }) {
    if (!data.actorId) throw new ForbiddenException("Authenticated user is required.");
    if (![InvitationStatus.ACCEPTED, InvitationStatus.REJECTED].includes(data.status)) {
      throw new BadRequestException("Invitation status must be ACCEPTED or REJECTED.");
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.invitationId)) {
      throw new BadRequestException("A valid invitation ID is required.");
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const invitation = await tx.organizationInvitation.findUnique({ where: { id: data.invitationId } });
      if (!invitation) throw new NotFoundException("Invitation not found.");
      if (invitation.status !== InvitationStatus.PENDING) throw new ConflictException("Invitation has already been processed.");
      if (invitation.expiresAt <= new Date()) {
        await tx.organizationInvitation.update({ where: { id: invitation.id }, data: { status: InvitationStatus.EXPIRED } });
        return { expired: true as const };
      }
      const actorEmail = data.actorEmail?.trim().toLowerCase();
      const invitationEmail = invitation.email.trim().toLowerCase();
      if (!actorEmail || actorEmail !== invitationEmail) {
        throw new ForbiddenException("This invitation was sent to a different email address.");
      }

      const organization = await tx.organization.findUnique({ where: { id: invitation.organizationId } });
      if (!organization || organization.isDeleted) throw new NotFoundException("Organization not found.");

      let emailEvent: EmailNotificationEvent | undefined;
      if (data.status === InvitationStatus.ACCEPTED) {
        const alreadyMember = organization.admin === data.actorId || organization.members.includes(data.actorId);
        const subscription = alreadyMember ? null : await tx.organizationSubscription.findUnique({
          where: { organizationId: invitation.organizationId },
          include: { plan: true },
        });
        if (subscription && new Set([organization.admin, ...organization.members]).size >= subscription.plan.seatLimit) {
          throw new ConflictException("Organization seat limit has been reached.");
        }
        if (!alreadyMember) {
          await tx.organization.update({
            where: { id: organization.id },
            data: { members: Array.from(new Set([...organization.members, data.actorId])) },
          });
          emailEvent = {
            eventId: `organization-member-joined:${invitation.id}`,
            type: "ORGANIZATION_MEMBER_JOINED",
            recipientUserId: organization.admin,
            actorUserId: data.actorId,
            data: { organizationName: organization.organizationName, organizationId: organization.id },
          };
        }
      }

      const updated = await tx.organizationInvitation.updateMany({
        where: { id: invitation.id, status: InvitationStatus.PENDING },
        data: {
          status: data.status,
          ...(data.status === InvitationStatus.ACCEPTED ? { acceptedBy: data.actorId } : {}),
        },
      });
      if (updated.count !== 1) throw new ConflictException("Invitation has already been processed.");
      return { expired: false as const, organizationId: organization.id, emailEvent };
    }, { isolationLevel: "Serializable" });

    if (result.expired) throw new ConflictException("Invitation has expired.");
    if (result.emailEvent) this.publishEmail(result.emailEvent);
    const message = data.status === InvitationStatus.ACCEPTED ? "Invitation accepted." : "Invitation rejected.";
    return success(message, { organizationId: result.organizationId });
  }

  async cancelInvitation(data: { invitationId: string; actorId: string }) {
    const invitation = await this.prisma.organizationInvitation.findUnique({ where: { id: data.invitationId } });
    if (!invitation) throw new NotFoundException("Invitation not found.");
    const organization = await this.prisma.organization.findUnique({ where: { id: invitation.organizationId } });
    if (!organization) throw new NotFoundException("Organization not found.");
    this.requireOrganizationAdmin(organization, data.actorId);
    await this.prisma.organizationInvitation.update({
      where: { id: invitation.id },
      data: { status: InvitationStatus.CANCELLED },
    });
    return success("Invitation cancelled.");
  }

  async resendInvitation(data: { invitationId: string; actorId: string }) {
    const invitation = await this.prisma.organizationInvitation.findUnique({ where: { id: data.invitationId } });
    if (!invitation) throw new NotFoundException("Invitation not found.");
    const organization = await this.prisma.organization.findUnique({ where: { id: invitation.organizationId } });
    if (!organization) throw new NotFoundException("Organization not found.");
    this.requireOrganizationAdmin(organization, data.actorId);
    if (invitation.status !== InvitationStatus.PENDING) throw new ConflictException("Only pending invitations can be resent.");
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.prisma.organizationInvitation.update({
      where: { id: invitation.id },
      data: {
        tokenHash: this.hashInvitationToken(token),
        expiresAt,
      },
    });
    this.publishEmail({
      eventId: `organization-invitation:${invitation.id}:${expiresAt.getTime()}`,
      type: "ORGANIZATION_INVITATION",
      recipientEmail: invitation.email.trim().toLowerCase(),
      actorUserId: data.actorId,
      data: {
        organizationName: organization.organizationName,
        invitationToken: token,
        expiresAt: expiresAt.toISOString(),
        role: invitation.role,
      },
    });
    return success("Invitation resent.");
  }

  async getActiveSubscriptionPlans() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    });
    return success("Active subscription plans retrieved.", plans);
  }

  async getOrganizationSubscription(data: { organizationId: string; actorId: string }) {
    if (!data.organizationId) {
      throw new BadRequestException("An organization is required.");
    }
    const organization = await this.prisma.organization.findUnique({
      where: { id: data.organizationId },
    });
    if (!organization || organization.isDeleted) {
      throw new NotFoundException("Organization not found.");
    }
    this.requireOrganizationAdmin(organization, data.actorId);

    const subscription = await this.prisma.organizationSubscription.findUnique({
      where: { organizationId: organization.id },
      include: { plan: true },
    });
    return success("Organization subscription retrieved.", subscription);
  }

  async getSubscriptionCheckoutPlan(data: {
    organizationId: string;
    planId: string;
    actorId: string;
  }) {
    if (!data.organizationId || !data.planId) {
      throw new BadRequestException("Organization and subscription plan are required.");
    }
    const organization = await this.prisma.organization.findUnique({
      where: { id: data.organizationId },
    });
    if (!organization || organization.isDeleted) {
      throw new NotFoundException("Organization not found.");
    }
    this.requireOrganizationAdmin(organization, data.actorId);

    const plan = await this.prisma.subscriptionPlan.findFirst({
      where: { id: data.planId, active: true },
    });
    if (!plan) throw new NotFoundException("Active subscription plan not found.");
    if (!Number.isFinite(Number(plan.priceAmount)) || Number(plan.priceAmount) <= 0) {
      throw new BadRequestException("The selected subscription plan has an invalid price.");
    }
    if (!Number.isInteger(plan.intervalDays) || plan.intervalDays <= 0) {
      throw new BadRequestException("The selected subscription plan has an invalid billing interval.");
    }

    return success("Subscription checkout plan retrieved.", { organizationId: organization.id, plan });
  }

  async activateOrganizationSubscription(data: {
    organizationId: string;
    planId: string;
    transactionUUID: string;
    actorId: string;
  }) {
    if (!data.organizationId || !data.planId || !data.transactionUUID) {
      throw new BadRequestException("Organization, plan, and verified transaction are required.");
    }
    const organization = await this.prisma.organization.findUnique({
      where: { id: data.organizationId },
    });
    if (!organization || organization.isDeleted) {
      throw new NotFoundException("Organization not found.");
    }
    this.requireOrganizationAdmin(organization, data.actorId);

    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: data.planId },
    });
    if (!plan) throw new NotFoundException("Subscription plan not found.");

    try {
      const subscription = await this.prisma.$transaction(async (tx) => {
        const appliedPayment = await tx.organizationSubscriptionPayment.findUnique({
          where: { transactionUUID: data.transactionUUID },
        });
        if (appliedPayment) {
          if (
            appliedPayment.organizationId !== data.organizationId ||
            appliedPayment.planId !== data.planId
          ) {
            throw new ConflictException("This transaction was already applied to another subscription.");
          }
          const existingSubscription = await tx.organizationSubscription.findUnique({
            where: { organizationId: data.organizationId },
            include: { plan: true },
          });
          if (!existingSubscription) {
            throw new InternalServerErrorException(
              "A previously applied payment has no matching subscription.",
            );
          }
          return existingSubscription;
        }

        const current = await tx.organizationSubscription.findUnique({
          where: { organizationId: data.organizationId },
        });
        const now = new Date();
        const periodStart =
          current?.status === "ACTIVE" && current.currentPeriodEnd > now
            ? current.currentPeriodEnd
            : now;
        const periodEnd = new Date(
          periodStart.getTime() + plan.intervalDays * 24 * 60 * 60 * 1000,
        );

        const updatedSubscription = await tx.organizationSubscription.upsert({
          where: { organizationId: data.organizationId },
          create: {
            organizationId: data.organizationId,
            planId: plan.id,
            status: "ACTIVE",
            currentPeriodEnd: periodEnd,
          },
          update: {
            planId: plan.id,
            status: "ACTIVE",
            currentPeriodEnd: periodEnd,
          },
          include: { plan: true },
        });
        await tx.organizationSubscriptionPayment.create({
          data: {
            transactionUUID: data.transactionUUID,
            organizationId: data.organizationId,
            planId: plan.id,
          },
        });
        return updatedSubscription;
      });
      return success("Organization subscription activated.", subscription);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const appliedPayment = await this.prisma.organizationSubscriptionPayment.findUnique({
          where: { transactionUUID: data.transactionUUID },
        });
        if (
          appliedPayment?.organizationId === data.organizationId &&
          appliedPayment.planId === data.planId
        ) {
          const subscription = await this.prisma.organizationSubscription.findUnique({
            where: { organizationId: data.organizationId },
            include: { plan: true },
          });
          if (!subscription) {
            throw new InternalServerErrorException(
              "A previously applied payment has no matching subscription.",
            );
          }
          return success("Organization subscription was already activated.", subscription);
        }
      }
      throw error;
    }
  }
}
