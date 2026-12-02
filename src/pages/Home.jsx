import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart,
  CheckCircle,
  FileText,
  Lock,
  Shield,
  Timer,
} from 'lucide-react';
import Button from '../components/Button.jsx';
import FeatureCard from '../components/FeatureCard.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { EXAM, PARTS } from '../data/questions.js';
import { LOGIN_PATH } from '../utils/constants.js';

const STATS = [
  { value: '25', label: 'questions' },
  { value: '25', label: 'minutes' },
  { value: '5', label: 'points' },
  { value: '1', label: 'tentative' },
];

const FEATURES = [
  {
    icon: Timer,
    title: 'Examens chronométrés',
    text: 'Chaque épreuve est minutée et se soumet automatiquement à la fin du temps imparti. Le temps restant est affiché en permanence.',
  },
  {
    icon: CheckCircle,
    title: 'Correction automatique',
    text: 'Les 25 réponses à choix multiple sont corrigées dès la soumission, sans intervention manuelle ni risque d’erreur de report.',
  },
  {
    icon: BarChart,
    title: 'Résultats publiés',
    text: 'La note et le corrigé sont vérifiés puis publiés par l’administration : l’étudiant ne voit son relevé qu’à ce moment-là.',
  },
  {
    icon: Shield,
    title: 'Une seule tentative',
    text: 'L’accès est nominatif et la copie ne peut être déposée qu’une fois. Seule l’administration peut réinitialiser l’épreuve.',
  },
];

// Chiffres de l'épreuve — remplacent l'ancienne présentation des modules.
const FIGURES = [
  { value: '25', unit: 'questions', label: 'QCM', hint: 'Une seule bonne réponse par question.' },
  { value: '25', unit: 'minutes', label: 'Durée', hint: 'Chronomètre individuel, sans pause.' },
  { value: '5', unit: 'points', label: 'Note maximale', hint: 'Note finale arrondie au dixième.' },
  { value: '0,2', unit: 'pt', label: 'Par bonne réponse', hint: 'Note = bonnes réponses × 0,2.' },
  { value: '3', unit: 'parties', label: 'Programme', hint: 'Langage C, algorithmique, Java.' },
  { value: '1', unit: 'tentative', label: 'Par étudiant', hint: 'Réinitialisable par l’administration.' },
];

