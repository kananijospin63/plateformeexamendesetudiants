/**
 * Couche de données de l'application — adossée à l'API REST (Render + Neon).
 *
 * Les pages consomment ces fonctions de façon synchrone (listAttempts(), getProfile()…).
 * On conserve donc un cache mémoire, synchronisé avec le serveur :
 *   - `hydrate()` charge une fois les données nécessaires au rôle connecté ;
 *   - chaque écriture met à jour le cache immédiatement après la réponse serveur.
 *
 * Le cache ne contient jamais de secret : le token JWT vit dans api.js.
 */
import { EXAM } from '../data/questions.js';
import { api, fetchBinary, getToken, setToken } from './api.js';

const EXAM_DURATION_MS = EXAM.durationMinutes * 60 * 1000;

/* ————————————————————————— Cache mémoire ————————————————————————— */

const cache = {
  user: null,
  profiles: {}, // userId -> profil
  attempts: [], // toutes les copies visibles pour l'utilisateur
  extras: {}, // attemptId -> { manualResults, screenshots }
  users: [], // liste des comptes (admin)
  coursework: {}, // userId -> TP (métadonnées, annotations, note)
};

export function resetCache() {
  cache.user = null;
  cache.profiles = {};
  cache.attempts = [];
  cache.extras = {};
  cache.users = [];
  cache.coursework = {};
}

/** Charge les données du rôle connecté. À appeler après login et au démarrage. */
export async function hydrate(user) {
  resetCache();
  cache.user = user;
  if (!user) return;

  if (user.role === 'admin') {
    const [attemptsRes, profilesRes, usersRes, courseworkRes] = await Promise.all([
      api.get('/api/attempts'),
      api.get('/api/profiles'),
      api.get('/api/users'),
      api.get('/api/coursework'),
    ]);
    cache.attempts = attemptsRes.attempts || [];
    cache.profiles = profilesRes.profiles || {};
    cache.users = usersRes.users || [];
    (courseworkRes.courseworks || []).forEach((item) => {
      cache.coursework[item.userId] = item;
    });
    return;
  }

  const [mine, profile, courseworkRes] = await Promise.all([
    api.get('/api/attempts/mine'),
    api.get(`/api/profiles/${user.id}`),
    api.get('/api/coursework'),
  ]);
  (courseworkRes.courseworks || []).forEach((item) => {
    cache.coursework[item.userId] = item;
  });
  cache.attempts = mine.attempt ? [mine.attempt] : [];
  if (mine.attempt) {
    cache.extras[mine.attempt.id] = {
      manualResults: mine.attempt.manualResults || [],
      screenshots: mine.attempt.screenshots || [],
    };
  }
  if (profile.profile) cache.profiles[user.id] = profile.profile;
}

/** Charge les compléments d'une copie (admin : à la demande). */
export async function loadExtras(attemptId) {
  if (cache.extras[attemptId]) return cache.extras[attemptId];
  const { attempt } = await api.get(`/api/attempts/${attemptId}`);
  const extras = {
    manualResults: attempt?.manualResults || [],
    screenshots: attempt?.screenshots || [],
  };
  cache.extras[attemptId] = extras;
  return extras;
}

/* ———————————————————————— Authentification ———————————————————————— */

/** Connexion : renvoie l'utilisateur, ou null si les identifiants sont faux. */
export async function authenticate(identifier, password) {
  try {
    const { token, user } = await api.post(
      '/api/auth/login',
      { identifier, password },
      { auth: false },
    );
    setToken(token);
    await hydrate(user);
    return user;
  } catch (error) {
    /* 401 = identifiants refusés. Toute autre panne (réseau, domaine absent du
       CORS, 5xx) doit remonter : l'afficher comme « mot de passe incorrect »
       envoyait l'utilisateur chercher une erreur qui n'existe pas. */
    if (error?.status === 401) return null;
    throw error;
  }
}

export function getSessionUser() {
  return cache.user;
}

/** Rétablit la session depuis le token au démarrage. Renvoie l'utilisateur ou null. */
export async function restoreSession() {
  /* Visiteur non connecté : inutile d'appeler l'API, cela produisait un 401
     dans la console à chaque ouverture de la page publique. */
  if (!getToken()) {
    resetCache();
    return null;
  }
  try {
    const { user } = await api.get('/api/auth/me');
    await hydrate(user);
    return user;
  } catch {
    setToken(null);
    resetCache();
    return null;
  }
}

export function clearSession() {
  setToken(null);
  resetCache();
}

/* ————————————————————————— Dossier étudiant ————————————————————————— */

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
  return cache.profiles;
}

