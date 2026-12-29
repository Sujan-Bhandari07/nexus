import { Body, Controller, Get, Inject, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { firstValueFrom } from "rxjs";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";

@ApiTags("chat")
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller("chat")
export class ChatController {
  constructor(@Inject("CHAT_SERVICE") private readonly client: ClientProxy) {}

  @Post("conversations")
  createConversation(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    return firstValueFrom(this.client.send("chat.conversation.create", { ...body, ownerId: req.user }));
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
