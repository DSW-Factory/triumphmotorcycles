import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AdminAuthGuard, AuthedRequest } from "../auth/auth.guard";
import { CsrfGuard } from "../auth/csrf.guard";
import { FormService } from "./form.service";
import { UpdateDraftDto } from "./dto/update-draft.dto";
import { UpsertDraftFieldDto } from "./dto/upsert-draft-field.dto";
import { ReorderFieldsDto } from "./dto/reorder-fields.dto";

@ApiTags("admin-form")
@Controller("api/admin/form")
@UseGuards(AdminAuthGuard, CsrfGuard)
export class FormAdminController {
  constructor(private readonly form: FormService) {}

  @Get("draft")
  getDraft() {
    return this.form.getDraft();
  }

  @Put("draft")
  updateDraft(@Body() body: UpdateDraftDto, @Req() req: AuthedRequest) {
    return this.form.updateDraft(body, req.adminUser!.id);
  }

  @Post("fields")
  upsertField(@Body() body: UpsertDraftFieldDto, @Req() req: AuthedRequest) {
    return this.form.upsertField(body, req.adminUser!.id);
  }

  @Delete("fields/:id")
  deleteField(@Param("id") id: string, @Req() req: AuthedRequest) {
    return this.form.deleteField(id, req.adminUser!.id);
  }

  @Put("fields/reorder")
  reorder(@Body() body: ReorderFieldsDto, @Req() req: AuthedRequest) {
    return this.form.reorderFields(body, req.adminUser!.id);
  }

  @Post("publish")
  publish(@Req() req: AuthedRequest) {
    return this.form.publish(req.adminUser!.id);
  }

  @Get("publications")
  publications(@Query("page") page = "1", @Query("pageSize") pageSize = "20") {
    return this.form.listPublications(Number(page), Number(pageSize));
  }
}