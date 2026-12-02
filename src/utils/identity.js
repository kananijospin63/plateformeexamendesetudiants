import { findUserById, getProfile, isProfileComplete } from '../services/storage.js';

/**
 * Identité affichée d'un étudiant : le dossier saisi avant l'épreuve fait foi,
 * avec repli sur le compte lorsque le dossier n'est pas encore complété.
 * Les comptes proviennent de l'API (cache mémoire).
 */
export function getStudentIdentity(userId) {
  const user = findUserById(userId);
  const profile = getProfile(userId);
  const fullName = profile
    ? [profile.nom, profile.postNom, profile.prenom]
        .map((part) => String(part || '').trim())
        .filter(Boolean)
        .join(' ')
    : '';

  return {
    user,
    profile,
    complete: isProfileComplete(userId),
    displayName: fullName || user?.name || 'Étudiant',
    email: profile?.email || user?.email || '',
    universite: profile?.universite || '',
    departement: profile?.departement || '',
  };
}
