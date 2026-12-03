// Génération des relevés (PDF et Excel) — les bibliothèques sont chargées à la demande
// pour ne pas alourdir le bundle initial.
import { EXAM, PARTS, QUESTIONS } from '../data/questions.js';
import {
  formatDate,
  formatDuration,
  formatMark,
  formatScore,
  gradeAnswers,
  gradeCourse,
  parseMark,
} from './scoring.js';

const NAVY = [15, 23, 42];
const GOLD = [245, 158, 11];
const GREY = [100, 116, 139];

/* Mention du résultat d'une question : « Reçu » quand la réponse est juste,
   « Échec » dans le cas contraire (aussi employé dans l'export Excel). */
export const RESULT_PASS = 'Reçu';
export const RESULT_FAIL = 'Échec';

async function loadPdfTools() {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  return { jsPDF, autoTable: autoTableModule.default || autoTableModule.autoTable };
}

function todayLabel() {
  return new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function fileStamp() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/* Le titre de l'épreuve peut être long : on réduit le corps par demi-point
   jusqu'à ce qu'il tienne dans la largeur laissée libre par le bloc de droite,
   plutôt que de le laisser chevaucher la date ou sortir de la page. */
function fitFontSize(doc, text, maxWidth, startSize, minSize = 9) {
  let size = startSize;
  doc.setFontSize(size);
  while (size > minSize && doc.getTextWidth(text) > maxWidth) {
    size -= 0.5;
    doc.setFontSize(size);
  }
  return size;
}

function drawHeader(doc, title, subtitle) {
  const { width } = doc.internal.pageSize;

  doc.setFillColor(...NAVY);
  doc.rect(0, 0, width, 96, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 96, width, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  fitFontSize(doc, title, width - 40 - 180, 16);
  doc.text(title, 40, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(subtitle, 40, 58);

  doc.setFontSize(9);
  doc.setTextColor(...GOLD);
  doc.text(`Édité le ${todayLabel()}`, width - 40, 40, { align: 'right' });
  doc.setTextColor(203, 213, 225);
  doc.text(`${EXAM.questionCount} questions · ${EXAM.durationMinutes} min · note sur ${EXAM.maxScore}`, width - 40, 58, {
    align: 'right',
  });

  doc.setTextColor(...NAVY);
}

function drawFooter(doc) {
  const { width, height } = doc.internal.pageSize;
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.line(40, height - 46, width - 40, height - 46);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GREY);
    doc.text(
      'Correction automatique — une seule bonne réponse par question, 0,2 point par bonne réponse.',
      40,
      height - 32,
    );
    doc.text(`Page ${page} / ${pages}`, width - 40, height - 32, { align: 'right' });
  }
}

function partColumns(attempt) {
  if (!attempt || attempt.status !== 'submitted') {
    return PARTS.map(() => '—');
  }
  const graded = gradeAnswers(attempt.answers);
  return graded.byPart.map((part) => `${part.correct}/${part.total}`);
}

function statusLabel(attempt) {
  if (!attempt) return 'Non composée';
  if (attempt.status === 'in_progress') return 'En cours';
  const base = attempt.autoSubmitted ? 'Soumise (temps écoulé)' : 'Soumise';
  return attempt.published ? `${base} · note publiée` : `${base} · en attente`;
}

/** Relevé global des étudiants (PDF). */
export async function exportRelevePDF({ attempts, students }) {
  const { jsPDF, autoTable } = await loadPdfTools();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  drawHeader(doc, EXAM.title, 'Relevé des notes — épreuve en ligne');

  const byUser = new Map(attempts.map((attempt) => [attempt.userId, attempt]));
  const rows = students.map((student) => {
    const attempt = byUser.get(student.id);
    const submitted = attempt && attempt.status === 'submitted';
    return [
      student.name,
      student.email,
      statusLabel(attempt),
      submitted ? formatDate(attempt.submittedAt) : '—',
      submitted ? formatDuration(attempt.timeUsedSec) : '—',
      submitted ? `${attempt.correct} / ${EXAM.questionCount}` : '—',
      submitted ? `${formatScore(attempt.score)} / ${EXAM.maxScore}` : '—',
    ];
  });

  autoTable(doc, {
    startY: 128,
    head: [['Étudiant', 'E-mail', 'Statut', 'Soumission', 'Temps', 'Bonnes réponses', `Examen / ${EXAM.maxScore}`]],
    body: rows,
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 6, textColor: NAVY },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 90, fontStyle: 'bold' },
      1: { cellWidth: 130 },
      2: { cellWidth: 95 },
      3: { cellWidth: 90 },
      4: { cellWidth: 55 },
      5: { cellWidth: 65, halign: 'center' },
      6: { cellWidth: 55, halign: 'center', fontStyle: 'bold' },
    },
    margin: { left: 40, right: 40 },
  });

  let cursor = doc.lastAutoTable.finalY + 24;

  // Répartition par partie
  const partRows = students.map((student) => {
    const attempt = byUser.get(student.id);
    return [student.name, ...partColumns(attempt)];
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('Répartition par partie', 40, cursor);

  autoTable(doc, {
    startY: cursor + 8,
    head: [['Étudiant', ...PARTS.map((part) => part.title)]],
    body: partRows,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 6, textColor: NAVY },
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 9 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 110 }, 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' } },
    margin: { left: 40, right: 40 },
  });

  cursor = doc.lastAutoTable.finalY + 24;

  // Synthèse
  const submitted = attempts.filter((attempt) => attempt.status === 'submitted');
  const average = submitted.length
    ? submitted.reduce((sum, attempt) => sum + attempt.score, 0) / submitted.length
    : 0;
  const best = submitted.length ? Math.max(...submitted.map((attempt) => attempt.score)) : 0;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Synthèse', 40, cursor);

  autoTable(doc, {
    startY: cursor + 8,
    body: [
      ['Copies soumises', `${submitted.length} / ${students.length}`],
      ['Moyenne de la promotion', `${formatScore(average)} / ${EXAM.maxScore}`],
      ['Meilleure note', `${formatScore(best)} / ${EXAM.maxScore}`],
    ],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 6, textColor: NAVY },
    columnStyles: { 0: { cellWidth: 200, fontStyle: 'bold' }, 1: { halign: 'left' } },
    margin: { left: 40, right: 40 },
  });

  drawFooter(doc);
  doc.save(`releve-examen-${fileStamp()}.pdf`);
}

/* ————— Relevé individuel : mise en page multi-sections ————— */

const PAGE_MARGIN = 40;
const CONTENT_WIDTH = 595.28 - PAGE_MARGIN * 2;

function drawContinuationHeader(doc, subtitle) {
  const { width } = doc.internal.pageSize;
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, width, 40, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 40, width, 3, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  fitFontSize(doc, EXAM.title, width - PAGE_MARGIN * 2 - 150, 10, 7);
  doc.text(EXAM.title, PAGE_MARGIN, 25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...GOLD);
  doc.text(subtitle, width - PAGE_MARGIN, 25, { align: 'right' });
  doc.setTextColor(...NAVY);
}

function pageBottom(doc) {
  return doc.internal.pageSize.height - 58;
}

/** Ajoute une page si nécessaire et renvoie l'ordonnée de reprise. */
function ensureSpace(doc, y, needed, subtitle) {
  if (y + needed <= pageBottom(doc)) return y;
  doc.addPage();
  drawContinuationHeader(doc, subtitle);
  return 64;
}

function sectionHeading(doc, text, y, subtitle) {
  const top = ensureSpace(doc, y, 40, subtitle);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text(text, PAGE_MARGIN, top);
  return top + 8;
}

/** Bandeau « note du cours sur 20 » en haut du relevé. */
function drawOverallScore(doc, course, y, correctCount = 0) {
  const { width } = doc.internal.pageSize;
  const x = PAGE_MARGIN;
  const w = width - PAGE_MARGIN * 2;
  const h = 92;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(x, y, w, h, 6, 6, 'FD');
  doc.setFillColor(...GOLD);
  doc.rect(x, y, 5, h, 'F');

  const label = course.total == null ? '—' : formatMark(course.total);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('NOTE DU COURS', x + 22, y + 20);

  doc.setFontSize(38);
  doc.setTextColor(...NAVY);
  doc.text(label, x + 22, y + 62);
  const labelWidth = doc.getTextWidth(label);
  doc.setFontSize(13);
  doc.setTextColor(...GREY);
  doc.text(`/ ${course.totalMax}`, x + 30 + labelWidth, y + 62);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...GREY);
  doc.text(
    course.total == null
      ? 'Le total sur 20 demande la note du TP et une copie d’examen déposée.'
      : `TP ${formatMark(course.tp)}/${course.tpMax}  +  Examen ${formatScore(course.examRaw)}/${
          course.examMax
        } (ramené sur 10 : ${formatMark(course.examOn10)})  =  ${formatMark(
          course.total,
        )}/${course.totalMax}`,
    x + 22,
    y + 78,
  );

  /* Rappel des deux volets, à droite. */
  const rightX = x + w - 190;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...NAVY);
  doc.text('Examen', rightX, y + 30);
  doc.text('Travail pratique', rightX, y + 62);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...GREY);
  doc.text(
    `${correctCount} justes · ${formatScore(course.examRaw ?? 0)} / ${course.examMax}`,
    rightX,
    y + 43,
  );
  doc.text(
    course.tp == null ? 'non noté' : `${formatMark(course.tp)} / ${course.tpMax}`,
    rightX,
    y + 75,
  );

  doc.setTextColor(...NAVY);
  return y + h;
}

