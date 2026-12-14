// OCR "select area to read": drag one or more boxes on the image / PDF page; only those are read,
// in the order drawn. Works with mouse, pen and touch (pointer events, no page scrolling while drawing).
import { ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { dataUrlToBytes, pdfPagePreview } from "./docconvert";
import type { DocEl, ImageEl } from "./model";
import type { OcrAreas, OcrRect } from "./ocr";

/** Pages you can pick areas on (matches the OCR page limit). */
const MAX_PAGES = 50;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export const countAreas = (a: OcrAreas) => Object.values(a).reduce((n, r) => n + r.length, 0);

export default function OcrAreaPicker({ node, initial, onDone, onCancel }: { node: DocEl | ImageEl; initial: OcrAreas; onDone: (a: OcrAreas) => void; onCancel: () => void }) {
  const isPdf = node.type === "doc";
  const [areas, setAreas] = useState<OcrAreas>(initial);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(1);
  const [url, setUrl] = useState<string | null>(isPdf ? null : (node as ImageEl).src);
  const [err, setErr] = useState("");
  const [draft, setDraftState] = useState<OcrRect | null>(null);
  // Also kept in a ref: pointerup can arrive before React re-renders with the last move.
  const draftRef = useRef<OcrRect | null>(null);
  const setDraft = (d: OcrRect | null) => {
    draftRef.current = d;
    setDraftState(d);
  };
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const bytes = useRef<Uint8Array | null>(null);

  useEffect(() => {
    if (!isPdf) return;
    let live = true;
    setUrl(null);
    (async () => {
      bytes.current ??= await dataUrlToBytes(node.src);
      const r = await pdfPagePreview(bytes.current, page + 1);
      if (!live) return;
      setTotal(Math.min(r.total, MAX_PAGES));
      setUrl(r.url);
    })().catch(() => live && setErr("Couldn't show this page"));
    return () => {
      live = false;
    };
  }, [isPdf, node.src, page]);

  const rects = areas[page] ?? [];
  const setRects = (f: (r: OcrRect[]) => OcrRect[]) =>
    setAreas((a) => {
      const next = f(a[page] ?? []);
      const o = { ...a };
      if (next.length) o[page] = next;
      else delete o[page];
      return o;
    });

  // Keyboard stays inside the picker (Delete would otherwise remove the card on the canvas).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === "Escape") onCancel();
      else if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        setRects((r) => r.slice(0, -1));
      } else if (e.key === "Enter") onDone(areas);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const pos = (e: React.PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - b.left) / b.width), y: clamp((e.clientY - b.top) / b.height) };
  };
  const down = (e: React.PointerEvent) => {
    if (start.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    try {
      box.current!.setPointerCapture(e.pointerId);
    } catch {
      /* pointer already gone */
    }
    const p = pos(e);
    start.current = { ...p, id: e.pointerId };
    setDraft({ x: p.x, y: p.y, w: 0, h: 0 });
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const p = pos(e);
    setDraft({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
  };
  const up = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    start.current = null;
    const d = draftRef.current;
    setDraft(null);
    // Ignore taps and slivers.
    const b = box.current!.getBoundingClientRect();
    if (d && d.w * b.width >= 12 && d.h * b.height >= 12) setRects((r) => [...r, d]);
  };
  const cancelDraw = () => {
    start.current = null;
    setDraft(null);
  };

  const n = countAreas(areas);
  const btn = "rounded-lg border border-line px-2.5 py-1.5 text-[12px] text-fg hover:bg-hover disabled:opacity-40";
  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex flex-col items-center bg-black/70 p-2 sm:p-4"
      role="dialog"
      aria-label="Select areas to read"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="flex w-full max-w-[960px] flex-wrap items-center gap-2 rounded-t-2xl border border-line bg-panel px-3 py-2">
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-fg">Select areas to read</div>
          <div className="text-[11px] leading-snug text-muted">Drag a box around each part you want (e.g. the article). They're read in the order you draw them; pages without boxes are read whole.</div>
        </div>
        <button onClick={onCancel} aria-label="Cancel" className="rounded-lg p-1.5 text-muted hover:bg-hover hover:text-fg">
          <X size={16} />
        </button>
      </div>
      <div className="flex min-h-0 w-full max-w-[960px] flex-1 items-center justify-center overflow-hidden border-x border-line bg-[#2a2a2e] p-2">
        {url ? (
          <div
            ref={box}
            className="relative max-h-full max-w-full cursor-crosshair select-none"
            style={{ touchAction: "none" }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={cancelDraw}
            onLostPointerCapture={cancelDraw}
          >
            <img src={url} alt="" draggable={false} className="block max-h-[calc(100dvh-190px)] max-w-full object-contain" />
            {rects.map((r, i) => (
              <div key={i} className="absolute border-2 border-accent bg-accent/15" style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }}>
                <span className="absolute -left-0.5 -top-0.5 rounded-br-md bg-accent px-1.5 text-[11px] font-semibold leading-5 text-on-accent">{i + 1}</span>
                <button
                  aria-label={`Remove area ${i + 1}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setRects((rs) => rs.filter((_, k) => k !== i))}
                  className="absolute -right-0.5 -top-0.5 grid h-6 w-6 place-items-center rounded-bl-md bg-accent text-on-accent"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
            {draft && <div className="pointer-events-none absolute border-2 border-dashed border-accent bg-accent/10" style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%`, width: `${draft.w * 100}%`, height: `${draft.h * 100}%` }} />}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[12px] text-white/80">
            {err || (
              <>
                <Loader2 size={14} className="animate-spin" /> Loading page…
              </>
            )}
          </div>
        )}
      </div>
      <div className="flex w-full max-w-[960px] flex-wrap items-center gap-1.5 rounded-b-2xl border border-line bg-panel px-3 py-2">
        {isPdf && (
          <div className="flex items-center gap-1">
            <button aria-label="Previous page" disabled={page <= 0} onClick={() => setPage((p) => p - 1)} className={`${btn} px-1.5`}>
              <ChevronLeft size={14} />
            </button>
            <span className="min-w-[64px] text-center text-[12px] text-fg">
              Page {page + 1} / {total}
            </span>
            <button aria-label="Next page" disabled={page >= total - 1} onClick={() => setPage((p) => p + 1)} className={`${btn} px-1.5`}>
              <ChevronRight size={14} />
            </button>
          </div>
        )}
        <button disabled={!rects.length} onClick={() => setRects((r) => r.slice(0, -1))} className={btn}>
          Undo
        </button>
        <button disabled={!n} onClick={() => setAreas({})} className={btn}>
          Clear all
        </button>
        {isPdf && total > 1 && (
          <button
            disabled={!rects.length}
            onClick={() => setAreas(() => Object.fromEntries(Array.from({ length: total }, (_, i) => [i, rects.map((r) => ({ ...r }))])))}
            className={btn}
            title="Use this page's boxes on every page"
          >
            Same on all pages
          </button>
        )}
        <span className="ml-auto text-[11px] text-muted">{n ? `${n} area${n > 1 ? "s" : ""}` : "Whole page"}</span>
        <button onClick={() => onDone(areas)} className="rounded-xl bg-accent px-4 py-1.5 text-sm font-semibold text-on-accent hover:brightness-105">
          Done
        </button>
      </div>
    </div>,
    // Inside the editor's theme root, so the light/dark colours apply.
    document.querySelector(".ui-light, .ui-dark") ?? document.body,
  );
}
