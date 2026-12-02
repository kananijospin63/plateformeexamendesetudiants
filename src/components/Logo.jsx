import { Link } from 'react-router-dom';
import { SITE_NAME } from '../utils/constants.js';

export default function Logo({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label={`${SITE_NAME} - Accueil`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white p-1 shadow-sm">
        <img src="/images/logo.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
      </span>
      {!compact && (
        <span className="hidden max-w-[15rem] font-heading text-sm font-bold uppercase leading-tight tracking-wide text-white sm:block lg:max-w-none lg:text-base">
          Programmation<span className="text-gold">,</span> Algorithmique et Structures de données
        </span>
      )}
    </Link>
  );
}