function partBanner(doc, numeral, title, note, y) {
  const { width } = doc.internal.pageSize;
  const x = PAGE_MARGIN;
  const w = width - PAGE_MARGIN * 2;
  const h = 30;

  doc.setFillColor(...NAVY);
  doc.rect(x, y, w, h, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(x, y, 4, h, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`PARTIE ${numeral} — ${title}`, x + 16, y + 19);
  if (note) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...GOLD);
    doc.text(note, x + w - 14, y + 19, { align: 'right' });
  }

  doc.setTextColor(...NAVY);
  return y + h + 14;
}

/** Relevé individuel détaillé (PDF) : identité, note du cours, théorie, pratique. */
export async function exportStudentPDF({ attempt, student, extras, coursework }) {
  const { jsPDF, autoTable } = await loadPdfTools();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const graded = gradeAnswers(attempt.answers);
  const profile = student?.profile || {};
  const name = student?.name || 'Étudiant';
  const subtitle = `Relevé individuel — ${name}`;
  const wrong = Math.max(0, graded.answered - graded.correct);
  const course = gradeCourse({ attempt, coursework });
  const manualResults = (extras?.manualResults || []).map((item) => ({
    ...item,
    weight: parseMark(item.value)?.max ?? 1,
  }));
  const screenshots = extras?.screenshots || [];

  /* Sous-total des questions pratiques chiffrées (« 2 / 2,5 »), pour le bandeau
     de la partie II. Une valeur non chiffrée ne compte pas. */
  const practicalTotals = manualResults.reduce(
    (acc, item) => {
      const mark = parseMark(item.value);
      if (!mark) return acc;
      return {
        count: acc.count + 1,
        obtained: acc.obtained + mark.value,
        max: acc.max + mark.max,
      };
    },
    { count: 0, obtained: 0, max: 0 },
  );

  drawHeader(doc, EXAM.title, subtitle);

  /* 1. Informations de l'étudiant */
  let cursor = sectionHeading(doc, 'Informations de l’étudiant', 126, subtitle);

  autoTable(doc, {
    startY: cursor,
    body: [
      ['Nom', profile.nom || '—', 'Post-nom', profile.postNom || '—'],
      ['Prénom', profile.prenom || '—', 'Adresse mail', student?.email || '—'],
      [
        'Université / institut',
        student?.universite || '—',
        'Département',
        student?.departement || '—',
      ],
    ],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 6, textColor: NAVY, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 92, fontStyle: 'bold', fillColor: [248, 250, 252] },
      1: { cellWidth: 150 },
      2: { cellWidth: 92, fontStyle: 'bold', fillColor: [248, 250, 252] },
      3: { cellWidth: 181 },
    },
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
  });

  /* 2. Note du cours sur 20 */
  cursor = sectionHeading(doc, 'Note du cours', doc.lastAutoTable.finalY + 18, subtitle);
  cursor = drawOverallScore(doc, course, cursor - 4, graded.correct) + 16;

  /* 3. Partie théorique */
  cursor = sectionHeading(doc, 'Partie théorique — questionnaire', cursor, subtitle);
  cursor = partBanner(
    doc,
    'I',
    'Questionnaire à choix multiple',
    `${graded.correct}/${EXAM.questionCount} justes · ${formatScore(attempt.score)}/${EXAM.maxScore}`,
    cursor - 4,
  );

  autoTable(doc, {
    startY: cursor,
    body: [
      [
        'Questions répondues',
        `${graded.answered} / ${EXAM.questionCount}`,
        'Bonnes réponses',
        `${graded.correct} / ${EXAM.questionCount}`,
      ],
      [
        'Questions échouées',
        `${wrong} / ${EXAM.questionCount}`,
        'Sans réponse',
        String(graded.unanswered),
      ],
      [
        'Temps utilisé',
        formatDuration(attempt.timeUsedSec),
        'Date de soumission',
        formatDate(attempt.submittedAt),
      ],
      [
        'Note théorique',
        `${formatScore(attempt.score)} / ${EXAM.maxScore}`,
        'Publication',
        attempt.published ? formatDate(attempt.publishedAt) : 'Non publiée',
      ],
    ],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 6, textColor: NAVY, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 110, fontStyle: 'bold', fillColor: [248, 250, 252] },
      1: { cellWidth: 145 },
      2: { cellWidth: 110, fontStyle: 'bold', fillColor: [248, 250, 252] },
      3: { cellWidth: 150 },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.row.index === 3 && data.column.index === 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 12;
        data.cell.styles.textColor = [180, 83, 9];
      }
    },
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
  });

  /* 4. Détail des réponses théoriques */
  cursor = sectionHeading(
    doc,
    'Détail des questions posées et des réponses',
    doc.lastAutoTable.finalY + 18,
    subtitle,
  );

  autoTable(doc, {
    startY: cursor,
    head: [['N°', 'Question', 'Réponse de l’étudiant', 'Bonne réponse', 'Résultat']],
    body: graded.details.map((item) => [
      String(item.id),
      item.text,
      item.given ? `${item.given}. ${item.options[item.given]}` : '—',
      `${item.expected}. ${item.options[item.expected]}`,
      item.isCorrect ? RESULT_PASS : RESULT_FAIL,
    ]),
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 4, textColor: NAVY, overflow: 'linebreak' },
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 24, halign: 'center' },
      1: { cellWidth: 230 },
      2: { cellWidth: 125 },
      3: { cellWidth: 125 },
      4: { cellWidth: 55, halign: 'center', fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 4) {
        data.cell.styles.textColor =
          data.cell.raw === RESULT_PASS ? [21, 128, 61] : [185, 28, 28];
      }
    },
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
  });

  /* 5. Partie pratique — nouvelle page pour bien séparer les deux parties */
  doc.addPage();
  drawContinuationHeader(doc, subtitle);
  cursor = 64;

  cursor = sectionHeading(
    doc,
    'Partie pratique — questions et captures d’écran',
    cursor,
    subtitle,
  );
  cursor = partBanner(
    doc,
    'II',
    'Travaux pratiques',
    practicalTotals.count > 0
      ? `${practicalTotals.count} question(s) · ${formatMark(practicalTotals.obtained)}/${formatMark(
          practicalTotals.max,
        )}`
      : 'Aucune note saisie',
    cursor - 4,
  );

  if (manualResults.length === 0 && screenshots.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(...GREY);
    doc.text('Aucun élément pratique n’a été saisi pour cette copie.', PAGE_MARGIN, cursor + 4);
  }

  /* Chaque question manuelle est suivie de sa capture d'écran. */
  const practicalItems =
    manualResults.length > 0
      ? manualResults.map((item, index) => ({ item, shot: screenshots[index] }))
      : screenshots.map((shot, index) => ({ item: null, shot, index }));

  practicalItems.forEach(({ item, shot }, index) => {
    const title = item
      ? `Question pratique ${index + 1} — ${item.label}`
      : `Capture ${index + 1} — ${shot?.name || 'sans nom'}`;

    cursor = ensureSpace(doc, cursor, 52, subtitle);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(PAGE_MARGIN, cursor, CONTENT_WIDTH, 34, 4, 4, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    const titleLines = doc.splitTextToSize(title, CONTENT_WIDTH - 150);
    doc.text(titleLines.slice(0, 2), PAGE_MARGIN + 10, cursor + 14);

    if (item) {
      /* La note est affichée telle qu'elle a été saisie : « 1,5 / 2 » reste
         « 1,5 / 2 », une note sans barème (« 1,5 ») n'est pas transformée. */
      const markText = item.value.toLowerCase().includes('/')
        ? item.value
        : `${formatMark(parseMark(item.value)?.value ?? item.value)} / ${formatMark(
            parseMark(item.value)?.max ?? item.weight ?? 1,
          )}`;
      doc.setFontSize(10);
      doc.setTextColor(180, 83, 9);
      doc.text(markText, PAGE_MARGIN + CONTENT_WIDTH - 10, cursor + 20, { align: 'right' });
    }
    cursor += 42;

    if (shot) {
      const ratio = shot.width > 0 ? shot.height / shot.width : 0.6;
      const maxHeight = doc.internal.pageSize.height - 150;
      let width = CONTENT_WIDTH - 8;
      let height = width * ratio;
      if (height > maxHeight) {
        height = maxHeight;
        width = height / ratio;
      }

      cursor = ensureSpace(doc, cursor, height + 12, subtitle);

      doc.addImage(
        shot.dataUrl,
        shot.mime === 'image/png' ? 'PNG' : 'JPEG',
        PAGE_MARGIN,
        cursor,
        width,
        height,
      );
      doc.setDrawColor(226, 232, 240);
      doc.rect(PAGE_MARGIN, cursor, width, height);
      cursor += height + 10;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...GREY);
      doc.text(`Capture — ${shot.name || 'sans nom'}`, PAGE_MARGIN, cursor + 2);
      cursor += 18;
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(...GREY);
      doc.text('Aucune capture d’écran associée à cette question.', PAGE_MARGIN + 4, cursor);
      cursor += 22;
    }
  });

  /* Synthèse de la note du cours, en fin de relevé. */
  cursor = ensureSpace(doc, cursor, 60, subtitle);
  cursor = sectionHeading(doc, 'Synthèse', cursor + 6, subtitle);
  autoTable(doc, {
    startY: cursor,
    body: [
      [
        'Examen (questionnaire)',
        course.examRaw == null ? '—' : `${formatScore(course.examRaw)} / ${course.examMax}`,
      ],
      [
        'Examen ramené sur 10',
        course.examOn10 == null ? '—' : `${formatMark(course.examOn10)} / 10`,
      ],
      [
        'Travail pratique (TP)',
        course.tp == null ? '—' : `${formatMark(course.tp)} / ${course.tpMax}`,
      ],
      [
        'Total du cours',
        course.total == null ? '— / 20' : `${formatMark(course.total)} / ${course.totalMax}`,
      ],
    ],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 5, textColor: NAVY },
    columnStyles: { 0: { cellWidth: 240, fontStyle: 'bold' }, 1: { halign: 'left' } },
    didParseCell(data) {
      if (data.section === 'body' && data.row.index === 3) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 11;
        data.cell.styles.textColor = [180, 83, 9];
      }
    },
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
  });


  drawFooter(doc);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`releve-${slug}-${fileStamp()}.pdf`);
}

