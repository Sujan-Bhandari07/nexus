import { Logger } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";

export const EMAIL_NOTIFICATION_PATTERN = "notification.email";

interface EmailEventBase {
  eventId: string;
  actorUserId?: string;
}

export type EmailNotificationEvent =
  | (EmailEventBase & {
      type: "WELCOME";
      recipientUserId: string;
      data: { fullName: string };
    })
  | (EmailEventBase & {
      type: "PASSWORD_CHANGED";
      recipientUserId: string;
      data: Record<string, never>;
    })
  | (EmailEventBase & {
      type: "ORGANIZATION_CREATED";
      recipientUserId: string;
      data: { organizationName: string; organizationId: string };
    })
  | (EmailEventBase & {
      type: "ORGANIZATION_INVITATION";
      recipientEmail: string;
      data: {
        organizationName: string;
        invitationToken: string;
        expiresAt: string;
        role: string;
      };
    })
  | (EmailEventBase & {
      type: "ORGANIZATION_MEMBER_JOINED";
      recipientUserId: string;
      data: { organizationName: string; organizationId: string };
    })
  | (EmailEventBase & {
      type: "PROJECT_CREATED";
      recipientUserId: string;
      data: { projectName: string; projectId: string };
    })
  | (EmailEventBase & {
      type: "PROJECT_MEMBER_ADDED";
      recipientUserId: string;
      data: { projectName: string; projectId: string };
    })
  | (EmailEventBase & {
      type: "PROJECT_UPDATED";
      recipientUserId: string;
      data: { projectName: string; projectId: string; changes: string[] };
    })
  | (EmailEventBase & {
      type: "TASK_ASSIGNED";
      recipientUserId: string;
      data: {
        taskTitle: string;
        projectName: string;
        taskId: string;
        projectId: string;
      };
    })
  | (EmailEventBase & {
      type: "TASK_UPDATED";
      recipientUserId: string;
      data: {
        taskTitle: string;
        projectName: string;
        status: string;
        taskId: string;
        projectId: string;
      };
    });

export function publishEmailNotification(
  client: ClientProxy,
  logger: Logger,
  event: EmailNotificationEvent,
): void {
  try {
    client.emit(EMAIL_NOTIFICATION_PATTERN, event).subscribe({
      error: () =>
        logger.warn(
          `Unable to publish ${event.type} email event ${event.eventId}.`,
        ),
    });
  } catch {
    logger.warn(
      `Unable to publish ${event.type} email event ${event.eventId}.`,
    );
  }
}
