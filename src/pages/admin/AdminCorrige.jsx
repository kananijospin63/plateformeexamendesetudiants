import { Check, Info } from 'lucide-react';
import { BAREME, EXAM, OPTION_KEYS, PARTS, QUESTIONS } from '../../data/questions.js';

export default function AdminCorrige() {
  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Administration</p>
        <h1 className="mt-2 font-heading text-2xl font-bold text-primary sm:text-3xl">
          Corrigé officiel
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-primary/60">
          {EXAM.questionCount} bonnes réponses de référence, enregistrées pour la correction
          automatique. Ce corrigé n’est jamais affiché à l’étudiant avant la soumission de sa copie.
        </p>
      </header>

      <div className="flex gap-3 rounded-xl border border-gold/40 bg-gold/10 p-4 text-xs leading-relaxed text-primary/75">
        <Info size={16} className="mt-0.5 shrink-0 text-primary" />
        <p>
          Deux réponses du corrigé transmis ont été rectifiées après vérification de l’énoncé :
          <strong className="text-primary"> question 8</strong> (l’opérateur <code>&&</code> est un
          ET logique, réponse B et non D) et <strong className="text-primary">question 18</strong>{' '}
          (rôle des commentaires, réponse B), absente du tableau du corrigé.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          {PARTS.map((part) => (
            <section
              key={part.id}
              className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm"
            >
              <header className="border-b border-primary/10 bg-slate-50/60 px-6 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gold">
                  {part.label} — {part.range}
                </p>
                <h2 className="mt-1 font-heading text-base font-bold text-primary">{part.title}</h2>
              </header>

              <ol className="divide-y divide-primary/5">
                {QUESTIONS.filter((question) => question.part === part.id).map((question) => (
                  <li key={question.id} className="px-6 py-4">
                    <p className="text-sm font-medium text-primary">
                      <span className="mr-1.5 text-primary/40">{question.id}.</span>
                      {question.text}
                    </p>
                    <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                      {OPTION_KEYS.map((key) => {
                        const isAnswer = key === question.answer;
                        return (
                          <li
                            key={key}
                            className={`flex items-start gap-2 rounded-md px-2.5 py-1.5 text-xs ${
                              isAnswer
                                ? 'bg-green-50 font-medium text-green-800'
                                : 'text-primary/55'
                            }`}
                          >
                            <span
                              className={`mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-bold ${
                                isAnswer
                                  ? 'bg-green-600 text-white'
                                  : 'bg-primary/5 text-primary/45'
                              }`}
                            >
                              {key}
                            </span>
                            <span className="leading-relaxed">
                              <span className="font-semibold">{key}.</span> {question.options[key]}
                              {isAnswer && (
                                <Check size={11} className="ml-1 inline-block align-[-1px]" />
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <aside className="space-y-4">
          <section className="rounded-xl border border-primary/10 bg-white p-5 shadow-sm">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
              Barème
            </h2>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wide text-primary/40">
                  <th className="pb-2 font-semibold">Résultat</th>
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
              Formule : note = bonnes réponses × {EXAM.pointsPerQuestion.toString().replace('.', ',')}
              .
            </p>
          </section>

          <section className="rounded-xl border border-primary/10 bg-slate-50 p-5">
            <h2 className="font-heading text-sm font-bold text-primary">Réponses de référence</h2>
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {QUESTIONS.map((question) => (
                <div
                  key={question.id}
                  className="rounded-md bg-white px-1 py-1.5 text-center shadow-sm"
                  title={`Question ${question.id}`}
                >
                  <span className="block text-[9px] text-primary/40">{question.id}</span>
                  <span className="block text-xs font-bold text-primary">{question.answer}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
