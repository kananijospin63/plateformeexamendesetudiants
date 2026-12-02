import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Hourglass,
  IdCard,
  ListChecks,
  Send,
  Timer,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { EXAM, OPTION_KEYS, PARTS, QUESTIONS, QUESTIONS_BY_ID } from '../../data/questions.js';
import {
  EXAM_DURATION_MS,
  getAttemptForUser,
  isProfileComplete,
  saveAnswer,
  startAttempt,
  submitAttempt,
} from '../../services/storage.js';
import { formatClock } from '../../utils/scoring.js';

function partOf(questionId) {
  const question = QUESTIONS_BY_ID[questionId];
  return PARTS.find((part) => part.id === question?.part);
}

export default function Exam() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(() => getAttemptForUser(user.id));
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const inProgress = attempt?.status === 'in_progress';

  const firstUnanswered = useMemo(() => {
    if (!attempt) return 0;
    const index = QUESTIONS.findIndex((question) => !attempt.answers?.[question.id]);
    return index === -1 ? 0 : index;
  }, [attempt?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const [index, setIndex] = useState(firstUnanswered);

  useEffect(() => {
    if (!inProgress) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [inProgress]);

  const remainingMs = attempt
    ? Math.max(0, attempt.startedAt + EXAM_DURATION_MS - now)
    : EXAM_DURATION_MS;
  const remainingSec = Math.round(remainingMs / 1000);

  const answers = attempt?.answers || {};
  const answeredCount = Object.keys(answers).length;

  const submit = useCallback(
    async (autoSubmitted) => {
      if (!attempt) return;
      await submitAttempt(attempt.id, { autoSubmitted });
      navigate('/etudiant/releve', { replace: true, state: { autoSubmitted } });
    },
    [attempt, navigate],
  );

  // Soumission automatique à l'échéance.
  useEffect(() => {
    if (inProgress && remainingMs <= 0) {
      submit(true);
    }
  }, [inProgress, remainingMs, submit]);

  const begin = async () => {
    setBusy(true);
    try {
      const created = await startAttempt();
      setAttempt(created);
      setNow(Date.now());
    } finally {
      setBusy(false);
    }
  };

  const select = async (questionId, option) => {
    /* Optimiste : l'interface réagit immédiatement, le serveur confirme ensuite. */
    const previous = answers[questionId];
    setAttempt((prev) =>
      prev ? { ...prev, answers: { ...prev.answers, [questionId]: option } } : prev,
    );
    const updated = await saveAnswer(attempt.id, questionId, option);
    if (!updated) {
      /* Enregistrement refusé (réseau, copie déjà soumise) : on annule la
         sélection pour ne pas laisser croire que la réponse est conservée. */
      setAttempt((prev) => {
        if (!prev) return prev;
        const next = { ...prev.answers };
        if (previous) next[questionId] = previous;
        else delete next[questionId];
        return { ...prev, answers: next };
      });
      return;
    }
    setAttempt((prev) => ({
      ...prev,
      ...updated,
      /* Les réponses locales sont au moins aussi récentes que la réponse HTTP :
         elles gagnent en cas de conflit. */
      answers: { ...updated.answers, ...prev.answers },
    }));
  };

  /* Une question doit être répondue avant de passer à la suivante (ou de terminer). */
  const [missing, setMissing] = useState(false);

  const goTo = (target) => {
    const safe = Math.max(0, Math.min(QUESTIONS.length - 1, target));
    const current = QUESTIONS[index];
    if (safe > index && !answers[current.id]) {
      setMissing(true);
      return false;
    }
    setMissing(false);
    setIndex(safe);
    return true;
  };

  /* ——— Écrans d'entrée ——— */

  if (!isProfileComplete(user.id)) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-gold/40 bg-white p-8 shadow-sm">
          <span className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
            <IdCard size={13} /> Dossier requis
          </span>
          <h1 className="mt-4 font-heading text-2xl font-bold text-primary">
            Complétez votre dossier avant l’épreuve
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-primary/65">
            L’épreuve reste verrouillée tant que votre dossier d’inscription n’est pas complet :
            nom, post-nom, prénom, adresse mail, université ou institut et département.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/etudiant/profil"
              className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3 text-sm font-semibold text-primary transition-colors hover:bg-amber-400"
            >
              <IdCard size={17} /> Compléter mon dossier <ArrowRight size={16} />
            </Link>
            <Link
              to="/etudiant"
              className="inline-flex items-center gap-2 rounded-lg border border-primary/15 px-6 py-3 text-sm font-semibold text-primary transition-colors hover:bg-slate-50"
            >
              Retour
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-primary/10 bg-white p-8 shadow-sm">
          <span className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
            <Timer size={13} /> Avant de commencer
          </span>
          <h1 className="mt-4 font-heading text-2xl font-bold text-primary">{EXAM.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-primary/65">
            {EXAM.questionCount} questions à choix multiple, {EXAM.durationMinutes} minutes, une
            seule tentative. Le chronomètre démarre dès que vous cliquez sur le bouton ci-dessous et
            ne s’arrête plus, même si vous fermez la page.
          </p>

          <ul className="mt-5 space-y-2.5 text-sm text-primary/70">
            {[
              `Une seule bonne réponse par question (${EXAM.pointsPerQuestion
                .toString()
                .replace('.', ',')} point par bonne réponse).`,
              'Une réponse obligatoire : impossible de passer à la question suivante sans avoir répondu.',
              'Vous pouvez revenir sur une question déjà répondue avant la soumission finale.',
              'Votre copie est transmise à l’administration, qui publie ensuite votre note.',
            ].map((item) => (
              <li key={item} className="flex gap-2.5">
                <Check size={16} className="mt-0.5 shrink-0 text-green-600" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={begin}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3 text-sm font-semibold text-primary transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Timer size={17} /> {busy ? 'Démarrage…' : 'Démarrer l’épreuve'}
            </button>
            <Link
              to="/etudiant"
              className="inline-flex items-center gap-2 rounded-lg border border-primary/15 px-6 py-3 text-sm font-semibold text-primary transition-colors hover:bg-slate-50"
            >
              Retour
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (attempt.status === 'submitted') {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-primary/10 bg-white p-8 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/15 text-primary">
          <Hourglass size={24} />
        </span>
        <h1 className="mt-4 font-heading text-xl font-bold text-primary">
          Copie déjà transmise
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-primary/65">
          Vous avez déjà déposé votre copie et une seule tentative est autorisée. Votre note sera
          publiée par l’administration dans votre espace ; elle n’est pas encore disponible.
        </p>
        <Link
          to="/etudiant/releve"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Suivre ma copie <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  /* ——— Épreuve en cours ——— */

  const question = QUESTIONS[index];
  const part = partOf(question.id);
  const selected = answers[question.id];
  const lowTime = remainingSec <= 300;
  const isLast = index === QUESTIONS.length - 1;

  return (
    <div className="space-y-6">
      {/* Barre d'état */}
      <div className="sticky top-0 z-30 -mx-4 border-b border-primary/10 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              Épreuve en cours
            </p>
            <h1 className="font-heading text-base font-bold text-primary">{EXAM.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-xs text-primary/50 sm:flex">
              <ListChecks size={14} /> {answeredCount} / {EXAM.questionCount} répondues
            </span>
            <span
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 font-heading text-sm font-bold tabular-nums ${
                lowTime ? 'bg-red-50 text-red-600' : 'bg-primary text-white'
              }`}
              role="timer"
              aria-live="off"
            >
              <Clock size={15} /> {formatClock(remainingSec)}
            </span>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-amber-400"
            >
              <Send size={15} /> Terminer
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        {/* Question */}
        <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary/40">
              Question {question.id} sur {EXAM.questionCount}
            </span>
            <span className="rounded-full bg-primary/5 px-2.5 py-1 text-[11px] font-medium text-primary/60">
              {part?.label} — {part?.title}
            </span>
          </div>

          <h2 className="mt-4 font-heading text-lg font-bold leading-snug text-primary">
            {question.text}
          </h2>

          <div className="mt-5 space-y-2.5" role="radiogroup" aria-labelledby="question-label">
            <p id="question-label" className="sr-only">
              {question.text}
            </p>
            {OPTION_KEYS.map((key) => {
              const isSelected = selected === key;
              return (
                <label
                  key={key}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-sm transition-colors ${
                    isSelected
                      ? 'border-gold bg-gold/10 text-primary'
                      : 'border-primary/10 text-primary/75 hover:border-primary/25 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={key}
                    checked={isSelected}
                    onChange={() => {
                      setMissing(false);
                      select(question.id, key);
                    }}
                    className="sr-only"
                  />
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                      isSelected ? 'bg-gold text-primary' : 'bg-primary/5 text-primary/50'
                    }`}
                  >
                    {key}
                  </span>
                  <span className="leading-relaxed">{question.options[key]}</span>
                </label>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-primary/10 pt-4">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-primary/15 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft size={15} /> Précédent
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                Terminer l’épreuve <Send size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                Suivant <ArrowRight size={15} />
              </button>
            )}
          </div>

          {missing && (
            <p
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-700"
            >
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              Répondez à la question {question.id} avant de passer à la suivante. Choisissez une
              seule réponse parmi les propositions ci-dessus.
            </p>
          )}
        </section>

        {/* Navigateur de questions */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-primary/10 bg-white p-4 shadow-sm">
            <h2 className="font-heading text-xs font-bold uppercase tracking-wide text-primary">
              Navigation
            </h2>
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {QUESTIONS.map((item, itemIndex) => {
                const isAnswered = Boolean(answers[item.id]);
                const isCurrent = itemIndex === index;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(itemIndex)}
                    aria-current={isCurrent ? 'true' : undefined}
                    aria-label={`Question ${item.id}${isAnswered ? ' (répondue)' : ''}`}
                    className={`flex h-9 items-center justify-center rounded-md text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'bg-primary text-white'
                        : isAnswered
                          ? 'bg-gold/20 text-primary'
                          : 'bg-primary/5 text-primary/40 hover:bg-primary/10'
                    }`}
                  >
                    {item.id}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 space-y-1.5 text-[11px] text-primary/50">
              <p className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Question en cours
              </p>
              <p className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-gold/40" /> Répondue
              </p>
              <p className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary/10" /> Sans réponse
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-primary/10 bg-slate-50 p-4 text-xs leading-relaxed text-primary/55">
            Vos réponses sont enregistrées automatiquement. Vous pouvez fermer la page et reprendre
            tant que le temps n’est pas écoulé.
          </div>
        </aside>
      </div>

      {/* Confirmation */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Fermer"
            onClick={() => setConfirmOpen(false)}
            className="absolute inset-0 bg-primary/60 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              aria-label="Fermer"
              className="absolute right-3 top-3 rounded-md p-1.5 text-primary/40 hover:bg-primary/5"
            >
              <X size={16} />
            </button>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/15 text-primary">
              <AlertTriangle size={20} />
            </span>
            <h2 id="confirm-title" className="mt-4 font-heading text-lg font-bold text-primary">
              Soumettre définitivement ?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-primary/65">
              Vous avez répondu à <strong className="text-primary">{answeredCount}</strong> question
              {answeredCount > 1 ? 's' : ''} sur {EXAM.questionCount}
              {answeredCount < EXAM.questionCount && (
                <>
                  {' '}
                  — les {EXAM.questionCount - answeredCount} autres seront comptées comme fausses.
                </>
              )}
            </p>
            <p className="mt-2 text-xs text-primary/45">
              Temps restant : {formatClock(remainingSec)}. La tentative est unique : la copie ne
              pourra plus être modifiée et la note sera publiée par l’administration.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => submit(false)}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Send size={15} /> Soumettre ma copie
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-primary/15 px-5 py-2.5 text-sm font-semibold text-primary hover:bg-slate-50"
              >
                Continuer l’épreuve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
