import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle,
  Circle,
  IdCard,
  Info,
  Lock,
  RotateCcw,
  Save,
  Timer,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import Field from '../../components/Field.jsx';
import Avatar from '../../components/Avatar.jsx';
import { inputClass } from '../../utils/form.js';
import {
  EMPTY_PROFILE,
  PROFILE_FIELDS,
  getAttemptForUser,
  getProfile,
  isProfileComplete,
  resetProfile,
  saveProfile,
} from '../../services/storage.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const FORM_FIELDS = [
  { key: 'nom', label: 'Nom *', placeholder: 'NOM', autoComplete: 'family-name' },
  { key: 'postNom', label: 'Post-nom *', placeholder: 'Post-nom', autoComplete: 'additional-name' },
  { key: 'prenom', label: 'Prénom *', placeholder: 'Prénom', autoComplete: 'given-name' },
  {
    key: 'email',
    label: 'Adresse mail *',
    placeholder: 'prenom.nom@exemple.com',
    type: 'email',
    autoComplete: 'email',
  },
  {
    key: 'universite',
    label: 'Université ou institut *',
    placeholder: 'Université du Burundi',
    autoComplete: 'organization',
    full: true,
  },
  {
    key: 'departement',
    label: 'Département *',
    placeholder: 'Département d’informatique',
    full: true,
  },
];

function validate(values) {
  const errors = {};
  FORM_FIELDS.forEach(({ key, label }) => {
    if (String(values[key] || '').trim().length < 2) {
      errors[key] = `${label.replace(' *', '')} : 2 caractères minimum.`;
    }
  });
  if (!errors.email && !EMAIL_PATTERN.test(String(values.email).trim())) {
    errors.email = 'Saisissez une adresse mail valide.';
  }
  return errors;
}

