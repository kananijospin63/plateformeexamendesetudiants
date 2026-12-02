import { Router } from 'express';
import { prisma, handlePrismaError } from '../prisma.js';
import { serializeProfile, serializeUser } from '../serializers.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const FIELDS = ['nom', 'postNom', 'prenom', 'email', 'universite', 'departement'];

function pickProfile(body = {}) {
  const data = {};
  for (const key of FIELDS) {
    if (body[key] !== undefined) data[key] = String(body[key]).trim();
  }
  return data;
}

/** Un étudiant n'accède qu'à son propre dossier ; l'admin à tous. */
function canAccess(requester, userId) {
  return requester.role === 'admin' || requester.id === userId;
}

/**
 * GET /api/profiles — tous les dossiers (admin).
 * (déclaré avant /:userId pour ne pas être capturé par le paramètre)
 */
router.get('/', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    const profiles = await prisma.profile.findMany();
    const map = Object.fromEntries(profiles.map((p) => [p.userId, serializeProfile(p)]));
    return res.json({ profiles: map });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** GET /api/profiles/:userId */
router.get('/:userId', requireAuth, async (req, res) => {
  try {
    if (!canAccess(req.user, req.params.userId)) {
      return res.status(403).json({ error: 'Accès refusé à ce dossier.' });
    }
    const profile = await prisma.profile.findUnique({ where: { userId: req.params.userId } });
    return res.json({ profile: serializeProfile(profile) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** PUT /api/profiles/:userId — crée ou met à jour le dossier. */
router.put('/:userId', requireAuth, async (req, res) => {
  try {
    if (!canAccess(req.user, req.params.userId)) {
      return res.status(403).json({ error: 'Accès refusé à ce dossier.' });
    }
    const userId = req.params.userId;
    const exists = await prisma.user.findUnique({ where: { id: userId } });
    if (!exists) return res.status(404).json({ error: 'Étudiant introuvable.' });

    const data = pickProfile(req.body);
    const profile = await prisma.profile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
    return res.json({ profile: serializeProfile(profile) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/**
 * DELETE /api/profiles/:userId — vide le dossier pour permettre une nouvelle saisie.
 * La copie, les réponses et la note ne sont pas touchées.
 */
router.delete('/:userId', requireAuth, async (req, res) => {
  try {
    if (!canAccess(req.user, req.params.userId)) {
      return res.status(403).json({ error: 'Accès refusé à ce dossier.' });
    }
    await prisma.profile.deleteMany({ where: { userId: req.params.userId } });
    return res.status(204).end();
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

export default router;

/** Vue admin : liste des comptes (utilisée par le tableau de bord). */
export const usersRouter = Router();

usersRouter.get('/', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    const users = await prisma.user.findMany({ orderBy: { username: 'asc' } });
    return res.json({ users: users.map(serializeUser) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});
