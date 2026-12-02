import { Router } from 'express';
import { prisma, handlePrismaError } from '../prisma.js';
import { serializeManualResult, serializeScreenshot } from '../serializers.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

/* Les compléments sont saisis par l'administration : routes réservées à l'admin. */
router.use(requireAuth, requireRole('admin'));

async function ensureAttempt(attemptId) {
  return prisma.attempt.findUnique({ where: { id: attemptId } });
}

/** POST /api/extras/:attemptId/manual — ajoute une question pratique notée. */
router.post('/:attemptId/manual', async (req, res) => {
  try {
    if (!(await ensureAttempt(req.params.attemptId))) {
      return res.status(404).json({ error: 'Copie introuvable.' });
    }
    const label = String(req.body?.label || '').trim();
    const value = String(req.body?.value || '').trim();
    if (!label || !value) {
      return res.status(400).json({ error: 'Renseignez la question et la note obtenue.' });
    }

    const mark = req.body?.mark;
    const hasMark =
      mark && Number.isFinite(Number(mark.value)) && Number.isFinite(Number(mark.max));

    const entry = await prisma.manualResult.create({
      data: {
        id: `mr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        attemptId: req.params.attemptId,
        label,
        value,
        markValue: hasMark ? Number(mark.value) : null,
        markMax: hasMark ? Number(mark.max) : null,
        addedAt: BigInt(Date.now()),
      },
    });
    return res.status(201).json({ manualResult: serializeManualResult(entry) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** DELETE /api/extras/manual/:id */
router.delete('/manual/:id', async (req, res) => {
  try {
    await prisma.manualResult.delete({ where: { id: req.params.id } });
    return res.status(204).end();
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** POST /api/extras/:attemptId/screenshot — ajoute une capture (data URL). */
router.post('/:attemptId/screenshot', async (req, res) => {
  try {
    if (!(await ensureAttempt(req.params.attemptId))) {
      return res.status(404).json({ error: 'Copie introuvable.' });
    }
    const dataUrl = String(req.body?.dataUrl || '');
    if (!dataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Image invalide.' });
    }
    /* Garde-fou : ~2 Mo de base64 par capture. */
    if (dataUrl.length > 2_800_000) {
      return res.status(413).json({ error: 'Capture trop volumineuse (2 Mo maximum).' });
    }

    const entry = await prisma.screenshot.create({
      data: {
        id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        attemptId: req.params.attemptId,
        name: req.body?.name ? String(req.body.name) : null,
        dataUrl,
        width: Number.isFinite(Number(req.body?.width)) ? Number(req.body.width) : null,
        height: Number.isFinite(Number(req.body?.height)) ? Number(req.body.height) : null,
        addedAt: BigInt(Date.now()),
      },
    });
    return res.status(201).json({ screenshot: serializeScreenshot(entry) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** DELETE /api/extras/screenshot/:id */
router.delete('/screenshot/:id', async (req, res) => {
  try {
    await prisma.screenshot.delete({ where: { id: req.params.id } });
    return res.status(204).end();
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

export default router;
