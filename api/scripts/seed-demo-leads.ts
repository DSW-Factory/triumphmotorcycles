/**
 * Alternativa CLI a POST /api/admin/leads/demo/seed (misma marca source=__demo_seed__).
 * Requiere formulario publicado y NODE_ENV distinto de production (o ALLOW_DEMO_LEADS=true).
 */
import { PrismaClient } from "@prisma/client";

const DEMO_LEAD_SOURCE = "__demo_seed__";

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_LEADS !== "true") {
    console.error("seed:demo-leads bloqueado en producción. Definí ALLOW_DEMO_LEADS=true si es intencional.");
    process.exit(1);
  }

  console.log(
    "Usá el panel /admin/leads (Cargar ejemplos) o POST /api/admin/leads/demo/seed con sesión admin.",
  );

  const prisma = new PrismaClient();
  const existing = await prisma.leadSubmission.count({ where: { source: DEMO_LEAD_SOURCE } });
  console.log(`Solicitudes demo actuales: ${existing}`);
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});