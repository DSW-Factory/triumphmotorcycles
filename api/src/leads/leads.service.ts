import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { LeadSubmissionStatus, Prisma } from "@prisma/client";
import { ApiError } from "../common/errors";
import { FormService } from "../form/form.service";
import { PrismaService } from "../prisma/prisma.service";
import { buildLeadPreviewFromAnswers } from "./leads-export-format";
import { buildLeadSubmissionListWhere } from "./leads-list-where";
import { DEMO_LEAD_SOURCE } from "./leads-demo.service";
import { LeadValidationService } from "./lead-validation.service";

const LEAD_LIST_PREVIEW_FIELD_KEYS = ["firstName", "lastName", "email", "phone"] as const;

class HttpValidationError extends HttpException {
  constructor(errors: Record<string, string>) {
    super(
      { ok: false, code: "VALIDATION_ERROR", message: "Revisá los campos del formulario.", errors },
      HttpStatus.BAD_REQUEST,
    );
  }
}

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly form: FormService,
    private readonly validator: LeadValidationService,
  ) {}

  async submit(input: { values: Record<string, unknown>; consentAccepted: boolean; source?: string }) {
    const publication = await this.form.getPublishedPublicationRecord();
    if (!publication) {
      throw new ApiError(503, "FORM_NOT_PUBLISHED", "No hay formulario publicado.");
    }

    const validation = this.validator.validateSubmission(
      publication.fields,
      input.values,
      input.consentAccepted,
      publication.consentRequired,
    );
    if (!validation.ok) {
      throw new HttpValidationError(validation.errors);
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const submission = await tx.leadSubmission.create({
        data: {
          publicationId: publication.id,
          consentAccepted: input.consentAccepted,
          consentText: publication.consentLabel,
          source: input.source ?? null,
          status: "RECEIVED",
        },
      });

      const answers = publication.fields.map((field) => ({
        submissionId: submission.id,
        fieldKey: field.key,
        fieldLabelSnapshot: field.label,
        fieldTypeSnapshot: field.type,
        value: validation.normalized[field.key] ?? "",
      }));

      await tx.leadAnswer.createMany({ data: answers });

      return submission;
    });

    return {
      ok: true,
      submissionNumber: result.submissionNumber,
      submissionId: result.id,
      message: publication.successMessage,
    };
  }

  async list(params: {
    page: number;
    pageSize: number;
    q?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    status?: string;
    from?: string;
    to?: string;
    dealerId?: string;
  }) {
    const where = buildLeadSubmissionListWhere(params);

    const skip = (params.page - 1) * params.pageSize;
    const [items, total] = await Promise.all([
      this.prisma.leadSubmission.findMany({
        where,
        orderBy: { submittedAt: "desc" },
        skip,
        take: params.pageSize,
        include: {
          publication: { select: { version: true } },
          answers: {
            where: { fieldKey: { in: [...LEAD_LIST_PREVIEW_FIELD_KEYS] } },
            select: { fieldKey: true, value: true },
          },
        },
      }),
      this.prisma.leadSubmission.count({ where }),
    ]);

    return {
      ok: true,
      items: items.map((item) => ({
        id: item.id,
        submissionNumber: item.submissionNumber,
        submittedAt: item.submittedAt,
        status: item.status,
        publicationVersion: item.publication.version,
        isDemo: item.source === DEMO_LEAD_SOURCE,
        preview: this.buildPreview(item.answers),
      })),
      page: params.page,
      pageSize: params.pageSize,
      total,
    };
  }

  async updateStatus(id: string, status: string) {
    const allowed = new Set(["RECEIVED", "PROCESSING", "CLOSED"]);
    const next = status.toUpperCase();
    if (!allowed.has(next)) {
      throw new ApiError(400, "INVALID_STATUS", "Estado inválido.");
    }
    try {
      const updated = await this.prisma.leadSubmission.update({
        where: { id },
        data: { status: next as LeadSubmissionStatus },
        select: { id: true, status: true },
      });
      return { ok: true, submission: updated };
    } catch {
      throw new ApiError(404, "LEAD_NOT_FOUND", "Solicitud no encontrada.");
    }
  }

  async getById(id: string) {
    const item = await this.prisma.leadSubmission.findUnique({
      where: { id },
      include: {
        publication: { select: { id: true, version: true, title: true } },
        answers: { orderBy: { fieldKey: "asc" } },
      },
    });
    if (!item) {
      throw new ApiError(404, "LEAD_NOT_FOUND", "Solicitud no encontrada.");
    }
    return { ok: true, submission: item };
  }

  private buildPreview(answers: { fieldKey: string; value: string }[]) {
    return buildLeadPreviewFromAnswers(answers);
  }
}