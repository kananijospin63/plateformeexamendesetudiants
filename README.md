# Programmation & Algorithmique — Plateforme d'examens en ligne

React + Vite + Tailwind CSS 3 + React Router DOM + Lucide React + jsPDF + SheetJS.

```bash
npm install
npm run dev      # développement
npm run build    # build de production
npm run lint
```

## Routes

| Route | Accès | Contenu |
|---|---|---|
| `/` | public | Accueil |
| `/contact` | public | Formulaire de contact et coordonnées |
| `/connexion` | public | Connexion (redirige selon le rôle) |
| `/etudiant` | étudiant | Tableau de bord, consignes, barème |
| `/etudiant/profil` | étudiant | Dossier d'inscription (obligatoire avant l'épreuve) |
| `/etudiant/examen` | étudiant | Épreuve chronométrée (25 min) |
| `/etudiant/releve` | étudiant | Relevé de notes — visible après publication par l'administrateur |
| `/admin` | administrateur | Suivi de l'épreuve, exports PDF/Excel |
| `/admin/copies` | administrateur | Historique des copies |
| `/admin/copie/:id` | administrateur | Détail d'une copie |
| `/admin/corrige` | administrateur | Corrigé officiel des 25 questions |

Les routes `/etudiant/*` et `/admin/*` sont protégées par `ProtectedRoute` (session + rôle).

## Comptes

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Administrateur | `Admin` (ou `admin@prog-algo.edu`) | `admin2026` |
| Étudiant 1 | `Etudiant1` | `2620` |
| Étudiant 2 | `Etudiant2` | `2620` |

La connexion se fait par identifiant (insensible à la casse) ; l'administration peut aussi utiliser son e-mail.
Les comptes se modifient dans `src/data/users.js`.

## L'épreuve

