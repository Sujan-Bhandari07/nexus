import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { IAuthReq } from "./auth.guard";

@Injectable()
export class SuperAdminGuard implements CanActivate {
  constructor(@Inject("AUTH_SERVICE") private readonly auth: ClientProxy) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<IAuthReq>();
    if (!request.user) throw new ForbiddenException("Super Admin access is required.");
    const response = await firstValueFrom(this.auth.send("getProfile", { id: request.user }));
    if (response?.data?.platformRole !== "SUPER_ADMIN") throw new ForbiddenException("Super Admin access is required.");
    return true;
  }
}
