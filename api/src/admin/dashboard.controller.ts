import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AdminAuthGuard } from "../auth/auth.guard";
import { CsrfGuard } from "../auth/csrf.guard";
import { DashboardService } from "./dashboard.service";

@ApiTags("admin-dashboard")
@Controller("api/admin/dashboard")
@UseGuards(AdminAuthGuard, CsrfGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get("metrics")
  metrics() {
    return this.dashboard.metrics();
  }

  @Get("recent-submissions")
  recent(@Query("limit") limit = "10") {
    return this.dashboard.recentSubmissions(Number(limit));
  }
}