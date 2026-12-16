import { Module } from "@nestjs/common";
import { FormAdminController } from "./form-admin.controller";
import { FormService } from "./form.service";

@Module({
  providers: [FormService],
  controllers: [FormAdminController],
  exports: [FormService],
})
export class FormModule {}