import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as argon2 from "argon2";
import { Request, Response } from "express";
import { ApiError } from "../common/errors";
import { hashIp, hashToken, randomToken } from "../common/crypto";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { CSRF_COOKIE, SESSION_COOKIE } from "./auth.constants";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  private sessionTtlMs(): number {
    const hours = Number(this.config.get<string>("SESSION_TTL_HOURS") ?? 168);
    return hours * 60 * 60 * 1000;
  }

  private sessionCookieOptions(secure: boolean) {
    return {
      httpOnly: true,
      secure,
      sameSite: "none" as const,
      path: "/",
      maxAge: this.sessionTtlMs(),
    };
  }

  private csrfCookieOptions(secure: boolean) {
    return {
      httpOnly: false,
      secure,
      sameSite: "none" as const,
      path: "/",
      maxAge: this.sessionTtlMs(),
    };
  }

  async login(email: string, password: string, req: Request, res: Response) {
    const user = await this.prisma.adminUser.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || !user.active) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Credenciales inválidas.");
    }
    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Credenciales inválidas.");
    }

    const token = randomToken();
    const expiresAt = new Date(Date.now() + this.sessionTtlMs());
    await this.prisma.adminSession.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt,
        ipHash: hashIp(req.ip),
        userAgent: req.headers["user-agent"]?.slice(0, 500) ?? null,
      },
    });
    await this.prisma.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const secure = this.config.get<string>("NODE_ENV") === "production";
    const csrfToken = randomToken(16);
    res.cookie(SESSION_COOKIE, token, this.sessionCookieOptions(secure));
    res.cookie(CSRF_COOKIE, csrfToken, this.csrfCookieOptions(secure));
    await this.audit.log({ userId: user.id, action: "auth.login", entityType: "AdminUser", entityId: user.id });

    return {
      ok: true,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      csrfToken,
    };
  }

  async logout(req: Request, res: Response) {
    const session = await this.resolveSession(req);
    const token = this.readSessionCookie(req);
    if (token) {
      await this.prisma.adminSession.deleteMany({ where: { tokenHash: hashToken(token) } });
    }
    const secure = this.config.get<string>("NODE_ENV") === "production";
    res.clearCookie(SESSION_COOKIE, { path: "/", secure, sameSite: "none" });
    res.clearCookie(CSRF_COOKIE, { path: "/", secure, sameSite: "none", httpOnly: false });
    if (session?.user.id) {
      await this.audit.log({
        userId: session.user.id,
        action: "auth.logout",
        entityType: "AdminUser",
        entityId: session.user.id,
      });
    }
    return { ok: true };
  }

  readSessionCookie(req: Request): string | undefined {
    const raw = req.cookies?.[SESSION_COOKIE];
    return typeof raw === "string" && raw.length > 0 ? raw : undefined;
  }

  async resolveSession(req: Request) {
    const token = this.readSessionCookie(req);
    if (!token) return null;
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });
    if (!session || session.expiresAt < new Date() || !session.user.active) {
      return null;
    }
    return {
      token,
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.user.role as "ADMIN",
      },
    };
  }

  async me(req: Request) {
    const session = await this.resolveSession(req);
    if (!session) {
      throw new ApiError(401, "UNAUTHORIZED", "Sesión inválida o expirada.");
    }
    const csrfFromCookie = req.cookies?.[CSRF_COOKIE];
    const csrfToken = typeof csrfFromCookie === "string" && csrfFromCookie.length > 0 ? csrfFromCookie : undefined;
    return { ok: true, user: session.user, ...(csrfToken ? { csrfToken } : {}) };
  }
}
