// Couche de persistance locale (localStorage) — remplace une base de données.
// Toutes les lectures/écritures passent par ce module : il suffira de le remplacer
// par des appels API lorsque le backend sera disponible.
import { EXAM } from '../data/questions.js';
import { findUserByIdentifier } from '../data/users.js';
import { gradeAnswers } from '../utils/scoring.js';

const PREFIX = 'pea.v1.';
const SESSION_KEY = `${PREFIX}session`;
const ATTEMPTS_KEY = `${PREFIX}attempts`;
const PROFILES_KEY = `${PREFIX}profiles`;
const EXTRAS_KEY = `${PREFIX}extras`;

// Plafond de sécurité pour le stockage local (les captures sont des data URLs).
const MAX_EXTRAS_CHARS = 3_600_000;

const EXAM_DURATION_MS = EXAM.durationMinutes * 60 * 1000;

function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota ou stockage désactivé : on ignore */
  }
}

/* ————— Authentification ————— */

export function authenticate(identifier, password) {
  const user = findUserByIdentifier(identifier);
  if (!user || user.password !== password) return null;
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

export function getSessionUser() {
  const user = readJSON(SESSION_KEY, null);
  return user && user.id ? user : null;
}

export function setSession(user) {
  writeJSON(SESSION_KEY, user);
}

export function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/* ————— Dossier étudiant ————— */

export const PROFILE_FIELDS = [
  { key: 'nom', label: 'Nom' },
  { key: 'postNom', label: 'Post-nom' },
  { key: 'prenom', label: 'Prénom' },
  { key: 'email', label: 'Adresse mail' },
  { key: 'universite', label: 'Université ou institut' },
  { key: 'departement', label: 'Département' },
];

export const EMPTY_PROFILE = {
  nom: '',
  postNom: '',
  prenom: '',
  email: '',
  universite: '',
  departement: '',
};

export function listProfiles() {
  const profiles = readJSON(PROFILES_KEY, {});
  return profiles && typeof profiles === 'object' ? profiles : {};
}

export function getProfile(userId) {
  return listProfiles()[userId] ?? null;
}

export function saveProfile(userId, values) {
  const profile = {
    ...EMPTY_PROFILE,
    ...getProfile(userId),
    ...values,
    updatedAt: Date.now(),
  };
  writeJSON(PROFILES_KEY, { ...listProfiles(), [userId]: profile });
  return profile;
}

/** Vide le dossier de l'étudiant pour permettre une nouvelle saisie. */
export function resetProfile(userId) {
  const profiles = listProfiles();
  delete profiles[userId];
  writeJSON(PROFILES_KEY, profiles);
}

export function isProfileComplete(userId) {
  const profile = getProfile(userId);
  if (!profile) return false;
  return PROFILE_FIELDS.every(({ key }) => String(profile[key] || '').trim().length > 0);
}

/* ————— Compléments du relevé (résultats manuels, captures d'écran) ————— */

export const EMPTY_EXTRAS = { manualResults: [], screenshots: [] };

function listExtras() {
  const extras = readJSON(EXTRAS_KEY, {});
  return extras && typeof extras === 'object' ? extras : {};
}

export function getExtras(attemptId) {
  const extras = listExtras()[attemptId];
  return {
    manualResults: Array.isArray(extras?.manualResults) ? extras.manualResults : [],
    screenshots: Array.isArray(extras?.screenshots) ? extras.screenshots : [],
  };
}

function persistExtras(attemptId, extras) {
  if (JSON.stringify(extras).length > MAX_EXTRAS_CHARS) return null;
  writeJSON(EXTRAS_KEY, { ...listExtras(), [attemptId]: extras });
  return extras;
}

/** Renvoie null si le stockage est saturé (résultat non enregistré). */
export function addManualResult(attemptId, { label, value, mark = null }) {
  const extras = getExtras(attemptId);
  const entry = {
    id: `mr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label,
    value,
    mark,
    addedAt: Date.now(),
  };
  return persistExtras(attemptId, {
    ...extras,
    manualResults: [...extras.manualResults, entry],
  });
}

export function removeManualResult(attemptId, resultId) {
  const extras = getExtras(attemptId);
  return persistExtras(attemptId, {
    ...extras,
    manualResults: extras.manualResults.filter((item) => item.id !== resultId),
  });
}

/** Renvoie null si le quota local est atteint (capture non enregistrée). */
export function addScreenshot(attemptId, shot) {
  const extras = getExtras(attemptId);
  const entry = {
    id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    addedAt: Date.now(),
    ...shot,
  };
  return persistExtras(attemptId, {
    ...extras,
    screenshots: [...extras.screenshots, entry],
  });
}

export function removeScreenshot(attemptId, shotId) {
  const extras = getExtras(attemptId);
  return persistExtras(attemptId, {
    ...extras,
    screenshots: extras.screenshots.filter((item) => item.id !== shotId),
  });
}

function deleteExtras(attemptIds) {
  const all = listExtras();
  attemptIds.forEach((attemptId) => delete all[attemptId]);
  writeJSON(EXTRAS_KEY, all);
}

/* ————— Tentatives d'examen ————— */

export function listAttempts() {
  const attempts = readJSON(ATTEMPTS_KEY, []);
  return Array.isArray(attempts) ? attempts : [];
}

function persistAttempts(attempts) {
  writeJSON(ATTEMPTS_KEY, attempts);
}

export function getAttempt(attemptId) {
  return listAttempts().find((attempt) => attempt.id === attemptId) ?? null;
}

/** Dernière tentative de l'étudiant (en cours ou terminée). */
export function getAttemptForUser(userId) {
  return (
    listAttempts()
      .filter((attempt) => attempt.userId === userId)
      .sort((a, b) => b.startedAt - a.startedAt)[0] ?? null
  );
}

export function startAttempt(userId) {
  const existing = getAttemptForUser(userId);
  if (existing && existing.status === 'in_progress') return existing;
  // Une seule tentative par étudiant : l'administration doit réinitialiser la copie.
  if (existing) return existing;

  const attempt = {
    id: `att-${userId}-${Date.now()}`,
    examId: EXAM.id,
    userId,
    status: 'in_progress',
    startedAt: Date.now(),
    submittedAt: null,
    answers: {},
    autoSubmitted: false,
    correct: null,
    score: null,
    timeUsedSec: null,
    published: false,
    publishedAt: null,
  };

  persistAttempts([attempt, ...listAttempts()]);
  return attempt;
}

export function saveAnswer(attemptId, questionId, option) {
  const attempts = listAttempts();
  const index = attempts.findIndex((attempt) => attempt.id === attemptId);
  if (index === -1) return null;

  const attempt = attempts[index];
  if (attempt.status !== 'in_progress') return attempt;

  attempt.answers = { ...attempt.answers, [questionId]: option };
  attempts[index] = attempt;
  persistAttempts(attempts);
  return attempt;
}

export function submitAttempt(attemptId, { autoSubmitted = false } = {}) {
  const attempts = listAttempts();
  const index = attempts.findIndex((attempt) => attempt.id === attemptId);
  if (index === -1) return null;

  const attempt = attempts[index];
  if (attempt.status === 'submitted') return attempt;

  const submittedAt = Date.now();
  const graded = gradeAnswers(attempt.answers);
  const elapsed = Math.round((submittedAt - attempt.startedAt) / 1000);

  const submitted = {
    ...attempt,
    status: 'submitted',
    submittedAt,
    autoSubmitted,
    correct: graded.correct,
    score: graded.score,
    timeUsedSec: Math.min(elapsed, Math.round(EXAM_DURATION_MS / 1000)),
    // La note reste confidentielle jusqu'à la publication par l'administration.
    published: false,
    publishedAt: null,
  };

  attempts[index] = submitted;
  persistAttempts(attempts);
  return submitted;
}

/** L'administration publie la note : l'étudiant peut alors consulter son relevé. */
export function publishAttempt(attemptId) {
  const attempts = listAttempts();
  const index = attempts.findIndex((attempt) => attempt.id === attemptId);
  if (index === -1) return null;

  attempts[index] = { ...attempts[index], published: true, publishedAt: Date.now() };
  persistAttempts(attempts);
  return attempts[index];
}

export function unpublishAttempt(attemptId) {
  const attempts = listAttempts();
  const index = attempts.findIndex((attempt) => attempt.id === attemptId);
  if (index === -1) return null;

  attempts[index] = { ...attempts[index], published: false, publishedAt: null };
  persistAttempts(attempts);
  return attempts[index];
}

/** Millisecondes restantes avant la fin de l'épreuve. */
export function remainingMs(attempt) {
  if (!attempt) return EXAM_DURATION_MS;
  return Math.max(0, attempt.startedAt + EXAM_DURATION_MS - Date.now());
}

export function deleteAttempt(attemptId) {
  persistAttempts(listAttempts().filter((attempt) => attempt.id !== attemptId));
  deleteExtras([attemptId]);
}

/** Autorise un étudiant à repasser l'épreuve (supprime ses tentatives). */
export function resetUserAttempts(userId) {
  const attempts = listAttempts();
  const removed = attempts.filter((attempt) => attempt.userId === userId).map((a) => a.id);
  persistAttempts(attempts.filter((attempt) => attempt.userId !== userId));
  deleteExtras(removed);
}

export function resetAllAttempts() {
  persistAttempts([]);
  writeJSON(EXTRAS_KEY, {});
}

export { EXAM_DURATION_MS };
