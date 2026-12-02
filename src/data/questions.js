// Banque de questions de l'examen « Programmation, Algorithmique et Structures de données ».
// Une seule bonne réponse par question — 0,2 point par bonne réponse (note sur 5).
//
// Remarque sur le corrigé fourni : deux réponses y étaient incohérentes avec l'énoncé.
//  - Question 8 (opérateur &&) : le corrigé indiquait D (Égalité) ; la bonne réponse est B (ET logique).
//  - Question 18 (commentaires Java) : absente du tableau du corrigé ; la bonne réponse est B.
// Les réponses enregistrées ci-dessous sont celles qui correspondent au contenu des questions.

export const EXAM = {
  id: 'exam-prog-algo-2026',
  title: 'Programmation, Algorithmique et Structures de données',
  subtitle: 'Langage C, algorithmique et structures de données, langage Java',
  durationMinutes: 25,
  questionCount: 25,
  maxScore: 5,
  pointsPerQuestion: 0.2,
};

export const PARTS = [
  {
    id: 'c',
    label: 'Partie I',
    title: 'Initiation au langage C',
    range: 'Questions 1 à 8',
    questionCount: 8,
    points: 1.6,
  },
  {
    id: 'algo',
    label: 'Partie II',
    title: 'Algorithme et structures de données',
    range: 'Questions 9 à 16',
    questionCount: 8,
    points: 1.6,
  },
  {
    id: 'java',
    label: 'Partie III',
    title: 'Initiation au langage Java',
    range: 'Questions 17 à 25',
    questionCount: 9,
    points: 1.8,
  },
];

