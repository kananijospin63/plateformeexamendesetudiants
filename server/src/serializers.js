/**
 * Normalisation des objets Prisma vers le format attendu par le front.
 * BigInt (millisecondes epoch) → Number, et aplatissement des relations.
 */

function ms(value) {
  if (value === null || value === undefined) return null;
  return typeof value === 'bigint' ? Number(value) : value;
}

/** Utilisateur sans le hash du mot de passe. */
export function serializeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email ?? '',
    role: user.role,
  };
}

export function serializeProfile(profile) {
  if (!profile) return null;
  return {
    nom: profile.nom,
    postNom: profile.postNom,
    prenom: profile.prenom,
    email: profile.email,
    universite: profile.universite,
    departement: profile.departement,
    updatedAt: ms(profile.updatedAt),
  };
}

export function serializeManualResult(result) {
  return {
    id: result.id,
    label: result.label,
    value: result.value,
    mark:
      result.markValue === null || result.markMax === null
        ? null
        : { value: result.markValue, max: result.markMax },
    addedAt: ms(result.addedAt),
  };
}

export function serializeScreenshot(shot) {
  return {
    id: shot.id,
    name: shot.name ?? undefined,
    dataUrl: shot.dataUrl,
    width: shot.width ?? undefined,
    height: shot.height ?? undefined,
    addedAt: ms(shot.addedAt),
  };
}

export function serializeAttempt(attempt, { withExtras = false } = {}) {
  if (!attempt) return null;
  const base = {
    id: attempt.id,
    examId: attempt.examId,
    userId: attempt.userId,
    status: attempt.status,
    startedAt: ms(attempt.startedAt),
    submittedAt: ms(attempt.submittedAt),
    answers: attempt.answers ?? {},
    autoSubmitted: Boolean(attempt.autoSubmitted),
    correct: attempt.correct,
    score: attempt.score,
    timeUsedSec: attempt.timeUsedSec,
    published: Boolean(attempt.published),
    publishedAt: ms(attempt.publishedAt),
  };

  if (!withExtras) return base;

  const manualResults = (attempt.manualResults || []).map(serializeManualResult);
  const screenshots = (attempt.screenshots || []).map(serializeScreenshot);
  return { ...base, manualResults, screenshots };
}

/** Travail pratique : métadonnées seules, le PDF n'est jamais sérialisé ici. */
export function serializeCoursework(coursework) {
  if (!coursework) return null;
  return {
    id: coursework.id,
    userId: coursework.userId,
    fileName: coursework.fileName,
    mimeType: coursework.mimeType,
    sizeBytes: coursework.sizeBytes,
    annotations: Array.isArray(coursework.annotations) ? coursework.annotations : [],
    score: coursework.score ?? null,
    gradedAt: ms(coursework.gradedAt),
    uploadedAt: ms(coursework.uploadedAt),
    updatedAt: ms(coursework.updatedAt),
  };
}
