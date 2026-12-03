# Programmation, Algorithmique et Structures de données — Plateforme d'examens en ligne

React + Vite + Tailwind CSS 3 + React Router DOM + Lucide React + jsPDF + SheetJS.

**Frontend** (React) · **API** (Express + Prisma + PostgreSQL) · **Base de données** (Neon).

```bash
# Frontend
npm install
npm run dev      # développement (http://localhost:5173)
npm run build    # build de production
npm run lint

# API
cd server
npm install
npm run prisma:generate
npm run prisma:push
npm run seed
npm run dev      # http://localhost:4000
npm run test:api # test de bout en bout de l'API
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
| `/admin/tp` | administrateur | Travaux pratiques : dépôt des PDF, notes du TP, total du cours |
| `/admin/tp/:userId` | administrateur | Correction du TP au crayon / à la gomme, note sur 10 |
| `/admin/corrige` | administrateur | Corrigé officiel des 25 questions |

Les routes `/etudiant/*` et `/admin/*` sont protégées par `ProtectedRoute` (session + rôle).

## Comptes

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Administrateur | `Admin` (ou `admin@prog-algo.edu`) | `admin2026` |
| Étudiant 1 | `Etudiant1` | `2620` |
| Étudiant 2 | `Etudiant2` | `2620` |

La connexion se fait par identifiant (insensible à la casse) ; l'administration peut aussi utiliser son e-mail.

Les comptes sont stockés en base avec un hash **bcrypt** (`server/prisma/seed.js`). Les mots de passe
ci-dessus sont ceux du script de seed ; ils peuvent être personnalisés avec les variables
`SEED_ADMIN_PASSWORD` et `SEED_STUDENT_PASSWORD`. Le bloc d'aide qui affiche les identifiants de
démonstration n'apparaît **qu'en développement** (`import.meta.env.DEV`) : aucun mot de passe n'est
embarqué dans le bundle de production.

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
**enregistré en base de données** (table `Profile`) et repris sur le relevé, les exports et le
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

Les réponses retenues sont **côté serveur**, dans la table `ANSWER_KEY`
(`server/src/routes/attempts.js`) : le front ne connaît plus les solutions, ce qui évite qu'un
étudiant les extraie du bundle. La page `/admin/corrige` affiche le corrigé à l'administration
(copie transposée du tableau, servie par l'API).

## Exports

- **PDF** (jsPDF + autoTable) : relevé collectif (statuts, publication, temps, notes, répartition par partie, synthèse) et **relevé individuel complet**.
- **Excel** (SheetJS) : classeur à trois feuilles — `Synthèse` (avec université, département et date de publication), `Détail par question`, `Corrigé`.

Le **relevé individuel** (`/admin/copie/:id` → « Relevé PDF complet ») est organisé en **deux parties** :

1. **Informations de l'étudiant** : nom, post-nom, prénom, adresse mail, université ou institut, département.
2. **Note du cours sur 20** : bandeau en haut de page — examen ramené sur 10 + TP sur 10.
3. **Partie théorique** : bannière `PARTIE I`, questions répondues, questions échouées, sans réponse,
   temps utilisé, date de soumission, note sur 5, puis le **détail des 25 questions** (réponse de
   l'étudiant, bonne réponse, résultat **« Reçu » / « Échec »**).
4. **Partie pratique** (nouvelle page) : bannière `PARTIE II`, puis **chaque question saisie
   manuellement avec sa note et la capture d'écran correspondante**.
5. **Synthèse** : examen (sur 10), TP (sur 10), total du cours sur 20.

Les bibliothèques sont chargées dynamiquement : elles ne sont téléchargées qu'au premier export.

## Note du cours sur 20

Le bandeau **« Note du cours »** (`src/components/ScoreHeadline.jsx`) s'affiche en grand tout en
haut du relevé, côté étudiant comme côté administrateur.

- **Examen** : la note automatique du questionnaire, sur 5, **ramenée sur 10** (`note × 2`).
- **TP** : la note du travail pratique déposée par l'administrateur, **sur 10**.
- **Total du cours** : `examen (sur 10) + TP (sur 10) = total sur 20`.

Tant que l'une des deux notes manque, le bandeau affiche « — » : il faut à la fois une copie
d'examen soumise et un TP noté pour obtenir le total.

## Travaux pratiques (TP)

L'administrateur dépose le PDF du travail pratique d'un étudiant, le corrige directement dans le
navigateur, puis saisit la note du TP sur 10.

- **Dépôt** : `/admin/tp` → « Déposer un PDF » pour chaque étudiant (PDF uniquement, 10 Mo max.).
  Un nouveau dépôt remplace l'ancien et efface les annotations.
- **Correction** : `/admin/tp/:userId` affiche le PDF page par page. Outils disponibles :
  **crayon** (quatre couleurs, épaisseur réglable), **gomme** (retire le trait touché),
  **annuler**, **tout effacer**. Les traits sont enregistrés en coordonnées normalisées (0–1) par
  page, donc ils restent alignés quelle que soit la taille d'affichage.
- **Note** : champ « Note du TP » sur 10 (décimales acceptées), enregistré avec les annotations.
- **Côté étudiant** : une fois le relevé publié, l'étudiant voit le TP corrigé en lecture seule.

Le PDF est stocké en **bytea** dans la table `Coursework` (une ligne par étudiant), les annotations
en `jsonb`. Le corps du PDF n'est jamais renvoyé dans les listes : seul
`GET /api/coursework/:userId/file` le sert, en `application/pdf`.

| Méthode | Route | Accès |
|---|---|---|
| `GET` | `/api/coursework` | admin : tous les TP · étudiant : le sien |
| `GET` | `/api/coursework/:userId` | métadonnées (nom, taille, note, annotations) |
| `GET` | `/api/coursework/:userId/file` | le PDF |
| `PUT` | `/api/coursework/:userId` | admin — dépôt (data URL base64) |
| `PATCH` | `/api/coursework/:userId` | admin — annotations et/ou note |
| `DELETE` | `/api/coursework/:userId` | admin — suppression |

Le module `pdfjs-dist` n'est chargé qu'à l'ouverture d'un TP : il est découpé dans un chunk séparé
et n'alourdit pas le bundle principal.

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

Ces compléments sont **enregistrés en base** (tables `ManualResult` et `Screenshot`) et repris dans le
PDF téléchargé et dans la partie pratique du relevé en ligne. Les captures sont stockées en **base64**
dans la colonne `dataUrl` de la table `Screenshot` ; l'API refuse toute image dépassant 2,8 Mo et
n'accepte que le préfixe `data:image/`. Ils sont automatiquement effacés lorsque l'administrateur
réinitialise la copie de l'étudiant.

## Persistance

Les données vivent dans **PostgreSQL (Neon)**, accessible uniquement via l'API Express :

| Table | Contenu |
|---|---|
| `User` | comptes (identifiant, e-mail, hash bcrypt, rôle) |
| `Profile` | dossier d'inscription (6 champs, lié à l'utilisateur) |
| `Attempt` | copie d'examen (réponses JSON, statut, note, publication, horodatages) |
| `ManualResult` | note pratique saisie à la main |
| `Screenshot` | capture d'écran en base64 |
| `Coursework` | TP : PDF en bytea, annotations `jsonb`, note sur 10 |

### Frontend ↔ API

`src/services/api.js` encapsule les appels HTTP (URL dans `VITE_API_URL`, jeton JWT dans
`localStorage['pea.v1.token']`, erreurs normalisées en `ApiError`).

`src/services/storage.js` conserve **la même interface qu'avant** (`listAttempts()`, `getProfile()`,
`getExtras()`…) mais au-dessus d'un **cache mémoire** alimenté par l'API : `hydrate()` charge une
fois les données du rôle connecté, chaque écriture met à jour le cache après la réponse du serveur.
Les pages n'accèdent jamais directement au réseau.

### API REST

| Méthode | Route | Accès | Rôle |
|---|---|---|---|
| `POST` | `/api/auth/login` | public | Connexion (identifiant **ou** e-mail) |
| `GET` | `/api/auth/me` | authentifié | Compte courant |
| `GET` | `/api/users` | admin | Liste des comptes |
| `GET` | `/api/profiles` | admin | Tous les dossiers |
| `GET` `PUT` `DELETE` | `/api/profiles/:userId` | propriétaire ou admin | Lire / enregistrer / vider un dossier |
| `GET` | `/api/attempts` | admin | Toutes les copies |
| `GET` | `/api/attempts/mine` | étudiant | Sa copie |
| `GET` `DELETE` | `/api/attempts/:id` | propriétaire ou admin | Détail / suppression d'une copie |
| `POST` | `/api/attempts/start` | étudiant | Démarrer l'épreuve (une seule copie par étudiant) |
| `PATCH` | `/api/attempts/:id/answer` | propriétaire | Enregistrer une réponse |
| `POST` | `/api/attempts/:id/submit` | propriétaire | Soumettre (la note est calculée côté serveur) |
| `PATCH` | `/api/attempts/:id/publish` | admin | Publier / retirer la publication |
| `DELETE` | `/api/attempts/all`, `/api/attempts/user/:userId` | admin | Réinitialiser les copies |
| `POST` `DELETE` | `/api/extras/:attemptId/manual` | admin | Notes pratiques |
| `POST` `DELETE` | `/api/extras/:attemptId/screenshot` | admin | Captures d'écran |

### Sécurité

- Mots de passe hachés avec **bcrypt** ; jamais renvoyés par l'API.
- **JWT** signé (`HS256`), durée de vie configurable (`JWT_EXPIRES_IN`, 12 h par défaut).
- `requireAuth` recharge l'utilisateur en base à chaque requête : un compte supprimé perd
  immédiatement l'accès.
- `requireRole('admin')` protège les routes d'administration ; un étudiant ne peut ni lire ni
  modifier la copie d'un autre.
- Le message d'erreur de connexion est **identique** pour un compte inconnu et un mot de passe
  faux (pas d'énumération de comptes).
- Liste blanche CORS (`CORS_ORIGINS`), corps JSON limité à 6 Mo.
- En production, l'API **refuse de démarrer** si `DATABASE_URL` ou `JWT_SECRET` manquent.

## Déploiement

Deux fichiers de configuration sont fournis : **`render.yaml`** (blueprint Render) et
**`vercel.json`** (build Vercel avec réécriture SPA, indispensable pour les liens profonds
comme `/admin/copie/:id`).

### 1. Base de données — Neon

1. Créer un projet sur [console.neon.tech](https://console.neon.tech) et une région (ex. `eu-central-1`).
2. **Connection string** → copier la chaîne *pooler* et la chaîne *directe*.
3. Lancer le script de mise en place :

   ```bash
   cd server
   DATABASE_URL="postgresql://...-pooler.../neondb?sslmode=require" \
   DIRECT_URL="postgresql://.../neondb?sslmode=require" \
   npx prisma db push
   DATABASE_URL="..." DIRECT_URL="..." npm run seed
   ```

   `DATABASE_URL` (pooler) sert à l'application ; `DIRECT_URL` (direct) est nécessaire à
   `prisma db push`.

   Ajoutez **`&connect_timeout=15&connection_limit=5`** à `DATABASE_URL` (dans `.env` comme
   dans Render). À froid, le compute Neon met 5 à 12 s à répondre : avec le délai par défaut de
   Prisma (5 s), la première requête après une période d'inactivité échoue en 500. Le
   `connection_limit` évite par ailleurs d'ouvrir `nb_cpu × 2 + 1` connexions, ce qui sature
   vite un compute gratuit.

### 2. API — Render

1. **New → Web Service**, puis relier le dépôt GitHub.
2. Réglages :
   - **Root Directory** : `server`
   - **Build Command** : `npm install && npx prisma generate`
   - **Start Command** : `npm start`
   - **Health Check Path** : `/api/health`
3. Variables d'environnement :

   | Variable | Valeur |
   |---|---|
   | `DATABASE_URL` | chaîne pooler Neon |
   | `DIRECT_URL` | chaîne directe Neon |
   | `JWT_SECRET` | `openssl rand -base64 48` |
   | `JWT_EXPIRES_IN` | `12h` |
   | `CORS_ORIGINS` | `https://<votre-app>.vercel.app` |
   | `NODE_VERSION` | `20` |

   `PORT` est injecté automatiquement par Render.

4. Note : Render met le service **en veille** après quelques minutes d'inactivité ; la première
   requête peut donc être lente. Pour un plan payant, activer « Always On ».

### 3. Frontend — Vercel

1. **New Project**, relier le dépôt GitHub.
2. Réglages : framework **Vite**, build `npm run build`, output `dist`.
3. Variable d'environnement : `VITE_API_URL` = `https://<votre-api>.onrender.com`
   (sans slash final).
4. Déployer. Pour toute modification de `VITE_API_URL`, **redéployer** — la variable est lue au
   moment du build.

### 4. Ordre de mise en production

Neon (schéma + seed) → Render (API, vérifier `/api/health`) → Vercel (front, `VITE_API_URL` vers
l'URL Render) → ajouter l'URL Vercel dans `CORS_ORIGINS` de Render, puis redéployer l'API.

### 5. Si la connexion échoue une fois en ligne

Le message « Identifiant ou mot de passe incorrect » ne signifie pas forcément que les
identifiants sont faux : `authenticate()` ne renvoie `null` que sur un **401**. Toute autre
panne remonte désormais son vrai message.

Le cas le plus fréquent est un **domaine absent de `CORS_ORIGINS`** : le navigateur bloque
l'appel avant que le serveur ne soit interrogé. Vérifiez l'onglet Network du navigateur, ou :

```bash
curl -i -X POST https://<api>.onrender.com/api/auth/login \
  -H "Content-Type: application/json" -H "Origin: https://<front>.vercel.app" \
  -d '{"identifier":"admin","password":"admin2026"}'
```

Un en-tête `access-control-allow-origin` absent = origine non autorisée. L'URL doit
correspondre **au caractère près** (sans slash final, sans `www` ajouté).

## Structure

```
src/
  components/   Avatar, AdminExtras, Button, Field, FeatureCard, PageHero, SectionHeading,
                ResultDetail, ScoreHeadline (note générale /10), PracticalPart (partie pratique),
                ProtectedRoute, Logo, Navbar, Footer
  context/      AuthContext (contexte), AuthProvider (état de session)
  data/         questions.js (25 questions, parties, barème)
  layouts/      PublicLayout, DashboardLayout (navigation latérale)
  pages/        Home, Contact, Login, NotFound
                student/  StudentDashboard, StudentProfile, Exam, StudentResult
                admin/    AdminDashboard, AdminCopies, AdminCopyDetail, AdminCorrige
  routes/       AppRoutes
  services/     api.js (client HTTP + jeton JWT), storage.js (cache mémoire au-dessus de l'API)
  utils/        constants, form, identity, image (compression), scoring, exports (PDF/Excel)

server/
  prisma/       schema.prisma (User, Profile, Attempt, ManualResult, Screenshot), seed.js
  scripts/      api-smoke.mjs (test de bout en bout de l'API)
  src/          server.js (CORS, routage, arrêt propre), config.js, prisma.js, serializers.js
                middleware/auth.js (JWT, requireAuth, requireRole)
                routes/       auth.js, profiles.js, attempts.js, extras.js
```

## Images

`public/images/logo.png` sert de logo (navbar, connexion, navigation latérale) et
`public/images/profil.png` d'avatar par défaut pour tous les utilisateurs.

## Coordonnées

Page Contact : `kananijospin63@gmail.com` — `+257 79490806` — Gihosha, Bujumbura, Burundi —
du lundi au vendredi, 8h30 – 17h30.
