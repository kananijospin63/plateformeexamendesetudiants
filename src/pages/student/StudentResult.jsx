import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle,
  Circle,
  Clock,
  Download,
  FileSpreadsheet,
  Hourglass,
  Loader2,
  Send,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import ResultDetail from '../../components/ResultDetail.jsx';
import ScoreHeadline from '../../components/ScoreHeadline.jsx';
import PracticalPart from '../../components/PracticalPart.jsx';
import { EXAM } from '../../data/questions.js';
import { getAttemptForUser, getCoursework, getExtras } from '../../services/storage.js';
import { getStudentIdentity } from '../../utils/identity.js';
import { formatDate, formatMark } from '../../utils/scoring.js';
import { exportResultsExcel, exportStudentPDF } from '../../utils/exports.js';

/* pdf.js n'est chargé que si l'étudiant ouvre son TP corrigé. */
const PdfAnnotator = lazy(() => import('../../components/PdfAnnotator.jsx'));

function TimelineStep({ done, current, last = false, title, text }) {
  return (
    <li className="flex gap-3">
      <div className="flex flex-col items-center">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
            done
              ? 'bg-green-100 text-green-700'
              : current
                ? 'bg-gold/20 text-primary'
                : 'bg-primary/5 text-primary/25'
          }`}
        >
          {done ? <CheckCircle size={16} /> : current ? <Hourglass size={16} /> : <Circle size={16} />}
        </span>
        {!last && <span className="mt-1 w-px flex-1 bg-primary/10" aria-hidden="true" />}
      </div>
      <div className={last ? '' : 'pb-6'}>
        <p className={`text-sm font-semibold ${done || current ? 'text-primary' : 'text-primary/40'}`}>
          {title}
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-primary/50">{text}</p>
      </div>
    </li>
  );
}

export default function StudentResult() {
  const { user } = useAuth();
  const identity = getStudentIdentity(user.id);
  const attempt = getAttemptForUser(user.id);
  const submitted = attempt && attempt.status === 'submitted' ? attempt : null;
  const published = Boolean(submitted?.published);
  const practical = submitted ? getExtras(submitted.id) : { manualResults: [], screenshots: [] };
  const coursework = getCoursework(user.id);
  const [busy, setBusy] = useState(false);
  const [showTp, setShowTp] = useState(false);

  if (!submitted) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-primary/10 bg-white p-8 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/5 text-primary/40">
          <Clock size={22} />
        </span>
        <h1 className="mt-4 font-heading text-xl font-bold text-primary">Aucun relevé disponible</h1>
        <p className="mt-2 text-sm leading-relaxed text-primary/60">
          Votre copie n’a pas encore été déposée. Le relevé s’affichera après la publication de votre
          note par l’administration.
        </p>
        <Link
          to={attempt ? '/etudiant/examen' : '/etudiant'}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-primary hover:bg-amber-400"
        >
          {attempt ? 'Reprendre l’épreuve' : 'Voir l’épreuve'} <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  /* ——— Copie déposée, note non encore publiée ——— */
  if (!published) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Espace étudiant
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold text-primary sm:text-3xl">
            Ma copie
          </h1>
        </header>

        <section className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm">
          <div className="relative overflow-hidden bg-primary px-6 py-7 text-white">
            <div className="absolute inset-0 bg-grid" aria-hidden="true" />
            <div className="relative flex flex-wrap items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
                <Hourglass size={22} />
              </span>
              <div className="min-w-0">
                <h2 className="font-heading text-lg font-bold">Copie transmise</h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/70">
                  Votre copie a bien été déposée le {formatDate(submitted.submittedAt)}. Votre note
                  et votre relevé seront publiés par l’administrateur ; ils ne sont pas encore
                  disponibles.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <ol>
              <TimelineStep
                done
                title="Copie déposée"
                text={`${formatDate(submitted.submittedAt)} — ${EXAM.questionCount} questions, ${EXAM.durationMinutes} minutes.`}
              />
              <TimelineStep
                current
                title="Vérification et publication"
                text="L’administration contrôle la copie puis publie la note dans votre espace étudiant."
              />
              <TimelineStep
                last
                title="Relevé disponible"
                text="Le relevé détaillé et le corrigé deviennent consultables dès la publication."
              />
            </ol>

            <div className="mt-2 flex flex-wrap gap-3">
              <Link
                to="/etudiant"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                Retour au tableau de bord
              </Link>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 rounded-lg border border-primary/15 px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-slate-50"
              >
                Actualiser
              </button>
            </div>

            <p className="mt-6 border-t border-primary/10 pt-4 text-xs leading-relaxed text-primary/45">
              Une seule tentative est autorisée. Seule l’administration peut réinitialiser l’épreuve
              si vous devez la repasser.
            </p>
          </div>
        </section>
      </div>
    );
  }

  /* ——— Note publiée ——— */

  const downloadPdf = async () => {
    setBusy(true);
    try {
      const extras = getExtras(submitted.id);
      await exportStudentPDF({
        attempt: submitted,
        student: {
          name: identity.displayName,
          username: user.username,
          email: identity.email,
          universite: identity.universite,
          departement: identity.departement,
          profile: identity.profile,
        },
        extras,
        coursework,
      });
    } finally {
      setBusy(false);
    }
  };

  const downloadExcel = async () => {
    setBusy(true);
    try {
      await exportResultsExcel({
        attempts: [submitted],
        students: [{ id: user.id, name: identity.displayName, email: identity.email }],
        courseworkByUser: coursework ? { [user.id]: coursework } : {},
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <ScoreHeadline attempt={submitted} coursework={coursework} />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Espace étudiant
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold text-primary sm:text-3xl">
            Mon relevé de notes
          </h1>
          <p className="mt-2 text-sm text-primary/60">
            {identity.displayName} — {EXAM.title}, {EXAM.questionCount} questions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadPdf}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            <Download size={15} /> Relevé PDF
          </button>
          <button
            type="button"
            onClick={downloadExcel}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg border border-primary/15 bg-white px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <FileSpreadsheet size={15} /> Excel
          </button>
        </div>
      </header>

      <p className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-xs leading-relaxed text-green-800">
        <Send size={15} className="mt-0.5 shrink-0" />
        Relevé publié par l’administration le {formatDate(submitted.publishedAt)}.
      </p>

      {submitted.autoSubmitted && (
        <p className="flex items-start gap-2 rounded-lg border border-gold/40 bg-gold/10 px-4 py-3 text-xs leading-relaxed text-primary/75">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-primary" />
          Le temps imparti étant écoulé, votre copie a été soumise automatiquement. Les questions
          sans réponse ont été comptées comme fausses.
        </p>
      )}

      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-gold">
          I
        </span>
        <div>
          <h2 className="font-heading text-base font-bold text-primary">Partie théorique</h2>
          <p className="text-xs text-primary/45">
            Questionnaire à choix multiple — {EXAM.questionCount} questions, note sur{' '}
            {EXAM.maxScore}.
          </p>
        </div>
      </div>

      <ResultDetail attempt={submitted} />

      <div className="flex items-center gap-3 pt-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-gold">
          II
        </span>
        <div>
          <h2 className="font-heading text-base font-bold text-primary">Partie pratique</h2>
          <p className="text-xs text-primary/45">
            Résultats saisis par l’administration, chaque question avec sa capture d’écran.
          </p>
        </div>
      </div>

      <PracticalPart attemptId={submitted.id} manualResults={practical.manualResults} screenshots={practical.screenshots} />

      <div className="flex items-center gap-3 pt-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-gold">
          III
        </span>
        <div>
          <h2 className="font-heading text-base font-bold text-primary">Travail pratique (TP)</h2>
          <p className="text-xs text-primary/45">
            {coursework
              ? 'Votre TP corrigé et annoté par l’administration.'
              : 'Aucun travail pratique déposé pour votre compte.'}
          </p>
        </div>
      </div>

      {coursework ? (
        <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-primary">{coursework.fileName}</p>
              <p className="mt-1 text-xs text-primary/50">
                Note du TP :{' '}
                <span className="font-bold text-primary">
                  {coursework.score == null ? 'en attente' : `${formatMark(coursework.score)} / 10`}
                </span>
                {coursework.annotations?.length
                  ? ` · ${coursework.annotations.length} annotation(s)`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTp((value) => !value)}
              className="inline-flex items-center gap-2 rounded-lg border border-primary/15 px-4 py-2 text-sm font-semibold text-primary hover:bg-slate-50"
            >
              {showTp ? 'Masquer le TP' : 'Afficher mon TP corrigé'}
            </button>
          </div>

          {showTp && (
            <div className="mt-4">
              <Suspense
                fallback={
                  <p className="flex items-center gap-2 py-6 text-sm text-primary/50">
                    <Loader2 size={16} className="animate-spin" /> Chargement du lecteur PDF…
                  </p>
                }
              >
                <PdfAnnotator userId={user.id} annotations={coursework.annotations} readOnly />
              </Suspense>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
