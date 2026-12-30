import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @MessagePattern("ai.chat")
  chat(@Payload() data: { userId: string; message: string; conversationId?: string; organizationId?: string; projectId?: string; allowedProjectIds?: string[]; authorizedContext?: Record<string, unknown> }) {
    return this.appService.chat(data);
  }

  @MessagePattern("ai.chat.stream")
  streamChat(@Payload() data: { userId: string; message: string; conversationId?: string; organizationId?: string; projectId?: string; allowedProjectIds?: string[]; authorizedContext?: Record<string, unknown> }) {
    return this.appService.streamChat(data);
  }

  @MessagePattern("ai.conversation.list")
  listConversations(@Payload() data: { userId: string }) {
    return this.appService.listConversations(data.userId);
  }

  @MessagePattern("ai.conversation.get")
  getConversation(@Payload() data: { userId: string; conversationId: string }) {
    return this.appService.getConversation(data);
  }

  @MessagePattern("ai.conversation.delete")
  deleteConversation(@Payload() data: { userId: string; conversationId: string }) {
    return this.appService.deleteConversation(data);
  }

  @MessagePattern("ai.webSearch")
  webSearch(@Payload() data: { userId: string; query: string; organizationId?: string }) {
    return this.appService.webSearch(data);
  }

  @MessagePattern("ai.rag.search")
  ragSearch(@Payload() data: { userId: string; query: string; organizationId?: string; projectId?: string; allowedProjectIds?: string[] }) {
    return this.appService.ragSearch(data);
  }

  @MessagePattern("ai.rag.ingest")
  ingestDocument(@Payload() data: { userId: string; name: string; text: string; documentType?: string; organizationId: string; projectId?: string }) {
    return this.appService.ingestDocument(data);
  }

  @MessagePattern("ai.rag.delete")
  deleteDocument(@Payload() data: { userId: string; documentId: string; organizationId: string }) {
    return this.appService.deleteDocument(data);
  }
}
