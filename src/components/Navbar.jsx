import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X, User } from 'lucide-react';
import Logo from './Logo.jsx';
import { NAV_LINKS, LOGIN_PATH } from '../utils/constants.js';
import { useAuth } from '../context/AuthContext.js';

const linkClass = ({ isActive }) =>
  `text-sm font-medium transition-colors hover:text-gold ${
    isActive ? 'text-gold' : 'text-white'
  }`;

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  const spacePath = user?.role === 'admin' ? '/admin' : '/etudiant';

  return (
    <header className="sticky top-0 z-50 bg-primary/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <div className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map(({ label, to }) => (
            <NavLink key={to} to={to} end className={linkClass}>
              {label}
            </NavLink>
          ))}
          {user ? (
            <Link
              to={spacePath}
              className="inline-flex items-center gap-2 rounded-full border border-gold px-3.5 py-1.5 text-xs font-semibold text-gold transition-colors hover:bg-gold hover:text-primary"
            >
              <User size={15} /> Mon espace
            </Link>
          ) : (
            <Link
              to={LOGIN_PATH}
              aria-label="Connexion"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gold text-gold transition-colors hover:bg-gold hover:text-primary"
            >
              <User size={18} />
            </Link>
          )}
        </div>

        <button
          type="button"
          className="text-white md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={open}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {open && (
        <div className="animate-fade-in border-t border-white/10 px-4 pb-4 md:hidden">
          <div className="flex flex-col gap-4 pt-4">
            {NAV_LINKS.map(({ label, to }) => (
              <NavLink key={to} to={to} end className={linkClass} onClick={() => setOpen(false)}>
                {label}
              </NavLink>
            ))}
            <Link
              to={user ? spacePath : LOGIN_PATH}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 text-sm font-medium text-gold"
            >
              <User size={18} /> {user ? 'Mon espace' : 'Connexion'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
