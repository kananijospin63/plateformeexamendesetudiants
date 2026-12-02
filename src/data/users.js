// Comptes de la plateforme (démonstration — pas de backend).
// Les deux étudiants passent le même examen, chacun avec son propre chronomètre.
// Connexion par identifiant (ou par e-mail pour l'administration).

export const ROLES = {
  STUDENT: 'student',
  ADMIN: 'admin',
};

export const USERS = [
  {
    id: 'u-admin',
    username: 'Admin',
    name: 'Administration',
    email: 'admin@prog-algo.edu',
    password: 'admin2026',
    role: ROLES.ADMIN,
  },
  {
    id: 'u-etu-1',
    username: 'Etudiant1',
    name: 'Étudiant 1',
    email: '',
    password: '2620',
    role: ROLES.STUDENT,
  },
  {
    id: 'u-etu-2',
    username: 'Etudiant2',
    name: 'Étudiant 2',
    email: '',
    password: '2620',
    role: ROLES.STUDENT,
  },
];

export const STUDENTS = USERS.filter((user) => user.role === ROLES.STUDENT);

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

/** Retrouve un compte par identifiant (ou par e-mail, insensible à la casse). */
export function findUserByIdentifier(identifier) {
  const value = normalize(identifier);
  if (!value) return null;
  return (
    USERS.find((user) => normalize(user.username) === value || normalize(user.email) === value) ||
    null
  );
}

export function findUserById(id) {
  return USERS.find((user) => user.id === id) || null;
}
