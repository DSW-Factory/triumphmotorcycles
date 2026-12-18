import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AdminAuthGuard } from "../auth/auth.guard";
import { CsrfGuard } from "../auth/csrf.guard";
import { FormService } from "../form/form.service";
import { LeadsDemoService } from "./leads-demo.service";
import { LeadsService } from "./leads.service";

@ApiTags("admin-leads")
@Controller("api/admin/leads")
@UseGuards(AdminAuthGuard, CsrfGuard)
export class LeadsAdminController {
  constructor(
    private readonly leads: LeadsService,
    private readonly demo: LeadsDemoService,
    private readonly form: FormService,
  ) {}

  @Get()
  list(
    @Query("page") page = "1",
    @Query("pageSize") pageSize = "20",
    @Query("q") q?: string,
    @Query("firstName") firstName?: string,
    @Query("lastName") lastName?: string,
    @Query("email") email?: string,
    @Query("emailFrom") emailFrom?: string,
    @Query("emailTo") emailTo?: string,
    @Query("phone") phone?: string,
    @Query("status") status?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("dealerId") dealerId?: string,
  ) {
    return this.leads.list({
      page: Number(page),
      pageSize: Number(pageSize),
      q,
      firstName,
      lastName,
      email,
      emailFrom,
      emailTo,
      phone,
      status,
      from,
      to,
      dealerId,
    });
  }

  @Get("filter-options/dealers")
  dealerFilterOptions() {
    return this.form.getPublishedDealerFilterOptions();
  }

  @Get("demo/status")
  demoStatus() {
    return this.demo.statusSnapshot();
  }

  @Post("demo/seed")
  seedDemo() {
    return this.demo.seed();
  }

  @Delete("demo")
  clearDemo() {
    return this.demo.clear();
  }

  @Patch(":id/status")
  updateStatus(@Param("id") id: string, @Body() body: { status?: string }) {
    return this.leads.updateStatus(id, body.status ?? "");
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.leads.getById(id);
  }
}