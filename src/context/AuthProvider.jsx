import { useEffect, useMemo, useState } from 'react';
import { AuthContext } from './AuthContext.js';
import {
  authenticate,
  clearSession,
  getSessionUser,
  restoreSession,
} from '../services/storage.js';
import { setUnauthorizedHandler } from '../services/api.js';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getSessionUser());
  /* `ready` = la session a été vérifiée auprès de l'API (sinon on affiche un écran de garde). */
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;

    /* Session expirée côté serveur : on nettoie l'état local. */
    setUnauthorizedHandler(() => {
      if (alive) setUser(null);
    });

    restoreSession()
      .then((restored) => {
        if (alive) setUser(restored);
      })
      .catch(() => {
        if (alive) setUser(null);
      })
      .finally(() => {
        if (alive) setReady(true);
      });

    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      async login(identifier, password) {
        const found = await authenticate(identifier, password);
        if (found) setUser(found);
        return found;
      },
      logout() {
        clearSession();
        setUser(null);
      },
    }),
    [user, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
