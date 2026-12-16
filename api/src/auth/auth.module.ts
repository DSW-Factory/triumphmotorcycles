import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AdminAuthGuard } from "./auth.guard";
import { CsrfGuard } from "./csrf.guard";

@Module({
  controllers: [AuthController],
  providers: [AuthService, AdminAuthGuard, CsrfGuard],
  exports: [AuthService, AdminAuthGuard, CsrfGuard],
})
export class AuthModule {}