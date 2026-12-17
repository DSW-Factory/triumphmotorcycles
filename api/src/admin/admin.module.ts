import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AdminUsersController } from "./users/admin-users.controller";
import { AdminUsersService } from "./users/admin-users.service";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";

@Module({
  imports: [AuthModule],
  providers: [DashboardService, AdminUsersService],
  controllers: [DashboardController, AdminUsersController],
})
export class AdminModule {}