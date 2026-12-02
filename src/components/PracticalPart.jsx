import { useEffect, useState } from 'react';
import { ImageOff, Maximize2, X } from 'lucide-react';
import { formatDate } from '../utils/scoring.js';

/** Fenêtre plein écran pour agrandir une capture du relevé. */
function Lightbox({ shot, onClose }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Fermer"
        onClick={onClose}
        className="absolute inset-0 bg-primary/80 backdrop-blur-sm"
      />
      <figure className="relative flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <figcaption className="flex items-center justify-between gap-3 border-b border-primary/10 px-4 py-2.5 text-xs font-semibold text-primary">
          <span className="truncate">{shot.name || 'Capture d’écran'}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-md p-1 text-primary/40 hover:bg-primary/5 hover:text-primary"
          >
            <X size={16} />
          </button>
        </figcaption>
        <div className="min-h-0 flex-1 overflow-auto bg-slate-100 p-2">
          <img src={shot.dataUrl} alt={shot.name || 'Capture d’écran'} className="mx-auto max-h-[75vh] object-contain" />
        </div>
      </figure>
    </div>
  );
}

/**
 * Partie pratique du relevé : chaque question saisie manuellement, accompagnée
 * de sa capture d'écran (association par ordre de saisie, puis captures restantes).
 */
export default function PracticalPart({ attemptId: _attemptId, manualResults = [], screenshots = [] }) {
  const [zoom, setZoom] = useState(null);
  const items = manualResults.length > 0 ? manualResults : screenshots;
  const isManual = manualResults.length > 0;

  return (
    <section className="rounded-xl border border-primary/10 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 px-6 py-4">
        <div>
          <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
            Questions pratiques
          </h2>
          <p className="mt-1 text-xs text-primary/45">
            Question posée, note obtenue et capture d’écran correspondante.
          </p>
        </div>
        <span className="rounded-full bg-primary/5 px-2.5 py-1 text-[11px] font-semibold text-primary/50">
          {manualResults.length} question(s) · {screenshots.length} capture(s)
        </span>
      </header>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/5 text-primary/30">
            <ImageOff size={20} />
          </span>
          <p className="text-sm font-medium text-primary/60">Aucun élément pratique</p>
          <p className="max-w-sm text-xs leading-relaxed text-primary/40">
            l’administration ajoute les questions pratiques et leurs captures d’écran après
            correction ; ils apparaîtront ici et dans le relevé PDF.
          </p>
        </div>
      ) : (
        <ol className="divide-y divide-primary/5">
          {items.map((item, index) => {
            const shot = screenshots[index];
            return (
              <li key={item.id} className="grid gap-4 px-6 py-5 sm:grid-cols-[1fr_260px]">
                <div className="min-w-0">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-gold">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-snug text-primary">
                        {isManual ? item.label : item.name || `Capture ${index + 1}`}
                      </p>
                      {isManual && (
                        <p className="mt-1 inline-flex items-center gap-2 rounded-md bg-gold/15 px-2 py-0.5 text-xs font-bold text-primary">
                          {item.value}
                        </p>
                      )}
                      {item.addedAt && (
                        <p className="mt-1.5 text-[11px] text-primary/35">
                          Ajouté le {formatDate(item.addedAt)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  {shot ? (
                    <button
                      type="button"
                      onClick={() => setZoom(shot)}
                      className="group relative block w-full overflow-hidden rounded-lg border border-primary/10 bg-slate-50"
                      aria-label={`Agrandir la capture ${shot.name || ''}`}
                    >
                      <img
                        src={shot.dataUrl}
                        alt={shot.name || 'Capture d’écran'}
                        loading="lazy"
                        className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <span className="absolute right-2 top-2 rounded-md bg-white/90 p-1 text-primary/60 opacity-0 transition-opacity group-hover:opacity-100">
                        <Maximize2 size={13} />
                      </span>
                    </button>
                  ) : (
                    <div className="flex h-32 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-primary/15 text-[11px] text-primary/30">
                      <ImageOff size={16} />
                      {isManual ? 'Aucune capture associée' : '—'}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {zoom && <Lightbox shot={zoom} onClose={() => setZoom(null)} />}
    </section>
  );
}
