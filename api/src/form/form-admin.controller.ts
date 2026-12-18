import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { ApiTags } from "@nestjs/swagger";
import { AdminAuthGuard, AuthedRequest } from "../auth/auth.guard";
import { CsrfGuard } from "../auth/csrf.guard";
import { FormService } from "./form.service";
import { FormMediaService } from "./form-media.service";
import { PublishDraftDto } from "./dto/publish-draft.dto";
import { UpdateDraftDto } from "./dto/update-draft.dto";
import { UpsertDraftFieldDto } from "./dto/upsert-draft-field.dto";
import { ReorderFieldsDto } from "./dto/reorder-fields.dto";
import { DiscardMediaDto } from "./dto/discard-media.dto";

@ApiTags("admin-form")
@Controller("api/admin/form")
@UseGuards(AdminAuthGuard, CsrfGuard)
export class FormAdminController {
  constructor(
    private readonly form: FormService,
    private readonly media: FormMediaService,
  ) {}

  @Get("draft")
  getDraft() {
    return this.form.getDraft();
  }

  /** Legacy / integración: actualiza solo el borrador; no publica al sitio. */
  @Put("draft")
  updateDraft(@Body() body: UpdateDraftDto, @Req() req: AuthedRequest) {
    return this.form.updateDraft(body, req.adminUser!.id);
  }

  /** Legacy / integración: campos del borrador únicamente; no publica al sitio. */
  @Post("fields")
  upsertField(@Body() body: UpsertDraftFieldDto, @Req() req: AuthedRequest) {
    return this.form.upsertField(body, req.adminUser!.id);
  }

  /** Legacy / integración: elimina del borrador; la publicación activa no cambia hasta publicar. */
  @Delete("fields/:id")
  deleteField(@Param("id") id: string, @Req() req: AuthedRequest) {
    return this.form.deleteField(id, req.adminUser!.id);
  }

  @Put("fields/reorder")
  reorder(@Body() body: ReorderFieldsDto, @Req() req: AuthedRequest) {
    return this.form.reorderFields(body, req.adminUser!.id);
  }

  /** Panel: guarda borrador completo (meta, multimedia y campos) sin publicar al sitio. */
  @Post("draft/save")
  saveDraft(@Body() body: PublishDraftDto, @Req() req: AuthedRequest) {
    return this.form.saveDraftFromDto(body, req.adminUser!.id);
  }

  @Post("publish")
  publish(@Body() body: PublishDraftDto | Record<string, never>, @Req() req: AuthedRequest) {
    const payload = body as PublishDraftDto;
    if (payload && Array.isArray(payload.fields)) {
      return this.form.prepareAndPublish(payload, req.adminUser!.id);
    }
    return this.form.publish(req.adminUser!.id);
  }

  @Post("media")
  @UseInterceptors(
    FileInterceptor("file", {
      storage: memoryStorage(),
      limits: { fileSize: 40 * 1024 * 1024 },
    }),
  )
  uploadMedia(@UploadedFile() file: Express.Multer.File) {
    const uploaded = this.media.assertUpload(file);
    return { ok: true, media: uploaded };
  }

  /** Elimina archivos subidos que no estén referenciados en borrador ni publicaciones. */
  @Post("media/discard")
  discardMedia(@Body() body: DiscardMediaDto) {
    return this.form.discardUnreferencedFormMedia(body.paths);
  }

  @Get("publications")
  publications(@Query("page") page = "1", @Query("pageSize") pageSize = "20") {
    return this.form.listPublications(Number(page), Number(pageSize));
  }
}