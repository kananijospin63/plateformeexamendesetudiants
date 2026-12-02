import { Link } from 'react-router-dom';
import { ClipboardList, Eye } from 'lucide-react';
import { EXAM } from '../../data/questions.js';
import { listAttempts } from '../../services/storage.js';
import { getStudentIdentity } from '../../utils/identity.js';
import { formatDate, formatDuration, formatScore } from '../../utils/scoring.js';
import Avatar from '../../components/Avatar.jsx';

function statusOf(attempt) {
  if (!attempt) return { label: 'Non composée', tone: 'bg-primary/5 text-primary/50' };
  if (attempt.status === 'in_progress') return { label: 'En cours', tone: 'bg-blue-50 text-blue-700' };
  if (attempt.autoSubmitted) {
    return attempt.published
      ? { label: 'Publiée (temps écoulé)', tone: 'bg-green-100 text-green-700' }
      : { label: 'En attente (temps écoulé)', tone: 'bg-gold/20 text-primary' };
  }
  return attempt.published
    ? { label: 'Note publiée', tone: 'bg-green-100 text-green-700' }
    : { label: 'En attente de publication', tone: 'bg-gold/20 text-primary' };
}

export default function AdminCopies() {
  const attempts = listAttempts()
    .slice()
    .sort((a, b) => b.startedAt - a.startedAt);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Administration</p>
        <h1 className="mt-2 font-heading text-2xl font-bold text-primary sm:text-3xl">
          Copies des étudiants
        </h1>
        <p className="mt-2 text-sm text-primary/60">
          Historique des tentatives enregistrées pour l’épreuve « {EXAM.title} ».
        </p>
      </header>

      {attempts.length === 0 ? (
        <div className="rounded-xl border border-primary/10 bg-white p-10 text-center shadow-sm">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/5 text-primary/40">
            <ClipboardList size={22} />
          </span>
          <h2 className="mt-4 font-heading text-lg font-bold text-primary">Aucune copie</h2>
          <p className="mt-2 text-sm text-primary/60">
            Aucun étudiant n’a encore commencé l’épreuve.
          </p>
          <Link
            to="/admin"
            className="mt-5 inline-flex rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Retour au tableau de bord
          </Link>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-sm">
              <thead>
                <tr className="border-b border-primary/5 bg-slate-50/60 text-left text-[10px] uppercase tracking-wide text-primary/45">
                  <th className="px-6 py-3 font-semibold">Étudiant</th>
                  <th className="px-4 py-3 font-semibold">Dossier</th>
                  <th className="px-4 py-3 font-semibold">Statut</th>
                  <th className="px-4 py-3 font-semibold">Début</th>
                  <th className="px-4 py-3 font-semibold">Soumission</th>
                  <th className="px-4 py-3 font-semibold">Temps</th>
                  <th className="px-4 py-3 text-center font-semibold">Note</th>
                  <th className="px-6 py-3 text-right font-semibold">Détail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {attempts.map((attempt) => {
                  const identity = getStudentIdentity(attempt.userId);
                  const status = statusOf(attempt);
                  const submitted = attempt.status === 'submitted';
                  return (
                    <tr key={attempt.id} className="align-top hover:bg-slate-50/50">
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <Avatar size={32} />
                          <div className="min-w-0">
                            <p className="font-semibold text-primary">{identity.displayName}</p>
                            <p className="font-mono text-[11px] text-primary/45">
                              {identity.user?.username}
                            </p>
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
                          <span className="text-primary/35">Dossier incomplet</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.tone}`}
                        >
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-primary/60">
                        {formatDate(attempt.startedAt)}
                      </td>
                      <td className="px-4 py-4 text-xs text-primary/60">
                        {submitted ? formatDate(attempt.submittedAt) : '—'}
                      </td>
                      <td className="px-4 py-4 text-xs text-primary/60">
                        {submitted ? formatDuration(attempt.timeUsedSec) : '—'}
                      </td>
                      <td className="px-4 py-4 text-center font-heading text-base font-bold text-primary">
                        {submitted ? formatScore(attempt.score) : '—'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {submitted ? (
                          <Link
                            to={`/admin/copie/${attempt.id}`}
                            className="inline-flex items-center gap-1.5 rounded-md border border-primary/15 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-slate-50"
                          >
                            <Eye size={13} /> Voir
                          </Link>
                        ) : (
                          <span className="text-[11px] text-primary/30">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
