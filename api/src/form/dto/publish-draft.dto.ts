import { Type } from "class-transformer";
import { IsArray, IsObject, IsOptional, IsString, ValidateNested } from "class-validator";
import { FormDraftMetaDto } from "./form-draft-meta.dto";
import { UpsertDraftFieldDto } from "./upsert-draft-field.dto";

export class PublishDraftDto extends FormDraftMetaDto {
  @IsOptional()
  @IsObject()
  splitVisual?: Record<string, unknown>;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpsertDraftFieldDto)
  fields!: UpsertDraftFieldDto[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  deletedFieldIds?: string[];
}