export const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export const QUESTIONS = [
  // ——— Partie I : langage C ———
  {
    id: 1,
    part: 'c',
    text: 'Quel est le rôle principal d’un compilateur ?',
    options: {
      A: 'Détecter les virus',
      B: 'Transformer le code source en programme exécutable',
      C: 'Stocker les données',
      D: 'Afficher les résultats',
    },
    answer: 'B',
  },
  {
    id: 2,
    part: 'c',
    text: 'Quel est le rôle de la fonction main() dans un programme C ?',
    options: {
      A: 'Afficher les résultats',
      B: 'Déclarer les variables',
      C: 'Représenter la fonction principale du programme',
      D: 'Compiler le programme',
    },
    answer: 'C',
  },
  {
    id: 3,
    part: 'c',
    text: 'Quel type de données permet de stocker un nombre entier en langage C ?',
    options: { A: 'float', B: 'char', C: 'int', D: 'double' },
    answer: 'C',
  },
  {
    id: 4,
    part: 'c',
    text: 'Quelle est la différence entre une variable et une constante ?',
    options: {
      A: 'Une variable ne peut jamais changer',
      B: 'Une constante peut changer pendant l’exécution',
      C: 'Une variable peut changer, tandis qu’une constante conserve sa valeur',
      D: 'Il n’existe aucune différence',
    },
    answer: 'C',
  },
  {
    id: 5,
    part: 'c',
    text: 'Quel opérateur permet d’obtenir le reste d’une division en C ?',
    options: { A: '/', B: '%', C: '*', D: '+' },
    answer: 'B',
  },
  {
    id: 6,
    part: 'c',
    text: 'Quelle fonction permet de lire une valeur saisie au clavier en langage C ?',
    options: { A: 'printf()', B: 'puts()', C: 'scanf()', D: 'getchar() uniquement' },
    answer: 'C',
  },
  {
    id: 7,
    part: 'c',
    text: 'Quelle est la différence entre age et Age en langage C ?',
    options: {
      A: 'Elles représentent toujours la même variable',
      B: 'Age est obligatoirement une constante',
      C: 'Ce sont deux noms de variables différents',
      D: 'age est réservé aux nombres',
    },
    answer: 'C',
  },
  {
    id: 8,
    part: 'c',
    text: 'En langage C, que signifie l’opérateur && ?',
    options: { A: 'OU logique', B: 'ET logique', C: 'NON logique', D: 'Égalité' },
    answer: 'B',
  },

  // ——— Partie II : algorithme et structures de données ———
  {
    id: 9,
    part: 'algo',
    text: 'Qu’est-ce qu’un algorithme ?',
    options: {
      A: 'Un langage de programmation',
      B: 'Une méthode de résolution d’un problème en un nombre fini d’étapes',
      C: 'Un logiciel permettant de compiler du code',
      D: 'Un matériel informatique',
    },
    answer: 'B',
  },
  {
    id: 10,
    part: 'algo',
    text: 'Quelle est la différence entre un algorithme et un programme ?',
    options: {
      A: 'Un algorithme décrit la démarche de résolution, tandis qu’un programme la met en œuvre dans un langage de programmation',
      B: 'Un programme est toujours écrit en pseudocode',
      C: 'Un algorithme est uniquement utilisé en Java',
      D: 'Les deux notions sont exactement identiques',
    },
    answer: 'A',
  },
  {
    id: 11,
    part: 'algo',
    text: 'Quel est le rôle principal d’une structure de données ?',
    options: {
      A: 'Accélérer uniquement la connexion Internet',
      B: 'Organiser, stocker et gérer les données',
      C: 'Remplacer le système d’exploitation',
      D: 'Traduire un programme en langage machine',
    },
    answer: 'B',
  },
  {
    id: 12,
    part: 'algo',
    text: 'Quelle structure de données organise ses éléments dans des cases mémoire contiguës ?',
    options: { A: 'Pile', B: 'Graphe', C: 'Tableau', D: 'Liste chaînée' },
    answer: 'C',
  },
  {
    id: 13,
    part: 'algo',
    text: 'Dans une pile, que signifie le principe LIFO ?',
    options: {
      A: 'Premier entré, premier sorti',
      B: 'Dernier entré, premier sorti',
      C: 'Premier entré, dernier sorti uniquement après tri',
      D: 'Les éléments sortent dans un ordre aléatoire',
    },
    answer: 'B',
  },
  {
    id: 14,
    part: 'algo',
    text: 'Quel est le rôle du pointeur NULL dans une liste simplement chaînée ?',
    options: {
      A: 'Il indique le dernier nœud, qui ne possède pas de nœud suivant',
      B: 'Il contient toujours la valeur du premier nœud',
      C: 'Il permet de trier automatiquement les éléments',
      D: 'Il représente obligatoirement un entier égal à zéro stocké dans la liste',
    },
    answer: 'A',
  },
  {
    id: 15,
    part: 'algo',
    text: 'Une structure de données homogène contient :',
    options: {
      A: 'Uniquement des données de types différents',
      B: 'Des données toutes du même type',
      C: 'Uniquement des caractères',
      D: 'Aucun élément',
    },
    answer: 'B',
  },
  {
    id: 16,
    part: 'algo',
    text: 'Dans une pile, quelle opération permet d’ajouter un élément au sommet ?',
    options: { A: 'Dépiler', B: 'Rechercher', C: 'Empiler', D: 'Supprimer' },
    answer: 'C',
  },

  // ——— Partie III : langage Java ———
  {
    id: 17,
    part: 'java',
    text: 'Que représente le JDK en Java ?',
    options: {
      A: 'Un système d’exploitation',
      B: 'Un ensemble d’outils permettant de développer et compiler des programmes Java',
      C: 'Une base de données',
      D: 'Un langage de programmation différent de Java',
    },
    answer: 'B',
  },
  {
    id: 18,
    part: 'java',
    text: 'Quel est le rôle des commentaires dans un programme Java ?',
    options: {
      A: 'Exécuter les instructions',
      B: 'Expliquer le fonctionnement du programme sans être exécutés',
      C: 'Compiler le programme',
      D: 'Déclarer obligatoirement les variables',
    },
    answer: 'B',
  },
  {
    id: 19,
    part: 'java',
    text: 'Quel mot-clé permet de déclarer une constante en Java ?',
    options: { A: 'const', B: 'static', C: 'final', D: 'fixed' },
    answer: 'C',
  },
  {
    id: 20,
    part: 'java',
    text: 'Quel type primitif Java permet de stocker une valeur vraie ou fausse ?',
    options: { A: 'char', B: 'int', C: 'String', D: 'boolean' },
    answer: 'D',
  },
  {
    id: 21,
    part: 'java',
    text: 'Quelle classe Java permet de lire les données saisies au clavier ?',
    options: { A: 'System', B: 'Scanner', C: 'Print', D: 'Input' },
    answer: 'B',
  },
  {
    id: 22,
    part: 'java',
    text: 'Quelle instruction permet d’afficher un message avec un retour automatique à la ligne en Java ?',
    options: {
      A: 'System.in.read()',
      B: 'System.out.print()',
      C: 'System.out.println()',
      D: 'Scanner.nextLine()',
    },
    answer: 'C',
  },
  {
    id: 23,
    part: 'java',
    text: 'Quel opérateur permet de vérifier si deux valeurs sont égales en Java ?',
    options: { A: '=', B: '==', C: '!=', D: '>=' },
    answer: 'B',
  },
  {
    id: 24,
    part: 'java',
    text: 'Quelle structure permet d’exécuter un traitement si une condition est vraie et un autre si elle est fausse ?',
    options: { A: 'for', B: 'switch uniquement', C: 'if...else', D: 'while' },
    answer: 'C',
  },
  {
    id: 25,
    part: 'java',
    text: 'Quelle boucle est particulièrement adaptée lorsque le nombre de répétitions est connu à l’avance ?',
    options: { A: 'while', B: 'do...while', C: 'if...else', D: 'for' },
    answer: 'D',
  },
];

export const QUESTIONS_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

export function questionsOfPart(partId) {
  return QUESTIONS.filter((q) => q.part === partId);
}

export const BAREME = [
  { correct: 25, note: 5 },
  { correct: 20, note: 4 },
  { correct: 15, note: 3 },
  { correct: 10, note: 2 },
  { correct: 5, note: 1 },
];
