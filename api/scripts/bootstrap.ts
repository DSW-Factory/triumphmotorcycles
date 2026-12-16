import * as argon2 from "argon2";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  const name = process.env.ADMIN_BOOTSTRAP_NAME?.trim() || "Administrador";

  if (!email || !password) {
    console.error("Definí ADMIN_BOOTSTRAP_EMAIL y ADMIN_BOOTSTRAP_PASSWORD para crear el primer admin.");
    process.exit(1);
  }

  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) {
    console.log("Administrador ya existe; bootstrap idempotente sin cambios.");
    return;
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  await prisma.adminUser.create({
    data: { email, passwordHash, name, role: "ADMIN", active: true },
  });
  console.log(`Administrador creado: ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });