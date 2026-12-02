import { ArrowRight } from 'lucide-react';
import Button from '../components/Button.jsx';

export default function NotFound() {
  return (
    <section className="relative flex flex-1 items-center overflow-hidden bg-primary">
      <div className="absolute inset-0 bg-grid" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-3xl px-4 py-20 text-center sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Erreur 404</p>
        <p
          className="mt-4 font-heading text-7xl font-extrabold leading-none text-white/10 sm:text-8xl"
          aria-hidden="true"
        >
          404
        </p>
        <h1 className="mt-2 font-heading text-2xl font-bold text-white sm:text-3xl">
          Cette page n’existe pas
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-white/60">
          Le lien est peut-être obsolète, ou la page a été déplacée. Revenez à l’accueil ou
          contactez le secrétariat si vous cherchiez une session d’examen.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button to="/">
            Retour à l’accueil <ArrowRight size={16} />
          </Button>
          <Button to="/contact" variant="outline">
            Nous contacter
          </Button>
        </div>
      </div>
    </section>
  );
}
