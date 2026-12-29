import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Inject } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ClientProxy } from "@nestjs/microservices";
import { Server, Socket } from "socket.io";
import { firstValueFrom } from "rxjs";

@WebSocketGateway({ namespace: "/chat", cors: { origin: true, credentials: true } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    @Inject("CHAT_SERVICE") private readonly chatClient: ClientProxy,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        this.readCookie(client.handshake.headers.cookie, "token");
      if (!token) throw new Error("Missing token");
      const payload = await this.jwtService.verifyAsync(token);
      client.data.userId = payload.id;
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    if (client.data.userId) {
      this.server.to("presence").emit("chat:presence", {
        userId: client.data.userId,
        online: false,
      });
    }
  }

  @SubscribeMessage("chat:join")
  async join(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId: string }) {
    const userId = client.data.userId as string;
    if (!userId) return { success: false, message: "Unauthorized" };
    const result = await firstValueFrom(
      this.chatClient.send("chat.conversation.join", { conversationId: body.conversationId, userId }),
    );
    await client.join(body.conversationId);
    await client.join("presence");
    this.server.to("presence").emit("chat:presence", { userId, online: true });
    return result;
  }

  @SubscribeMessage("chat:leave")
  async leave(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId: string }) {
    await client.leave(body.conversationId);
    return { left: true };
  }

  @SubscribeMessage("chat:message")
  async message(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId: string; content: string; replyTo?: string }) {
    const userId = client.data.userId as string;
    if (!userId) return { success: false, message: "Unauthorized" };
    const saved = await firstValueFrom(
      this.chatClient.send("chat.message.send", {
        conversationId: body.conversationId,
        senderId: userId,
        content: body.content,
        replyTo: body.replyTo,
      }),
    );
    this.server.to(body.conversationId).emit("chat:message:new", saved);
    return saved;
  }

  @SubscribeMessage("chat:typing")
  typing(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId: string; typing: boolean }) {
    client.to(body.conversationId).emit("chat:typing", {
      conversationId: body.conversationId,
      userId: client.data.userId,
      typing: body.typing,
    });
  }

  @SubscribeMessage("chat:read")
  async read(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId: string }) {
    const userId = client.data.userId as string;
    const result = await firstValueFrom(
      this.chatClient.send("chat.message.read", { conversationId: body.conversationId, userId }),
    );
    this.server.to(body.conversationId).emit("chat:read", { conversationId: body.conversationId, userId });
    return result;
  }

  private readCookie(cookieHeader: string | undefined, name: string): string | undefined {
    if (!cookieHeader) return undefined;
    const match = cookieHeader.split(";").map((value) => value.trim()).find((value) => value.startsWith(`${name}=`));
    return match?.slice(name.length + 1);
  }
}
