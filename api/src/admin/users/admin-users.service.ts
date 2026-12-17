import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AdminRole, Prisma } from "@prisma/client";
import * as argon2 from "argon2";
import { ApiError } from "../../common/errors";
import { AuditService } from "../../audit/audit.service";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateAdminUserDto } from "./dto/create-admin-user.dto";
import { UpdateAdminUserDto } from "./dto/update-admin-user.dto";

export type AdminUserPublic = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  createdAt: Date;
  /** Principal bootstrap admin — cannot be deactivated from the panel. */
  protected: boolean;
};

type ListParams = {
  page: number;
  pageSize: number;
  q?: string;
  role?: AdminRole;
  active?: boolean;
};

type Tx = Prisma.TransactionClient;

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private async toPublic(
    user: {
      id: string;
      name: string;
      email: string;
      role: AdminRole;
      active: boolean;
      createdAt: Date;
    },
    principalEmail?: string | null,
  ): Promise<AdminUserPublic> {
    const principal = principalEmail ?? (await this.principalAdminEmail());
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      createdAt: user.createdAt,
      protected: Boolean(principal && user.email.toLowerCase() === principal),
    };
  }

  /** Fallback when `ADMIN_BOOTSTRAP_EMAIL` is unset: earliest created admin (deterministic tie-break). */
  private async principalAdminEmail(): Promise<string | null> {
    const fromEnv = this.config.get<string>("ADMIN_BOOTSTRAP_EMAIL")?.trim().toLowerCase();
    if (fromEnv) {
      return fromEnv;
    }
    const first = await this.prisma.adminUser.findFirst({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { email: true },
    });
    return first ? this.normalizeEmail(first.email) : null;
  }

  private async assertNotPrincipal(targetEmail: string) {
    const principal = await this.principalAdminEmail();
    if (principal && this.normalizeEmail(targetEmail) === principal) {
      throw new ApiError(
        403,
        "PRINCIPAL_ADMIN_PROTECTED",
        "Este usuario administrador principal no puede desactivarse ni eliminarse desde el panel.",
      );
    }
  }

  /** Serializes deactivations so two concurrent requests cannot leave zero active admins. */
  private async lockActiveAdminRows(tx: Tx) {
    await tx.$queryRaw`
      SELECT id FROM admin_users
      WHERE active = true AND role = CAST('ADMIN' AS "AdminRole")
      FOR UPDATE
    `;
  }

  private async countActiveAdmins(tx: Tx, excludeId?: string): Promise<number> {
    return tx.adminUser.count({
      where: {
        active: true,
        role: "ADMIN",
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
  }

  private async assertLastActiveAdminSurvivesTx(
    tx: Tx,
    targetId: string,
    targetActive: boolean,
    targetRole: AdminRole,
  ) {
    if (!targetActive || targetRole !== AdminRole.ADMIN) {
      return;
    }
    const others = await this.countActiveAdmins(tx, targetId);
    if (others === 0) {
      throw new ApiError(
        409,
        "LAST_ADMIN",
        "Debe quedar al menos un administrador activo en el sistema.",
      );
    }
  }

  private userSelect = {
    id: true,
    name: true,
    email: true,
    role: true,
    active: true,
    createdAt: true,
  } as const;

  private isUniqueViolation(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
  }

  async list(params: ListParams) {
    const page = Math.max(1, params.page);
    const pageSize = Math.min(100, Math.max(1, params.pageSize));
    const where: Prisma.AdminUserWhereInput = {};

    if (params.q?.trim()) {
      const q = params.q.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }
    if (params.role) {
      where.role = params.role;
    }
    if (params.active !== undefined) {
      where.active = params.active;
    }

    const [items, total] = await Promise.all([
      this.prisma.adminUser.findMany({
        where,
        orderBy: [{ active: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: this.userSelect,
      }),
      this.prisma.adminUser.count({ where }),
    ]);

    const principal = await this.principalAdminEmail();
    return {
      ok: true,
      items: await Promise.all(items.map((u) => this.toPublic(u, principal))),
      page,
      pageSize,
      total,
    };
  }

  async getById(id: string) {
    const user = await this.prisma.adminUser.findUnique({
      where: { id },
      select: this.userSelect,
    });
    if (!user) {
      throw new ApiError(404, "USER_NOT_FOUND", "Usuario no encontrado.");
    }
    return { ok: true, user: await this.toPublic(user) };
  }

  async create(dto: CreateAdminUserDto, actorId: string) {
    const email = this.normalizeEmail(dto.email);
    const existing = await this.prisma.adminUser.findUnique({ where: { email } });
    if (existing) {
      throw new ApiError(409, "EMAIL_IN_USE", "Ya existe un usuario con ese email.");
    }

    const role = dto.role ?? AdminRole.ADMIN;
    if (role !== AdminRole.ADMIN) {
      throw new ApiError(400, "INVALID_ROLE", "Rol no permitido.");
    }

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    let user;
    try {
      user = await this.prisma.adminUser.create({
        data: {
          email,
          name: dto.name.trim(),
          passwordHash,
          role,
          active: dto.active ?? true,
        },
        select: this.userSelect,
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ApiError(409, "EMAIL_IN_USE", "Ya existe un usuario con ese email.");
      }
      throw error;
    }

    await this.audit.log({
      userId: actorId,
      action: "admin.user.create",
      entityType: "AdminUser",
      entityId: user.id,
      metadata: { email: user.email },
    });

    return { ok: true, user: await this.toPublic(user) };
  }

  async update(id: string, dto: UpdateAdminUserDto, actorId: string) {
    const current = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!current) {
      throw new ApiError(404, "USER_NOT_FOUND", "Usuario no encontrado.");
    }

    const nextEmail = dto.email !== undefined ? this.normalizeEmail(dto.email) : current.email;
    if (nextEmail !== current.email) {
      const dup = await this.prisma.adminUser.findUnique({ where: { email: nextEmail } });
      if (dup && dup.id !== id) {
        throw new ApiError(409, "EMAIL_IN_USE", "Ya existe un usuario con ese email.");
      }
    }

    const nextRole = dto.role ?? current.role;
    if (nextRole !== AdminRole.ADMIN) {
      throw new ApiError(400, "INVALID_ROLE", "Rol no permitido.");
    }

    const nextActive = dto.active ?? current.active;
    const deactivating = current.active && nextActive === false;

    if (deactivating) {
      if (actorId === id) {
        throw new ApiError(409, "SELF_DEACTIVATE", "No podés desactivar tu propia cuenta.");
      }
      await this.assertNotPrincipal(current.email);
    }

    let user;
    try {
      user = await this.prisma.$transaction(async (tx) => {
        if (deactivating) {
          await this.lockActiveAdminRows(tx);
          const fresh = await tx.adminUser.findUnique({ where: { id } });
          if (!fresh) {
            throw new ApiError(404, "USER_NOT_FOUND", "Usuario no encontrado.");
          }
          await this.assertLastActiveAdminSurvivesTx(tx, id, fresh.active, fresh.role);
        }

        const updated = await tx.adminUser.update({
          where: { id },
          data: {
            ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
            ...(dto.email !== undefined ? { email: nextEmail } : {}),
            ...(dto.role !== undefined ? { role: nextRole } : {}),
            ...(dto.active !== undefined ? { active: nextActive } : {}),
          },
          select: this.userSelect,
        });

        if (deactivating) {
          await tx.adminSession.deleteMany({ where: { userId: id } });
        }

        return updated;
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ApiError(409, "EMAIL_IN_USE", "Ya existe un usuario con ese email.");
      }
      throw error;
    }

    await this.audit.log({
      userId: actorId,
      action: "admin.user.update",
      entityType: "AdminUser",
      entityId: user.id,
    });

    return { ok: true, user: await this.toPublic(user) };
  }

  async deactivate(id: string, actorId: string) {
    if (actorId === id) {
      throw new ApiError(409, "SELF_DEACTIVATE", "No podés eliminar tu propia cuenta.");
    }

    const current = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!current) {
      throw new ApiError(404, "USER_NOT_FOUND", "Usuario no encontrado.");
    }

    await this.assertNotPrincipal(current.email);

    const user = await this.prisma.$transaction(async (tx) => {
      await this.lockActiveAdminRows(tx);

      const fresh = await tx.adminUser.findUnique({ where: { id } });
      if (!fresh) {
        throw new ApiError(404, "USER_NOT_FOUND", "Usuario no encontrado.");
      }
      if (!fresh.active) {
        return tx.adminUser.findUniqueOrThrow({ where: { id }, select: this.userSelect });
      }

      await this.assertLastActiveAdminSurvivesTx(tx, id, fresh.active, fresh.role);

      const updated = await tx.adminUser.update({
        where: { id },
        data: { active: false },
        select: this.userSelect,
      });
      await tx.adminSession.deleteMany({ where: { userId: id } });
      return updated;
    });

    await this.audit.log({
      userId: actorId,
      action: "admin.user.deactivate",
      entityType: "AdminUser",
      entityId: user.id,
    });

    return { ok: true, user: await this.toPublic(user) };
  }
}