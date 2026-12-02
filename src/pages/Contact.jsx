import { useState } from 'react';
import { CheckCircle, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Field from '../components/Field.jsx';
import Button from '../components/Button.jsx';
import { inputClass } from '../utils/form.js';
import { CONTACT_INFO, CONTACT_SUBJECTS } from '../utils/constants.js';

const EMPTY_FORM = {
  name: '',
  email: '',
  subject: CONTACT_SUBJECTS[0],
  message: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(values) {
  const errors = {};

  if (values.name.trim().length < 2) {
    errors.name = 'Indiquez votre nom complet (2 caractères minimum).';
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Saisissez une adresse e-mail valide.';
  }
  if (values.message.trim().length < 10) {
    errors.message = 'Détaillez votre demande (10 caractères minimum).';
  }

  return errors;
}

const INFO_ITEMS = [
  { icon: Mail, label: 'E-mail', value: CONTACT_INFO.email, href: `mailto:${CONTACT_INFO.email}` },
  {
    icon: Phone,
    label: 'Téléphone',
    value: CONTACT_INFO.phone,
    href: `tel:${CONTACT_INFO.phone.replace(/\s/g, '')}`,
  },
  { icon: MapPin, label: 'Adresse', value: CONTACT_INFO.address },
  { icon: Clock, label: 'Horaires', value: CONTACT_INFO.hours },
];

export default function Contact() {
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

  const update = (key) => (event) => {
    const { value } = event.target;
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSent(true);
  };

  const resetForm = () => {
    setValues(EMPTY_FORM);
    setErrors({});
    setSent(false);
  };

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Écrire au secrétariat"
        description="Une question sur une session d’examen, un identifiant perdu ou un problème technique pendant la composition ? Utilisez le formulaire ou les coordonnées ci-dessous."
      />

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Formulaire */}
          <div className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm sm:p-8">
            {sent ? (
              <div className="flex flex-col items-start" role="status" aria-live="polite">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
                  <CheckCircle size={24} />
                </span>
                <h2 className="mt-5 font-heading text-xl font-bold text-primary">
                  Message bien reçu
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-primary/70">
                  Merci {values.name.trim().split(' ')[0]}. Votre demande a été enregistrée sous
                  l’objet «&nbsp;{values.subject}&nbsp;». Une réponse sera envoyée à{' '}
                  <span className="font-medium text-primary">{values.email}</span> sous 48 heures
                  ouvrées.
                </p>
                <Button variant="primary" className="mt-6" onClick={resetForm}>
                  Écrire un autre message
                </Button>
              </div>
            ) : (
              <>
                <h2 className="font-heading text-xl font-bold text-primary">
                  Formulaire de contact
                </h2>
                <p className="mt-1.5 text-sm text-primary/60">
                  Les champs marqués d’un astérisque sont obligatoires.
                </p>

                <form className="mt-6 space-y-5" onSubmit={handleSubmit} noValidate>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="name" label="Nom complet *" error={errors.name}>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={values.name}
                        onChange={update('name')}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'name-error' : undefined}
                        className={inputClass(Boolean(errors.name))}
                        placeholder="Prénom Nom"
                      />
                    </Field>

                    <Field id="email" label="Adresse e-mail *" error={errors.email}>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={values.email}
                        onChange={update('email')}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'email-error' : undefined}
                        className={inputClass(Boolean(errors.email))}
                        placeholder="prenom.nom@etu.edu"
                      />
                    </Field>
                  </div>

                  <Field id="subject" label="Objet">
                    <select
                      id="subject"
                      name="subject"
                      value={values.subject}
                      onChange={update('subject')}
                      className={inputClass(false)}
                    >
                      {CONTACT_SUBJECTS.map((subject) => (
                        <option key={subject} value={subject}>
                          {subject}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field
                    id="message"
                    label="Message *"
                    error={errors.message}
                    hint={`${values.message.trim().length} caractère(s) — 10 minimum.`}
                  >
                    <textarea
                      id="message"
                      name="message"
                      rows={6}
                      value={values.message}
                      onChange={update('message')}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'message-error' : undefined}
                      className={`${inputClass(Boolean(errors.message))} resize-y`}
                      placeholder="Décrivez votre demande : module concerné, date de la session, message d’erreur…"
                    />
                  </Field>

                  <div className="flex flex-wrap items-center gap-4">
                    <Button type="submit" variant="primary">
                      Envoyer le message <Send size={16} />
                    </Button>
                    <p className="text-xs text-primary/45">Réponse sous 48 heures ouvrées.</p>
                  </div>
                </form>

                <p className="mt-6 border-t border-primary/10 pt-4 text-xs leading-relaxed text-primary/40">
                  Formulaire de démonstration : la transmission par e-mail sera activée lors de la
                  mise en ligne de la plateforme.
                </p>
              </>
            )}
          </div>

          {/* Coordonnées */}
          <aside className="space-y-4">
            <div className="rounded-xl border border-primary/10 bg-slate-50 p-6">
              <h2 className="font-heading text-base font-bold text-primary">
                Coordonnées du secrétariat
              </h2>
              <ul className="mt-5 space-y-5">
                {INFO_ITEMS.map(({ icon: Icon, label, value, href }) => (
                  <li key={label} className="flex gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-gold shadow-sm">
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-primary/45">
                        {label}
                      </p>
                      {href ? (
                        <a
                          href={href}
                          className="break-words text-sm font-medium text-primary transition-colors hover:text-gold"
                        >
                          {value}
                        </a>
                      ) : (
                        <p className="text-sm font-medium leading-relaxed text-primary">{value}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-gold/30 bg-gold/10 p-6">
              <h2 className="font-heading text-sm font-bold text-primary">Pendant une épreuve</h2>
              <p className="mt-2 text-sm leading-relaxed text-primary/70">
                En cas d’incident technique, ne fermez pas la page : signalez-le immédiatement au
                surveillant. La session reste enregistrée côté serveur.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
