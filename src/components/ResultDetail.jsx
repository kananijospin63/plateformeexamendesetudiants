import { Check, X } from 'lucide-react';
import { EXAM } from '../data/questions.js';
import { formatDate, formatDuration, gradeAnswers } from '../utils/scoring.js';

export default function ResultDetail({ attempt, studentName }) {
  const graded = gradeAnswers(attempt.answers);

  return (
    <div className="space-y-6">
      {/* Synthèse */}
      <section className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm">
        <div className="grid gap-6 p-6 sm:grid-cols-[1fr] sm:p-8">
          <div>
            {studentName && (
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                {studentName}
              </p>
            )}
            <h2 className="mt-1 font-heading text-lg font-bold text-primary">
              {attempt.autoSubmitted ? 'Copie soumise automatiquement' : 'Copie soumise'}
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Bonnes réponses', value: `${graded.correct} / ${EXAM.questionCount}` },
                { label: 'Sans réponse', value: `${graded.unanswered}` },
                { label: 'Temps utilisé', value: formatDuration(attempt.timeUsedSec) },
                { label: 'Date', value: formatDate(attempt.submittedAt) },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-primary/40">
                    {item.label}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-primary">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Répartition par partie */}
        <div className="grid gap-5 border-t border-primary/10 bg-slate-50/60 p-6 sm:grid-cols-3">
          {graded.byPart.map((part) => {
            const percent = part.total ? Math.round((part.correct / part.total) * 100) : 0;
            return (
              <div key={part.id} className="min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 text-[11px] font-semibold leading-snug text-primary/70">
                    {part.title}
                  </p>
                  <p className="shrink-0 text-xs font-bold text-primary">
                    {part.correct}/{part.total}
                  </p>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-primary/10">
                  <div
                    className={`h-full rounded-full ${percent >= 50 ? 'bg-green-500' : 'bg-gold'}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-primary/40">
                  {part.score} pt sur {part.points}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Détail des réponses */}
      <section className="rounded-xl border border-primary/10 bg-white shadow-sm">
        <header className="border-b border-primary/10 px-6 py-4">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
            Détail des réponses
          </h2>
          <p className="mt-1 text-xs text-primary/45">
            La réponse correcte est indiquée pour chaque question.
          </p>
        </header>
        <ol className="divide-y divide-primary/5">
          {graded.details.map((item) => (
            <li key={item.id} className="px-6 py-4">
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                    item.isCorrect
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-600'
                  }`}
                >
                  {item.isCorrect ? <Check size={14} /> : <X size={14} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-primary">
                    <span className="mr-1 text-primary/40">{item.id}.</span>
                    {item.text}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        item.isCorrect
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-600'
                      }`}
                    >
                      {item.isCorrect ? 'Reçu' : 'Échec'}
                    </span>
                    <p className={item.isCorrect ? 'text-green-700' : 'text-red-600'}>
                      Votre réponse :{' '}
                      <span className="font-semibold">
                        {item.given
                          ? `${item.given}. ${item.options[item.given]}`
                          : 'aucune réponse'}
                      </span>
                    </p>
                    {!item.isCorrect && (
                      <p className="text-primary/60">
                        Bonne réponse :{' '}
                        <span className="font-semibold text-primary">
                          {item.expected}. {item.options[item.expected]}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
