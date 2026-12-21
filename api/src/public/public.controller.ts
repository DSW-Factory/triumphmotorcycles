import { Controller, Get, Header, Param, Req, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { FormService } from "../form/form.service";
import { FormMediaService } from "../form/form-media.service";

@ApiTags("public")
@Controller("api/public")
export class PublicController {
  constructor(
    private readonly form: FormService,
    private readonly media: FormMediaService,
  ) {}

  @Get("form")
  @Header("Cache-Control", "private, no-cache, no-store, must-revalidate")
  getForm() {
    return this.form.getPublishedForm();
  }

  @Get("form-media/:filename")
  formMedia(@Param("filename") filename: string, @Req() req: Request, @Res() res: Response) {
    return this.media.streamFile(filename, res, req);
  }
}