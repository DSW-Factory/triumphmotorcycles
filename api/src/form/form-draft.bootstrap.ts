import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { DEFAULT_DRAFT_META, buildDefaultFieldSpecs } from "./form-defaults";

const DRAFT_ID = "singleton";

const draftInclude = {
  fields: {
    orderBy: { position: "asc" as const },
    include: { options: { orderBy: { position: "asc" as const } } },
  },
};

export type DraftBootstrapSource = "existing" | "from_publication" | "default";

export type DraftBootstrapResult = {
  draft: Prisma.FormDraftGetPayload<{ include: typeof draftInclude }>;
  source: DraftBootstrapSource;
};

export function isPrismaUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function findDraftFull(prisma: PrismaService) {
  return prisma.formDraft.findUnique({
    where: { id: DRAFT_ID },
    include: draftInclude,
  });
}

type PublicationWithFields = Prisma.FormPublicationGetPayload<{
  include: {
    fields: { include: { options: true } };
  };
}>;

async function createDraftFromPublication(
  tx: Prisma.TransactionClient,
  publication: PublicationWithFields,
) {
  await tx.formDraft.create({
    data: {
      id: DRAFT_ID,
      title: publication.title,
      description: publication.description,
      submitButtonText: publication.submitButtonText,
      successMessage: publication.successMessage,
      errorMessage: publication.errorMessage,
      consentLabel: publication.consentLabel,
      consentRequired: publication.consentRequired,
      consentHelperText: publication.consentHelperText,
      requiredFieldsHint: publication.requiredFieldsHint,
    },
  });

  for (const field of publication.fields.sort((a, b) => a.position - b.position)) {
    const draftField = await tx.formDraftField.create({
      data: {
        draftId: DRAFT_ID,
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
      await tx.formDraftFieldOption.createMany({
        data: field.options
          .sort((a, b) => a.position - b.position)
          .map((opt) => ({
            fieldId: draftField.id,
            label: opt.label,
            value: opt.value,
            position: opt.position,
            enabled: opt.enabled,
          })),
      });
    }
  }

  return tx.formDraft.findUniqueOrThrow({ where: { id: DRAFT_ID }, include: draftInclude });
}

async function createDefaultDraft(tx: Prisma.TransactionClient) {
  await tx.formDraft.create({
    data: { id: DRAFT_ID, ...DEFAULT_DRAFT_META },
  });

  for (const field of buildDefaultFieldSpecs()) {
    const saved = await tx.formDraftField.create({
      data: {
        draftId: DRAFT_ID,
        key: field.key,
        label: field.label,
        placeholder: field.placeholder ?? null,
        description: null,
        type: field.type,
        required: field.required,
        enabled: field.enabled ?? true,
        position: field.position,
        validationConfig: (field.validationConfig ?? undefined) as Prisma.InputJsonValue,
      },
    });
    if (field.options && field.options.length > 0) {
      await tx.formDraftFieldOption.createMany({
        data: field.options.map((opt) => ({
          fieldId: saved.id,
          label: opt.label,
          value: opt.value,
          position: opt.position,
          enabled: opt.enabled,
        })),
      });
    }
  }

  return tx.formDraft.findUniqueOrThrow({ where: { id: DRAFT_ID }, include: draftInclude });
}

async function resolvePublicationSource(tx: Prisma.TransactionClient) {
  const published = await tx.formPublication.findFirst({
    where: { status: "PUBLISHED" },
    orderBy: { version: "desc" },
    include: {
      fields: { orderBy: { position: "asc" }, include: { options: { orderBy: { position: "asc" } } } },
    },
  });
  if (published) return published;

  return tx.formPublication.findFirst({
    orderBy: { version: "desc" },
    include: {
      fields: { orderBy: { position: "asc" }, include: { options: { orderBy: { position: "asc" } } } },
    },
  });
}

export async function ensureDraftInitialized(prisma: PrismaService): Promise<DraftBootstrapResult> {
  const existing = await findDraftFull(prisma);
  if (existing) {
    return { draft: existing, source: "existing" };
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const again = await tx.formDraft.findUnique({ where: { id: DRAFT_ID }, include: draftInclude });
      if (again) {
        return { draft: again, source: "existing" as const };
      }

      const publication = await resolvePublicationSource(tx);
      if (publication && publication.fields.length > 0) {
        const draft = await createDraftFromPublication(tx, publication);
        return { draft, source: "from_publication" as const };
      }

      const draft = await createDefaultDraft(tx);
      return { draft, source: "default" as const };
    });
  } catch (error) {
    if (isPrismaUniqueViolation(error)) {
      const raced = await findDraftFull(prisma);
      if (raced) {
        return { draft: raced, source: "existing" };
      }
    }
    throw error;
  }
}