/** Classeur Excel : synthèse, détail par question, corrigé. */
export async function exportResultsExcel({ attempts, students, courseworkByUser = {} }) {
  const XLSX = await import('xlsx');
  const byUser = new Map(attempts.map((attempt) => [attempt.userId, attempt]));

  const synthese = students.map((student) => {
    const attempt = byUser.get(student.id);
    const submitted = attempt && attempt.status === 'submitted';
    const graded = submitted ? gradeAnswers(attempt.answers) : null;
    const course = gradeCourse({ attempt, coursework: courseworkByUser[student.id] ?? null });
    return {
      Étudiant: student.name,
      'E-mail': student.email,
      Université: student.universite || '',
      Département: student.departement || '',
      Statut: statusLabel(attempt),
      'Date de soumission': submitted ? formatDate(attempt.submittedAt) : '',
      Publication: submitted && attempt.published ? formatDate(attempt.publishedAt) : 'Non publiée',
      'Temps (min)': submitted ? Number((attempt.timeUsedSec / 60).toFixed(1)) : '',
      'Bonnes réponses': submitted ? attempt.correct : '',
      'Note examen / 5': submitted ? Number(formatScore(attempt.score).replace(',', '.')) : '',
      'Partie I (C)': graded ? `${graded.byPart[0].correct}/8` : '',
      'Partie II (Algo)': graded ? `${graded.byPart[1].correct}/8` : '',
      'Partie III (Java)': graded ? `${graded.byPart[2].correct}/9` : '',
      'Note TP / 10': course.tp == null ? '' : course.tp,
      'Examen ramené / 10': course.examOn10 == null ? '' : course.examOn10,
      'Total cours / 20': course.total == null ? '' : course.total,
    };
  });

  const detail = [];
  students.forEach((student) => {
    const attempt = byUser.get(student.id);
    if (!attempt || attempt.status !== 'submitted') return;
    const graded = gradeAnswers(attempt.answers);
    graded.details.forEach((item) => {
      detail.push({
        Étudiant: student.name,
        'N°': item.id,
        Partie: PARTS.find((part) => part.id === item.part)?.title || '',
        Question: item.text,
        'Réponse donnée': item.given ? `${item.given}. ${item.options[item.given]}` : 'Aucune',
        'Bonne réponse': `${item.expected}. ${item.options[item.expected]}`,
        Résultat: item.isCorrect ? RESULT_PASS : RESULT_FAIL,
      });
    });
  });

  const corrige = QUESTIONS.map((question) => ({
    'N°': question.id,
    Partie: PARTS.find((part) => part.id === question.part)?.title || '',
    Question: question.text,
    A: question.options.A,
    B: question.options.B,
    C: question.options.C,
    D: question.options.D,
    'Bonne réponse': question.answer,
    Points: EXAM.pointsPerQuestion,
  }));

  const workbook = XLSX.utils.book_new();

  const sheetSynthese = XLSX.utils.json_to_sheet(synthese);
  sheetSynthese['!cols'] = [
    { wch: 20 }, { wch: 26 }, { wch: 24 }, { wch: 20 }, { wch: 26 },
    { wch: 18 }, { wch: 20 }, { wch: 10 }, { wch: 12 }, { wch: 13 },
    { wch: 13 }, { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 18 }, { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(workbook, sheetSynthese, 'Synthèse');

  const sheetDetail = XLSX.utils.json_to_sheet(detail.length ? detail : [{ Info: 'Aucune copie soumise' }]);
  sheetDetail['!cols'] = [
    { wch: 18 }, { wch: 5 }, { wch: 32 }, { wch: 60 }, { wch: 34 }, { wch: 34 }, { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(workbook, sheetDetail, 'Détail par question');

  const sheetCorrige = XLSX.utils.json_to_sheet(corrige);
  sheetCorrige['!cols'] = [
    { wch: 5 }, { wch: 32 }, { wch: 60 }, { wch: 34 }, { wch: 34 }, { wch: 34 }, { wch: 34 }, { wch: 12 }, { wch: 8 },
  ];
  XLSX.utils.book_append_sheet(workbook, sheetCorrige, 'Corrigé');

  XLSX.writeFile(workbook, `releve-examen-${fileStamp()}.xlsx`);
}
