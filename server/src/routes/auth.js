import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma, handlePrismaError } from '../prisma.js';
import { serializeUser } from '../serializers.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

/**
 * POST /api/auth/login
 * Connexion par identifiant **ou** adresse mail (insensible à la casse).
 */
router.post('/login', async (req, res) => {
  try {
    const identifier = String(req.body?.identifier || '').trim();
    const password = String(req.body?.password || '');
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Identifiant et mot de passe requis.' });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: identifier, mode: 'insensitive' } },
          { email: { equals: identifier, mode: 'insensitive' } },
        ],
      },
    });

    // Message volontairement identique dans les deux cas (pas d'énumération de comptes).
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
    }

    return res.json({
      token: signToken(user),
      user: serializeUser(user),
    });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** GET /api/auth/me — revalide le token au chargement de l'application. */
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
