import { Award, ClipboardList, FileCheck2 } from 'lucide-react';
import { gradeCourse, formatMark, formatScore } from '../utils/scoring.js';

function Bar({ value, max }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
      <div className="h-full rounded-full bg-gold" style={{ width: `${percent}%` }} />
    </div>
  );
}

/**
 * Bandeau de tête du relevé : note du cours sur 20.
 * Examen (questionnaire, noté sur 5) ramené sur 10 + travail pratique noté sur 10.
 */
export default function ScoreHeadline({ attempt, coursework }) {
  const { examRaw, examMax, examOn10, tp, tpMax, total, totalMax, complete } = gradeCourse({
    attempt,
    coursework,
  });
  const published = Boolean(attempt?.published);

  const missing = [];
  if (examOn10 == null) missing.push('l’examen');
  if (tp == null) missing.push('la note du TP');

  return (
    <section
      aria-label="Note du cours"
      className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm"
    >
      <div className="relative overflow-hidden bg-primary px-6 py-7 text-white sm:px-8 sm:py-8">
        <div className="absolute inset-0 bg-grid" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
              Note du cours
            </p>
            <div className="mt-1 flex flex-wrap items-end gap-x-3 gap-y-1">
              <p className="font-heading text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">
                {complete ? formatMark(total) : '—'}
              </p>
              <p className="pb-1 font-heading text-xl font-bold text-white/45 sm:text-2xl">
                / {totalMax}
              </p>
            </div>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-white/60">
              {complete
                ? `TP ${formatMark(tp)}/${tpMax} + Examen ${formatScore(examRaw)}/${examMax} (ramené sur 10 : ${formatMark(
                    examOn10,
                  )}) = ${formatMark(total)}/${totalMax}`
                : `Note incomplète : il manque ${missing.join(' et ')} pour calculer le total sur ${totalMax}.`}
            </p>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-3 sm:w-72">
            <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-white/50">
                <ClipboardList size={12} /> Examen
              </p>
              <p className="mt-1 font-heading text-lg font-bold">
                {examOn10 == null ? '—' : formatMark(examOn10)}
                <span className="text-xs font-medium text-white/40"> / 10</span>
              </p>
              <p className="mt-0.5 text-[10px] text-white/35">
                {examRaw == null ? 'copie non déposée' : `${formatScore(examRaw)} / ${examMax}`}
              </p>
              <Bar value={examOn10 ?? 0} max={10} />
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-white/50">
                <FileCheck2 size={12} /> TP
              </p>
              <p className="mt-1 font-heading text-lg font-bold">
                {tp == null ? '—' : formatMark(tp)}
                <span className="text-xs font-medium text-white/40"> / {tpMax}</span>
              </p>
              <p className="mt-0.5 text-[10px] text-white/35">
                {coursework ? 'travail pratique corrigé' : 'aucun PDF déposé'}
              </p>
              <Bar value={tp ?? 0} max={tpMax} />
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
