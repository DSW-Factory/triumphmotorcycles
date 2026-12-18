import { IsBoolean, IsOptional, IsString, MinLength } from "class-validator";

/** Metadatos del borrador requeridos al guardar o publicar el formulario completo. */
export class FormDraftMetaDto {
  @IsString()
  @MinLength(1)
  title!: string;

  @IsString()
  @MinLength(1)
  description!: string;

  @IsString()
  @MinLength(1)
  submitButtonText!: string;

  @IsString()
  @MinLength(1)
  successMessage!: string;

  @IsString()
  @MinLength(1)
  errorMessage!: string;

  @IsOptional()
  @IsString()
  consentLabel?: string;

  @IsBoolean()
  consentRequired!: boolean;

  @IsOptional()
  @IsString()
  consentHelperText?: string;

  @IsString()
  @MinLength(1)
  requiredFieldsHint!: string;
}