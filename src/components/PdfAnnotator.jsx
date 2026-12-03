import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Eraser, Loader2, Pencil, Save, Trash2, Undo2 } from 'lucide-react';
import { fetchCourseworkPdf } from '../services/storage.js';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

/* Traits conservés en coordonnées relatives (0 → 1) : le dessin reste aligné
   quelle que soit la taille d'affichage ou la largeur de l'écran. */
const COLORS = [
  { value: '#dc2626', label: 'Rouge' },
  { value: '#2563eb', label: 'Bleu' },
  { value: '#16a34a', label: 'Vert' },
  { value: '#111827', label: 'Noir' },
];

const PEN_WIDTH = 2.5;
const ERASER_RADIUS = 0.012; // en fraction de la largeur de page

function distanceToSegment(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq === 0) return Math.hypot(px - ax, py - ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / lengthSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function strokeHits(stroke, x, y) {
  const points = stroke.points || [];
  if (points.length === 1) return Math.hypot(x - points[0][0], y - points[0][1]) <= ERASER_RADIUS;
  for (let i = 1; i < points.length; i += 1) {
    if (distanceToSegment(x, y, points[i - 1], points[i]) <= ERASER_RADIUS) return true;
  }
  return false;
}

/**
 * Lecteur PDF annotable : crayon, gomme, annuler.
 * `readOnly` sert à montrer le TP corrigé à l'étudiant, sans outils.
 */
export default function PdfAnnotator({
  userId,
  annotations = [],
  onSave,
  readOnly = false,
  saving = false,
}) {
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [pages, setPages] = useState([]);
  const [strokes, setStrokes] = useState(annotations);
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState(COLORS[0].value);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(annotations));

  const pdfRef = useRef(null);
  const wrapRef = useRef(null);
  const canvasRefs = useRef([]);
  const overlayRefs = useRef([]);
  const drawingRef = useRef(null);

  /* ——— Chargement du document ——— */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const buffer = await fetchCourseworkPdf(userId);
        if (cancelled) return;
        const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
        if (cancelled) return;
        pdfRef.current = pdf;

        const dims = [];
        for (let num = 1; num <= pdf.numPages; num += 1) {
          const page = await pdf.getPage(num);
          const viewport = page.getViewport({ scale: 1 });
          dims.push({ num, width: viewport.width, height: viewport.height });
        }
        if (cancelled) return;

        const available = Math.min(wrapRef.current?.clientWidth || 820, 900);
        const base = dims[0]?.width || 595;
        const scale = available / base;
        setPages(
          dims.map((dim) => ({
            ...dim,
            renderWidth: Math.round(dim.width * scale),
            renderHeight: Math.round(dim.height * scale),
          })),
        );
        setStatus('ready');
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'PDF illisible.');
          setStatus('error');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  /* ——— Rendu des pages du PDF ——— */
  useEffect(() => {
    if (!pages.length || !pdfRef.current) return;
    let cancelled = false;

    (async () => {
      for (const page of pages) {
        if (cancelled) return;
        const pdfPage = await pdfRef.current.getPage(page.num);
        const canvas = canvasRefs.current[page.num - 1];
        if (!canvas) continue;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({
          scale: (page.renderWidth / page.width) * dpr,
        });
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        canvas.style.width = `${page.renderWidth}px`;
        canvas.style.height = `${page.renderHeight}px`;
        const context = canvas.getContext('2d');
        context.clearRect(0, 0, canvas.width, canvas.height);
        await pdfPage.render({ canvasContext: context, viewport }).promise;

        const overlay = overlayRefs.current[page.num - 1];
        if (overlay) {
          overlay.width = Math.round(page.renderWidth * dpr);
          overlay.height = Math.round(page.renderHeight * dpr);
          overlay.style.width = `${page.renderWidth}px`;
          overlay.style.height = `${page.renderHeight}px`;
        }
      }
      if (!cancelled) setStatus('rendered');
    })();

    return () => {
      cancelled = true;
    };
  }, [pages]);

  /* ——— Redessin des traits ——— */
  const paint = useCallback(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    pages.forEach((page) => {
      const overlay = overlayRefs.current[page.num - 1];
      if (!overlay) return;
      const ctx = overlay.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, overlay.width, overlay.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const pageStrokes = strokes.filter((stroke) => stroke.page === page.num);
      const live = drawingRef.current;
      if (live && live.page === page.num) pageStrokes.push(live);

      pageStrokes.forEach((stroke) => {
        if (!stroke.points?.length) return;
        ctx.strokeStyle = stroke.color || COLORS[0].value;
        ctx.lineWidth = stroke.width || PEN_WIDTH;
        ctx.beginPath();
        stroke.points.forEach(([x, y], index) => {
          const px = x * page.renderWidth;
          const py = y * page.renderHeight;
          if (index === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        if (stroke.points.length === 1) {
          const [x, y] = stroke.points[0];
          ctx.arc(x * page.renderWidth, y * page.renderHeight, (stroke.width || PEN_WIDTH) / 2, 0, Math.PI * 2);
          ctx.fillStyle = stroke.color || COLORS[0].value;
          ctx.fill();
        } else {
          ctx.stroke();
        }
      });
    });
  }, [pages, strokes]);

  useEffect(() => {
    if (status === 'rendered') paint();
  }, [status, paint]);

  const dirty = JSON.stringify(strokes) !== savedJson;

  /* ——— Dessin ——— */
  const pointFromEvent = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [
      Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    ];
  };

  /* La mise à jour doit rester pure : StrictMode appelle l'updater deux fois,
     et une variable mutée à l'extérieur ferait réapparaître le trait gommé. */
  const eraseAt = (pageNumber, x, y) => {
    setStrokes((prev) => {
      const index = prev.findIndex(
        (stroke) => stroke.page === pageNumber && strokeHits(stroke, x, y),
      );
      if (index === -1) return prev;
      return [...prev.slice(0, index), ...prev.slice(index + 1)];
    });
  };

  const handlePointerDown = (event, page) => {
    if (readOnly) return;
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      /* pointeur déjà relâché : le dessin reste possible sans capture */
    }
    const [x, y] = pointFromEvent(event);

    if (tool === 'eraser') {
      eraseAt(page.num, x, y);
      return;
    }

    drawingRef.current = { page: page.num, color, width: PEN_WIDTH, points: [[x, y]] };
    paint();
  };

  const handlePointerMove = (event, page) => {
    if (readOnly) return;
    if (tool === 'eraser') {
      if (event.buttons !== 1) return;
      const [x, y] = pointFromEvent(event);
      eraseAt(page.num, x, y);
      return;
    }
    const live = drawingRef.current;
    if (!live || live.page !== page.num) return;
    const [x, y] = pointFromEvent(event);
    const last = live.points[live.points.length - 1];
    /* Filtre les micro-mouvements : moins de points, traits plus légers. */
    if (Math.hypot(x - last[0], y - last[1]) < 0.002) return;
    live.points.push([x, y]);
    paint();
  };

  const handlePointerUp = () => {
    const live = drawingRef.current;
    drawingRef.current = null;
    if (!live) return;
    setStrokes((prev) => [...prev, live]);
  };

  const undo = () => setStrokes((prev) => prev.slice(0, -1));
  const clearAll = () => {
    if (!strokes.length) return;
    if (!window.confirm('Effacer tous les traits du TP ?')) return;
    setStrokes([]);
  };

  const save = async () => {
    const result = await onSave?.(strokes);
    if (result !== false) setSavedJson(JSON.stringify(strokes));
  };

  return (
    <section className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => setTool('pen')}
                aria-pressed={tool === 'pen'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  tool === 'pen'
                    ? 'bg-primary text-white'
                    : 'border border-primary/15 bg-white text-primary hover:bg-slate-50'
                }`}
              >
                <Pencil size={14} /> Crayon
              </button>
              <button
                type="button"
                onClick={() => setTool('eraser')}
                aria-pressed={tool === 'eraser'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  tool === 'eraser'
                    ? 'bg-primary text-white'
                    : 'border border-primary/15 bg-white text-primary hover:bg-slate-50'
                }`}
              >
                <Eraser size={14} /> Gomme
              </button>

              <span className="mx-1 hidden h-6 w-px bg-primary/10 sm:block" />

              <div className="flex items-center gap-1.5" role="group" aria-label="Couleur du crayon">
                {COLORS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setColor(item.value);
                      setTool('pen');
                    }}
                    aria-label={item.label}
                    aria-pressed={color === item.value}
                    title={item.label}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      color === item.value ? 'scale-110 border-primary' : 'border-white ring-1 ring-primary/20'
                    }`}
                    style={{ backgroundColor: item.value }}
                  />
                ))}
              </div>

              <span className="mx-1 hidden h-6 w-px bg-primary/10 sm:block" />

              <button
                type="button"
                onClick={undo}
                disabled={!strokes.length}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/15 px-3 py-2 text-xs font-semibold text-primary hover:bg-slate-50 disabled:opacity-40"
              >
                <Undo2 size={14} /> Annuler
              </button>
              <button
                type="button"
                onClick={clearAll}
                disabled={!strokes.length}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/15 px-3 py-2 text-xs font-semibold text-primary hover:bg-slate-50 disabled:opacity-40"
              >
                <Trash2 size={14} /> Tout effacer
              </button>
            </>
          )}
          {readOnly && (
            <p className="text-xs font-semibold text-primary/55">
              Travail corrigé — annotations de l’administration
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-primary/40">
            {strokes.length} trait{strokes.length > 1 ? 's' : ''}
            {dirty && !readOnly ? ' · non enregistré' : ''}
          </span>
          {!readOnly && (
            <button
              type="button"
              onClick={save}
              disabled={!dirty || saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3.5 py-2 text-xs font-bold text-primary transition-colors hover:bg-amber-400 disabled:opacity-40"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Enregistrer
            </button>
          )}
        </div>
      </header>

      <div ref={wrapRef} className="max-h-[70vh] overflow-auto bg-slate-100 p-3 sm:p-4">
        {status === 'loading' && (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-primary/50">
            <Loader2 size={22} className="animate-spin" />
            <p className="text-sm">Chargement du PDF…</p>
          </div>
        )}
        {status === 'error' && (
          <div className="flex h-64 flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-sm font-semibold text-primary">PDF indisponible</p>
            <p className="max-w-sm text-xs text-primary/50">{error}</p>
          </div>
        )}
        {status !== 'error' && (
          <div className="flex flex-col items-center gap-4">
            {pages.map((page) => (
              <div
                key={page.num}
                className="relative bg-white shadow-sm"
                style={{ width: page.renderWidth, height: page.renderHeight }}
              >
                <canvas
                  ref={(el) => {
                    canvasRefs.current[page.num - 1] = el;
                  }}
                  className="block"
                />
                <canvas
                  ref={(el) => {
                    overlayRefs.current[page.num - 1] = el;
                  }}
                  onPointerDown={(event) => handlePointerDown(event, page)}
                  onPointerMove={(event) => handlePointerMove(event, page)}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className={`absolute inset-0 ${readOnly ? '' : tool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair'}`}
                  style={{ touchAction: 'none' }}
                />
                <span className="absolute -bottom-4 right-0 text-[10px] font-medium text-primary/30">
                  Page {page.num} / {pages.length}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
