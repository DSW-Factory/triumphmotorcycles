import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AdminAuthGuard } from "../auth/auth.guard";
import { LeadsService } from "./leads.service";

@ApiTags("admin-leads")
@Controller("api/admin/leads")
@UseGuards(AdminAuthGuard)
export class LeadsAdminController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  list(
    @Query("page") page = "1",
    @Query("pageSize") pageSize = "20",
    @Query("q") q?: string,
    @Query("status") status?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.leads.list({
      page: Number(page),
      pageSize: Number(pageSize),
      q,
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