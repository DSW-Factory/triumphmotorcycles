import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../prisma/prisma.service";

@ApiTags("health")
@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("health")
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    const commit =
      process.env.GIT_COMMIT?.trim() ||
      process.env.SOURCE_COMMIT?.trim() ||
      process.env.COMMIT_SHA?.trim() ||
      null;
    return {
      ok: true,
      status: "up",
      build: {
        commit,
        /** Presente en builds con ensureDraftInitialized (PR #39+). */
        formDraftBootstrap: true,
      },
    };
  }
}