import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, FileText, FileUp, Loader2, Pencil, Trash2 } from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import {
  getAttemptForUser,
  getCoursework,
  listStudents,
  removeCoursework,
  uploadCoursework,
} from '../../services/storage.js';
import { getStudentIdentity } from '../../utils/identity.js';
import { formatDate, formatMark, formatScore, gradeCourse } from '../../utils/scoring.js';

const MAX_BYTES = 10 * 1024 * 1024;

export default function AdminCoursework() {
  const students = listStudents();
  const fileRef = useRef(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [, setTick] = useState(0);
  const refresh = () => setTick((value) => value + 1);

  const pickFile = (userId) => {
    setError('');
    setTarget(userId);
    if (fileRef.current) {
      fileRef.current.value = '';
      fileRef.current.click();
    }
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !target) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Le fichier doit être un PDF.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('PDF trop volumineux (10 Mo maximum).');
      return;
    }
    setBusy(target);
    try {
      await uploadCoursework(target, file);
      refresh();
    } catch (err) {
      setError(err?.message || 'Dépôt impossible.');
    } finally {
      setBusy('');
      setTarget(null);
    }
  };

  const handleDelete = async (userId, name) => {
    if (!window.confirm(`Retirer le TP de ${name} ? La note du TP sera supprimée elle aussi.`)) return;
    setBusy(userId);
    try {
      await removeCoursework(userId);
      refresh();
    } catch (err) {
      setError(err?.message || 'Suppression impossible.');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Administration</p>
        <h1 className="mt-2 font-heading text-2xl font-bold text-primary sm:text-3xl">
          Travaux pratiques (TP)
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-primary/60">
          Déposez le PDF du TP de chaque étudiant, corrigez-le au crayon ou à la gomme directement
          dans cette page, puis saisissez la note sur 10. Le total du cours sur 20 additionne cette
          note et l’examen ramené sur 10.
        </p>
      </header>

      {error && (
        <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleFile}
      />

      {students.length === 0 ? (
        <div className="rounded-xl border border-primary/10 bg-white p-10 text-center shadow-sm">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/5 text-primary/40">
            <FileText size={22} />
          </span>
          <h2 className="mt-4 font-heading text-lg font-bold text-primary">Aucun étudiant</h2>
          <p className="mt-2 text-sm text-primary/60">
            Les comptes étudiants apparaîtront ici dès qu’ils seront créés.
          </p>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-sm">
              <thead>
                <tr className="border-b border-primary/5 bg-slate-50/60 text-left text-[10px] uppercase tracking-wide text-primary/45">
                  <th className="px-6 py-3 font-semibold">Étudiant</th>
                  <th className="px-4 py-3 font-semibold">TP déposé</th>
                  <th className="px-4 py-3 text-center font-semibold">Note TP</th>
                  <th className="px-4 py-3 text-center font-semibold">Examen</th>
                  <th className="px-4 py-3 text-center font-semibold">Total</th>
                  <th className="px-6 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {students.map((student) => {
                  const identity = getStudentIdentity(student.id);
                  const coursework = getCoursework(student.id);
                  const attempt = getAttemptForUser(student.id);
                  const course = gradeCourse({ attempt, coursework });
                  const working = busy === student.id;
                  return (
                    <tr key={student.id} className="align-top hover:bg-slate-50/50">
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <Avatar size={32} />
                          <div className="min-w-0">
                            <p className="font-semibold text-primary">{identity.displayName}</p>
                            <p className="font-mono text-[11px] text-primary/45">
                              {identity.user?.username}
                            </p>
                            {identity.email && (
                              <p className="text-[11px] text-primary/40">{identity.email}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs">
                        {coursework ? (
                          <>
                            <p className="max-w-[220px] truncate font-medium text-primary/75">
                              {coursework.fileName}
                            </p>
                            <p className="text-primary/45">
                              {(coursework.sizeBytes / 1024).toFixed(0)} Ko · déposé le{' '}
                              {formatDate(coursework.uploadedAt)}
                            </p>
                            <p className="text-primary/40">
                              {coursework.annotations?.length || 0} trait(s) de correction
                            </p>
                          </>
                        ) : (
                          <span className="text-primary/35">Aucun PDF déposé</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-center font-heading text-base font-bold text-primary">
                        {course.tp == null ? '—' : `${formatMark(course.tp)} / 10`}
                      </td>
                      <td className="px-4 py-4 text-center text-xs text-primary/60">
                        {course.examRaw == null ? (
                          '—'
                        ) : (
                          <>
                            <span className="font-semibold text-primary/80">
                              {formatScore(course.examRaw)} / {course.examMax}
                            </span>
                            <span className="block text-[11px] text-primary/40">
                              → {formatMark(course.examOn10)} / 10
                            </span>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span
                          className={`font-heading text-base font-bold ${
                            course.total == null ? 'text-primary/30' : 'text-primary'
                          }`}
                        >
                          {course.total == null ? '—' : `${formatMark(course.total)} / 20`}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => pickFile(student.id)}
                            disabled={working}
                            className="inline-flex items-center gap-1.5 rounded-md border border-primary/15 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-slate-50 disabled:opacity-40"
                          >
                            {working ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <FileUp size={13} />
                            )}
                            {coursework ? 'Remplacer' : 'Téléverser'}
                          </button>
                          {coursework && (
                            <>
                              <Link
                                to={`/admin/tp/${student.id}`}
                                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                              >
                                <Pencil size={13} /> Corriger
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleDelete(student.id, identity.displayName)}
                                disabled={working}
                                aria-label={`Retirer le TP de ${identity.displayName}`}
                                className="inline-flex items-center rounded-md border border-red-200 px-2 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="text-xs leading-relaxed text-primary/45">
        Le PDF est conservé en base : il reste disponible après un redéploiement. Seul
        l’administration peut le déposer, l’annoter et le noter ; l’étudiant ne peut que consulter le
        TP corrigé depuis son relevé, une fois la note publiée.
      </p>
    </div>
  );
}
