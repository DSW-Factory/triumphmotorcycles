import { ArrayNotEmpty, IsArray, IsString } from "class-validator";

export class DiscardMediaDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  paths!: string[];
}