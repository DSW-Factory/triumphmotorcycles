import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AdminAuthGuard } from "../auth/auth.guard";
import { CsrfGuard } from "../auth/csrf.guard";
import { LeadsService } from "./leads.service";

@ApiTags("admin-leads")
@Controller("api/admin/leads")
@UseGuards(AdminAuthGuard, CsrfGuard)
export class LeadsAdminController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  list(
    @Query("page") page = "1",
    @Query("pageSize") pageSize = "20",
    @Query("q") q?: string,
    @Query("firstName") firstName?: string,
    @Query("lastName") lastName?: string,
    @Query("email") email?: string,
    @Query("phone") phone?: string,
    @Query("status") status?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.leads.list({
      page: Number(page),
      pageSize: Number(pageSize),
      q,
      firstName,
      lastName,
      email,
      phone,
      status,
      from,
      to,
    });
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.leads.getById(id);
  }
}