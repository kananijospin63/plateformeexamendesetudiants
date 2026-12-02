/**
 * Crée (ou met à jour) les comptes de la plateforme.
 * Usage : `npm run seed` — les mots de passe sont hachés avec bcrypt.
 */
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ACCOUNTS = [
  {
    id: 'u-admin',
    username: 'Admin',
    name: 'Administration',
    email: 'admin@prog-algo.edu',
    password: process.env.SEED_ADMIN_PASSWORD || 'admin2026',
    role: 'admin',
  },
  {
    id: 'u-etu-1',
    username: 'Etudiant1',
    name: 'Étudiant 1',
    email: 'etudiant1@prog-algo.edu',
    password: process.env.SEED_STUDENT_PASSWORD || '2620',
    role: 'student',
  },
  {
    id: 'u-etu-2',
    username: 'Etudiant2',
    name: 'Étudiant 2',
    email: 'etudiant2@prog-algo.edu',
    password: process.env.SEED_STUDENT_PASSWORD || '2620',
    role: 'student',
  },
];

async function main() {
  for (const account of ACCOUNTS) {
    const { password, ...rest } = account;
    const hash = await bcrypt.hash(password, 10);
    await prisma.user.upsert({
      where: { id: account.id },
      create: { ...rest, password: hash },
      update: { ...rest, password: hash },
    });
    // eslint-disable-next-line no-console
    console.log(`[seed] ${account.username} (${account.role}) prêt`);
  }
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error('[seed] échec :', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
