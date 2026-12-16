import { FormFieldType } from "@prisma/client";
import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from "class-validator";

class DraftFieldOptionDto {
  @IsString()
  @MinLength(1)
  label!: string;

  @IsString()
  @MinLength(1)
  value!: string;

  @IsOptional()
  @IsInt()
  position?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class UpsertDraftFieldDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  @MinLength(1)
  key!: string;

  @IsString()
  @MinLength(1)
  label!: string;

  @IsOptional()
  @IsString()
  placeholder?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(FormFieldType)
  type!: FormFieldType;

  @IsBoolean()
  required!: boolean;

  @IsBoolean()
  enabled!: boolean;

  @IsInt()
  position!: number;

  @IsOptional()
  validationConfig?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DraftFieldOptionDto)
  options?: DraftFieldOptionDto[];
}