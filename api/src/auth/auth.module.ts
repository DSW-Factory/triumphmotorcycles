import { Module } from "@nestjs/common";
import { AdminRoleGuard } from "./admin-role.guard";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AdminAuthGuard } from "./auth.guard";
import { CsrfGuard } from "./csrf.guard";

@Module({
  controllers: [AuthController],
  providers: [AuthService, AdminAuthGuard, CsrfGuard, AdminRoleGuard],
  exports: [AuthService, AdminAuthGuard, CsrfGuard, AdminRoleGuard],
})
export class AuthModule {}