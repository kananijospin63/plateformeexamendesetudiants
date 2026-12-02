export const SITE_NAME = 'Programmation, Algorithmique et Structures de données';

// Liens publics : uniquement Accueil et Contact.
// La connexion est accessible via l'icône utilisateur de la Navbar.
export const NAV_LINKS = [
  { label: 'Accueil', to: '/' },
  { label: 'Contact', to: '/contact' },
];

export const LOGIN_PATH = '/connexion';

// Coordonnées affichées sur la page Contact.
export const CONTACT_INFO = {
  email: 'kananijospin63@gmail.com',
  phone: '+257 79490806',
  address: 'Gihosha, Bujumbura, Burundi',
  hours: 'Du lundi au vendredi, 8h30 – 17h30',
};

export const CONTACT_SUBJECTS = [
  'Question générale',
  'Problème technique',
  'Demande d’accès à un examen',
  'Autre demande',
];

// Arguments affichés dans le panneau de la page de connexion.
export const LOGIN_HIGHLIGHTS = [
  'Épreuve chronométrée : 25 minutes par étudiant',
  'Une seule tentative, réinitialisable par l’administration',
  'Note et relevé publiés par l’administrateur',
];
