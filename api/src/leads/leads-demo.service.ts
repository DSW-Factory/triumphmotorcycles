import { Injectable } from "@nestjs/common";
import { LeadSubmissionStatus } from "@prisma/client";
import { ApiError } from "../common/errors";
import { FormService } from "../form/form.service";
import { PrismaService } from "../prisma/prisma.service";

export const DEMO_LEAD_SOURCE = "__demo_seed__";

type SeedableOption = { id: string; name: string };

type PublicationWithFields = NonNullable<Awaited<ReturnType<FormService["getPublishedPublicationRecord"]>>>;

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

  /** Para diagnóstico en el panel (no habilita carga en producción). */
  async statusSnapshot() {
    const existingDemoCount = await this.prisma.leadSubmission.count({
      where: { source: DEMO_LEAD_SOURCE },
    });
    const enabled = this.toolsEnabled();
    let blockReason: "production" | null = null;
    if (!enabled && process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_LEADS !== "true") {
      blockReason = "production";
    }
    return { ok: true, enabled, existingDemoCount, blockReason };
  }

  private optionsFromPublication(publication: PublicationWithFields, fieldKey: string): SeedableOption[] {
    const field = publication.fields.find((f) => f.key === fieldKey);
    if (!field?.options?.length) return [];
    return field.options.map((o) => ({ id: o.value, name: o.label }));
  }

  async seed(count = 18) {
    this.assertEnabled();
    const publication = await this.form.getPublishedPublicationRecord();
    if (!publication) {
      throw new ApiError(503, "FORM_NOT_PUBLISHED", "No hay formulario publicado para asociar datos de prueba.");
    }

    const existingDemoCount = await this.prisma.leadSubmission.count({
      where: { source: DEMO_LEAD_SOURCE },
    });
    if (existingDemoCount >= count) {
      return { ok: true, created: 0, existing: existingDemoCount, ids: [] as string[] };
    }

    const toCreate = count - existingDemoCount;
    const models = this.optionsFromPublication(publication, "modelId");
    const dealers = this.optionsFromPublication(publication, "dealerId");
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
      for (let i = 0; i < toCreate; i += 1) {
        const seq = existingDemoCount + i;
        const model = models.length ? models[seq % models.length] : undefined;
        const dealer = dealers.length ? dealers[seq % dealers.length] : undefined;
        const submittedAt = new Date(now - (seq + 1) * 36 * 60 * 60 * 1000);
        const submission = await tx.leadSubmission.create({
          data: {
            publicationId: publication.id,
            submittedAt,
            consentAccepted: true,
            consentText: publication.consentLabel,
            source: DEMO_LEAD_SOURCE,
            status: statuses[seq % statuses.length],
          },
        });

        const answers = publication.fields.map((field) => {
          let value = "";
          switch (field.key) {
            case "firstName":
              value = firstNames[seq % firstNames.length];
              break;
            case "lastName":
              value = lastNames[(seq + 2) % lastNames.length];
              break;
            case "email":
              value = `demo${seq + 1}@ejemplo.test`;
              break;
            case "phone":
              value = seq % 4 === 0 ? "" : `11${String(40000000 + seq).slice(0, 8)}`;
              break;
            case "modelId":
              value = model?.id ?? "";
              break;
            case "dealerId":
              value = dealer?.id ?? "";
              break;
            case "message":
              value = messages[seq % messages.length];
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

    return {
      ok: true,
      created: created.length,
      existing: existingDemoCount + created.length,
      ids: created,
    };
  }

  async clear() {
    this.assertEnabled();
    const deleted = await this.prisma.leadSubmission.deleteMany({
      where: { source: DEMO_LEAD_SOURCE },
    });
    return { ok: true, deleted: deleted.count };
  }
}