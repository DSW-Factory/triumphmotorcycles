import { Controller, Get, Header } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { FormService } from "../form/form.service";

@ApiTags("public")
@Controller("api/public")
export class PublicController {
  constructor(private readonly form: FormService) {}

  @Get("form")
  @Header("Cache-Control", "private, no-cache, no-store, must-revalidate")
  getForm() {
    return this.form.getPublishedForm();
  }
}