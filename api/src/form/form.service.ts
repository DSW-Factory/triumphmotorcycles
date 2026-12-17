import { Injectable } from "@nestjs/common";
import { FormFieldType, Prisma } from "@prisma/client";
import { ApiError } from "../common/errors";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateDraftDto } from "./dto/update-draft.dto";
import { UpsertDraftFieldDto } from "./dto/upsert-draft-field.dto";
import { ReorderFieldsDto } from "./dto/reorder-fields.dto";
import { ensureDraftInitialized } from "./form-draft.bootstrap";

@Injectable()
export class FormService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getDraft() {
    const { draft, source } = await ensureDraftInitialized(this.prisma);
    return {
      ok: true,
      draft,
      ...(source !== "existing" ? { bootstrap: { source } } : {}),
    };
  }

  async updateDraft(dto: UpdateDraftDto, userId: string) {
    await ensureDraftInitialized(this.prisma);
    const draft = await this.prisma.formDraft.update({
      where: { id: "singleton" },
      data: {
        title: dto.title,
        description: dto.description,
        submitButtonText: dto.submitButtonText,
        successMessage: dto.successMessage,
        errorMessage: dto.errorMessage,
        consentLabel: dto.consentLabel,
        consentRequired: dto.consentRequired,
        consentHelperText: dto.consentHelperText,
        requiredFieldsHint: dto.requiredFieldsHint,
      },
    });
    await this.audit.log({
      userId,
      action: "form.draft.save",
      entityType: "FormDraft",
      entityId: draft.id,
    });
    return { ok: true, draft };
  }

  async upsertField(dto: UpsertDraftFieldDto, userId: string) {
    await ensureDraftInitialized(this.prisma);
    const draftId = "singleton";
    const field = await this.prisma.$transaction(async (tx) => {
      const baseData = {
        label: dto.label,
        placeholder: dto.placeholder ?? null,
        description: dto.description ?? null,
        type: dto.type,
        required: dto.required,
        enabled: dto.enabled,
        position: dto.position,
        validationConfig: (dto.validationConfig ?? undefined) as Prisma.InputJsonValue,
      };

      let saved: { id: string };

      if (dto.id) {
        const existing = await tx.formDraftField.findFirst({
          where: { id: dto.id, draftId },
        });
        if (!existing) {
          throw new ApiError(404, "FIELD_NOT_FOUND", "Campo no encontrado.");
        }
        if (dto.key !== existing.key) {
          const conflict = await tx.formDraftField.findFirst({
            where: { draftId, key: dto.key, NOT: { id: dto.id } },
          });
          if (conflict) {
            throw new ApiError(409, "FIELD_KEY_CONFLICT", "Ya existe otro campo con esta clave.");
          }
        }
        saved = await tx.formDraftField.update({
          where: { id: dto.id },
          data: { ...baseData, key: dto.key },
        });
      } else {
        saved = await tx.formDraftField.upsert({
          where: { draftId_key: { draftId, key: dto.key } },
          create: { draftId, key: dto.key, ...baseData },
          update: baseData,
        });
      }

      if (dto.options) {
        await tx.formDraftFieldOption.deleteMany({ where: { fieldId: saved.id } });
        if (dto.options.length > 0) {
          await tx.formDraftFieldOption.createMany({
            data: dto.options.map((opt, index) => ({
              fieldId: saved.id,
              label: opt.label,
              value: opt.value,
              position: opt.position ?? index,
              enabled: opt.enabled ?? true,
            })),
          });
        }
      }

      return tx.formDraftField.findUnique({
        where: { id: saved.id },
        include: { options: { orderBy: { position: "asc" } } },
      });
    });

    await this.audit.log({
      userId,
      action: dto.id ? "form.field.update" : "form.field.create",
      entityType: "FormDraftField",
      entityId: field?.id,
      metadata: { key: dto.key },
    });
    return { ok: true, field };
  }

  async deleteField(fieldId: string, userId: string) {
    const field = await this.prisma.formDraftField.findFirst({
      where: { id: fieldId, draftId: "singleton" },
    });
    if (!field) {
      throw new ApiError(404, "FIELD_NOT_FOUND", "Campo no encontrado.");
    }
    await this.prisma.formDraftField.delete({ where: { id: fieldId } });
    await this.audit.log({
      userId,
      action: "form.field.delete",
      entityType: "FormDraftField",
      entityId: fieldId,
      metadata: { key: field.key },
    });
    return { ok: true };
  }

  async reorderFields(dto: ReorderFieldsDto, userId: string) {
    await ensureDraftInitialized(this.prisma);
    await this.prisma.$transaction(
      dto.orderedFieldIds.map((id, index) =>
        this.prisma.formDraftField.update({
          where: { id },
          data: { position: index },
        }),
      ),
    );
    await this.audit.log({
      userId,
      action: "form.fields.reorder",
      entityType: "FormDraft",
      entityId: "singleton",
      metadata: { count: dto.orderedFieldIds.length },
    });
    return { ok: true };
  }

  async publish(userId: string) {
    const { draft: ensured } = await ensureDraftInitialized(this.prisma);
    const draft = await this.prisma.formDraft.findUnique({
      where: { id: ensured.id },
      include: {
        fields: {
          where: { enabled: true },
          orderBy: { position: "asc" },
          include: { options: { where: { enabled: true }, orderBy: { position: "asc" } } },
        },
      },
    });
    if (!draft || draft.fields.length === 0) {
      throw new ApiError(400, "DRAFT_INVALID", "El borrador no tiene campos habilitados para publicar.");
    }

    const maxVersion = await this.prisma.formPublication.aggregate({ _max: { version: true } });
    const nextVersion = (maxVersion._max.version ?? 0) + 1;

    const publication = await this.prisma.$transaction(async (tx) => {
      await tx.formPublication.updateMany({
        where: { status: "PUBLISHED" },
        data: { status: "ARCHIVED" },
      });

      const pub = await tx.formPublication.create({
        data: {
          version: nextVersion,
          title: draft.title,
          description: draft.description,
          submitButtonText: draft.submitButtonText,
          successMessage: draft.successMessage,
          errorMessage: draft.errorMessage,
          consentLabel: draft.consentLabel,
          consentRequired: draft.consentRequired,
          consentHelperText: draft.consentHelperText,
          requiredFieldsHint: draft.requiredFieldsHint,
          status: "PUBLISHED",
          publishedAt: new Date(),
          createdById: userId,
        },
      });

      for (const field of draft.fields) {
        const pubField = await tx.formPublicationField.create({
          data: {
            publicationId: pub.id,
            key: field.key,
            label: field.label,
            placeholder: field.placeholder,
            description: field.description,
            type: field.type,
            required: field.required,
            enabled: field.enabled,
            position: field.position,
            validationConfig: field.validationConfig ?? undefined,
          },
        });
        if (field.options.length > 0) {
          await tx.formPublicationFieldOption.createMany({
            data: field.options.map((opt) => ({
              fieldId: pubField.id,
              label: opt.label,
              value: opt.value,
              position: opt.position,
              enabled: opt.enabled,
            })),
          });
        }
      }

      return pub;
    });

    await this.audit.log({
      userId,
      action: "form.publish",
      entityType: "FormPublication",
      entityId: publication.id,
      metadata: { version: publication.version },
    });

    void this.requestFrontendFormRevalidation();

    return { ok: true, publication };
  }

  private async requestFrontendFormRevalidation(): Promise<void> {
    const url = process.env.FRONTEND_REVALIDATE_URL;
    const secret = process.env.REVALIDATE_FORM_SECRET;
    if (!url || !secret) {
      return;
    }
    try {
      await fetch(url, {
        method: "POST",
        headers: { "x-revalidate-secret": secret },
      });
    } catch {
      /* optional hook; admin UI also revalidates via server action */
    }
  }

  async listPublications(page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.formPublication.findMany({
        orderBy: { version: "desc" },
        skip,
        take: pageSize,
        select: {
          id: true,
          version: true,
          status: true,
          title: true,
          publishedAt: true,
          createdAt: true,
        },
      }),
      this.prisma.formPublication.count(),
    ]);
    return { ok: true, items, page, pageSize, total };
  }

  async getPublishedForm() {
    const publication = await this.prisma.formPublication.findFirst({
      where: { status: "PUBLISHED" },
      orderBy: { version: "desc" },
      include: {
        fields: {
          where: { enabled: true },
          orderBy: { position: "asc" },
          include: { options: { where: { enabled: true }, orderBy: { position: "asc" } } },
        },
      },
    });
    if (!publication) {
      throw new ApiError(503, "FORM_NOT_PUBLISHED", "No hay formulario publicado.");
    }
    return {
      ok: true,
      publication: {
        id: publication.id,
        version: publication.version,
        title: publication.title,
        description: publication.description,
        submitButtonText: publication.submitButtonText,
        successMessage: publication.successMessage,
        errorMessage: publication.errorMessage,
        consentLabel: publication.consentLabel,
        consentRequired: publication.consentRequired,
        consentHelperText: publication.consentHelperText,
        requiredFieldsHint: publication.requiredFieldsHint,
        fields: publication.fields.map((f) => ({
          key: f.key,
          label: f.label,
          placeholder: f.placeholder,
          description: f.description,
          type: f.type,
          required: f.required,
          position: f.position,
          validationConfig: f.validationConfig,
          options: f.options.map((o) => ({ label: o.label, value: o.value })),
        })),
      },
    };
  }

  async getPublishedPublicationRecord() {
    return this.prisma.formPublication.findFirst({
      where: { status: "PUBLISHED" },
      orderBy: { version: "desc" },
      include: {
        fields: {
          where: { enabled: true },
          orderBy: { position: "asc" },
          include: { options: { where: { enabled: true }, orderBy: { position: "asc" } } },
        },
      },
    });
  }
}