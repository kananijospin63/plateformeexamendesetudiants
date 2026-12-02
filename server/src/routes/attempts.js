import { Router } from 'express';
import { prisma, handlePrismaError } from '../prisma.js';
import { serializeAttempt } from '../serializers.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const EXAM_DURATION_MS = 25 * 60 * 1000;
const POINTS_PER_QUESTION = 0.2;
const QUESTION_COUNT = 25;
const QUESTION_IDS = Array.from({ length: QUESTION_COUNT }, (_, index) => index + 1);

/* Les bonnes réponses vivent côté serveur : le front ne peut pas les connaître. */
const ANSWER_KEY = {
  1: 'B', 2: 'C', 3: 'C', 4: 'C', 5: 'B', 6: 'C', 7: 'C', 8: 'B', 9: 'B', 10: 'A',
  11: 'B', 12: 'C', 13: 'B', 14: 'A', 15: 'B', 16: 'C', 17: 'B', 18: 'B', 19: 'C',
  20: 'D', 21: 'B', 22: 'C', 23: 'B', 24: 'C', 25: 'D',
};

function round2(value) {
  return Math.round(value * 100) / 100;
}

/** Correction serveur : seules les réponses valides sont conservées. */
function gradeAnswers(answers = {}) {
  let correct = 0;
  let answered = 0;
  for (const id of QUESTION_IDS) {
    const given = answers[id];
    if (!given) continue;
    answered += 1;
    if (given === ANSWER_KEY[id]) correct += 1;
  }
  return { correct, answered, score: round2(correct * POINTS_PER_QUESTION) };
}

const WITH_EXTRAS = { manualResults: true, screenshots: true };

function canAccess(requester, attempt) {
  return requester.role === 'admin' || attempt.userId === requester.id;
}

