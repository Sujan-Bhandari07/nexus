import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { AppService } from './app.service';
import { EmailService } from './email.service';
import { EMAIL_NOTIFICATION_PATTERN } from "@nexus/shared";

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly emailService: EmailService,
  ) {}

  @EventPattern(EMAIL_NOTIFICATION_PATTERN)
  async sendEmail(@Payload() data: unknown): Promise<void> {
    return this.emailService.handleEmail(data);
  }

  @EventPattern("notification.create")
  create(@Payload() data: Record<string, unknown>) {
    return this.appService.create(data).then(() => undefined).catch(() => undefined);
  }

  @MessagePattern("notification.list")
  list(@Payload() data: { userId: string; unreadOnly?: boolean; page?: number; limit?: number }) {
    return this.appService.list(data);
  }

  @MessagePattern("notification.unreadCount")
  unreadCount(@Payload() data: { userId: string }) {
    return this.appService.unreadCount(data.userId);
  }

  @MessagePattern("notification.read")
  markRead(@Payload() data: { userId: string; notificationId: string }) {
    return this.appService.markRead(data);
  }

  @MessagePattern("notification.readAll")
  markAllRead(@Payload() data: { userId: string }) {
    return this.appService.markAllRead(data.userId);
  }

  @MessagePattern("notification.delete")
  delete(@Payload() data: { userId: string; notificationId: string }) {
    return this.appService.delete(data);
  }
}
