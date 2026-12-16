import { Body, Controller, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { SubmitLeadDto } from "./dto/submit-lead.dto";
import { LeadsService } from "./leads.service";

@ApiTags("leads")
@Controller("api/leads")
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Post()
  @Throttle({ leads: { limit: 30, ttl: 60_000 } })
  submit(@Body() body: SubmitLeadDto) {
    return this.leads.submit(body);
  }
}