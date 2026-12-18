import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

const RECENT_PREVIEW_FIELD_KEYS = ["firstName", "lastName", "email"] as const;

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async metrics() {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const [total, monthCount, latestPublication, statusGroups] = await Promise.all([
      this.prisma.leadSubmission.count(),
      this.prisma.leadSubmission.count({ where: { submittedAt: { gte: monthStart } } }),
      this.prisma.formPublication.findFirst({
        where: { status: "PUBLISHED" },
        orderBy: { version: "desc" },
        select: { id: true, version: true, publishedAt: true, title: true },
      }),
      this.prisma.leadSubmission.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
    ]);

    const statusCounts = { RECEIVED: 0, PROCESSING: 0, CLOSED: 0 };
    for (const row of statusGroups) {
      if (row.status in statusCounts) {
        statusCounts[row.status as keyof typeof statusCounts] = row._count._all;
      }
    }

    return {
      ok: true,
      metrics: {
        totalSubmissions: total,
        monthSubmissions: monthCount,
        publishedForm: latestPublication,
        statusCounts,
      },
    };
  }

  async recentSubmissions(limit = 10) {
    const items = await this.prisma.leadSubmission.findMany({
      orderBy: { submittedAt: "desc" },
      take: limit,
      include: {
        publication: { select: { version: true } },
        answers: {
          where: { fieldKey: { in: [...RECENT_PREVIEW_FIELD_KEYS] } },
          select: { fieldKey: true, value: true },
        },
      },
    });

    return {
      ok: true,
      items: items.map((item) => {
        const map = Object.fromEntries(item.answers.map((a) => [a.fieldKey, a.value]));
        return {
          id: item.id,
          submissionNumber: item.submissionNumber,
          submittedAt: item.submittedAt,
          status: item.status,
          publicationVersion: item.publication.version,
          firstName: map.firstName ?? "",
          lastName: map.lastName ?? "",
          email: map.email ?? "",
        };
      }),
    };
  }
}