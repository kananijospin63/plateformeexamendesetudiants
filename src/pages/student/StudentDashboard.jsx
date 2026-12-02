import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle,
  Clock,
  FileText,
  Hourglass,
  IdCard,
  ListChecks,
  PlayCircle,
  Timer,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { BAREME, EXAM, PARTS } from '../../data/questions.js';
import { EXAM_DURATION_MS, getAttemptForUser, submitAttempt } from '../../services/storage.js';
import { getStudentIdentity } from '../../utils/identity.js';
import { formatClock, formatDate, formatDuration, formatScore } from '../../utils/scoring.js';
import Avatar from '../../components/Avatar.jsx';

export default function StudentDashboard() {
  const { user } = useAuth();
  const identity = getStudentIdentity(user.id);
  const [attempt, setAttempt] = useState(() => getAttemptForUser(user.id));
  const [now, setNow] = useState(() => Date.now());

  const inProgress = attempt?.status === 'in_progress';
  const submitted = attempt?.status === 'submitted';
  const published = Boolean(attempt?.published);

  useEffect(() => {
    if (!inProgress) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [inProgress]);

  const remainingSec = attempt
    ? Math.max(0, Math.round((attempt.startedAt + EXAM_DURATION_MS - now) / 1000))
    : 0;

  const finishExpired = async () => {
    const result = await submitAttempt(attempt.id, { autoSubmitted: true });
    setAttempt(result);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Espace étudiant
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold text-primary sm:text-3xl">
            Bonjour, {identity.displayName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-primary/60">
            Une épreuve unique de {EXAM.durationMinutes} minutes. Le chronomètre démarre au premier
            clic et ne peut pas être mis en pause.
          </p>
        </div>
        <Avatar size={52} className="hidden sm:block" />
      </header>

      {!identity.complete && (
        <section className="rounded-xl border border-gold/40 bg-gold/10 p-5">
          <div className="flex items-start gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-primary">
              <IdCard size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-sm font-bold text-primary">
                Dossier d’inscription incomplet
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-primary/70">
                Renseignez votre nom, post-nom, prénom, adresse mail, université et département
                avant de commencer l’épreuve.
              </p>
            </div>
          </div>
          <Link
            to="/etudiant/profil"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 sm:w-auto"
          >
            Compléter mon dossier <ArrowRight size={15} />
          </Link>
        </section>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Carte de l'épreuve */}
        <section className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm">
          <div className="relative overflow-hidden bg-primary px-6 py-6 text-white">
            <div className="absolute inset-0 bg-grid" aria-hidden="true" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-gold">
                Épreuve officielle
              </span>
              <h2 className="mt-3 font-heading text-xl font-bold">{EXAM.title}</h2>
              <p className="mt-1 text-sm text-white/60">{EXAM.subtitle}</p>
              <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
                {[
                  { icon: ListChecks, value: EXAM.questionCount, label: 'questions' },
                  { icon: Timer, value: `${EXAM.durationMinutes} min`, label: 'durée' },
                  { icon: Award, value: `${EXAM.maxScore} pts`, label: 'note max.' },
                ].map(({ icon: Icon, value, label }) => (
                  <div key={label} className="rounded-lg bg-white/5 px-2 py-3">
                    <Icon size={15} className="mx-auto text-gold" />
                    <dd className="mt-1 font-heading text-sm font-bold">{value}</dd>
                    <dt className="text-[10px] uppercase tracking-wide text-white/45">{label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="p-6">
            {!attempt && (
              <>
                <h3 className="font-heading text-base font-bold text-primary">
                  Épreuve non commencée
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-primary/65">
                  Une seule bonne réponse par question. Chaque bonne réponse rapporte{' '}
                  {EXAM.pointsPerQuestion.toString().replace('.', ',')} point, soit une note
                  maximale de {EXAM.maxScore} sur 5. Une seule tentative est autorisée.
                </p>
                {identity.complete ? (
                  <Link
                    to="/etudiant/examen"
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-amber-400"
                  >
                    <PlayCircle size={17} /> Commencer l’épreuve
                  </Link>
                ) : (
                  <Link
                    to="/etudiant/profil"
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-amber-400"
                  >
                    <IdCard size={17} /> Compléter mon dossier
                  </Link>
                )}
              </>
            )}

            {inProgress && (
              <>
                <h3 className="font-heading text-base font-bold text-primary">Épreuve en cours</h3>
                <p className="mt-2 text-sm text-primary/65">
                  Vos réponses sont enregistrées au fil de la saisie. Reprenez là où vous vous êtes
                  arrêté.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <div className="rounded-lg border border-gold/40 bg-gold/10 px-4 py-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-primary/50">
                      Temps restant
                    </p>
                    <p className="font-heading text-xl font-bold tabular-nums text-primary">
                      {formatClock(remainingSec)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-primary/50">
                      Questions répondues
                    </p>
                    <p className="font-heading text-xl font-bold text-primary">
                      {Object.keys(attempt.answers || {}).length} / {EXAM.questionCount}
                    </p>
                  </div>
                </div>
                {remainingSec > 0 ? (
                  <Link
                    to="/etudiant/examen"
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                  >
                    Reprendre l’épreuve <ArrowRight size={16} />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={finishExpired}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                  >
                    Temps écoulé — soumettre ma copie
                  </button>
                )}
              </>
            )}

            {submitted && (
              <>
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      published ? 'bg-green-100 text-green-700' : 'bg-gold/20 text-primary'
                    }`}
                  >
                    {published ? <CheckCircle size={20} /> : <Hourglass size={20} />}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-base font-bold text-primary">
                      {published ? 'Note publiée' : 'Copie transmise à l’administration'}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-primary/65">
                      {published
                        ? `Votre relevé a été publié le ${formatDate(attempt.publishedAt)}.`
                        : `Copie déposée le ${formatDate(attempt.submittedAt)}. Votre note n’est pas encore disponible : elle est publiée par l’administrateur après vérification.`}
                    </p>
                  </div>
                </div>

                {published ? (
                  <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg bg-slate-50 px-4 py-3">
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-primary/45">
                        Note
                      </dt>
                      <dd className="font-heading text-2xl font-bold text-primary">
                        {formatScore(attempt.score)}
                        <span className="text-sm font-medium text-primary/40">
                          {' '}
                          / {EXAM.maxScore}
                        </span>
                      </dd>
                    </div>
                    <div className="rounded-lg bg-slate-50 px-4 py-3">
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-primary/45">
                        Bonnes réponses
                      </dt>
                      <dd className="font-heading text-2xl font-bold text-primary">
                        {attempt.correct}
                        <span className="text-sm font-medium text-primary/40">
                          {' '}
                          / {EXAM.questionCount}
                        </span>
                      </dd>
                    </div>
                    <div className="rounded-lg bg-slate-50 px-4 py-3">
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-primary/45">
                        Temps utilisé
                      </dt>
                      <dd className="font-heading text-2xl font-bold text-primary">
                        {formatDuration(attempt.timeUsedSec)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <div className="mt-5 rounded-lg border border-primary/10 bg-slate-50 p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-primary/45">
                      Temps utilisé
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-primary">
                      {formatDuration(attempt.timeUsedSec)} — copie en attente de publication
                    </p>
                  </div>
                )}

                <Link
                  to="/etudiant/releve"
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <FileText size={16} /> {published ? 'Consulter mon relevé' : 'Suivre ma copie'}
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Colonne latérale */}
        <div className="space-y-6">
          <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
                Mon dossier
              </h2>
              <Link
                to="/etudiant/profil"
                className="text-xs font-semibold text-primary/50 hover:text-gold"
              >
                {attempt ? 'Réinitialiser' : 'Modifier'}
              </Link>
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              {[
                ['Nom complet', identity.displayName],
                ['Adresse mail', identity.email || '—'],
                ['Université', identity.universite || '—'],
                ['Département', identity.departement || '—'],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-wrap items-baseline justify-between gap-2">
                  <dt className="text-primary/45">{label}</dt>
                  <dd className="max-w-[60%] break-words text-right font-medium text-primary">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            {!identity.complete && (
              <p className="mt-4 rounded-lg bg-gold/10 px-3 py-2 text-[11px] leading-relaxed text-primary/70">
                Dossier incomplet : l’épreuve reste verrouillée jusqu’à la saisie des six
                informations.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
              Consignes
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-primary/65">
              {[
                'Une seule bonne réponse par question.',
                'Le chronomètre de 25 minutes démarre au premier clic.',
                'Les réponses sont enregistrées automatiquement.',
                'Une seule tentative : la copie est soumise d’office à la fin du temps.',
              ].map((rule) => (
                <li key={rule} className="flex gap-2.5">
                  <Clock size={15} className="mt-0.5 shrink-0 text-gold" />
                  {rule}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
              Barème
            </h2>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wide text-primary/40">
                  <th className="pb-2 font-semibold">Bonnes réponses</th>
                  <th className="pb-2 text-right font-semibold">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {BAREME.map((row) => (
                  <tr key={row.correct}>
                    <td className="py-1.5 text-primary/70">{row.correct} / 25</td>
                    <td className="py-1.5 text-right font-semibold text-primary">{row.note} / 5</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[11px] leading-relaxed text-primary/45">
              Formule : note = bonnes réponses × {EXAM.pointsPerQuestion.toString().replace('.', ',')}.
            </p>
          </section>

          <section className="rounded-xl border border-gold/30 bg-gold/10 p-6">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold text-primary">
              <CalendarDays size={15} className="text-primary" /> Répartition
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-primary/70">
              {PARTS.map((part) => (
                <li key={part.id} className="flex items-baseline justify-between gap-3">
                  <span>
                    {part.title}
                    <span className="ml-1 text-primary/40">({part.questionCount} q.)</span>
                  </span>
                  <span className="font-semibold text-primary">{part.points} pt</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
