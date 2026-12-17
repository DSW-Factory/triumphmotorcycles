import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { FormAdminController } from "./form-admin.controller";
import { FormService } from "./form.service";

@Module({
  imports: [AuthModule],
  providers: [FormService],
  controllers: [FormAdminController],
  exports: [FormService],
})
export class FormModule {}