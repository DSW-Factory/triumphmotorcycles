import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { FormModule } from "../form/form.module";
import { LeadValidationService } from "./lead-validation.service";
import { LeadsAdminController } from "./leads-admin.controller";
import { LeadsController } from "./leads.controller";
import { LeadsDemoService } from "./leads-demo.service";
import { LeadsService } from "./leads.service";

@Module({
  imports: [AuthModule, FormModule],
  providers: [LeadsService, LeadValidationService, LeadsDemoService],
  controllers: [LeadsController, LeadsAdminController],
})
export class LeadsModule {}