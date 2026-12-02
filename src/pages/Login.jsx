import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle,
  Eye,
  EyeOff,
  Info,
  Lock,
  Shield,
  User,
} from 'lucide-react';
import Field from '../components/Field.jsx';
import Button from '../components/Button.jsx';
import Avatar from '../components/Avatar.jsx';
import { inputClass } from '../utils/form.js';
import { useAuth } from '../context/AuthContext.js';
import { LOGIN_HIGHLIGHTS, SITE_NAME } from '../utils/constants.js';

/* Les comptes de démonstration ne sont proposés qu'en développement :
   en production, aucun mot de passe n'est exposé dans le bundle.
   Les comptes réels sont ceux du script de seed (server/prisma/seed.js). */
const SHOW_DEMO_ACCOUNTS = import.meta.env.DEV;

const DEMO_ACCOUNTS = [
  { username: 'Admin', password: 'admin2026', role: 'admin' },
  { username: 'Etudiant1', password: '2620', role: 'student' },
  { username: 'Etudiant2', password: '2620', role: 'student' },
];

function validate(values) {
  const errors = {};

  if (values.identifier.trim().length < 3) {
    errors.identifier = 'Saisissez l’identifiant fourni par le département.';
  }
  if (values.password.length < 4) {
    errors.password = 'Le mot de passe comporte au moins 4 caractères.';
  }

  return errors;
}

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [forgot, setForgot] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/etudiant'} replace />;
  }

  const update = (key) => (event) => {
    const { value } = event.target;
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };

  const fillAccount = (account) => {
    setValues({ identifier: account.username, password: account.password });
    setErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate(values);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setBusy(true);
    setErrors({});
    let found = null;
    try {
      found = await login(values.identifier, values.password);
    } catch (error) {
      /* Panne réseau ou domaine non autorisé : le serveur n'a pas répondu,
         inutile d'accuser les identifiants. */
      setErrors({
        form:
          error?.message ||
          'Connexion impossible pour le moment. Vérifiez votre connexion puis réessayez.',
      });
      return;
    } finally {
      setBusy(false);
    }

    if (!found) {
      setErrors({ form: 'Identifiant ou mot de passe incorrect. Vérifiez vos accès.' });
      return;
    }

    const fallback = found.role === 'admin' ? '/admin' : '/etudiant';
    const target = location.state?.from;
    const allowed =
      target &&
      ((found.role === 'admin' && target.startsWith('/admin')) ||
        (found.role === 'student' && target.startsWith('/etudiant')));

    navigate(allowed ? target : fallback, { replace: true });
  };

  return (
    <section className="bg-slate-50 py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-lg">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            {/* Panneau d'information */}
            <div className="relative hidden overflow-hidden bg-primary p-8 text-white lg:block">
              <div className="absolute inset-0 bg-grid" aria-hidden="true" />
              <div
                className="absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-gold/10 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative flex h-full flex-col">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1.5">
                  <img
                    src="/images/logo.png"
                    alt=""
                    width={32}
                    height={32}
                    className="h-8 w-8 object-contain"
                  />
                </span>
                <h2 className="mt-6 font-heading text-xl font-bold leading-snug">
                  Espace étudiant
                  <span className="mt-1 block text-sm font-medium uppercase tracking-wider text-gold">
                    {SITE_NAME}
                  </span>
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-white/65">
                  Connectez-vous pour composer votre épreuve et consulter votre relevé de notes.
                </p>

                <ul className="mt-8 space-y-3">
                  {LOGIN_HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-white/75">
                      <CheckCircle size={16} className="mt-0.5 shrink-0 text-gold" />
                      {item}
                    </li>
                  ))}
                </ul>

                <div className="mt-auto flex items-start gap-2 border-t border-white/10 pt-5 text-xs text-white/45">
                  <Shield size={14} className="mt-0.5 shrink-0" />
                  Toute tentative de connexion est journalisée.
                </div>
              </div>
            </div>

            {/* Formulaire */}
            <div className="p-6 sm:p-10">
              <h1 className="animate-slide-up font-heading text-2xl font-bold text-primary">
                Connexion
              </h1>
              <p className="mt-2 text-sm text-primary/60">
                Utilisez les identifiants transmis par le secrétariat du département.
              </p>

              <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
                <Field id="identifier" label="Identifiant" error={errors.identifier}>
                  <div className="relative">
                    <User
                      size={16}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary/35"
                    />
                    <input
                      id="identifier"
                      name="identifier"
                      type="text"
                      autoComplete="username"
                      value={values.identifier}
                      onChange={update('identifier')}
                      aria-invalid={Boolean(errors.identifier)}
                      aria-describedby={errors.identifier ? 'identifier-error' : undefined}
                      className={`${inputClass(Boolean(errors.identifier))} pl-9`}
                      placeholder="Etudiant1"
                    />
                  </div>
                </Field>

                <Field id="password" label="Mot de passe" error={errors.password}>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary/35"
                    />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={values.password}
                      onChange={update('password')}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? 'password-error' : undefined}
                      className={`${inputClass(Boolean(errors.password))} px-9`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                      }
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-primary/40 transition-colors hover:bg-primary/5 hover:text-primary"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </Field>

                {errors.form && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                  >
                    {errors.form}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label htmlFor="remember" className="flex cursor-pointer items-center gap-2">
                    <input
                      id="remember"
                      name="remember"
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                      className="h-4 w-4 rounded border-primary/25 text-primary accent-amber-500"
                    />
                    <span className="text-sm text-primary/70">Se souvenir de moi</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgot((v) => !v)}
                    className="text-sm font-medium text-primary/60 underline-offset-4 transition-colors hover:text-gold hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>

                {forgot && (
                  <p className="flex gap-2 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-primary/65">
                    <Info size={14} className="mt-0.5 shrink-0 text-gold" />
                    <span>
                      La réinitialisation se fait auprès du secrétariat. Écrivez-nous depuis la page{' '}
                      <Link to="/contact" className="font-semibold text-primary underline">
                        Contact
                      </Link>{' '}
                      en précisant votre numéro d’étudiant.
                    </span>
                  </p>
                )}

                <Button type="submit" variant="primary" className="w-full" disabled={busy}>
                  {busy ? 'Connexion…' : 'Se connecter'} <ArrowRight size={16} />
                </Button>
              </form>

              {SHOW_DEMO_ACCOUNTS && (
                <div className="mt-6 rounded-lg border border-dashed border-primary/15 bg-slate-50/70 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary/45">
                    Comptes de démonstration
                  </p>
                  <ul className="mt-2 space-y-1">
                    {DEMO_ACCOUNTS.map((account) => (
                      <li key={account.username}>
                        <button
                          type="button"
                          onClick={() => fillAccount(account)}
                          className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-white"
                        >
                          <Avatar size={28} />
                          <span className="min-w-0 flex-1">
                            <span className="block font-mono text-[11px] font-semibold text-primary/80">
                              {account.username}
                            </span>
                            <span className="block text-[11px] text-primary/45">
                              {account.role === 'admin' ? 'Administrateur' : 'Étudiant'} · mot de
                              passe {account.password}
                            </span>
                          </span>
                          <span className="shrink-0 rounded bg-primary/5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary/50">
                            Pré-remplir
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mt-5 text-center text-xs text-primary/50">
                Pas encore d’identifiants ?{' '}
                <Link to="/contact" className="font-semibold text-primary hover:text-gold">
                  Contactez le secrétariat
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
