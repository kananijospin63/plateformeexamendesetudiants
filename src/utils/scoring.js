import { EXAM, PARTS, QUESTIONS } from '../data/questions.js';

export function round2(value) {
  return Math.round(value * 100) / 100;
}

/** Corrige une copie : renvoie le détail par question et par partie. */
export function gradeAnswers(answers = {}) {
  const details = QUESTIONS.map((question) => {
    const given = answers[question.id] ?? null;
    return {
      id: question.id,
      part: question.part,
      text: question.text,
      options: question.options,
      given,
      expected: question.answer,
      answered: Boolean(given),
      isCorrect: given === question.answer,
    };
  });

  const correct = details.filter((item) => item.isCorrect).length;
  const answered = details.filter((item) => item.answered).length;

  const byPart = PARTS.map((part) => {
    const items = details.filter((item) => item.part === part.id);
    const ok = items.filter((item) => item.isCorrect).length;
    return {
      ...part,
      correct: ok,
      answered: items.filter((item) => item.answered).length,
      total: items.length,
      score: round2(ok * EXAM.pointsPerQuestion),
    };
  });

  return {
    correct,
    answered,
    unanswered: QUESTIONS.length - answered,
    score: round2(correct * EXAM.pointsPerQuestion),
    maxScore: EXAM.maxScore,
    details,
    byPart,
  };
}

/* ————— Notes manuelles (partie pratique) ————— */

/**
 * Lit une note saisie à la main : « 1,5 / 2 », « 1.5/2 », « 1,5 » (barre 1)…
 * Renvoie { value, max } ou null si la saisie est inexploitable.
 */
export function parseMark(input) {
  const text = String(input ?? '').trim().replace(/\s+/g, '');
  if (!text) return null;
  const match = text.match(/^(-?\d+(?:[.,]\d+)?)(?:\/(\d+(?:[.,]\d+)?))?$/);
  if (!match) return null;
  const value = Number(match[1].replace(',', '.'));
  const hasBar = match[2] !== undefined;
  /* Sans barème explicite, on suppose « note sur 1 ». Une valeur supérieure à 1
     est acceptée : le barème est alors calé sur la note saisie (« 2 » → 2 / 2). */
  const max = hasBar ? Number(match[2].replace(',', '.')) : Math.max(1, round2(value));
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0 || value < 0 || value > max) {
    return null;
  }
  return { value: round2(value), max: round2(max) };
}

/** Date de la partie pratique : dernière capture ajoutée, sinon dernier ajout manuel. */
export function practicalDate(practical = {}) {
  const manual = practical.manualResults || [];
  const shots = practical.screenshots || [];
  const lastShot = shots.reduce((top, shot) => Math.max(top, shot.addedAt || 0), 0);
  const lastManual = manual.reduce((top, item) => Math.max(top, item.addedAt || 0), 0);
  return new Date(lastShot || lastManual || Date.now());
}

/**
 * Note générale sur 10 : partie théorique (questionnaire) sur 5 + partie pratique
 * (notes manuelles) sur 5. Les notes « Intitulé · valeur » non chiffrées ne comptent pas.
 */
export function gradeOverall({ attempt, practical } = {}) {
  const theoretical = attempt?.status === 'submitted' ? round2(attempt.score) : 0;
  const entries = (practical?.manualResults || []).map((item) => ({
    ...item,
    mark: parseMark(item.value),
  }));
  const scored = entries.filter((item) => item.mark);
  const practicalMax = round2(scored.reduce((sum, item) => sum + item.mark.max, 0));
  const practicalObtained = round2(scored.reduce((sum, item) => sum + item.mark.value, 0));
  const theoreticalMax = EXAM.maxScore;
  const totalMax = round2(theoreticalMax + practicalMax);

  return {
    theoretical,
    theoreticalMax,
    practicalObtained,
    practicalMax,
    scoredCount: scored.length,
    computed: practicalMax > 0,
    grandTotal: round2(theoretical + practicalObtained),
    totalMax,
    scale10: practicalMax > 0 ? round2(((theoretical + practicalObtained) * 10) / totalMax) : null,
  };
}

/** « 7,5 » — une décimale, virgule française. */
export function formatMark(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return Number(Number(value).toFixed(1)).toString().replace('.', ',');
}

/** « 2,4 » — note arrondie au dixième (le barème avance par pas de 0,2). */
export function formatScore(score) {
  return Number(Number(score).toFixed(1)).toString().replace('.', ',');
}

/** « 12 / 25 » */
export function formatCorrect(correct, total = EXAM.questionCount) {
  return `${correct} / ${total}`;
}

/** Secondes → « 12 min 30 s » */
export function formatDuration(seconds) {
  if (seconds == null || Number.isNaN(seconds)) return '—';
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  if (minutes === 0) return `${rest} s`;
  if (rest === 0) return `${minutes} min`;
  return `${minutes} min ${rest} s`;
}

/** Secondes → « 12:30 » (chronomètre) */
export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
