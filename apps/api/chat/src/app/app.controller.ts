import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @MessagePattern("chat.conversation.create")
  createConversation(@Payload() data: { type: "organization" | "project" | "direct"; name?: string; ownerId: string; memberIds: string[]; organizationId?: string; projectId?: string }) {
    return this.appService.createConversation(data);
  }

  @MessagePattern("chat.conversation.list")
  listConversations(@Payload() data: { userId: string }) {
    return this.appService.listConversations(data.userId);
  }

  @MessagePattern("chat.message.send")
  sendMessage(@Payload() data: { conversationId: string; senderId: string; content: string; replyTo?: string }) {
    return this.appService.sendMessage(data);
  }

  @MessagePattern("chat.message.list")
  listMessages(@Payload() data: { conversationId: string; userId: string; page?: number; limit?: number }) {
    return this.appService.listMessages(data);
  }

  @MessagePattern("chat.message.edit")
  editMessage(@Payload() data: { messageId: string; userId: string; content: string }) {
    return this.appService.editMessage(data);
  }

  @MessagePattern("chat.message.delete")
  deleteMessage(@Payload() data: { messageId: string; userId: string }) {
    return this.appService.deleteMessage(data);
  }

  @MessagePattern("chat.conversation.join")
  joinConversation(@Payload() data: { conversationId: string; userId: string }) {
    return this.appService.joinConversation(data);
  }

  @MessagePattern("chat.message.read")
  markRead(@Payload() data: { conversationId: string; userId: string }) {
    return this.appService.markRead(data);
  }
}
