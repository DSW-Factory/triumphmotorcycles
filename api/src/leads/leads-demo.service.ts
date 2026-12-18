import { Injectable } from "@nestjs/common";
import { LeadSubmissionStatus } from "@prisma/client";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ApiError } from "../common/errors";
import { FormService } from "../form/form.service";
import { PrismaService } from "../prisma/prisma.service";

export const DEMO_LEAD_SOURCE = "__demo_seed__";

type Catalog = {
  models: { id: string; name: string; active: boolean }[];
  dealers: { id: string; name: string; active: boolean }[];
};

@Injectable()
export class LeadsDemoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly form: FormService,
  ) {}

  toolsEnabled(): boolean {
    return process.env.ALLOW_DEMO_LEADS === "true" || process.env.NODE_ENV !== "production";
  }

  assertEnabled() {
    if (!this.toolsEnabled()) {
      throw new ApiError(403, "DEMO_LEADS_DISABLED", "Los datos de prueba no están habilitados en este entorno.");
    }
  }

  private loadCatalog(): Catalog {
    const path = resolve(__dirname, "../../../app-web/src/content/catalog.json");
    return JSON.parse(readFileSync(path, "utf8")) as Catalog;
  }

  async seed(count = 18) {
    this.assertEnabled();
    const publication = await this.form.getPublishedPublicationRecord();
    if (!publication) {
      throw new ApiError(503, "FORM_NOT_PUBLISHED", "No hay formulario publicado para asociar datos de prueba.");
    }

    const catalog = this.loadCatalog();
    const models = catalog.models.filter((m) => m.active);
    const dealers = catalog.dealers.filter((d) => d.active);
    const statuses: LeadSubmissionStatus[] = ["RECEIVED", "PROCESSING", "CLOSED"];
    const firstNames = [
      "Martín",
      "Camila",
      "Lucas",
      "Sofía",
      "Diego",
      "Valentina",
      "Juan",
      "Florencia",
      "Agustín",
      "Lucía",
      "Tomás",
      "Micaela",
      "Nicolás",
      "Carolina",
      "Federico",
      "Julieta",
      "Bruno",
      "Mariana",
    ];
    const lastNames = [
      "García",
      "Fernández",
      "López",
      "Martínez",
      "Rodríguez",
      "Pérez",
      "Sánchez",
      "Romero",
      "Torres",
      "Álvarez",
      "Gómez",
      "Díaz",
      "Herrera",
      "Acosta",
      "Ríos",
      "Molina",
      "Castro",
      "Silva",
    ];
    const messages = [
      "Quiero información sobre financiación.",
      "¿Hay unidades disponibles?",
      "Me interesa un test ride.",
      "Consulta por garantía y service.",
      "Quiero cotización con mi moto usada.",
      "¿Cuál es el tiempo de entrega estimado?",
      "Busco información sobre accesorios OEM.",
      "Me gustaría conocer planes para mi empresa.",
    ];

    const now = Date.now();
    const created: string[] = [];

    await this.prisma.$transaction(async (tx) => {
      for (let i = 0; i < count; i += 1) {
        const model = models[i % models.length];
        const dealer = dealers[i % dealers.length];
        const submittedAt = new Date(now - (i + 1) * 36 * 60 * 60 * 1000);
        const submission = await tx.leadSubmission.create({
          data: {
            publicationId: publication.id,
            submittedAt,
            consentAccepted: true,
            consentText: publication.consentLabel,
            source: DEMO_LEAD_SOURCE,
            status: statuses[i % statuses.length],
          },
        });

        const answers = publication.fields.map((field) => {
          let value = "";
          switch (field.key) {
            case "firstName":
              value = firstNames[i % firstNames.length];
              break;
            case "lastName":
              value = lastNames[(i + 2) % lastNames.length];
              break;
            case "email":
              value = `demo${i + 1}@ejemplo.test`;
              break;
            case "phone":
              value = i % 4 === 0 ? "" : `11${String(40000000 + i).slice(0, 8)}`;
              break;
            case "modelId":
              value = model?.id ?? "";
              break;
            case "dealerId":
              value = dealer?.id ?? "";
              break;
            case "message":
              value = messages[i % messages.length];
              break;
            default:
              value = field.required ? "Dato demo" : "";
          }
          return {
            submissionId: submission.id,
            fieldKey: field.key,
            fieldLabelSnapshot: field.label,
            fieldTypeSnapshot: field.type,
            value,
          };
        });

        await tx.leadAnswer.createMany({ data: answers });
        created.push(submission.id);
      }
    });

    return { ok: true, created: created.length, ids: created };
  }

  async clear() {
    this.assertEnabled();
    const deleted = await this.prisma.leadSubmission.deleteMany({
      where: { source: DEMO_LEAD_SOURCE },
    });
    return { ok: true, deleted: deleted.count };
  }
}