export function getProfile(userId) {
  return cache.profiles[userId] ?? null;
}

export async function saveProfile(userId, values) {
  const { profile } = await api.put(`/api/profiles/${userId}`, values);
  cache.profiles[userId] = profile;
  return profile;
}

/** Vide le dossier pour permettre une nouvelle saisie (la copie reste intacte). */
export async function resetProfile(userId) {
  await api.del(`/api/profiles/${userId}`);
  delete cache.profiles[userId];
}

export function isProfileComplete(userId) {
  const profile = getProfile(userId);
  if (!profile) return false;
  return PROFILE_FIELDS.every(({ key }) => String(profile[key] || '').trim().length > 0);
}

/* ————————————— Compléments du relevé (notes manuelles, captures) ————————————— */

export const EMPTY_EXTRAS = { manualResults: [], screenshots: [] };

export function getExtras(attemptId) {
  const extras = cache.extras[attemptId];
  return {
    manualResults: Array.isArray(extras?.manualResults) ? extras.manualResults : [],
    screenshots: Array.isArray(extras?.screenshots) ? extras.screenshots : [],
  };
}

function ensureExtras(attemptId) {
  if (!cache.extras[attemptId]) {
    cache.extras[attemptId] = { manualResults: [], screenshots: [] };
  }
  return cache.extras[attemptId];
}

/** Renvoie les compléments, ou null en cas d'échec (stockage refusé). */
export async function addManualResult(attemptId, { label, value, mark = null }) {
  try {
    const { manualResult } = await api.post(`/api/extras/${attemptId}/manual`, {
      label,
      value,
      mark,
    });
    const extras = ensureExtras(attemptId);
    extras.manualResults = [...extras.manualResults, manualResult];
    return extras;
  } catch {
    return null;
  }
}

/** Renvoie les compléments, ou null en cas d'échec réseau. */
export async function removeManualResult(attemptId, resultId) {
  try {
    await api.del(`/api/extras/manual/${resultId}`);
  } catch {
    return null;
  }
  const extras = ensureExtras(attemptId);
  extras.manualResults = extras.manualResults.filter((item) => item.id !== resultId);
  return extras;
}

/** Renvoie les compléments, ou null si la capture a été refusée (taille). */
export async function addScreenshot(attemptId, shot) {
  try {
    const { screenshot } = await api.post(`/api/extras/${attemptId}/screenshot`, {
      dataUrl: shot.dataUrl,
      name: shot.name,
      width: shot.width,
      height: shot.height,
    });
    const extras = ensureExtras(attemptId);
    extras.screenshots = [...extras.screenshots, screenshot];
    return extras;
  } catch {
    return null;
  }
}

/** Renvoie les compléments, ou null en cas d'échec réseau. */
export async function removeScreenshot(attemptId, shotId) {
  try {
    await api.del(`/api/extras/screenshot/${shotId}`);
  } catch {
    return null;
  }
  const extras = ensureExtras(attemptId);
  extras.screenshots = extras.screenshots.filter((item) => item.id !== shotId);
  return extras;
}

/* ————————————————————————— Tentatives d'examen ————————————————————————— */

export function listAttempts() {
  return cache.attempts;
}

export function getAttempt(attemptId) {
  return cache.attempts.find((attempt) => attempt.id === attemptId) ?? null;
}

/** Dernière copie de l'étudiant (en cours ou terminée). */
export function getAttemptForUser(userId) {
  return (
    cache.attempts
      .filter((attempt) => attempt.userId === userId)
      .sort((a, b) => b.startedAt - a.startedAt)[0] ?? null
  );
}

export async function startAttempt() {
  const { attempt } = await api.post('/api/attempts/start');
  const index = cache.attempts.findIndex((item) => item.id === attempt.id);
  if (index === -1) cache.attempts = [attempt, ...cache.attempts];
  else cache.attempts[index] = attempt;
  return attempt;
}

export async function saveAnswer(attemptId, questionId, option) {
  try {
    const { attempt } = await api.patch(`/api/attempts/${attemptId}/answer`, {
      questionId,
      option,
    });
    const index = cache.attempts.findIndex((item) => item.id === attemptId);
    if (index === -1) return attempt;
    /* Le serveur renvoie l'état de la copie au moment de *sa* requête : des
       réponses envoyées en parallèle peuvent manquer dans cet instantané.
       On fusionne clé par clé pour ne jamais faire reculer le compteur. */
    const merged = {
      ...cache.attempts[index],
      ...attempt,
      answers: {
        ...attempt.answers,
        ...cache.attempts[index].answers,
        [questionId]: attempt.answers?.[questionId] ?? option,
      },
    };
    cache.attempts[index] = merged;
    return merged;
  } catch {
    return null;
  }
}

