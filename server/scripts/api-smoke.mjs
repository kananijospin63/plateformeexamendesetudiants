/**
 * Test de bout en bout de l'API (Node 18+, fetch natif).
 * Usage : node scripts/api-smoke.mjs [http://localhost:4000]
 */
const BASE = process.argv[2] || 'http://localhost:4000';

let pass = 0;
let fail = 0;

function check(name, ok, detail = '') {
  if (ok) {
    pass += 1;
    console.log(`  ✓ ${name}`);
  } else {
    fail += 1;
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* 204 etc. */
  }
  return { status: res.status, json };
}

const run = async () => {
  console.log(`\n=== API smoke @ ${BASE} ===\n`);

  /* ——— Authentification ——— */
  console.log('Authentification');
  const bad = await call('POST', '/api/auth/login', {
    body: { identifier: 'Etudiant1', password: 'mauvais' },
  });
  check('mot de passe erroné → 401', bad.status === 401, `reçu ${bad.status}`);

  const ghost = await call('POST', '/api/auth/login', {
    body: { identifier: 'Inconnu999', password: 'x' },
  });
  check('utilisateur inconnu → 401', ghost.status === 401, `reçu ${ghost.status}`);

  const adminLogin = await call('POST', '/api/auth/login', {
    body: { identifier: 'admin', password: 'admin2026' },
  });
  check('login admin → 200 + token', adminLogin.status === 200 && !!adminLogin.json?.token);
  const adminToken = adminLogin.json?.token;

  const login = await call('POST', '/api/auth/login', {
    body: { identifier: 'Etudiant1', password: '2620' },
  });
  check('login étudiant (username) → 200', login.status === 200 && !!login.json?.token);
  const token = login.json?.token;
  const user = login.json?.user;
  check('utilisateur renvoyé sans mot de passe', user && !('passwordHash' in user));

  const emailLogin = await call('POST', '/api/auth/login', {
    body: { identifier: user.email, password: '2620' },
  });
  check('login étudiant (email) → 200', emailLogin.status === 200 && !!emailLogin.json?.token);

  const me = await call('GET', '/api/auth/me', { token });
  check('/auth/me → utilisateur', me.status === 200 && me.json?.user?.id === user.id);

  const noToken = await call('GET', '/api/attempts/mine');
  check('sans token → 401', noToken.status === 401, `reçu ${noToken.status}`);

  /* ——— Remise à zéro ——— */
  /* Le test doit pouvoir être rejoué sur la même base : sans cela, la copie
     laissée par l'exécution précédente est déjà soumise et quatre assertions
     échouent (201 attendu, réponse refusée, compléments en double). */
  console.log('\nRemise à zéro');
  const cleanAttempts = await call('DELETE', `/api/attempts/user/${user.id}`, { token: adminToken });
  check('copies de l’étudiant effacées → 204', cleanAttempts.status === 204, `reçu ${cleanAttempts.status}`);
  const cleanProfile = await call('DELETE', `/api/profiles/${user.id}`, { token: adminToken });
  check('dossier effacé → 204', cleanProfile.status === 204, `reçu ${cleanProfile.status}`);

  /* ——— Dossier ——— */
  console.log('\nDossier étudiant');
  const emptyProfile = await call('GET', `/api/profiles/${user.id}`, { token });
  check(
    'profil initial vide',
    emptyProfile.status === 200 && emptyProfile.json?.profile === null,
    `reçu ${emptyProfile.status}`,
  );

  const saved = await call('PUT', `/api/profiles/${user.id}`, {
    token,
    body: {
      nom: 'MUKAMANA',
      postNom: 'IRAKIZA',
      prenom: 'Alice',
      email: 'alice.test@exemple.cd',
      universite: 'Université de Kinshasa',
      departement: 'Informatique',
    },
  });
  check('PUT profil → 200', saved.status === 200 && saved.json?.profile?.nom === 'MUKAMANA');

  const reread = await call('GET', `/api/profiles/${user.id}`, { token });
  check('profil relu = valeurs enregistrées', reread.json?.profile?.departement === 'Informatique');

  /* ——— Épreuve ——— */
  console.log('\nÉpreuve');
  const start = await call('POST', '/api/attempts/start', { token });
  check('démarrer une copie → 201', start.status === 201 && !!start.json?.attempt?.id, `reçu ${start.status}`);
  const attempt = start.json?.attempt;
  check('copie sans corrigé côté client', attempt && !('correctAnswers' in attempt));
  check('startedAt numérique', typeof attempt?.startedAt === 'number');

  const again = await call('POST', '/api/attempts/start', { token });
  check(
    'redémarrer → même copie (pas de doublon)',
    again.json?.attempt?.id === attempt?.id,
    `${again.status}`,
  );

  const answer = await call('PATCH', `/api/attempts/${attempt.id}/answer`, {
    token,
    body: { questionId: 1, option: 'b' },
  });
  check('enregistrer une réponse → 200', answer.status === 200, `reçu ${answer.status}`);

  for (let i = 2; i <= 25; i += 1) {
    await call('PATCH', `/api/attempts/${attempt.id}/answer`, {
      token,
      body: { questionId: i, option: 'a' },
    });
  }

  /* Le front envoie les réponses sans attendre la précédente : un « lire puis
     écrire » côté serveur perdait une clé sur 25 requêtes simultanées. */
  await Promise.all(
    Array.from({ length: 25 }, (_, index) =>
      call('PATCH', `/api/attempts/${attempt.id}/answer`, {
        token,
        body: { questionId: index + 1, option: 'B' },
      }),
    ),
  );
  const concurrent = await call('GET', `/api/attempts/${attempt.id}`, { token });
  const kept = Object.keys(concurrent.json?.attempt?.answers || {}).length;
  check('25 réponses simultanées toutes conservées', kept === 25, `${kept}/25`);

  const submit = await call('POST', `/api/attempts/${attempt.id}/submit`, {
    token,
    body: { autoSubmitted: false },
  });
  check('soumettre → 200', submit.status === 200, `reçu ${submit.status}`);
  check('note calculée côté serveur', typeof submit.json?.attempt?.score === 'number');
  check('statut = submitted', submit.json?.attempt?.status === 'submitted');
  check('non publiée par défaut', submit.json?.attempt?.published === false);

  const studentSees = await call('GET', '/api/attempts/mine', { token });
  check('étudiant voit sa copie', studentSees.json?.attempt?.id === attempt.id);

  /* ——— Compléments ——— */
  console.log('\nCompléments');
  const manual = await call('POST', `/api/extras/${attempt.id}/manual`, {
    token: adminToken,
    body: { label: 'Écrire un programme en C', value: '1,5 / 2', mark: { value: 1.5, max: 2 } },
  });
  check('ajouter une note manuelle (admin) → 201', manual.status === 201, `reçu ${manual.status}`);

  const manualAsStudent = await call('POST', `/api/extras/${attempt.id}/manual`, {
    token,
    body: { label: 'x', value: '1 / 1', mark: { value: 1, max: 1 } },
  });
  check('note manuelle refusée à l’étudiant → 403', manualAsStudent.status === 403, `reçu ${manualAsStudent.status}`);

  /* PNG 1×1 transparent */
  const png =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/AF+g7oAAAAASUVORK5CYII=';
  const shot = await call('POST', `/api/extras/${attempt.id}/screenshot`, {
    token: adminToken,
    body: { dataUrl: png, name: 'capture.png', width: 1, height: 1 },
  });
  check('ajouter une capture (admin) → 201', shot.status === 201, `reçu ${shot.status}`);

  const badShot = await call('POST', `/api/extras/${attempt.id}/screenshot`, {
    token: adminToken,
    body: { dataUrl: 'data:text/html;base64,AAAA', name: 'x.html' },
  });
  check('capture non-image refusée → 400', badShot.status === 400, `reçu ${badShot.status}`);

  const detail = await call('GET', `/api/attempts/${attempt.id}`, { token: adminToken });
  check('compléments attachés à la copie', detail.json?.attempt?.manualResults?.length === 1);
  check('capture attachée à la copie', detail.json?.attempt?.screenshots?.length === 1);

  /* ——— Publication ——— */
  console.log('\nPublication');
  const pub = await call('PATCH', `/api/attempts/${attempt.id}/publish`, {
    token: adminToken,
    body: { published: true },
  });
  check('publier → 200 + published', pub.status === 200 && pub.json?.attempt?.published === true);

  const unpub = await call('PATCH', `/api/attempts/${attempt.id}/publish`, {
    token: adminToken,
    body: { published: false },
  });
  check('dépublier → 200', unpub.json?.attempt?.published === false);

  /* ——— Cloisonnement ——— */
  console.log('\nCloisonnement des accès');
  const otherLogin = await call('POST', '/api/auth/login', {
    body: { identifier: 'Etudiant2', password: '2620' },
  });
  const otherToken = otherLogin.json?.token;
  const peek = await call('GET', `/api/attempts/${attempt.id}`, { token: otherToken });
  check('un étudiant ne lit pas la copie d’un autre → 403/404', [403, 404].includes(peek.status), `reçu ${peek.status}`);

  const allAttempts = await call('GET', '/api/attempts', { token });
  check('liste globale refusée à l’étudiant → 403', allAttempts.status === 403, `reçu ${allAttempts.status}`);

  const adminAll = await call('GET', '/api/attempts', { token: adminToken });
  check('liste globale autorisée à l’admin', adminAll.status === 200 && Array.isArray(adminAll.json?.attempts));

  const users = await call('GET', '/api/users', { token: adminToken });
  check('comptes listés pour l’admin', users.status === 200 && users.json?.users?.length >= 3);
  check('comptes sans hash de mot de passe', users.json?.users?.every((u) => !('passwordHash' in u)));

  /* ——— Travail pratique (TP) ——— */
  console.log('\nTravail pratique');
  /* PDF minimal : le serveur ne vérifie que la signature %PDF-. */
  const pdfDataUrl = `data:application/pdf;base64,${Buffer.from(
    '%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n',
  ).toString('base64')}`;

  /* Partir d'un état propre : un TP laissé par une exécution précédente
     fausserait l'assertion « note vide au dépôt ». */
  await call('DELETE', `/api/coursework/${user.id}`, { token: adminToken });

  const upload = await call('PUT', `/api/coursework/${user.id}`, {
    token: adminToken,
    body: { fileName: 'tp-test.pdf', dataUrl: pdfDataUrl },
  });
  check('dépôt du TP par l’admin → 201', upload.status === 201, `reçu ${upload.status}`);
  check(
    'métadonnées sans le binaire',
    upload.json?.coursework && !('data' in upload.json.coursework),
  );
  check('note du TP vide au dépôt', upload.json?.coursework?.score === null);

  const meta = await call('GET', `/api/coursework/${user.id}`, { token });
  check('l’étudiant voit son TP → 200', meta.status === 200 && !!meta.json?.coursework);

  const fileRes = await fetch(`${BASE}/api/coursework/${user.id}/file`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const fileBuffer = Buffer.from(await fileRes.arrayBuffer());
  check(
    'l’étudiant télécharge son PDF',
    fileRes.status === 200 && fileBuffer.subarray(0, 5).toString('latin1') === '%PDF-',
    `reçu ${fileRes.status}`,
  );

  const studentUpload = await call('PUT', `/api/coursework/${user.id}`, {
    token,
    body: { fileName: 'triche.pdf', dataUrl: pdfDataUrl },
  });
  check('dépôt refusé à l’étudiant → 403', studentUpload.status === 403, `reçu ${studentUpload.status}`);

  const graded = await call('PATCH', `/api/coursework/${user.id}`, {
    token: adminToken,
    body: {
      annotations: [{ page: 1, color: '#dc2626', width: 2.5, points: [[0.2, 0.3], [0.4, 0.5]] }],
      score: 7.5,
    },
  });
  check(
    'annotation + note 7,5 → 200',
    graded.status === 200 &&
      graded.json?.coursework?.score === 7.5 &&
      graded.json?.coursework?.annotations?.length === 1,
  );

  const tooHigh = await call('PATCH', `/api/coursework/${user.id}`, {
    token: adminToken,
    body: { score: 11 },
  });
  check('note du TP > 10 refusée → 400', tooHigh.status === 400, `reçu ${tooHigh.status}`);

  const replaced = await call('PUT', `/api/coursework/${user.id}`, {
    token: adminToken,
    body: { fileName: 'tp-corrige.pdf', dataUrl: pdfDataUrl },
  });
  check(
    'remplacer le PDF conserve la note',
    replaced.status === 201 && replaced.json?.coursework?.score === 7.5,
    `reçu ${replaced.status}`,
  );
  check(
    'remplacer le PDF remet les annotations à zéro',
    replaced.json?.coursework?.annotations?.length === 0,
  );

  const notPdf = await call('PUT', `/api/coursework/${user.id}`, {
    token: adminToken,
    body: {
      fileName: 'faux.pdf',
      dataUrl: `data:application/pdf;base64,${Buffer.from('bonjour').toString('base64')}`,
    },
  });
  check('fichier non-PDF refusé → 400', notPdf.status === 400, `reçu ${notPdf.status}`);

  const removed = await call('DELETE', `/api/coursework/${user.id}`, { token: adminToken });
  check('suppression du TP → 204', removed.status === 204, `reçu ${removed.status}`);
  const gone = await call('GET', `/api/coursework/${user.id}`, { token: adminToken });
  check('TP supprimé → plus de métadonnées', gone.json?.coursework === null);

  /* ——— Réset ——— */
  console.log('\nRéset');
  const delProfile = await call('DELETE', `/api/profiles/${user.id}`, { token });
  check('supprimer le dossier → 200/204', [200, 204].includes(delProfile.status), `reçu ${delProfile.status}`);
  const afterReset = await call('GET', `/api/profiles/${user.id}`, { token });
  check('dossier vidé mais copie conservée', afterReset.json?.profile === null);

  const stillThere = await call('GET', '/api/attempts/mine', { token });
  check('la copie survit au réset du dossier', stillThere.json?.attempt?.id === attempt.id);

  const refill = await call('PUT', `/api/profiles/${user.id}`, {
    token,
    body: {
      nom: 'MUKAMANA',
      postNom: 'IRAKIZA',
      prenom: 'Alice',
      email: 'alice.test@exemple.cd',
      universite: 'Université de Kinshasa',
      departement: 'Informatique',
    },
  });
  check('ressaisir le dossier après réset → 200', refill.status === 200 && refill.json?.profile?.nom);

  console.log(`\n=== ${pass} ok, ${fail} échec(s) ===\n`);
  process.exit(fail === 0 ? 0 : 1);
};

run().catch((err) => {
  console.error('Erreur de test :', err);
  process.exit(1);
});
