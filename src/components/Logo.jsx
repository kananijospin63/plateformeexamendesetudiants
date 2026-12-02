import { Link } from 'react-router-dom';
import { SITE_NAME } from '../utils/constants.js';

export default function Logo({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label={`${SITE_NAME} - Accueil`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white p-1 shadow-sm">
        <img src="/images/logo.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
      </span>
      {!compact && (
        <span className="font-heading text-sm font-bold uppercase leading-tight tracking-wide text-white sm:text-base">
          Programmation <span className="text-gold">&amp;</span> Algorithmique
        </span>
      )}
    </Link>
  );
}
