import { lazy, Suspense, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  FileUp,
  Loader2,
  Save,
  Trash2,
  UserRound,
} from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import {
  fetchCourseworkPdf,
  getAttemptForUser,
  getCoursework,
  removeCoursework,
  saveCourseworkAnnotations,
  setCourseworkScore,
  uploadCoursework,
} from '../../services/storage.js';
import { getStudentIdentity } from '../../utils/identity.js';
import { formatDate, formatMark, formatScore, gradeCourse, TP_MAX } from '../../utils/scoring.js';

const MAX_BYTES = 10 * 1024 * 1024;

/* pdf.js pèse près de 800 Ko : il n'est chargé que sur cette page. */
const PdfAnnotator = lazy(() => import('../../components/PdfAnnotator.jsx'));

function AnnotatorFallback() {
  return (
    <div className="flex h-64 items-center justify-center gap-2 rounded-xl border border-primary/10 bg-white text-sm text-primary/50 shadow-sm">
      <Loader2 size={18} className="animate-spin" /> Préparation du lecteur PDF…
    </div>
  );
}

export default function AdminCourseworkDetail() {
  const { userId } = useParams();
  const identity = getStudentIdentity(userId);
  const attempt = getAttemptForUser(userId);

  const [coursework, setCoursework] = useState(() => getCoursework(userId));
  const [scoreDraft, setScoreDraft] = useState(() =>
    getCoursework(userId)?.score != null ? String(getCoursework(userId).score) : '',
  );
  const [savingAnnotations, setSavingAnnotations] = useState(false);
  const [savingScore, setSavingScore] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileRef = useRef(null);

  const course = gradeCourse({ attempt, coursework });

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Le fichier doit être un PDF.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('PDF trop volumineux (10 Mo maximum).');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const saved = await uploadCoursework(userId, file);
      setCoursework(saved);
      setNotice('PDF déposé. Les traits de correction ont été réinitialisés.');
    } catch (err) {
      setError(err?.message || 'Dépôt impossible.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSaveAnnotations = async (annotations) => {
    setSavingAnnotations(true);
    setError('');
    try {
      const saved = await saveCourseworkAnnotations(userId, annotations);
      setCoursework(saved);
      setNotice('Annotations enregistrées.');
      return true;
    } catch (err) {
      setError(err?.message || 'Enregistrement impossible.');
      return false;
    } finally {
      setSavingAnnotations(false);
    }
  };

  const handleSaveScore = async (event) => {
    event.preventDefault();
    setSavingScore(true);
    setError('');
    try {
      const value = scoreDraft.trim() === '' ? null : Number(scoreDraft.replace(',', '.'));
      if (value != null && (!Number.isFinite(value) || value < 0 || value > TP_MAX)) {
        setError(`La note du TP doit être comprise entre 0 et ${TP_MAX}.`);
        return;
      }
      const saved = await setCourseworkScore(userId, value);
      setCoursework(saved);
      setNotice(value == null ? 'Note du TP effacée.' : `Note du TP enregistrée : ${formatMark(value)} / ${TP_MAX}.`);
    } catch (err) {
      setError(err?.message || 'Enregistrement impossible.');
    } finally {
      setSavingScore(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Retirer le TP de ${identity.displayName} ? La note du TP sera supprimée.`)) {
      return;
    }
    try {
      await removeCoursework(userId);
      setCoursework(null);
      setScoreDraft('');
      setNotice('TP supprimé.');
    } catch (err) {
      setError(err?.message || 'Suppression impossible.');
    }
  };

  const verifyFile = async () => {
    setError('');
    try {
      await fetchCourseworkPdf(userId);
      setNotice('PDF lisible.');
    } catch (err) {
      setError(err?.message || 'PDF illisible.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            to="/admin/tp"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary/50 hover:text-gold"
          >
            <ArrowLeft size={13} /> Travaux pratiques
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <Avatar size={44} />
            <div>
              <h1 className="font-heading text-2xl font-bold text-primary sm:text-3xl">
                {identity.displayName}
              </h1>
              <p className="text-xs text-primary/50">
                {identity.user?.username}
                {identity.email ? ` · ${identity.email}` : ''}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-lg border border-primary/15 bg-white px-4 py-2.5 text-sm font-semibold text-primary hover:bg-slate-50 disabled:opacity-50"
          >
            {uploading ? <Loader2 size={15} className="animate-spin" /> : <FileUp size={15} />}
            {coursework ? 'Remplacer le PDF' : 'Téléverser le PDF'}
          </button>
          {coursework && (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              <Trash2 size={15} /> Retirer
            </button>
          )}
        </div>
      </header>

      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleUpload}
      />

      {error && (
        <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
      {notice && !error && (
        <p className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-xs font-medium text-green-800">
          <CheckCircle size={15} className="mt-0.5 shrink-0" />
          {notice}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          {coursework ? (
            <Suspense fallback={<AnnotatorFallback />}>
              <PdfAnnotator
                key={`${coursework.id}-${coursework.uploadedAt}`}
                userId={userId}
                annotations={coursework.annotations}
                onSave={handleSaveAnnotations}
                saving={savingAnnotations}
              />
            </Suspense>
          ) : (
            <div className="rounded-xl border border-dashed border-primary/20 bg-white px-6 py-16 text-center shadow-sm">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/5 text-primary/40">
                <FileUp size={22} />
              </span>
              <h2 className="mt-4 font-heading text-lg font-bold text-primary">Aucun TP déposé</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-primary/60">
                Déposez le PDF du travail pratique de {identity.displayName}. Il s’affichera ici et
                vous pourrez l’annoter au crayon ou à la gomme.
              </p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {uploading ? <Loader2 size={15} className="animate-spin" /> : <FileUp size={15} />}
                Choisir un PDF
              </button>
              <p className="mt-3 text-[11px] text-primary/35">PDF uniquement · 10 Mo maximum</p>
            </div>
          )}

          {coursework && (
            <p className="text-xs text-primary/45">
              {coursework.fileName} · {(coursework.sizeBytes / 1024).toFixed(0)} Ko · déposé le{' '}
              {formatDate(coursework.uploadedAt)}
              <button
                type="button"
                onClick={verifyFile}
                className="ml-2 font-semibold text-primary/60 underline decoration-dotted hover:text-gold"
              >
                vérifier la lecture
              </button>
            </p>
          )}
        </div>

        <aside className="space-y-4">
          <section className="rounded-xl border border-primary/10 bg-white p-5 shadow-sm">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
              Note du TP
            </h2>
            <p className="mt-1 text-xs text-primary/45">
              Travail pratique noté sur {TP_MAX}, corrigé au crayon sur le PDF.
            </p>

            <form onSubmit={handleSaveScore} className="mt-4">
              <label htmlFor="tp-score" className="text-[11px] font-semibold text-primary/60">
                Note sur {TP_MAX}
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  id="tp-score"
                  type="text"
                  inputMode="decimal"
                  value={scoreDraft}
                  onChange={(event) => setScoreDraft(event.target.value)}
                  placeholder="ex. 7,5"
                  className="w-24 rounded-lg border border-primary/15 px-3 py-2 text-sm font-semibold text-primary outline-none focus:border-gold"
                />
                <span className="text-sm font-semibold text-primary/40">/ {TP_MAX}</span>
                <button
                  type="submit"
                  disabled={savingScore || !coursework}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-gold px-3.5 py-2 text-xs font-bold text-primary hover:bg-amber-400 disabled:opacity-40"
                >
                  {savingScore ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Enregistrer
                </button>
              </div>
              {!coursework && (
                <p className="mt-2 text-[11px] text-primary/40">
                  Déposez d’abord un PDF pour saisir la note.
                </p>
              )}
            </form>
          </section>

          <section className="rounded-xl border border-primary/10 bg-white p-5 shadow-sm">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
              Total du cours
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-primary/55">Examen</dt>
                <dd className="text-right font-medium text-primary">
                  {course.examRaw == null
                    ? '—'
                    : `${formatScore(course.examRaw)} / ${course.examMax}`}
                  {course.examOn10 != null && (
                    <span className="block text-[11px] font-normal text-primary/40">
                      ramené sur 10 : {formatMark(course.examOn10)}
                    </span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-primary/55">TP</dt>
                <dd className="text-right font-medium text-primary">
                  {course.tp == null ? '—' : `${formatMark(course.tp)} / ${TP_MAX}`}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-primary/10 pt-2">
                <dt className="font-semibold text-primary">Total</dt>
                <dd className="text-right font-heading text-lg font-bold text-primary">
                  {course.total == null ? '—' : `${formatMark(course.total)} / ${course.totalMax}`}
                </dd>
              </div>
            </dl>
            {course.total == null && (
              <p className="mt-3 text-[11px] leading-relaxed text-primary/40">
                Le total s’affiche quand l’étudiant a déposé sa copie d’examen et que le TP est noté.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-primary/10 bg-white p-5 text-xs text-primary/55 shadow-sm">
            <p className="flex items-center gap-2 font-semibold text-primary">
              <UserRound size={14} /> {identity.displayName}
            </p>
            <p className="mt-2 leading-relaxed">
              {identity.complete
                ? `${identity.universite} — ${identity.departement}`
                : 'Dossier d’inscription incomplet.'}
            </p>
            <p className="mt-2">
              Examen :{' '}
              {attempt?.status === 'submitted'
                ? `copie déposée le ${formatDate(attempt.submittedAt)}`
                : 'copie non déposée'}
            </p>
            {attempt?.status === 'submitted' && (
              <Link
                to={`/admin/copie/${attempt.id}`}
                className="mt-3 inline-flex rounded-md border border-primary/15 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-slate-50"
              >
                Voir la copie d’examen
              </Link>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