export async function submitAttempt(attemptId, { autoSubmitted = false } = {}) {
  const { attempt } = await api.post(`/api/attempts/${attemptId}/submit`, { autoSubmitted });
  const index = cache.attempts.findIndex((item) => item.id === attemptId);
  if (index !== -1) cache.attempts[index] = { ...cache.attempts[index], ...attempt };
  else cache.attempts = [attempt, ...cache.attempts];
  return attempt;
}

export async function publishAttempt(attemptId) {
  const { attempt } = await api.patch(`/api/attempts/${attemptId}/publish`, { published: true });
  const index = cache.attempts.findIndex((item) => item.id === attemptId);
  if (index !== -1) cache.attempts[index] = { ...cache.attempts[index], ...attempt };
  return attempt;
}

export async function unpublishAttempt(attemptId) {
  const { attempt } = await api.patch(`/api/attempts/${attemptId}/publish`, { published: false });
  const index = cache.attempts.findIndex((item) => item.id === attemptId);
  if (index !== -1) cache.attempts[index] = { ...cache.attempts[index], ...attempt };
  return attempt;
}

/** Millisecondes restantes avant la fin de l'épreuve. */
export function remainingMs(attempt) {
  if (!attempt) return EXAM_DURATION_MS;
  return Math.max(0, attempt.startedAt + EXAM_DURATION_MS - Date.now());
}

export async function deleteAttempt(attemptId) {
  await api.del(`/api/attempts/${attemptId}`);
  cache.attempts = cache.attempts.filter((attempt) => attempt.id !== attemptId);
  delete cache.extras[attemptId];
}

/** Autorise un étudiant à repasser l'épreuve (supprime ses copies). */
export async function resetUserAttempts(userId) {
  await api.del(`/api/attempts/user/${userId}`);
  const removed = cache.attempts.filter((attempt) => attempt.userId === userId);
  removed.forEach((attempt) => delete cache.extras[attempt.id]);
  cache.attempts = cache.attempts.filter((attempt) => attempt.userId !== userId);
}

export async function resetAllAttempts() {
  await api.del('/api/attempts/all');
  cache.attempts = [];
  cache.extras = {};
}

export { EXAM_DURATION_MS };

/* ——————————————————— Liste des comptes (admin) ——————————————————— */

export function listUsers() {
  return cache.users;
}

export function findUserById(id) {
  return cache.users.find((user) => user.id === id) ?? null;
}

export function listStudents() {
  return cache.users.filter((user) => user.role === 'student');
}

/* ————————————————— Travaux pratiques (TP) ————————————————— */

export function listCoursework() {
  return Object.values(cache.coursework);
}

export function getCoursework(userId) {
  return cache.coursework[userId] ?? null;
}

function storeCoursework(coursework) {
  if (!coursework) return null;
  cache.coursework[coursework.userId] = coursework;
  return coursework;
}

/** Relit la liste des TP (après un dépôt fait dans un autre onglet, par exemple). */
export async function reloadCoursework() {
  const { courseworks } = await api.get('/api/coursework');
  (courseworks || []).forEach((item) => {
    cache.coursework[item.userId] = item;
  });
  return listCoursework();
}

/** Lit un fichier local en data URL (base64) pour l'envoyer à l'API. */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.readAsDataURL(file);
  });
}

/** Dépose (ou remplace) le PDF du TP d'un étudiant. */
export async function uploadCoursework(userId, file) {
  const dataUrl = await readFileAsDataUrl(file);
  const { coursework } = await api.put(`/api/coursework/${userId}`, {
    fileName: file.name,
    dataUrl,
  });
  return storeCoursework(coursework);
}

/** Enregistre les traits du crayon (et les gommages). */
export async function saveCourseworkAnnotations(userId, annotations) {
  const { coursework } = await api.patch(`/api/coursework/${userId}`, { annotations });
  return storeCoursework(coursework);
}

/** Note du TP sur 10 ; `null` efface la note. */
export async function setCourseworkScore(userId, score) {
  const { coursework } = await api.patch(`/api/coursework/${userId}`, { score });
  return storeCoursework(coursework);
}

export async function removeCoursework(userId) {
  await api.del(`/api/coursework/${userId}`);
  delete cache.coursework[userId];
}

/** Le PDF lui-même, en ArrayBuffer (pour le rendu pdf.js). */
export function fetchCourseworkPdf(userId) {
  return fetchBinary(`/api/coursework/${userId}/file`);
}