/** GET /api/attempts — toutes les copies (admin). */
router.get('/', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    const attempts = await prisma.attempt.findMany({ orderBy: { startedAt: 'desc' } });
    return res.json({ attempts: attempts.map((a) => serializeAttempt(a)) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** GET /api/attempts/mine — dernière copie de l'étudiant connecté. */
router.get('/mine', requireAuth, async (req, res) => {
  try {
    const attempt = await prisma.attempt.findFirst({
      where: { userId: req.user.id },
      orderBy: { startedAt: 'desc' },
      include: WITH_EXTRAS,
    });
    return res.json({ attempt: serializeAttempt(attempt, { withExtras: true }) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** GET /api/attempts/:id */
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const attempt = await prisma.attempt.findUnique({
      where: { id: req.params.id },
      include: WITH_EXTRAS,
    });
    if (!attempt) return res.status(404).json({ error: 'Copie introuvable.' });
    if (!canAccess(req.user, attempt)) return res.status(403).json({ error: 'Accès refusé.' });
    return res.json({ attempt: serializeAttempt(attempt, { withExtras: true }) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/**
 * POST /api/attempts/start — démarre l'épreuve (une seule copie par étudiant).
 * Si une copie existe déjà, elle est renvoyée telle quelle.
 */
router.post('/start', requireAuth, requireRole('student'), async (req, res) => {
  try {
    const existing = await prisma.attempt.findFirst({
      where: { userId: req.user.id },
      orderBy: { startedAt: 'desc' },
      include: WITH_EXTRAS,
    });
    if (existing) return res.json({ attempt: serializeAttempt(existing, { withExtras: true }) });

    const attempt = await prisma.attempt.create({
      data: {
        id: `att-${req.user.id}-${Date.now()}`,
        examId: 'exam-prog-algo-2026',
        userId: req.user.id,
        status: 'in_progress',
        startedAt: BigInt(Date.now()),
      },
      include: WITH_EXTRAS,
    });
    return res.status(201).json({ attempt: serializeAttempt(attempt, { withExtras: true }) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** PATCH /api/attempts/:id/answer — enregistre une réponse (une par question). */
router.patch('/:id/answer', requireAuth, requireRole('student'), async (req, res) => {
  try {
    const attempt = await prisma.attempt.findUnique({ where: { id: req.params.id } });
    if (!attempt) return res.status(404).json({ error: 'Copie introuvable.' });
    if (attempt.userId !== req.user.id) return res.status(403).json({ error: 'Accès refusé.' });
    if (attempt.status !== 'in_progress') {
      return res.status(409).json({ error: 'Cette copie est déjà soumise.' });
    }

    const questionId = Number(req.body?.questionId);
    const option = String(req.body?.option || '').trim().toUpperCase();
    if (!QUESTION_IDS.includes(questionId)) {
      return res.status(400).json({ error: 'Question inconnue.' });
    }
    if (!['A', 'B', 'C', 'D'].includes(option)) {
      return res.status(400).json({ error: 'Réponse invalide.' });
    }

    const answers = { ...(attempt.answers || {}), [questionId]: option };
    /* Écriture atomique : le front envoie les réponses sans attendre la
       précédente. Un « lire → modifier → écrire » en JavaScript perdait une
       clé dès que deux requêtes se chevauchaient (25 réponses simultanées
       n'en conservaient que 24). jsonb_set met à jour la seule clé visée. */
    const touched = await prisma.$executeRaw`
      UPDATE "Attempt"
      SET answers = jsonb_set(
        CASE WHEN jsonb_typeof(answers) = 'object' THEN answers ELSE '{}'::jsonb END,
        ARRAY[${String(questionId)}::text],
        to_jsonb(${option}::text),
        true
      )
      WHERE id = ${attempt.id} AND status = 'in_progress'
    `;
    if (touched === 0) {
      return res.status(409).json({ error: 'Cette copie est déjà soumise.' });
    }

    const updated = await prisma.attempt.findUnique({ where: { id: attempt.id } });
    if (!updated) return res.status(404).json({ error: 'Copie introuvable.' });
    return res.json({
      attempt: serializeAttempt({ ...updated, answers: { ...answers, ...updated.answers } }),
    });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/**
 * POST /api/attempts/:id/submit — soumet et corrige **côté serveur**.
 * La note reste confidentielle (published = false) jusqu'à publication.
 */
router.post('/:id/submit', requireAuth, requireRole('student'), async (req, res) => {
  try {
    const attempt = await prisma.attempt.findUnique({ where: { id: req.params.id } });
    if (!attempt) return res.status(404).json({ error: 'Copie introuvable.' });
    if (attempt.userId !== req.user.id) return res.status(403).json({ error: 'Accès refusé.' });
    if (attempt.status === 'submitted') {
      return res.json({ attempt: serializeAttempt(attempt) });
    }

    const submittedAt = Date.now();
    const graded = gradeAnswers(attempt.answers || {});
    const elapsed = Math.round((submittedAt - Number(attempt.startedAt)) / 1000);

    const updated = await prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        status: 'submitted',
        submittedAt: BigInt(submittedAt),
        autoSubmitted: Boolean(req.body?.autoSubmitted),
        correct: graded.correct,
        score: graded.score,
        timeUsedSec: Math.min(Math.max(0, elapsed), Math.round(EXAM_DURATION_MS / 1000)),
        published: false,
        publishedAt: null,
      },
    });
    return res.json({ attempt: serializeAttempt(updated) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** PATCH /api/attempts/:id/publish — publie / retire la note (admin). */
router.patch('/:id/publish', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const published = Boolean(req.body?.published);
    const updated = await prisma.attempt.update({
      where: { id: req.params.id },
      data: {
        published,
        publishedAt: published ? BigInt(Date.now()) : null,
      },
    });
    return res.json({ attempt: serializeAttempt(updated) });
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** DELETE /api/attempts/:id — supprime une copie et ses compléments (admin). */
/** DELETE /api/attempts/all — remise a zero generale (admin). */
router.delete('/all', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    await prisma.attempt.deleteMany({});
    return res.status(204).end();
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** DELETE /api/attempts/user/:userId - autorise un etudiant a repasser (admin). */
router.delete('/user/:userId', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    await prisma.attempt.deleteMany({ where: { userId: req.params.userId } });
    return res.status(204).end();
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

/** DELETE /api/attempts/:id - supprime une copie et ses complements (admin). */
router.delete('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    await prisma.attempt.delete({ where: { id: req.params.id } });
    return res.status(204).end();
  } catch (error) {
    return handlePrismaError(error, res);
  }
});

export default router;
