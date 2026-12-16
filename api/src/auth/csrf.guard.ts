import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Request } from "express";
import { ApiError } from "../common/errors";
import { CSRF_COOKIE, SESSION_HEADER_CSRF } from "./auth.constants";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(req.method)) {
      return true;
    }
    if (req.path === "/api/admin/auth/login") {
      return true;
    }
    const header = req.headers[SESSION_HEADER_CSRF];
    const tokenFromHeader = Array.isArray(header) ? header[0] : header;
    const tokenFromCookie = req.cookies?.[CSRF_COOKIE];
    if (
      typeof tokenFromHeader !== "string" ||
      typeof tokenFromCookie !== "string" ||
      tokenFromHeader.length === 0 ||
      tokenFromHeader !== tokenFromCookie
    ) {
      throw new ApiError(403, "CSRF_INVALID", "Token CSRF inválido o ausente.");
    }
    return true;
  }
}