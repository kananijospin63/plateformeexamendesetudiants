import { Award, ClipboardList, Calculator } from 'lucide-react';
import { gradeOverall, formatMark, formatScore } from '../utils/scoring.js';

function Bar({ value, max }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
      <div className="h-full rounded-full bg-gold" style={{ width: `${percent}%` }} />
    </div>
  );
}

/**
 * Bandeau de tête du relevé : note générale sur 10 calculée à partir de la
 * partie théorique (questionnaire) et de la partie pratique (notes manuelles).
 */
export default function ScoreHeadline({ attempt, practical }) {
  const {
    theoretical,
    theoreticalMax,
    practicalObtained,
    practicalMax,
    grandTotal,
    totalMax,
    scale10,
  } = gradeOverall({ attempt, practical });
  const published = Boolean(attempt?.published);

  return (
    <section
      aria-label="Note générale"
      className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm"
    >
      <div className="relative overflow-hidden bg-primary px-6 py-7 text-white sm:px-8 sm:py-8">
        <div className="absolute inset-0 bg-grid" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
              Note générale
            </p>
            <div className="mt-1 flex flex-wrap items-end gap-x-3 gap-y-1">
              <p className="font-heading text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">
                {scale10 == null ? '—' : formatMark(scale10)}
              </p>
              <p className="pb-1 font-heading text-xl font-bold text-white/45 sm:text-2xl">/ 10</p>
            </div>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-white/60">
              {scale10 == null
                ? 'Ajoutez au moins une note de la partie pratique (valeur chiffrée) pour calculer la note générale sur 10.'
                : `Théorie ${formatScore(theoretical)}/${theoreticalMax} + Pratique ${formatMark(
                    practicalObtained,
                  )}/${formatMark(practicalMax)} = ${formatMark(grandTotal)}/${formatMark(totalMax)}`}
            </p>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-3 sm:w-72">
            <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-white/50">
                <ClipboardList size={12} /> Théorie
              </p>
              <p className="mt-1 font-heading text-lg font-bold">
                {formatScore(theoretical)}
                <span className="text-xs font-medium text-white/40"> / {theoreticalMax}</span>
              </p>
              <Bar value={theoretical} max={theoreticalMax} />
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-white/50">
                <Calculator size={12} /> Pratique
              </p>
              <p className="mt-1 font-heading text-lg font-bold">
                {practicalMax > 0 ? formatMark(practicalObtained) : '—'}
                <span className="text-xs font-medium text-white/40">
                  {practicalMax > 0 ? ` / ${formatMark(practicalMax)}` : ''}
                </span>
              </p>
              <Bar value={practicalObtained} max={practicalMax || 1} />
            </div>
          </div>
        </div>

        <p className="relative mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-white/45">
          <Award size={13} className="text-gold" />
          {attempt?.status === 'submitted'
            ? published
              ? 'Relevé publié par l’administration.'
              : 'Note calculée — en attente de publication.'
            : 'Copie non encore déposée.'}
        </p>
      </div>
    </section>
  );
}
