import { FormFieldType, PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DEFAULT_DRAFT_META, buildDefaultFieldSpecs } from "../src/form/form-defaults";
import { DEFAULT_SPLIT_VISUAL } from "../src/form/form-split-visual";

const prisma = new PrismaClient();

type Catalog = {
  models: { id: string; name: string; active: boolean }[];
  dealers: { id: string; name: string; active: boolean }[];
};

function loadCatalog(): Catalog {
  const path = resolve(__dirname, "../../app-web/src/content/catalog.json");
  return JSON.parse(readFileSync(path, "utf8")) as Catalog;
}

async function main() {
  const catalog = loadCatalog();
  const modelOptions = catalog.models.filter((m) => m.active).map((m, i) => ({
    label: m.name,
    value: m.id,
    position: i,
    enabled: true,
  }));
  const dealerOptions = catalog.dealers.filter((d) => d.active).map((d, i) => ({
    label: d.name,
    value: d.id,
    position: i,
    enabled: true,
  }));

  await prisma.formDraft.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...DEFAULT_DRAFT_META, splitVisual: DEFAULT_SPLIT_VISUAL },
    update: { splitVisual: DEFAULT_SPLIT_VISUAL },
  });

  const fields = buildDefaultFieldSpecs({ modelOptions, dealerOptions });

  for (const field of fields) {
    const saved = await prisma.formDraftField.upsert({
      where: { draftId_key: { draftId: "singleton", key: field.key } },
      create: {
        draftId: "singleton",
        key: field.key,
        label: field.label,
        placeholder: field.placeholder ?? null,
        type: field.type,
        required: field.required,
        enabled: true,
        position: field.position,
        validationConfig: field.validationConfig,
      },
      update: {
        label: field.label,
        placeholder: field.placeholder ?? null,
        type: field.type,
        required: field.required,
        position: field.position,
        validationConfig: field.validationConfig,
        enabled: true,
      },
    });

    if (field.options) {
      await prisma.formDraftFieldOption.deleteMany({ where: { fieldId: saved.id } });
      await prisma.formDraftFieldOption.createMany({
        data: field.options.map((opt) => ({ ...opt, fieldId: saved.id })),
      });
    }
  }

  const publishedCount = await prisma.formPublication.count({ where: { status: "PUBLISHED" } });
  if (publishedCount === 0) {
    const draft = await prisma.formDraft.findUnique({
      where: { id: "singleton" },
      include: {
        fields: { where: { enabled: true }, orderBy: { position: "asc" }, include: { options: true } },
      },
    });
    if (draft) {
      const pub = await prisma.formPublication.create({
        data: {
          version: 1,
          title: draft.title,
          description: draft.description,
          submitButtonText: draft.submitButtonText,
          successMessage: draft.successMessage,
          errorMessage: draft.errorMessage,
          consentLabel: draft.consentLabel,
          consentRequired: draft.consentRequired,
          consentHelperText: draft.consentHelperText,
          requiredFieldsHint: draft.requiredFieldsHint,
          splitVisual: draft.splitVisual ?? DEFAULT_SPLIT_VISUAL,
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
      });
      for (const field of draft.fields) {
        const pubField = await prisma.formPublicationField.create({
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
          await prisma.formPublicationFieldOption.createMany({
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
      console.log("Initial form published as version 1.");
    }
  }

  console.log("Form draft seeded.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });