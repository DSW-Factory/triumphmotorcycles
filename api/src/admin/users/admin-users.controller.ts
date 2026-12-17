import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AdminRole } from "@prisma/client";
import { AdminRoleGuard } from "../../auth/admin-role.guard";
import { AdminAuthGuard, AuthedRequest } from "../../auth/auth.guard";
import { CsrfGuard } from "../../auth/csrf.guard";
import { AdminUsersService } from "./admin-users.service";
import { CreateAdminUserDto } from "./dto/create-admin-user.dto";
import { UpdateAdminUserDto } from "./dto/update-admin-user.dto";

@ApiTags("admin-users")
@Controller("api/admin/users")
@UseGuards(AdminAuthGuard, AdminRoleGuard, CsrfGuard)
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  list(
    @Query("page") page = "1",
    @Query("pageSize") pageSize = "20",
    @Query("q") q?: string,
    @Query("role") role?: AdminRole,
    @Query("active") active?: string,
  ) {
    const activeFilter =
      active === "true" ? true : active === "false" ? false : undefined;
    return this.users.list({
      page: Number(page),
      pageSize: Number(pageSize),
      q,
      role: role && Object.values(AdminRole).includes(role) ? role : undefined,
      active: activeFilter,
    });
  }

  @Get(":id")
  getOne(@Param("id") id: string) {
    return this.users.getById(id);
  }

  @Post()
  create(@Body() body: CreateAdminUserDto, @Req() req: AuthedRequest) {
    return this.users.create(body, req.adminUser!.id);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() body: UpdateAdminUserDto, @Req() req: AuthedRequest) {
    return this.users.update(id, body, req.adminUser!.id);
  }

  @Delete(":id")
  deactivate(@Param("id") id: string, @Req() req: AuthedRequest) {
    return this.users.deactivate(id, req.adminUser!.id);
  }
}