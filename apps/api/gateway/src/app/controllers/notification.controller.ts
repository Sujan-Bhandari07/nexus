import { Body, Controller, Get, Inject, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { firstValueFrom } from "rxjs";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";

@ApiTags("notification")
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller("notification")
export class NotificationController {
  constructor(@Inject("NOTIFICATION_SERVICE") private readonly client: ClientProxy) {}

  @Get()
  list(@Req() req: IAuthReq, @Query("unreadOnly") unreadOnly?: string, @Query("page") page?: string, @Query("limit") limit?: string) {
    return firstValueFrom(this.client.send("notification.list", {
      userId: req.user,
      unreadOnly: unreadOnly === "true",
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    }));
  }

  @Get("unread-count")
  unreadCount(@Req() req: IAuthReq) {
    return firstValueFrom(this.client.send("notification.unreadCount", { userId: req.user }));
  }

  @Post(":notificationId/read")
  markRead(@Req() req: IAuthReq, @Param("notificationId") notificationId: string) {
    return firstValueFrom(this.client.send("notification.read", { userId: req.user, notificationId }));
  }

  @Post("read-all")
  markAllRead(@Req() req: IAuthReq) {
    return firstValueFrom(this.client.send("notification.readAll", { userId: req.user }));
  }

  @Post(":notificationId/delete")
  delete(@Req() req: IAuthReq, @Param("notificationId") notificationId: string) {
    return firstValueFrom(this.client.send("notification.delete", { userId: req.user, notificationId }));
  }
}
