import { PartialType } from "@nestjs/swagger";
import { IsObject, IsOptional } from "class-validator";
import { FormDraftMetaDto } from "./form-draft-meta.dto";

/** Actualización parcial del borrador (meta y/o multimedia); no modifica campos del formulario. */
export class UpdateDraftDto extends PartialType(FormDraftMetaDto) {
  @IsOptional()
  @IsObject()
  splitVisual?: Record<string, unknown>;
}