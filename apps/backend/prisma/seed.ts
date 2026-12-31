import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { join } from 'node:path';

// Les variables SUPERADMIN_* peuvent venir de apps/backend/.env ; l'environnement reste prioritaire.
try {
  process.loadEnvFile(join(__dirname, '..', '.env'));
} catch {
  // Pas de fichier .env : seules les variables d'environnement comptent.
}

const prisma = new PrismaClient();

const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL ?? 'admin@d-solarandagri.com';
const SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD;
const SUPERADMIN_FIRST_NAME = process.env.SUPERADMIN_FIRST_NAME ?? 'Super';
const SUPERADMIN_LAST_NAME = process.env.SUPERADMIN_LAST_NAME ?? 'Admin';
const SUPERADMIN_PHONE = process.env.SUPERADMIN_PHONE ?? '770000000';

async function main() {
  if (!SUPERADMIN_PASSWORD || SUPERADMIN_PASSWORD.length < 12) {
    throw new Error('Définissez SUPERADMIN_PASSWORD (12 caractères au minimum).');
  }

  console.log('Seeding superadmin account...');

  const passwordHash = await argon2.hash(SUPERADMIN_PASSWORD);

  await prisma.user.upsert({
    where: { email: SUPERADMIN_EMAIL },
    create: {
      firstName: SUPERADMIN_FIRST_NAME,
      lastName: SUPERADMIN_LAST_NAME,
      email: SUPERADMIN_EMAIL,
      passwordHash,
      role: 'admin',
      country: 'Sénégal',
      phone: SUPERADMIN_PHONE,
      isActive: true,
    },
    update: {
      firstName: SUPERADMIN_FIRST_NAME,
      lastName: SUPERADMIN_LAST_NAME,
      passwordHash,
      role: 'admin',
      phone: SUPERADMIN_PHONE,
      isActive: true,
    },
  });

  console.log(`Superadmin ready: ${SUPERADMIN_EMAIL}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
