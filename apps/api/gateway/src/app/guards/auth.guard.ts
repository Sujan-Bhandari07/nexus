import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";

export interface IAuthReq extends Request {
  user: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const req = context.switchToHttp().getRequest<IAuthReq>();
      const token = req.cookies?.token;
      if (!token) {
        throw new UnauthorizedException("Pls login first.");
      }

      const decoded = await this.jwtService.verifyAsync(token);
      if (!decoded) {
        throw new UnauthorizedException("Pls login first.");
      }

      req.user = decoded.id;

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException("Invalid authentication");
    }
  }
}
