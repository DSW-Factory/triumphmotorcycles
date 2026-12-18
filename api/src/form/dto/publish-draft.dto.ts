import { Type } from "class-transformer";
import { IsArray, IsOptional, IsString, ValidateNested } from "class-validator";
import { UpdateDraftDto } from "./update-draft.dto";
import { UpsertDraftFieldDto } from "./upsert-draft-field.dto";

export class PublishDraftDto extends UpdateDraftDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpsertDraftFieldDto)
  fields!: UpsertDraftFieldDto[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  deletedFieldIds?: string[];
}