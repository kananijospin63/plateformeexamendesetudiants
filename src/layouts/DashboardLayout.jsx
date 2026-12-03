import { useState } from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  FileText,
  FileUp,
  IdCard,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Timer,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { EXAM } from '../data/questions.js';
import { getStudentIdentity } from '../utils/identity.js';
import Avatar from '../components/Avatar.jsx';

const STUDENT_NAV = [
  { to: '/etudiant', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/etudiant/profil', label: 'Mon dossier', icon: IdCard },
  { to: '/etudiant/examen', label: 'Passer l’épreuve', icon: Timer },
  { to: '/etudiant/releve', label: 'Mon relevé', icon: FileText },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/admin/corrige', label: 'Corrigé officiel', icon: ShieldCheck },
  { to: '/admin/copies', label: 'Copies des étudiants', icon: ClipboardList },
  { to: '/admin/tp', label: 'Travaux pratiques', icon: FileUp },
];

function BrandMark({ size = 32 }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-lg bg-white p-1"
      style={{ width: size, height: size }}
    >
      <img src="/images/logo.png" alt="" className="h-full w-full object-contain" />
    </span>
  );
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : STUDENT_NAV;
  const displayName = isAdmin ? user?.name : getStudentIdentity(user?.id).displayName;

  const handleLogout = () => {
    logout();
    navigate('/connexion', { replace: true });
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-primary text-white">
      <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
        <BrandMark size={32} />
        <span className="font-heading text-[11px] font-bold uppercase leading-tight tracking-wide">
          Programmation<span className="text-gold">,</span> Algorithmique et Structures de données
        </span>
      </div>

      <div className="px-5 pt-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
          {isAdmin ? 'Administration' : 'Espace étudiant'}
        </p>
        <p className="mt-1 text-xs text-white/45">{EXAM.durationMinutes} min · {EXAM.questionCount} questions</p>
      </div>

      <nav className="mt-5 flex-1 space-y-1 px-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-white/10 text-gold' : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-white/50 transition-colors hover:bg-white/5 hover:text-white"
        >
          ← Retour au site public
        </Link>
        <div className="mt-2 flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5">
          <Avatar size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{displayName}</p>
            <p className="truncate text-[11px] text-white/45">
              {isAdmin ? 'Administrateur' : 'Étudiant'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Se déconnecter"
            title="Se déconnecter"
            className="flex h-7 w-7 items-center justify-center rounded-md text-white/50 transition-colors hover:bg-white/10 hover:text-gold"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{sidebar}</aside>

      {/* Barre mobile */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-primary px-4 text-white lg:hidden">
        <Link to={isAdmin ? '/admin' : '/etudiant'} className="flex items-center gap-2">
          <BrandMark size={32} />
          <span className="font-heading text-[11px] font-bold uppercase tracking-wide">
            Prog<span className="text-gold">,</span> Algo <span className="text-gold">&amp;</span> Structures
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir le menu"
          className="rounded-md p-1.5 hover:bg-white/10"
        >
          <Menu size={22} />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-primary/60 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 left-0 w-72 animate-fade-in shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer le menu"
              className="absolute right-2 top-2 z-10 rounded-md p-1.5 text-white/60 hover:bg-white/10"
            >
              <X size={18} />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
