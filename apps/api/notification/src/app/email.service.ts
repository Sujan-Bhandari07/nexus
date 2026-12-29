import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  BadRequestException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import { ClientProxy } from "@nestjs/microservices";
import { Inject } from "@nestjs/common";
import { firstValueFrom, timeout } from "rxjs";
import { Model } from "mongoose";
import nodemailer, { Transporter } from "nodemailer";
import {
  EmailNotificationEvent,
} from "@nexus/shared";
import { EmailDelivery } from "./schemas/email-delivery.schema";

type UserProfile = { fullName?: string; email: string };
type MailContent = { subject: string; text: string; html: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const allowedTypes = new Set([
  "WELCOME",
  "PASSWORD_CHANGED",
  "ORGANIZATION_CREATED",
  "ORGANIZATION_INVITATION",
  "ORGANIZATION_MEMBER_JOINED",
  "PROJECT_CREATED",
  "PROJECT_MEMBER_ADDED",
  "PROJECT_UPDATED",
  "TASK_ASSIGNED",
  "TASK_UPDATED",
]);
const retryableSmtpCodes = new Set([
  "ECONNECTION",
  "ECONNRESET",
  "ETIMEDOUT",
  "EAI_AGAIN",
  "ESOCKET",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(
  value: Record<string, unknown>,
  key: string,
): string {
  const field = value[key];
  if (typeof field !== "string" || !field.trim()) {
    throw new BadRequestException(`Email event field "${key}" is required.`);
  }
  return field.trim();
}

function validateEvent(input: unknown): EmailNotificationEvent {
  if (!isRecord(input) || !isRecord(input.data)) {
    throw new BadRequestException("Email event payload must be an object.");
  }
  const eventId = requiredString(input, "eventId");
  if (
    eventId.length > 200 ||
    !/^[A-Za-z0-9_.:-]+$/.test(eventId)
  ) {
    throw new BadRequestException("Email event id is too long.");
  }
  const type = requiredString(input, "type");
  if (!allowedTypes.has(type)) {
    throw new BadRequestException("Email event type is not supported.");
  }
  const actorUserId =
    typeof input.actorUserId === "string" && input.actorUserId.trim()
      ? input.actorUserId.trim()
      : undefined;
  if (input.actorUserId !== undefined && actorUserId === undefined) {
    throw new BadRequestException("Email event actor is invalid.");
  }
  const data = input.data;
  const userRecipient = () => requiredString(input, "recipientUserId");
  const recipientEmail = () => {
    const email = requiredString(input, "recipientEmail");
    if (!emailPattern.test(email)) {
      throw new BadRequestException("Email event recipient is invalid.");
    }
    return email;
  };

  switch (type) {
    case "WELCOME":
      return {
        eventId,
        type,
        recipientUserId: userRecipient(),
        data: { fullName: requiredString(data, "fullName") },
      };
    case "PASSWORD_CHANGED":
      return {
        eventId,
        type,
        recipientUserId: userRecipient(),
        data: {},
      };
    case "ORGANIZATION_CREATED":
      return {
        eventId,
        type,
        recipientUserId: userRecipient(),
        data: {
          organizationName: requiredString(data, "organizationName"),
          organizationId: requiredString(data, "organizationId"),
        },
      };
    case "ORGANIZATION_INVITATION": {
      const expiresAt = requiredString(data, "expiresAt");
      if (!Number.isFinite(Date.parse(expiresAt))) {
        throw new BadRequestException("Invitation expiration date is invalid.");
      }
      return {
        eventId,
        type,
        recipientEmail: recipientEmail(),
        actorUserId,
        data: {
          organizationName: requiredString(data, "organizationName"),
          invitationToken: requiredString(data, "invitationToken"),
          expiresAt,
          role: requiredString(data, "role"),
        },
      };
    }
    case "ORGANIZATION_MEMBER_JOINED":
      return {
        eventId,
        type,
        recipientUserId: userRecipient(),
        actorUserId,
        data: {
          organizationName: requiredString(data, "organizationName"),
          organizationId: requiredString(data, "organizationId"),
        },
      };
    case "PROJECT_CREATED":
    case "PROJECT_MEMBER_ADDED":
      return {
        eventId,
        type,
        recipientUserId: userRecipient(),
        actorUserId,
        data: {
          projectName: requiredString(data, "projectName"),
          projectId: requiredString(data, "projectId"),
        },
      };
    case "PROJECT_UPDATED": {
      const changes = data.changes;
      if (
        !Array.isArray(changes) ||
        changes.length === 0 ||
        changes.some((change) => typeof change !== "string" || !change.trim())
      ) {
        throw new BadRequestException("Project update changes are invalid.");
      }
      return {
        eventId,
        type,
        recipientUserId: userRecipient(),
        actorUserId,
        data: {
          projectName: requiredString(data, "projectName"),
          projectId: requiredString(data, "projectId"),
          changes: changes.map((change) => (change as string).trim()),
        },
      };
    }
    case "TASK_ASSIGNED":
      return {
        eventId,
        type,
        recipientUserId: userRecipient(),
        actorUserId,
        data: {
          taskTitle: requiredString(data, "taskTitle"),
          projectName: requiredString(data, "projectName"),
          taskId: requiredString(data, "taskId"),
          projectId: requiredString(data, "projectId"),
        },
      };
    case "TASK_UPDATED":
      return {
        eventId,
        type,
        recipientUserId: userRecipient(),
        actorUserId,
        data: {
          taskTitle: requiredString(data, "taskTitle"),
          projectName: requiredString(data, "projectName"),
          status: requiredString(data, "status"),
          taskId: requiredString(data, "taskId"),
          projectId: requiredString(data, "projectId"),
        },
      };
    default:
      throw new BadRequestException("Email event type is not supported.");
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function getErrorCode(error: unknown): string {
  if (!isRecord(error)) return "DELIVERY_FAILED";
  const code = error.code ?? error.responseCode;
  return typeof code === "string" || typeof code === "number"
    ? String(code).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40) ||
        "DELIVERY_FAILED"
    : "DELIVERY_FAILED";
}

@Injectable()
export class EmailService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: Transporter;
  private readonly sender: string;

  constructor(
    private readonly config: ConfigService,
    @Inject("AUTH_SERVICE") private readonly authClient: ClientProxy,
    @InjectModel(EmailDelivery.name)
    private readonly deliveryModel: Model<EmailDelivery>,
  ) {
    const port = Number(this.config.getOrThrow<string>("SMTP_PORT"));
    this.sender = this.config.getOrThrow<string>("SENDER_EMAIL");
    this.transporter = nodemailer.createTransport({
      host: this.config.getOrThrow<string>("SMTP_SERVER"),
      port,
      secure: port === 465,
      requireTLS: port === 587,
      auth: {
        user: this.config.getOrThrow<string>("SMTP_USER"),
        pass: this.config.getOrThrow<string>("SMTP_KEY"),
      },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
      tls: { minVersion: "TLSv1.2" },
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.transporter.verify();
      this.logger.log("SMTP transport verification succeeded.");
    } catch (error: unknown) {
      this.logger.warn(
        `SMTP transport verification failed (code=${getErrorCode(error)}); notification service will remain available.`,
      );
    }
  }

  onModuleDestroy(): void {
    this.transporter.close();
  }

  async handleEmail(input: unknown): Promise<void> {
    let event: EmailNotificationEvent;
    try {
      event = validateEvent(input);
    } catch (error: unknown) {
      if (!(error instanceof BadRequestException)) throw error;
      this.logger.warn("Rejected malformed email notification event.");
      return;
    }
    try {
      await this.deliveryModel.updateOne(
        { eventId: event.eventId },
        {
          $setOnInsert: {
            eventId: event.eventId,
            type: event.type,
            status: "PENDING",
            attempts: 0,
          },
        },
        { upsert: true },
      );
    } catch (error: unknown) {
      if (!isRecord(error) || error.code !== 11000) throw error;
    }

    const claim = await this.deliveryModel.findOneAndUpdate(
      {
        eventId: event.eventId,
        status: { $in: ["PENDING", "FAILED"] },
        attempts: { $lt: 3 },
      },
      {
        $set: { status: "SENDING", lastErrorCode: null },
        $inc: { attempts: 1 },
      },
      { returnDocument: "after" },
    );
    if (!claim) return;

    try {
      const recipient = await this.resolveRecipient(event);
      const actor = event.actorUserId
        ? await this.resolveUser(event.actorUserId)
        : undefined;
      const content = this.render(event, recipient.fullName, actor?.fullName);
      await this.sendWithRetry({
        from: { name: "Nexus", address: this.sender },
        to: recipient.email,
        subject: content.subject,
        text: content.text,
        html: content.html,
      });
      await this.deliveryModel.updateOne(
        { eventId: event.eventId, status: "SENDING" },
        { $set: { status: "SENT", sentAt: new Date(), lastErrorCode: null } },
      );
      this.logger.log(
        `Email event delivered (type=${event.type}, eventId=${event.eventId}).`,
      );
    } catch (error: unknown) {
      const code = getErrorCode(error);
      await this.deliveryModel.updateOne(
        { eventId: event.eventId, status: "SENDING" },
        { $set: { status: "FAILED", lastErrorCode: code } },
      );
      this.logger.warn(
        `Email event failed (type=${event.type}, eventId=${event.eventId}, code=${code}).`,
      );
    }
  }

  private async resolveUser(userId: string): Promise<UserProfile> {
    const response = await firstValueFrom(
      this.authClient.send("getProfile", { id: userId }).pipe(timeout(5000)),
    );
    const profile = isRecord(response) && isRecord(response.data)
      ? response.data
      : undefined;
    if (!profile || typeof profile.email !== "string" || !emailPattern.test(profile.email)) {
      throw new Error("Recipient profile is unavailable.");
    }
    return {
      email: profile.email,
      fullName: typeof profile.fullName === "string" ? profile.fullName : undefined,
    };
  }

  private async resolveRecipient(
    event: EmailNotificationEvent,
  ): Promise<{ email: string; fullName?: string }> {
    if ("recipientEmail" in event) {
      try {
        const response = await firstValueFrom(
          this.authClient.send("searchUsers", { query: event.recipientEmail, limit: 50 }).pipe(timeout(5000)),
        );
        const users = isRecord(response) && Array.isArray(response.data) ? response.data : [];
        const recipient = users.find((user) =>
          isRecord(user) && typeof user.email === "string" &&
          user.email.toLowerCase() === event.recipientEmail.toLowerCase(),
        );
        if (isRecord(recipient) && typeof recipient.fullName === "string") {
          return { email: event.recipientEmail, fullName: recipient.fullName };
        }
      } catch {
        this.logger.warn("Could not resolve invitation recipient profile; sending without a recipient name.");
      }
      return { email: event.recipientEmail };
    }
    return this.resolveUser(event.recipientUserId);
  }

  private render(
    event: EmailNotificationEvent,
    recipientName?: string,
    actorName?: string,
  ): MailContent {
    const senderName = actorName?.trim() || "A teammate";
    const frontendUrl = this.config.getOrThrow<string>("FRONTEND_URL").replace(/\/+$/, "");
    let subject: string;
    let heading: string;
    let paragraphs: string[];
    let action: { label: string; url: string } | undefined;

    switch (event.type) {
      case "WELCOME":
        subject = "Welcome to Nexus";
        heading = `Welcome${recipientName ? `, ${recipientName}` : ""}`;
        paragraphs = ["Your Nexus account is ready. Bring your team and work together in one place."];
        action = { label: "Open Nexus", url: frontendUrl };
        break;
      case "PASSWORD_CHANGED":
        subject = "Your Nexus password was changed";
        heading = "Password changed";
        paragraphs = [
          "The password for your Nexus account was changed successfully.",
          "If you did not make this change, reset your password and contact your workspace administrator.",
        ];
        action = { label: "Open Nexus", url: frontendUrl };
        break;
      case "ORGANIZATION_CREATED":
        subject = `${event.data.organizationName} is ready`;
        heading = "Your organization is ready";
        paragraphs = [`${event.data.organizationName} has been created successfully.`];
        action = {
          label: "Open organization",
          url: `${frontendUrl}/organization/${encodeURIComponent(event.data.organizationId)}`,
        };
        break;
      case "ORGANIZATION_INVITATION": {
        const invitationUrl = new URL("/invitations/accept", frontendUrl);
        invitationUrl.hash = new URLSearchParams({
          token: event.data.invitationToken,
        }).toString();
        subject = `Invitation to join ${event.data.organizationName}`;
        heading = recipientName?.trim() ? `You’re invited, ${recipientName.trim()}` : "You’re invited";
        paragraphs = [
          `${senderName} invited you to join ${event.data.organizationName} on Nexus as ${event.data.role.replace(/_/g, " ").toLowerCase()}.`,
          `This invitation expires ${new Date(event.data.expiresAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC.`,
        ];
        action = { label: "Review invitation", url: invitationUrl.toString() };
        break;
      }
      case "ORGANIZATION_MEMBER_JOINED":
        subject = `A new member joined ${event.data.organizationName}`;
        heading = "Your team is growing";
        paragraphs = [`${senderName} accepted an invitation and joined ${event.data.organizationName}.`];
        action = {
          label: "View organization",
          url: `${frontendUrl}/organization/${encodeURIComponent(event.data.organizationId)}`,
        };
        break;
      case "PROJECT_CREATED":
        subject = `${event.data.projectName} is ready`;
        heading = "Project created";
        paragraphs = [`${event.data.projectName} is ready to organize and track your team's work.`];
        action = { label: "View projects", url: `${frontendUrl}/projects` };
        break;
      case "PROJECT_MEMBER_ADDED":
        subject = `You’ve been added to ${event.data.projectName}`;
        heading = "You’re on the project";
        paragraphs = [`${senderName} added you to ${event.data.projectName}.`];
        action = { label: "View projects", url: `${frontendUrl}/projects` };
        break;
      case "PROJECT_UPDATED":
        subject = `${event.data.projectName} was updated`;
        heading = "Project update";
        paragraphs = [
          `${senderName} updated ${event.data.projectName}.`,
          `Changed: ${event.data.changes.join(", ")}.`,
        ];
        action = { label: "View projects", url: `${frontendUrl}/projects` };
        break;
      case "TASK_ASSIGNED":
        subject = `A task was assigned to you`;
        heading = "You have a new task";
        paragraphs = [`${senderName} assigned “${event.data.taskTitle}” in ${event.data.projectName}.`];
        action = { label: "View tasks", url: `${frontendUrl}/projects` };
        break;
      case "TASK_UPDATED":
        subject = `Task update: ${event.data.taskTitle}`;
        heading = "A task was updated";
        paragraphs = [
          `${senderName} updated “${event.data.taskTitle}” in ${event.data.projectName}.`,
          `Current status: ${event.data.status}.`,
        ];
        action = { label: "View tasks", url: `${frontendUrl}/projects` };
        break;
    }

    const text = [
      heading,
      "",
      ...paragraphs,
      ...(action ? ["", `${action.label}: ${action.url}`] : []),
      "",
      "Nexus",
    ].join("\n");
    const htmlParagraphs = paragraphs
      .map((paragraph) => `<p style="margin:0 0 16px;color:#52525b;font-size:15px;line-height:24px;">${escapeHtml(paragraph)}</p>`)
      .join("");
    const actionHtml = action
      ? `<p style="margin:28px 0 0;"><a href="${escapeHtml(action.url)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 18px;font-size:14px;font-weight:600;">${escapeHtml(action.label)}</a></p>`
      : "";
    const html = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta charset="utf-8"></head><body style="margin:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#18181b;"><div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(subject)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f4f5;padding:32px 12px;"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;"><tr><td style="padding:28px 32px 12px;border-bottom:1px solid #e4e4e7;"><span style="font-size:16px;font-weight:700;letter-spacing:-.3px;">Nexus</span></td></tr><tr><td style="padding:32px;"><h1 style="margin:0 0 20px;font-size:24px;line-height:30px;font-weight:650;letter-spacing:-.5px;color:#18181b;">${escapeHtml(heading)}</h1>${htmlParagraphs}${actionHtml}</td></tr><tr><td style="padding:18px 32px;border-top:1px solid #e4e4e7;color:#71717a;font-size:12px;line-height:18px;">You received this message because of activity in Nexus.</td></tr></table></td></tr></table></body></html>`;
    return {
      subject: subject.replace(/[\r\n]/g, " ").slice(0, 200),
      text,
      html,
    };
  }

  private async sendWithRetry(
    message: Parameters<Transporter["sendMail"]>[0],
  ): Promise<void> {
    for (let attempt = 0; ; attempt += 1) {
      try {
        await this.transporter.sendMail(message);
        return;
      } catch (error: unknown) {
        if (attempt >= 1 || !retryableSmtpCodes.has(getErrorCode(error))) {
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }
  }
}
