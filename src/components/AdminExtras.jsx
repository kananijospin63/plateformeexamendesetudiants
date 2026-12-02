import { useRef, useState } from 'react';
import { AlertCircle, ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  addManualResult,
  addScreenshot,
  getExtras,
  removeManualResult,
  removeScreenshot,
} from '../services/storage.js';
import { compressImage } from '../utils/image.js';
import { formatMark, parseMark } from '../utils/scoring.js';

/**
 * Compléments du relevé : résultats saisis à la main et captures d'écran.
 * Ils sont stockés avec la copie et repris dans le PDF téléchargé.
 */
export default function AdminExtras({ attemptId, onChange }) {
  const [extras, setExtras] = useState(() => getExtras(attemptId));
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const refresh = () => {
    const next = getExtras(attemptId);
    setExtras(next);
    onChange?.(next);
  };

  const practicalTotal = extras.manualResults.reduce(
    (acc, item) => {
      const mark = parseMark(item.value);
      if (!mark) return acc;
      return { obtained: acc.obtained + mark.value, max: acc.max + mark.max };
    },
    { obtained: 0, max: 0 },
  );

  const submitManual = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!label.trim() || !value.trim()) {
      setError('Renseignez la question et la note obtenue.');
      return;
    }
    const mark = parseMark(value);
    if (!mark) {
      setError('Note invalide. Écrivez par exemple « 1,5 / 2 » ou « 1,5 » (note sur 1).');
      return;
    }

    setBusy(true);
    try {
      const result = await addManualResult(attemptId, {
        label: label.trim(),
        value: `${formatMark(mark.value)} / ${formatMark(mark.max)}`,
        mark,
      });
      if (!result) {
        setError('Enregistrement impossible : vérifiez votre connexion puis réessayez.');
        return;
      }
      setLabel('');
      setValue('');
      setError('');
      refresh();
    } catch (err) {
      setError(err.message || 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveManual = async (resultId) => {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await removeManualResult(attemptId, resultId);
      if (!ok) {
        setError('Suppression impossible : vérifiez votre connexion puis réessayez.');
        return;
      }
      setError('');
      refresh();
    } catch (err) {
      setError(err.message || 'Suppression impossible.');
    } finally {
      setBusy(false);
    }
  };

  const handleFiles = async (event) => {
    const files = [...(event.target.files || [])];
    if (files.length === 0) return;

    setBusy(true);
    setError('');
    /* Une capture par question : si la saisie manuelle est en cours, la capture
       est rattachée d'abord à cette question, puis enregistrée dans la liste. */
    const pendingQuestion = label.trim();
    if (pendingQuestion && value.trim()) {
      const mark = parseMark(value);
      if (!mark) {
        setError('Note invalide : corrigez la valeur (« 1,5 / 2 ») avant d’ajouter la capture.');
        setBusy(false);
        if (fileRef.current) fileRef.current.value = '';
        return;
      }
    }

    try {
      for (const file of files) {
        const shot = await compressImage(file);
        const result = await addScreenshot(attemptId, shot);
        if (!result) {
          setError('Envoi de la capture impossible : vérifiez votre connexion puis réessayez.');
          break;
        }
      }
      if (pendingQuestion && value.trim()) {
        const mark = parseMark(value);
        const saved = await addManualResult(attemptId, {
          label: pendingQuestion,
          value: `${formatMark(mark.value)} / ${formatMark(mark.max)}`,
          mark,
        });
        if (saved) {
          setLabel('');
          setValue('');
        }
      }
      refresh();
    } catch (err) {
      setError(err.message || 'Ajout de la capture impossible.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleRemoveShot = async (shotId) => {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await removeScreenshot(attemptId, shotId);
      if (!ok) {
        setError('Suppression impossible : vérifiez votre connexion puis réessayez.');
        return;
      }
      setError('');
      refresh();
    } catch (err) {
      setError(err.message || 'Suppression impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-primary/10 bg-white p-6 shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
            Compléments du relevé
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-primary/45">
            Ajoutez des résultats saisis manuellement et des captures d’écran : ils sont enregistrés
            avec la copie et repris dans le PDF téléchargé.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-primary/5 px-2.5 py-1 text-[11px] font-semibold text-primary/50">
          {extras.manualResults.length} résultat(s) · {extras.screenshots.length} capture(s)
        </span>
      </header>

      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        {/* Résultats manuels */}
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-primary/50">
            Questions pratiques
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-primary/40">
            Indiquez la question et la note obtenue (ex. « 1,5 / 2 »). Le total pratique entre dans
            la note générale sur 10.
          </p>

          <form className="mt-2 space-y-2" onSubmit={submitManual}>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="manual-label"
                name="manual-label"
                type="text"
                value={label}
                onChange={(event) => {
                  setLabel(event.target.value);
                  setError('');
                }}
                placeholder="Question (ex. Écrire un programme en C)"
                className="w-full rounded-lg border border-primary/15 bg-white px-3 py-2 text-sm text-primary placeholder:text-primary/30 focus:border-gold focus:outline-none"
              />
              <input
                id="manual-value"
                name="manual-value"
                type="text"
                inputMode="decimal"
                value={value}
                onChange={(event) => {
                  setValue(event.target.value);
                  setError('');
                }}
                placeholder="1,5 / 2"
                className="w-full rounded-lg border border-primary/15 bg-white px-3 py-2 text-sm text-primary placeholder:text-primary/30 focus:border-gold focus:outline-none sm:w-28"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus size={14} /> Ajouter la question
              </button>
              {extras.manualResults.length > 0 && (
                <span className="text-[11px] font-semibold text-primary/50">
                  Total pratique : {formatMark(practicalTotal.obtained)} /{' '}
                  {formatMark(practicalTotal.max)}
                </span>
              )}
            </div>
          </form>

          {extras.manualResults.length > 0 ? (
            <ul className="mt-3 divide-y divide-primary/5 rounded-lg border border-primary/10">
              {extras.manualResults.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="min-w-0 break-words text-sm text-primary/70">{item.label}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="rounded bg-gold/15 px-2 py-0.5 text-xs font-bold text-primary">
                      {item.value}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveManual(item.id)}
                      aria-label={`Supprimer le résultat ${item.label}`}
                      className="rounded p-1 text-primary/30 transition-colors hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-primary/40">Aucun résultat manuel pour l’instant.</p>
          )}
        </div>

        {/* Captures d'écran */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-primary/50">
              Captures d’écran
            </h3>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/15 px-2.5 py-1.5 text-[11px] font-semibold text-primary transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              {busy ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />}
              {busy ? 'Traitement…' : 'Ajouter'}
            </button>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFiles}
            className="sr-only"
            aria-label="Ajouter des captures d’écran"
          />

          {extras.screenshots.length > 0 ? (
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {extras.screenshots.map((shot) => (
                <li
                  key={shot.id}
                  className="group relative overflow-hidden rounded-lg border border-primary/10 bg-slate-50"
                >
                  <img
                    src={shot.dataUrl}
                    alt={shot.name || 'Capture d’écran'}
                    className="h-24 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveShot(shot.id)}
                    aria-label={`Supprimer la capture ${shot.name || ''}`}
                    className="absolute right-1 top-1 rounded-md bg-white/95 p-1 text-primary/50 shadow-sm transition-colors hover:text-red-600"
                  >
                    <Trash2 size={12} />
                  </button>
                  <p className="truncate px-1.5 py-1 text-[10px] text-primary/45">{shot.name}</p>
                </li>
              ))}
            </ul>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="mt-2 flex h-24 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-primary/20 text-xs text-primary/40 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              <ImagePlus size={18} />
              Cliquez pour ajouter des captures
            </button>
          )}

          <p className="mt-2 text-[11px] leading-relaxed text-primary/40">
            JPEG compressé (1600 px max.). Les captures sont incluses dans le PDF.
          </p>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
    </section>
  );
}
