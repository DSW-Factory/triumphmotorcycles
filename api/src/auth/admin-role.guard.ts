import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { ApiError } from "../common/errors";
import { AuthedRequest } from "./auth.guard";

/** Restricts route to authenticated admins (current matrix: role ADMIN only). */
@Injectable()
export class AdminRoleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const user = req.adminUser;
    if (!user || user.role !== "ADMIN") {
      throw new ApiError(403, "FORBIDDEN", "No tenés permiso para administrar usuarios.");
    }
    return true;
  }
}