const STEPS = [
  {
    title: 'Connexion',
    text: 'Identifiez-vous avec l’identifiant fourni par le département, puis complétez votre dossier d’inscription.',
  },
  {
    title: 'Composition',
    text: 'L’épreuve s’ouvre pour 25 minutes. Les réponses sont enregistrées au fil de la saisie.',
  },
  {
    title: 'Publication',
    text: 'L’administration vérifie la copie et publie la note : le relevé et le corrigé apparaissent alors dans l’espace étudiant.',
  },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary text-white">
        <div className="absolute inset-0 bg-grid" aria-hidden="true" />
        <div
          className="absolute -left-32 top-10 h-72 w-72 rounded-full bg-gold/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold">
              Plateforme d’examens en ligne
            </span>
            <h1 className="mt-6 animate-slide-up font-heading text-4xl font-extrabold leading-tight sm:text-5xl">
              Programmation<span className="text-gold">,</span> Algorithmique et Structures de données
            </h1>
            <p className="mt-5 max-w-xl animate-fade-in text-base leading-relaxed text-white/75">
              Passez vos épreuves de programmation dans un environnement unique&nbsp;: 25 questions
              chronométrées, correction automatique et résultats publiés par l’administration.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to={LOGIN_PATH}>
                Accéder à mon examen <ArrowRight size={16} />
              </Button>
              <Button to="/contact" variant="outline">
                Nous contacter
              </Button>
            </div>
            <p className="mt-6 text-xs text-white/45">
              Accès réservé aux étudiants inscrits — identifiants délivrés par le département.
            </p>
          </div>

          {/* Aperçu de l'épreuve : question en cours, sans énoncé ni propositions */}
          <div className="relative hidden lg:block" aria-hidden="true">
            <div className="absolute -inset-3 rounded-2xl bg-gold/10 blur-2xl" />
            <div className="relative animate-float rounded-xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-semibold text-white">
                  <FileText size={16} className="shrink-0 text-gold" />
                  Épreuve en cours
                </span>
                <span className="rounded-full bg-gold/15 px-2.5 py-1 text-[11px] font-semibold text-gold">
                  Chronométrée
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-lg bg-primary/60 px-3 py-2 text-xs text-white/70">
                <span>Temps restant</span>
                <span className="font-heading text-sm font-bold tabular-nums text-gold">24:12</span>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="text-white/70">Question en cours</span>
                <span className="font-heading text-sm font-bold text-white">4 / 25</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[16%] rounded-full bg-gold" />
              </div>

              <div className="mt-4 rounded-lg border border-dashed border-white/15 bg-primary/40 p-4">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-gold">
                  <Lock size={12} /> Énoncé et propositions masqués
                </p>
                <div className="mt-3 space-y-2">
                  <div className="h-2 w-11/12 rounded bg-white/15" />
                  <div className="h-2 w-3/4 rounded bg-white/10" />
                  <div className="h-2 w-5/6 rounded bg-white/[0.07]" />
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-white/45">
                  Le contenu des questions n’est visible que dans l’espace sécurisé, une fois
                  l’épreuve ouverte.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Chiffres clés */}
        <div className="relative border-t border-white/10 bg-primary/80">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
            {STATS.map(({ value, label }) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-2">
                  <span className="font-heading text-2xl font-extrabold text-gold">{value}</span>
                  <span className="text-[11px] uppercase leading-snug tracking-wide text-white/50">
                    {label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Fonctionnalités */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="Fonctionnement"
            title="Une évaluation simple et encadrée"
            description="La plateforme couvre tout le cycle d’un examen : ouverture de la session, composition, correction et publication des résultats."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <FeatureCard key={feature.title} icon={feature.icon} title={feature.title}>
                {feature.text}
              </FeatureCard>
            ))}
          </div>
        </div>
      </section>

      {/* L'épreuve en chiffres */}
      <section className="border-y border-primary/5 bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="L’épreuve en chiffres"
            title="25 questions, 25 minutes, une note sur 5"
            description="Tout est calibré à l’avance : le nombre de questions, la durée, le barème et la répartition par partie du programme."
          />

          <div className="mt-12 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {FIGURES.map(({ value, unit, label, hint }) => (
                <div
                  key={label}
                  className="rounded-xl border border-primary/10 bg-white p-5 shadow-sm"
                >
                  <p className="flex items-baseline gap-1">
                    <span className="font-heading text-3xl font-extrabold leading-none text-primary">
                      {value}
                    </span>
                    <span className="text-xs font-semibold text-gold">{unit}</span>
                  </p>
                  <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-primary/50">
                    {label}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-primary/40">{hint}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm">
              <h3 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
                Répartition des {EXAM.questionCount} questions
              </h3>
              <p className="mt-1 text-xs text-primary/45">
                Trois parties, {EXAM.maxScore} points au total.
              </p>

              <div className="mt-5 space-y-4">
                {PARTS.map((part) => (
                  <div key={part.id}>
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="min-w-0 font-medium leading-snug text-primary/70">
                        {part.title}
                      </span>
                      <span className="shrink-0 font-semibold text-primary/45">
                        {part.questionCount} q. · {part.points} pt
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-primary/5">
                      <div
                        className="h-full rounded-full bg-gold"
                        style={{ width: `${(part.questionCount / EXAM.questionCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-baseline justify-between border-t border-primary/10 pt-4 text-xs">
                <span className="font-semibold text-primary">Total</span>
                <span className="text-primary/50">
                  {EXAM.questionCount} questions · {EXAM.maxScore} points
                </span>
              </div>

              <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-primary/50">
                Note = bonnes réponses × 0,2. Une copie sans aucune bonne réponse obtient 0/5.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Déroulement */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <SectionHeading
              align="left"
              eyebrow="Déroulement"
              title="Trois étapes, aucune installation"
              description="Tout se passe dans le navigateur. Aucun logiciel à installer, aucun fichier à envoyer : les réponses sont transmises au fil de la composition."
            />
            <ol className="space-y-4">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="flex gap-4 rounded-xl border border-primary/10 bg-white p-5 shadow-sm"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-sm font-bold text-gold">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-primary/65">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Appel à l'action */}
      <section className="relative overflow-hidden bg-primary py-16 text-white">
        <div className="absolute inset-0 bg-grid" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-heading text-2xl font-bold sm:text-3xl">
              Une question sur votre examen ?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-white/70">
              Identifiants oubliés, session non ouverte, aménagement particulier : écrivez au
              secrétariat du département, nous répondons sous 48 heures ouvrées.
            </p>
          </div>
          <Link
            to="/contact"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-gold px-6 py-3 text-sm font-semibold text-primary transition-colors hover:bg-amber-400"
          >
            Contacter le secrétariat <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
