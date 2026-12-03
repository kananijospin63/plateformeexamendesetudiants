import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle,
  ClipboardList,
  Download,
  Eye,
  FileSpreadsheet,
  Hourglass,
  RotateCcw,
  Send,
  ShieldCheck,
  Timer,
  Undo2,
  Users,
} from 'lucide-react';
import { EXAM, PARTS } from '../../data/questions.js';
import {
  listAttempts,
  listCoursework,
  listStudents,
  getCoursework,
  publishAttempt,
  resetUserAttempts,
  unpublishAttempt,
} from '../../services/storage.js';
import { getStudentIdentity } from '../../utils/identity.js';
import { exportRelevePDF, exportResultsExcel } from '../../utils/exports.js';
import { formatDate, formatDuration, formatMark, formatScore, gradeCourse } from '../../utils/scoring.js';
import Avatar from '../../components/Avatar.jsx';

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-xl border border-primary/10 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-primary/45">{label}</p>
        <Icon size={16} className="text-gold" />
      </div>
      <p className="mt-2 font-heading text-2xl font-bold text-primary">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-primary/40">{hint}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [attempts, setAttempts] = useState(() => listAttempts());
  const [busy, setBusy] = useState(false);

  const byUser = useMemo(
    () => new Map(attempts.map((attempt) => [attempt.userId, attempt])),
    [attempts],
  );

  const submitted = attempts.filter((attempt) => attempt.status === 'submitted');
  const published = submitted.filter((attempt) => attempt.published);
  const pending = submitted.filter((attempt) => !attempt.published);
  const average = published.length
    ? published.reduce((sum, attempt) => sum + attempt.score, 0) / published.length
    : 0;

  const STUDENTS = listStudents();

  const refresh = () => setAttempts([...listAttempts()]);

  const handleReset = async (student) => {
    const confirmed = window.confirm(
      `Réinitialiser la tentative de ${student.displayName} ? La copie et la note seront supprimées et l’étudiant pourra repasser l’épreuve.`,
    );
    if (!confirmed) return;
    await resetUserAttempts(student.id);
    refresh();
  };

  const handlePublish = async (attempt, student) => {
    const confirmed = window.confirm(
      `Publier la note de ${student.displayName} ? L’étudiant pourra consulter son relevé et son corrigé.`,
    );
    if (!confirmed) return;
    await publishAttempt(attempt.id);
    refresh();
  };

  const handleUnpublish = async (attempt, student) => {
    const confirmed = window.confirm(
      `Retirer la note publiée de ${student.displayName} ? Le relevé redeviendra inaccessible pour l’étudiant.`,
    );
    if (!confirmed) return;
    await unpublishAttempt(attempt.id);
    refresh();
  };

  const downloadPdf = async () => {
    setBusy(true);
    try {
      await exportRelevePDF({
        attempts,
        students: STUDENTS.map((student) => {
          const identity = getStudentIdentity(student.id);
          return { ...student, name: identity.displayName, email: identity.email };
        }),
      });
    } finally {
      setBusy(false);
    }
  };

  const downloadExcel = async () => {
    setBusy(true);
    try {
      const courseworkByUser = Object.fromEntries(
        listCoursework().map((item) => [item.userId, item]),
      );
      await exportResultsExcel({
        attempts,
        students: STUDENTS.map((student) => {
          const identity = getStudentIdentity(student.id);
          return {
            ...student,
            name: identity.displayName,
            email: identity.email,
            universite: identity.universite,
            departement: identity.departement,
          };
        }),
        courseworkByUser,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Administration
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold text-primary sm:text-3xl">
            Suivi de l’épreuve
          </h1>
          <p className="mt-2 text-sm text-primary/60">
            {EXAM.title} — {EXAM.questionCount} questions, {EXAM.durationMinutes} minutes, note sur{' '}
            {EXAM.maxScore}.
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
            <FileSpreadsheet size={15} /> Export Excel
          </button>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Étudiants inscrits"
          value={STUDENTS.length}
          hint="Deux comptes actifs"
        />
        <StatCard
          icon={CheckCircle}
          label="Copies soumises"
          value={`${submitted.length} / ${STUDENTS.length}`}
          hint={`${attempts.filter((a) => a.status === 'in_progress').length} en cours`}
        />
        <StatCard
          icon={Hourglass}
          label="En attente de publication"
          value={pending.length}
          hint="Notes non visibles par les étudiants"
        />
        <StatCard
          icon={Award}
          label="Moyenne de l’examen"
          value={`${formatScore(average)} / ${EXAM.maxScore}`}
          hint={`${published.length} note(s) publiée(s)`}
        />
      </div>

      {pending.length > 0 && (
        <p className="flex items-start gap-2 rounded-lg border border-gold/40 bg-gold/10 px-4 py-3 text-xs leading-relaxed text-primary/75">
          <Hourglass size={15} className="mt-0.5 shrink-0 text-primary" />
          {pending.length} copie{pending.length > 1 ? 's' : ''} corrigée
          {pending.length > 1 ? 's' : ''} en attente de publication. L’étudiant ne voit pas encore sa
          note : cliquez sur « Publier » pour rendre le relevé accessible.
        </p>
      )}

      {/* Tableau des étudiants */}
      <section className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 px-6 py-4">
          <div>
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
              Étudiants
            </h2>
            <p className="mt-1 text-xs text-primary/45">
              Même épreuve, chronomètre individuel de {EXAM.durationMinutes} minutes.
            </p>
          </div>
          <Link
            to="/admin/copies"
            className="inline-flex items-center gap-2 text-xs font-semibold text-primary/60 hover:text-gold"
          >
            <ClipboardList size={14} /> Toutes les copies
          </Link>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-sm">
            <thead>
              <tr className="border-b border-primary/5 bg-slate-50/60 text-left text-[10px] uppercase tracking-wide text-primary/45">
                <th className="px-6 py-3 font-semibold">Étudiant</th>
                <th className="px-4 py-3 font-semibold">Dossier</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
                <th className="px-4 py-3 font-semibold">Soumission</th>
                <th className="px-4 py-3 text-center font-semibold">Note</th>
                <th className="px-6 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary/5">
              {STUDENTS.map((student) => {
                const identity = getStudentIdentity(student.id);
                const attempt = byUser.get(student.id);
                const isSubmitted = attempt?.status === 'submitted';
                const inProgress = attempt?.status === 'in_progress';
                const isPublished = Boolean(attempt?.published);
                const course = gradeCourse({
                  attempt,
                  coursework: getCoursework(student.id),
                });

                return (
                  <tr key={student.id} className="align-top hover:bg-slate-50/50">
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        <Avatar size={34} />
                        <div className="min-w-0">
                          <p className="font-semibold text-primary">{identity.displayName}</p>
                          <p className="font-mono text-[11px] text-primary/45">{student.username}</p>
                          {identity.email && (
                            <p className="text-[11px] text-primary/40">{identity.email}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs">
                      {identity.complete ? (
                        <>
                          <p className="font-medium text-primary/75">{identity.universite}</p>
                          <p className="text-primary/45">{identity.departement}</p>
                        </>
                      ) : (
                        <span className="inline-flex rounded-full bg-primary/5 px-2 py-1 text-[11px] font-semibold text-primary/50">
                          Incomplet
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          isSubmitted
                            ? isPublished
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gold/20 text-primary'
                            : inProgress
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-primary/5 text-primary/50'
                        }`}
                      >
                        {isSubmitted
                          ? isPublished
                            ? 'Note publiée'
                            : 'En attente'
                          : inProgress
                            ? 'En cours'
                            : 'Non composée'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-primary/60">
                      {isSubmitted ? (
                        <>
                          <p className="whitespace-nowrap">{formatDate(attempt.submittedAt)}</p>
                          <p className="text-primary/40">{formatDuration(attempt.timeUsedSec)}</p>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {isSubmitted ? (
                        <span className="whitespace-nowrap font-heading text-base font-bold text-primary">
                          {course.total == null ? '—' : formatMark(course.total)}
                          <span className="text-[11px] font-medium text-primary/40"> / 20</span>
                          <span className="mt-0.5 block text-[10px] font-normal text-primary/40">
                            examen {formatScore(attempt.score)} / {EXAM.maxScore}
                          </span>
                        </span>
                      ) : (
                        <span className="text-primary/30">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {isSubmitted && (
                          <Link
                            to={`/admin/copie/${attempt.id}`}
                            className="inline-flex items-center gap-1.5 rounded-md border border-primary/15 px-2.5 py-1.5 text-[11px] font-semibold text-primary transition-colors hover:bg-slate-50"
                          >
                            <Eye size={13} /> Copie
                          </Link>
                        )}
                        {isSubmitted &&
                          (isPublished ? (
                            <button
                              type="button"
                              onClick={() => handleUnpublish(attempt, identity)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-primary/15 px-2.5 py-1.5 text-[11px] font-semibold text-primary/60 transition-colors hover:bg-slate-50"
                            >
                              <Undo2 size={13} /> Retirer
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePublish(attempt, identity)}
                              className="inline-flex items-center gap-1.5 rounded-md bg-gold px-2.5 py-1.5 text-[11px] font-semibold text-primary transition-colors hover:bg-amber-400"
                            >
                              <Send size={13} /> Publier
                            </button>
                          ))}
                        <button
                          type="button"
                          onClick={() =>
                            handleReset({ id: student.id, displayName: identity.displayName })
                          }
                          disabled={!attempt}
                          className="inline-flex items-center gap-1.5 rounded-md border border-primary/15 px-2.5 py-1.5 text-[11px] font-semibold text-primary/60 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <RotateCcw size={13} /> Réinitialiser
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Barème et répartition */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
            Répartition des questions
          </h2>
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wide text-primary/40">
                <th className="pb-2 font-semibold">Matière</th>
                <th className="pb-2 text-center font-semibold">Questions</th>
                <th className="pb-2 text-right font-semibold">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary/5">
              {PARTS.map((part) => (
                <tr key={part.id}>
                  <td className="py-2 text-primary/70">{part.title}</td>
                  <td className="py-2 text-center text-primary/70">{part.questionCount}</td>
                  <td className="py-2 text-right font-semibold text-primary">{part.points} pt</td>
                </tr>
              ))}
              <tr className="border-t border-primary/10">
                <td className="py-2 font-semibold text-primary">Total</td>
                <td className="py-2 text-center font-semibold text-primary">{EXAM.questionCount}</td>
                <td className="py-2 text-right font-semibold text-primary">{EXAM.maxScore} pts</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="rounded-xl border border-gold/30 bg-gold/10 p-6">
          <h2 className="flex items-center gap-2 font-heading text-sm font-bold text-primary">
            <ShieldCheck size={16} /> Corrigé officiel
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-primary/70">
            Les 25 réponses de référence sont enregistrées dans l’application et utilisées pour la
            correction automatique. Elles ne sont jamais transmises à l’étudiant avant la publication
            de sa note.
          </p>
          <Link
            to="/admin/corrige"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Consulter le corrigé
          </Link>
        </section>
      </div>

      <p className="flex items-center gap-2 text-xs text-primary/40">
        <Timer size={13} /> Une seule tentative par étudiant — la réinitialisation est réservée à
        l’administration.
      </p>
    </div>
  );
}
