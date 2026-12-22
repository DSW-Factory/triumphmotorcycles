import { Injectable } from "@nestjs/common";
import { Workbook } from "exceljs";
import type { Response } from "express";
import { ApiError } from "../common/errors";
import { PrismaService } from "../prisma/prisma.service";
import {
  buildLeadPreviewFromAnswers,
  formatLeadExportContact,
} from "./leads-export-format";
import { buildLeadSubmissionListWhere, type LeadListFilterParams } from "./leads-list-where";

const LEAD_LIST_PREVIEW_FIELD_KEYS = ["firstName", "lastName", "email", "phone"] as const;
const EXPORT_BATCH_SIZE = 500;

@Injectable()
export class LeadsExportService {
  constructor(private readonly prisma: PrismaService) {}

  async streamXlsx(filters: LeadListFilterParams, res: Response) {
    const where = buildLeadSubmissionListWhere(filters);
    const total = await this.prisma.leadSubmission.count({ where });
    if (total === 0) {
      throw new ApiError(
        404,
        "LEADS_EXPORT_EMPTY",
        "No hay solicitudes para exportar con los filtros actuales.",
      );
    }

    const filename = `solicitudes-triumph-${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const workbook = new Workbook();
    const sheet = workbook.addWorksheet("Solicitudes");
    sheet.addRow(["Contacto", "Email", "Teléfono"]);
    sheet.getRow(1).font = { bold: true };

    let skip = 0;
    while (skip < total) {
      const batch = await this.prisma.leadSubmission.findMany({
        where,
        orderBy: { submittedAt: "desc" },
        skip,
        take: EXPORT_BATCH_SIZE,
        select: {
          answers: {
            where: { fieldKey: { in: [...LEAD_LIST_PREVIEW_FIELD_KEYS] } },
            select: { fieldKey: true, value: true },
          },
        },
      });
      for (const row of batch) {
        const preview = buildLeadPreviewFromAnswers(row.answers);
        sheet.addRow([
          formatLeadExportContact(preview),
          preview.email,
          preview.phone,
        ]);
      }
      skip += batch.length;
      if (batch.length === 0) break;
    }

    await workbook.xlsx.write(res);
    res.end();
  }
}