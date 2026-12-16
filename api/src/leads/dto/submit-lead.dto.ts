import { IsBoolean, IsObject, IsOptional, IsString } from "class-validator";

export class SubmitLeadDto {
  @IsObject()
  values!: Record<string, unknown>;

  @IsBoolean()
  consentAccepted!: boolean;

  @IsOptional()
  @IsString()
  source?: string;
}