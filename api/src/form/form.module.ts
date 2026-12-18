import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { FormAdminController } from "./form-admin.controller";
import { FormService } from "./form.service";
import { FormMediaService } from "./form-media.service";

@Module({
  imports: [AuthModule],
  providers: [FormService, FormMediaService],
  controllers: [FormAdminController],
  exports: [FormService, FormMediaService],
})
export class FormModule {}