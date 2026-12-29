import { Body, Controller, Get, Inject, Param, Post, Req, UseGuards } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { firstValueFrom } from "rxjs";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";

@ApiTags("ai")
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller("ai")
export class AiController {
  constructor(@Inject("AI_SERVICE") private readonly client: ClientProxy) {}

  @Post("chat")
  chat(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    return firstValueFrom(this.client.send("ai.chat", { ...body, userId: req.user }));
  }

  @Get("conversations")
  list(@Req() req: IAuthReq) {
    return firstValueFrom(this.client.send("ai.conversation.list", { userId: req.user }));
  }

  @Get("conversations/:conversationId")
  get(@Req() req: IAuthReq, @Param("conversationId") conversationId: string) {
    return firstValueFrom(this.client.send("ai.conversation.get", { userId: req.user, conversationId }));
  }

  @Post("conversations/:conversationId/delete")
  delete(@Req() req: IAuthReq, @Param("conversationId") conversationId: string) {
    return firstValueFrom(this.client.send("ai.conversation.delete", { userId: req.user, conversationId }));
  }

  @Post("web-search")
  webSearch(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    return firstValueFrom(this.client.send("ai.webSearch", { ...body, userId: req.user }));
  }

  @Post("rag/search")
  ragSearch(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    return firstValueFrom(this.client.send("ai.rag.search", { ...body, userId: req.user }));
  }

  @Post("rag/ingest")
  ingest(@Req() req: IAuthReq, @Body() body: Record<string, unknown>) {
    return firstValueFrom(this.client.send("ai.rag.ingest", { ...body, userId: req.user }));
  }

  @Post("rag/documents/:documentId/delete")
  deleteDocument(@Req() req: IAuthReq, @Param("documentId") documentId: string, @Body("organizationId") organizationId: string) {
    return firstValueFrom(this.client.send("ai.rag.delete", { userId: req.user, documentId, organizationId }));
  }
}
