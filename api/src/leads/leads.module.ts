import { Module } from "@nestjs/common";
import { FormModule } from "../form/form.module";
import { LeadValidationService } from "./lead-validation.service";
import { LeadsAdminController } from "./leads-admin.controller";
import { LeadsController } from "./leads.controller";
import { LeadsService } from "./leads.service";

@Module({
  imports: [FormModule],
  providers: [LeadsService, LeadValidationService],
  controllers: [LeadsController, LeadsAdminController],
})
export class LeadsModule {}