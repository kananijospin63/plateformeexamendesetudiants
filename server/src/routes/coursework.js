import { Router } from 'express';
import { prisma, handlePrismaError } from '../prisma.js';
import { serializeCoursework } from '../serializers.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

/* Le PDF d'un TP est lisible par l'administration et par l'étudiant concerné ;
   tout le reste (dépôt, annotation, notation) est réservé à l'administration. */
router.use(requireAuth);

/** Colonnes de métadonnées : on ne renvoie jamais `data` (plusieurs Mo). */
const META = {
  id: true,
  userId: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  annotations: true,
  score: true,
  gradedAt: true,
  uploadedAt: true,
  updatedAt: true,
};

const MAX_BYTES = 10 * 1024 * 1024; // 10 Mo
const MAX_ANNOTATIONS = 2_000_000; // ~2 Mo de JSON de traits
const TP_MAX = 10;

function canRead(req, userId) {
  return req.user.role === 'admin' || req.user.id === userId;
}

/** Décode un data URL `application/pdf;base64,…` en Buffer, ou null si invalide. */
function decodePdf(dataUrl) {
  const match = /^data:application\/pdf;base64,([A-Za-z0-9+/=\s]+)$/.exec(String(dataUrl || ''));
  if (!match) return null;
  const buffer = Buffer.from(match[1], 'base64');
  /* Un PDF commence toujours par %PDF- : on refuse un fichier renommé. */
  if (buffer.length < 5 || buffer.subarray(0, 5).toString('latin1') !== '%PDF-') return null;
  return buffer;
}

function parseScore(input) {
  if (input === null || input === '') return { ok: true, value: null };
  const value = Number(input);
  if (!Number.isFinite(value) || value < 0 || value > TP_MAX) return { ok: false };
  return { ok: true, value: Math.round(value * 100) / 100 };
}

/** GET /api/coursework — administration : tous les TP ; étudiant : le sien. */
router.get('/', async (req, res) => {
  try {
    const where = req.user.role === 'admin' ? {} : { userId: req.user.id };
    const rows = await prisma.coursework.findMany({ where, select: META, orderBy: { uploadedAt: 'desc' } });
    return res.json({ courseworks: rows.map(serializeCoursework) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** GET /api/coursework/:userId — métadonnées d'un TP. */
router.get('/:userId', async (req, res) => {
  try {
    if (!canRead(req, req.params.userId)) {
      return res.status(403).json({ error: 'Accès refusé.' });
    }
    const row = await prisma.coursework.findUnique({
      where: { userId: req.params.userId },
      select: META,
    });
    return res.json({ coursework: serializeCoursework(row) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** GET /api/coursework/:userId/file — le PDF lui-même. */
router.get('/:userId/file', async (req, res) => {
  try {
    if (!canRead(req, req.params.userId)) {
      return res.status(403).json({ error: 'Accès refusé.' });
    }
    const row = await prisma.coursework.findUnique({
      where: { userId: req.params.userId },
      select: { data: true, fileName: true, mimeType: true },
    });
    if (!row) return res.status(404).json({ error: 'Aucun travail pratique déposé.' });

    res.setHeader('Content-Type', row.mimeType || 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(row.fileName)}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    return res.send(Buffer.from(row.data));
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** PUT /api/coursework/:userId — dépose ou remplace le PDF (administration). */
router.put('/:userId', requireRole('admin'), async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.userId } });
    if (!user) return res.status(404).json({ error: 'Étudiant introuvable.' });

    const buffer = decodePdf(req.body?.dataUrl);
    if (!buffer) return res.status(400).json({ error: 'Le fichier déposé n’est pas un PDF valide.' });
    if (buffer.length > MAX_BYTES) {
      return res.status(413).json({ error: 'PDF trop volumineux (10 Mo maximum).' });
    }

    const fileName = String(req.body?.fileName || 'tp.pdf').slice(0, 180);
    const now = BigInt(Date.now());
    const row = await prisma.coursework.upsert({
      where: { userId: req.params.userId },
      create: {
        id: `cw-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: req.params.userId,
        fileName,
        mimeType: 'application/pdf',
        sizeBytes: buffer.length,
        data: buffer,
        annotations: [],
        uploadedAt: now,
      },
      /* Remplacer le PDF ne doit pas effacer la note déjà saisie. */
      update: {
        fileName,
        mimeType: 'application/pdf',
        sizeBytes: buffer.length,
        data: buffer,
        annotations: [],
        uploadedAt: now,
      },
      select: META,
    });
    return res.status(201).json({ coursework: serializeCoursework(row) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** PATCH /api/coursework/:userId — annotations et/ou note sur 10 (administration). */
router.patch('/:userId', requireRole('admin'), async (req, res) => {
  try {
    const existing = await prisma.coursework.findUnique({ where: { userId: req.params.userId } });
    if (!existing) return res.status(404).json({ error: 'Aucun travail pratique déposé.' });

    const data = {};

    if (req.body?.annotations !== undefined) {
      const annotations = req.body.annotations;
      if (!Array.isArray(annotations)) {
        return res.status(400).json({ error: 'Annotations invalides.' });
      }
      const serialized = JSON.stringify(annotations);
      if (serialized.length > MAX_ANNOTATIONS) {
        return res.status(413).json({ error: 'Annotations trop volumineuses.' });
      }
      data.annotations = annotations;
    }

    if (req.body?.score !== undefined) {
      const parsed = parseScore(req.body.score);
      if (!parsed.ok) {
        return res.status(400).json({ error: `La note du TP doit être comprise entre 0 et ${TP_MAX}.` });
      }
      data.score = parsed.value;
      data.gradedAt = parsed.value === null ? null : BigInt(Date.now());
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Rien à enregistrer.' });
    }

    const row = await prisma.coursework.update({
      where: { userId: req.params.userId },
      data,
      select: META,
    });
    return res.json({ coursework: serializeCoursework(row) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** DELETE /api/coursework/:userId — retire le TP (administration). */
router.delete('/:userId', requireRole('admin'), async (req, res) => {
  try {
    await prisma.coursework.delete({ where: { userId: req.params.userId } });
    return res.status(204).end();
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

export default router;
