import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  Download,
  FileSpreadsheet,
  FileUp,
  Hourglass,
  Pencil,
  RotateCcw,
  Send,
  Undo2,
} from 'lucide-react';
import ResultDetail from '../../components/ResultDetail.jsx';
import AdminExtras from '../../components/AdminExtras.jsx';
import Avatar from '../../components/Avatar.jsx';
import ScoreHeadline from '../../components/ScoreHeadline.jsx';
import PracticalPart from '../../components/PracticalPart.jsx';
import {
  PROFILE_FIELDS,
  getAttempt,
  getCoursework,
  getExtras,
  loadExtras,
  publishAttempt,
  resetProfile,
  unpublishAttempt,
} from '../../services/storage.js';
import { getStudentIdentity } from '../../utils/identity.js';
import { EXAM } from '../../data/questions.js';
import { formatDate, formatMark } from '../../utils/scoring.js';
import { exportResultsExcel, exportStudentPDF } from '../../utils/exports.js';

export default function AdminCopyDetail() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState(() => getAttempt(attemptId));
  const [extras, setExtras] = useState(() => getExtras(attemptId));
  const [busy, setBusy] = useState(false);

  /* Les compléments (captures incluses) sont chargés à la demande :
     ouvrir directement l'URL d'une copie ne doit pas afficher une partie pratique vide. */
  useEffect(() => {
    let alive = true;
    loadExtras(attemptId)
      .then((loaded) => {
        if (alive) setExtras(loaded);
      })
      .catch(() => {
        /* copie introuvable : l'écran ci-dessous s'en charge */
      });
    return () => {
      alive = false;
    };
  }, [attemptId]);

  if (!attempt || attempt.status !== 'submitted') {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-primary/10 bg-white p-8 text-center shadow-sm">
        <h1 className="font-heading text-lg font-bold text-primary">Copie introuvable</h1>
        <p className="mt-2 text-sm text-primary/60">
          Cette copie n’existe pas ou n’a pas encore été soumise.
        </p>
        <Link
          to="/admin"
          className="mt-5 inline-flex rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Retour au tableau de bord
        </Link>
      </div>
    );
  }

  const identity = getStudentIdentity(attempt.userId);
  const coursework = getCoursework(attempt.userId);
  const published = Boolean(attempt.published);
  const student = {
    name: identity.displayName,
    username: identity.user?.username,
    email: identity.email,
    universite: identity.universite,
    departement: identity.departement,
    profile: identity.profile,
  };

  const togglePublication = async () => {
    const message = published
      ? `Retirer la note publiée de ${identity.displayName} ? Le relevé redeviendra inaccessible.`
      : `Publier la note de ${identity.displayName} ? L’étudiant pourra consulter son relevé et son corrigé.`;
    if (!window.confirm(message)) return;
    setBusy(true);
    try {
      const updated = published ? await unpublishAttempt(attempt.id) : await publishAttempt(attempt.id);
      setAttempt((prev) => ({ ...prev, ...updated }));
    } finally {
      setBusy(false);
    }
  };

  const handleResetProfile = async () => {
    const message = `Effacer le dossier d’inscription de ${identity.displayName} ? L’étudiant devra saisir à nouveau ses informations. La copie et la note ne sont pas modifiées.`;
    if (!window.confirm(message)) return;
    setBusy(true);
    try {
      await resetProfile(attempt.userId);
      window.location.reload();
    } finally {
      setBusy(false);
    }
  };

  const downloadPdf = async () => {
    setBusy(true);
    try {
      await exportStudentPDF({ attempt, student, extras, coursework });
    } finally {
      setBusy(false);
    }
  };

  const downloadExcel = async () => {
    setBusy(true);
    try {
      await exportResultsExcel({
        attempts: [attempt],
        students: [{ ...student, id: attempt.userId }],
        courseworkByUser: coursework ? { [attempt.userId]: coursework } : {},
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <ScoreHeadline attempt={attempt} coursework={coursework} />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary/50 hover:text-gold"
          >
            <ArrowLeft size={13} /> Tableau de bord
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <Avatar size={44} />
            <div>
              <h1 className="font-heading text-2xl font-bold text-primary sm:text-3xl">
                {identity.displayName}
              </h1>
              <p className="text-xs text-primary/50">
                {identity.user?.username}
                {identity.email ? ` · ${identity.email}` : ''}
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={togglePublication}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
              published
                ? 'border border-primary/15 bg-white text-primary hover:bg-slate-50'
                : 'bg-gold text-primary hover:bg-amber-400'
            }`}
          >
            {published ? <Undo2 size={15} /> : <Send size={15} />}
            {published ? 'Retirer la publication' : 'Publier le résultat'}
          </button>
          <button
            type="button"
            onClick={downloadPdf}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Download size={15} /> Relevé PDF complet
          </button>
          <button
            type="button"
            onClick={downloadExcel}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg border border-primary/15 bg-white px-4 py-2.5 text-sm font-semibold text-primary hover:bg-slate-50 disabled:opacity-50"
          >
            <FileSpreadsheet size={15} /> Excel
          </button>
        </div>
      </header>

      <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
            Dossier d’inscription
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetProfile}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/15 px-3 py-1.5 text-[11px] font-semibold text-primary transition-colors hover:bg-slate-50"
            >
              <RotateCcw size={12} /> Réinitialiser le dossier
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                published ? 'bg-green-100 text-green-700' : 'bg-gold/20 text-primary'
              }`}
            >
              {published ? <CheckCircle size={12} /> : <Hourglass size={12} />}
              {published
                ? `Publié le ${formatDate(attempt.publishedAt)}`
                : 'En attente de publication'}
            </span>
          </div>
        </div>

        {identity.complete ? (
          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PROFILE_FIELDS.map(({ key, label }) => (
              <div key={key}>
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-primary/40">
                  {label}
                </dt>
                <dd className="mt-0.5 break-words text-sm font-medium text-primary">
                  {identity.profile?.[key] || '—'}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-3 text-sm text-primary/55">
            L’étudiant n’a pas encore complété son dossier d’inscription.
          </p>
        )}
      </section>

      {!published && (
        <p className="flex items-start gap-2 rounded-lg border border-gold/40 bg-gold/10 px-4 py-3 text-xs leading-relaxed text-primary/75">
          <Hourglass size={15} className="mt-0.5 shrink-0 text-primary" />
          La note est calculée mais reste invisible pour l’étudiant. Publiez le résultat pour rendre
          le relevé et le corrigé accessibles depuis son espace.
        </p>
      )}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/10 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary/50">
            <FileUp size={18} />
          </span>
          <div>
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
              Travail pratique (TP)
            </h2>
            {coursework ? (
              <p className="mt-1 text-xs text-primary/55">
                {coursework.fileName} ·{' '}
                <span className="font-semibold text-primary">
                  {coursework.score == null ? 'non noté' : `${formatMark(coursework.score)} / 10`}
                </span>
                {` · ${coursework.annotations?.length || 0} trait(s) de correction`}
              </p>
            ) : (
              <p className="mt-1 text-xs text-primary/55">
                Aucun PDF déposé — la note du cours sur 20 reste incomplète.
              </p>
            )}
          </div>
        </div>
        <Link
          to={`/admin/tp/${attempt.userId}`}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Pencil size={15} /> {coursework ? 'Corriger le TP' : 'Déposer le TP'}
        </Link>
      </section>

      <AdminExtras attemptId={attempt.id} onChange={setExtras} />

      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-gold">
          I
        </span>
        <div>
          <h2 className="font-heading text-base font-bold text-primary">Partie théorique</h2>
          <p className="text-xs text-primary/45">
            Questionnaire à choix multiple — {EXAM.questionCount} questions.
          </p>
        </div>
      </div>

      <ResultDetail attempt={attempt} studentName={identity.displayName} />

      <div className="flex items-center gap-3 pt-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-gold">
          II
        </span>
        <div>
          <h2 className="font-heading text-base font-bold text-primary">Partie pratique</h2>
          <p className="text-xs text-primary/45">
            Questions saisies manuellement, chacune avec sa capture d’écran.
          </p>
        </div>
      </div>

      <PracticalPart
        attemptId={attempt.id}
        manualResults={extras.manualResults}
        screenshots={extras.screenshots}
      />
    </div>
  );
}