export default function StudentProfile() {
  const { user } = useAuth();
  const attempt = getAttemptForUser(user.id);
  /* Après une réinitialisation, le dossier redevient saisissable même si une
     copie existe déjà : on ne verrouille que si le dossier est complet. */
  const [resetDone, setResetDone] = useState(false);
  const locked = Boolean(attempt) && !resetDone;

  const [values, setValues] = useState(() => ({ ...EMPTY_PROFILE, ...(getProfile(user.id) || {}) }));
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const complete = isProfileComplete(user.id);

  const update = (key) => (event) => {
    const { value } = event.target;
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSaved(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      const saved = await saveProfile(user.id, {
        nom: values.nom.trim(),
        postNom: values.postNom.trim(),
        prenom: values.prenom.trim(),
        email: values.email.trim(),
        universite: values.universite.trim(),
        departement: values.departement.trim(),
      });
      setValues((prev) => ({ ...prev, ...saved }));
      setSaved(true);
    } catch (error) {
      setErrors({ form: error.message || 'Enregistrement impossible.' });
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    const message = locked
      ? 'Votre épreuve a déjà été ouverte. Effacer le dossier ne lavera pas la copie : vous pourrez saisir de nouvelles informations, mais la copie reste inchangée.'
      : 'Effacer les six informations du dossier ? Vous pourrez les saisir à nouveau.';
    if (!window.confirm(message)) return;
    setBusy(true);
    try {
      await resetProfile(user.id);
      setValues({ ...EMPTY_PROFILE });
      setErrors({});
      setSaved(false);
      /* Le dossier redevient éditable : la saisie de nouvelles informations est
         autorisée, la copie et la note de l'épreuve restent inchangées. */
      setResetDone(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Espace étudiant
        </p>
        <h1 className="mt-2 font-heading text-2xl font-bold text-primary sm:text-3xl">
          Mon dossier d’inscription
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-primary/60">
          Ces informations sont obligatoires avant le début de l’épreuve. Elles sont reprises sur
          votre relevé de notes et transmises à l’administration.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold/15 text-primary">
              <IdCard size={19} />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-primary">Identité de l’étudiant</h2>
              <p className="text-xs text-primary/50">Tous les champs sont obligatoires.</p>
            </div>
          </div>

          {errors.form && (
            <p
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-700"
            >
              <Info size={15} className="mt-0.5 shrink-0" />
              {errors.form}
            </p>
          )}

          {saved && (
            <p
              role="status"
              className="mt-5 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-xs leading-relaxed text-green-800"
            >
              <CheckCircle size={15} className="mt-0.5 shrink-0" />
              Dossier enregistré. Vous pouvez maintenant commencer l’épreuve.
            </p>
          )}

          {locked ? (
            <div className="mt-6 space-y-4">
              <p className="flex items-start gap-2 rounded-lg bg-slate-50 px-4 py-3 text-xs leading-relaxed text-primary/60">
                <Lock size={14} className="mt-0.5 shrink-0 text-primary/40" />
                Votre épreuve a déjà été ouverte : le dossier n’est plus modifiable. Vous pouvez
                toutefois l’effacer ci-dessous pour saisir de nouvelles informations — la copie et
                la note resteront inchangées.
              </p>
              <dl className="grid gap-4 sm:grid-cols-2">
                {PROFILE_FIELDS.map(({ key, label }) => (
                  <div key={key}>
                    <dt className="text-[10px] font-semibold uppercase tracking-wide text-primary/40">
                      {label}
                    </dt>
                    <dd className="mt-0.5 break-words text-sm font-medium text-primary">
                      {getProfile(user.id)?.[key] || '—'}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap items-center gap-3 border-t border-primary/10 pt-5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                >
                  <RotateCcw size={14} /> Réinitialiser le dossier
                </button>
                <p className="text-[11px] leading-relaxed text-primary/45">
                  Efface les informations saisies afin de pouvoir recommencer la saisie.
                </p>
              </div>
            </div>
          ) : (
            <form className="mt-6 space-y-5" onSubmit={handleSubmit} noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                {FORM_FIELDS.map(({ key, label, placeholder, type = 'text', autoComplete, full }) => (
                  <div key={key} className={full ? 'sm:col-span-2' : undefined}>
                    <Field id={key} label={label} error={errors[key]}>
                      <input
                        id={key}
                        name={key}
                        type={type}
                        autoComplete={autoComplete}
                        value={values[key]}
                        onChange={update(key)}
                        aria-invalid={Boolean(errors[key])}
                        aria-describedby={errors[key] ? `${key}-error` : undefined}
                        className={inputClass(Boolean(errors[key]))}
                        placeholder={placeholder}
                      />
                    </Field>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-primary/10 pt-5">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save size={16} /> {busy ? 'Enregistrement…' : 'Enregistrer mon dossier'}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg border border-primary/15 px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RotateCcw size={15} /> Réinitialiser
                </button>
                <Link
                  to="/etudiant"
                  className="rounded-lg border border-primary/15 px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-slate-50"
                >
                  Retour au tableau de bord
                </Link>
              </div>
            </form>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Avatar size={44} />
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-bold text-primary">
                  {values.prenom || values.nom
                    ? [values.nom, values.postNom, values.prenom].filter(Boolean).join(' ')
                    : user.name}
                </p>
                <p className="truncate text-xs text-primary/45">{user.username}</p>
              </div>
            </div>

            <p className="mt-5 text-[10px] font-semibold uppercase tracking-wide text-primary/40">
              État du dossier
            </p>
            <ul className="mt-2 space-y-1.5">
              {PROFILE_FIELDS.map(({ key, label }) => {
                const filled = String(values[key] || '').trim().length > 0;
                return (
                  <li key={key} className="flex items-center gap-2 text-xs">
                    {filled ? (
                      <CheckCircle size={14} className="shrink-0 text-green-600" />
                    ) : (
                      <Circle size={14} className="shrink-0 text-primary/20" />
                    )}
                    <span className={filled ? 'text-primary/70' : 'text-primary/40'}>{label}</span>
                  </li>
                );
              })}
            </ul>

            {complete && !locked && (
              <Link
                to="/etudiant/examen"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <Timer size={16} /> Passer l’épreuve <ArrowRight size={15} />
              </Link>
            )}
          </section>

          <section className="rounded-xl border border-gold/30 bg-gold/10 p-6">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold text-primary">
              <Info size={15} /> Pourquoi ces informations ?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-primary/70">
              Le nom, le post-nom et le prénom figurent sur le relevé officiel. L’adresse mail
              permet à l’administration de vous transmettre votre note. L’université et le
              département identifient votre promotion.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
