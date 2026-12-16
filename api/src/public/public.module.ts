import { Module } from "@nestjs/common";
import { FormModule } from "../form/form.module";
import { PublicController } from "./public.controller";

@Module({
  imports: [FormModule],
  controllers: [PublicController],
})
export class PublicModule {}