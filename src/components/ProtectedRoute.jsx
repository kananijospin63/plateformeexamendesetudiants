import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

export default function ProtectedRoute({ role, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  /* Au rechargement, la session est revérifiée auprès de l'API :
     on attend le résultat avant de rediriger vers la connexion. */
  if (!ready) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-primary/50">
        <Loader2 size={26} className="animate-spin" />
        <p className="text-sm">Vérification de votre session…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/connexion" state={{ from: location.pathname }} replace />;
  }

  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/etudiant'} replace />;
  }

  return children;
}
