import { useMemo, useState } from 'react';
import { AuthContext } from './AuthContext.js';
import { authenticate, clearSession, getSessionUser, setSession } from '../services/storage.js';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getSessionUser());

  const value = useMemo(
    () => ({
      user,
      login(identifier, password) {
        const found = authenticate(identifier, password);
        if (found) {
          setSession(found);
          setUser(found);
        }
        return found;
      },
      logout() {
        clearSession();
        setUser(null);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
