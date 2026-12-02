import { PrismaClient } from '@prisma/client';

/** Instance unique du client Prisma (évite l'épuisement du pool en dev). */
export const prisma = new PrismaClient();

/** Convertit les erreurs Prisma en codes HTTP parlants. */
export function handlePrismaError(error, reply) {
  if (error.code === 'P2002') {
    return reply.status(409).json({ error: 'Cette valeur existe déjà (contrainte d’unicité).' });
  }
  if (error.code === 'P2025') {
    return reply.status(404).json({ error: 'Ressource introuvable.' });
  }
  // eslint-disable-next-line no-console
  console.error('[api] erreur Prisma:', error);
  return reply.status(500).json({ error: 'Erreur interne du serveur.' });
}