- 25 questions à choix multiple, une seule bonne réponse, 4 propositions.
- 25 minutes par étudiant, chronomètre individuel démarré au premier clic.
- 0,2 point par bonne réponse, note sur 5 (formule : `note = bonnes réponses × 0,2`).
- Répartition : langage C (Q1–8), algorithmique et structures de données (Q9–16), Java (Q17–25).
- **Réponse obligatoire** : impossible de passer à la question suivante sans avoir répondu à la
  question courante (voir « Contrôle de navigation pendant l'épreuve »).
- Réponses enregistrées au fil de la saisie, reprise possible après rechargement.
- Soumission automatique à l'expiration du temps ; **une seule tentative par étudiant**.
- La note reste confidentielle après la soumission : elle est **publiée par l'administrateur**.
- Seul l'administrateur peut **réinitialiser** une copie pour autoriser un nouveau passage.

## Dossier étudiant

Avant d'ouvrir l'épreuve, l'étudiant doit renseigner six informations sur `/etudiant/profil` :
nom, post-nom, prénom, adresse mail, université ou institut, département. Le dossier est
enregistré dans `localStorage` (`pea.v1.profiles`) et repris sur le relevé, les exports et le
tableau de bord administrateur. Il n'est plus modifiable une fois l'épreuve ouverte.

## Publication des résultats

1. L'étudiant dépose sa copie → la note est calculée mais reste masquée (`published: false`).
2. L'étudiant voit « Copie transmise » et une chronologie d'attente ; ni note ni corrigé.
3. L'administrateur clique sur **Publier** (tableau de bord ou détail de la copie) → `published: true`.
4. Le relevé, le corrigé et les exports deviennent accessibles à l'étudiant.
   L'administrateur peut aussi **retirer** la publication.

### Corrigé

Le corrigé transmis comportait deux incohérences, rectifiées après vérification de l'énoncé :

- **Question 8** (`&&`) : le tableau indiquait D, la bonne réponse est **B — ET logique**.
- **Question 18** (commentaires Java) : absente du tableau, la bonne réponse est **B**.

Les réponses retenues sont dans `src/data/questions.js` (champ `answer`) et rappelées sur la page `/admin/corrige`.

## Exports

- **PDF** (jsPDF + autoTable) : relevé collectif (statuts, publication, temps, notes, répartition par partie, synthèse) et **relevé individuel complet**.
- **Excel** (SheetJS) : classeur à trois feuilles — `Synthèse` (avec université, département et date de publication), `Détail par question`, `Corrigé`.

Le **relevé individuel** (`/admin/copie/:id` → « Relevé PDF complet ») est organisé en **deux parties** :

1. **Informations de l'étudiant** : nom, post-nom, prénom, adresse mail, université ou institut, département.
2. **Note générale sur 10** : bandeau en haut de page — théorie + pratique ramenées sur 10
   (`note générale = (théorie + pratique) × 10 / (barème théorique + barème pratique)`).
3. **Partie théorique** : bannière `PARTIE I`, questions répondues, questions échouées, sans réponse,
   temps utilisé, date de soumission, note sur 5, puis le **détail des 25 questions** (réponse de
   l'étudiant, bonne réponse, résultat **« Reçu » / « Échec »**).
4. **Partie pratique** (nouvelle page) : bannière `PARTIE II`, puis **chaque question saisie
   manuellement avec sa note et la capture d'écran correspondante**.
5. **Synthèse** : théorie, pratique, note générale sur 10.

Les bibliothèques sont chargées dynamiquement : elles ne sont téléchargées qu'au premier export.

## Note générale sur 10

Le bandeau **« Note générale »** (`src/components/ScoreHeadline.jsx`) s'affiche en grand tout en
haut du relevé, côté étudiant comme côté administrateur.

- **Partie théorique** : la note automatique du questionnaire, sur 5.
- **Partie pratique** : la somme des notes saisies à la main, sur le barème cumulé de ces notes.
- **Note générale** : `(théorie + pratique) × 10 / (5 + barème pratique)`.

Une note manuelle s'écrit `valeur / barème` (par exemple `1,5 / 2`). Une note **sans barème** est
comptée sur elle-même (`1,5` → `1,5 / 1,5`) : le barème est calé sur la note saisie. Une saisie
invalide (`15 / 2`, `abc`) est refusée à la saisie. Tant qu'aucune note pratique chiffrée n'existe,
la note générale reste affichée « — » : le total théorique seul ne suffit pas à la calculer.

## Réinitialisation du dossier d'inscription

Les six informations du dossier (nom, post-nom, prénom, adresse mail, université, département)
peuvent être effacées pour recommencer la saisie :

- **côté étudiant** : bouton « Réinitialiser le dossier » sur `/etudiant/profil`, et lien
  « Réinitialiser » sur la carte « Mon dossier » du tableau de bord ;
- **côté administration** : bouton « Réinitialiser le dossier » dans l'en-tête « Dossier
  d'inscription » de `/admin/copie/:id`.

La réinitialisation **efface uniquement les informations saisies** : la copie, les réponses et la
note ne sont pas modifiées. Une confirmation est demandée dans tous les cas ; côté étudiant, le
message précise que la copie ne sera pas effacée par cette action.

**Après une réinitialisation, le formulaire redevient immédiatement éditable** (les six champs
vides), même si l'étudiant a déjà passé son épreuve : il peut saisir de nouvelles informations.
Le bouton « Passer l'épreuve » n'apparaît de nouveau qu'une fois le dossier complet.

## Libellé des résultats

La colonne « Résultat » du relevé (en ligne et dans le PDF/Excel) utilise les mots **« Reçu »**
et **« Échec »**, et non plus « Correct » / « Faux ».

## Contrôle de navigation pendant l'épreuve

On ne peut pas passer à la question suivante sans avoir répondu à la question courante :

- le bouton **Suivant** et les sauts directs dans la grille de navigation sont bloqués ;
- un bandeau rouge indique « Répondez à la question N avant de passer à la suivante » ;
- le message disparaît dès qu'une réponse est sélectionnée ;
- revenir en arrière sur une question déjà répondue reste autorisé.

Le chronomètre continue de tourner : le blocage porte sur la navigation, pas sur le temps.

## Compléments du relevé

Dans le détail d'une copie, le bloc « Compléments du relevé » permet à l'administrateur de :

- **ajouter des questions pratiques** (libellé + note obtenue, par exemple « Écrire un programme
  en C » → `1,5 / 2`), avec suppression ligne par ligne et affichage du total pratique ;
- **joindre des captures d'écran** (PNG, JPEG, WebP…), compressées en JPEG 1600 px max. avant
  stockage, avec vignettes et suppression.

Une capture peut être ajoutée seule, ou en même temps qu'une question : le formulaire de
question rempli est alors enregistré automatiquement avec la capture.

Ces compléments sont enregistrés avec la copie (`pea.v1.extras`) et repris dans le PDF téléchargé
et dans la partie pratique du relevé en ligne. Le stockage local est plafonné à ~3,6 Mo : un
message invite à supprimer une capture si la limite est atteinte. Ils sont automatiquement effacés
lorsque l'administrateur réinitialise la copie de l'étudiant.

## Persistance

Pas de backend : `src/services/storage.js` encapsule tout l'accès aux données dans `localStorage`
(clés `pea.v1.session`, `pea.v1.attempts`, `pea.v1.profiles` et `pea.v1.extras`). Il suffira de
remplacer ce module par des appels API lorsqu'une base de données sera disponible — les composants
n'accèdent jamais au stockage directement.

Les mots de passe sont en clair dans `src/data/users.js` : c'est acceptable pour une démonstration,
pas pour une mise en production.

## Structure

```
src/
  components/   Avatar, AdminExtras, Button, Field, FeatureCard, PageHero, SectionHeading,
                ResultDetail, ScoreHeadline (note générale /10), PracticalPart (partie pratique),
                ProtectedRoute, Logo, Navbar, Footer
  context/      AuthContext (contexte), AuthProvider (état de session)
  data/         questions.js (25 questions, parties, barème), users.js (comptes)
  layouts/      PublicLayout, DashboardLayout (navigation latérale)
  pages/        Home, Contact, Login, NotFound
                student/  StudentDashboard, StudentProfile, Exam, StudentResult
                admin/    AdminDashboard, AdminCopies, AdminCopyDetail, AdminCorrige
  routes/       AppRoutes
  services/     storage.js (session, dossiers, tentatives, publication, compléments)
  utils/        constants, form, identity, image (compression), scoring, exports (PDF/Excel)
```

## Images

`public/images/logo.png` sert de logo (navbar, connexion, navigation latérale) et
`public/images/profil.png` d'avatar par défaut pour tous les utilisateurs.

## Coordonnées

Page Contact : `kananijospin63@gmail.com` — `+257 79490806` — Gihosha, Bujumbura, Burundi —
du lundi au vendredi, 8h30 – 17h30.
