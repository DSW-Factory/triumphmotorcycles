import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Request } from "express";
import { ApiError } from "../common/errors";
import { AuthService } from "./auth.service";

export type AuthedRequest = Request & {
  adminUser?: { id: string; email: string; name: string; role: "ADMIN" };
  sessionToken?: string;
};

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const session = await this.auth.resolveSession(req);
    if (!session) {
      throw new ApiError(401, "UNAUTHORIZED", "Sesión inválida o expirada.");
    }
    req.adminUser = session.user;
    req.sessionToken = session.token;
    return true;
  }
}