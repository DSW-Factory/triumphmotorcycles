import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AdminAuthGuard } from "../auth/auth.guard";
import { PrismaService } from "../prisma/prisma.service";

@ApiTags("admin-audit")
@Controller("api/admin/audit-logs")
@UseGuards(AdminAuthGuard)
export class AuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query("page") page = "1", @Query("pageSize") pageSize = "50") {
    const take = Number(pageSize);
    const skip = (Number(page) - 1) * take;
    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.auditLog.count(),
    ]);
    return { ok: true, items, page: Number(page), pageSize: take, total };
  }
}