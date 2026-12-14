// Image merger node: combine 2+ image cards into one image (side by side, stacked, grid or freestyle).
// Rendering happens on a canvas in the browser; nothing is uploaded.
import { Combine, Download, Loader2 } from "lucide-react";
import { fmtSize } from "./convert";
import { type El, type ImageEl, type ImgMerge, type MergeLayout, type View, bounds, unionBounds } from "./model";

export const MERGE_FMT = {
  png: { label: "PNG", mime: "image/png", ext: "png" },
  jpeg: { label: "JPG", mime: "image/jpeg", ext: "jpg" },
  webp: { label: "WebP", mime: "image/webp", ext: "webp" },
} as const;
const LAYOUTS: { k: MergeLayout; label: string }[] = [
  { k: "row", label: "Side by side" },
  { k: "col", label: "Stacked" },
  { k: "grid", label: "Grid" },
  { k: "free", label: "Freestyle" },
];
const MAX_SIDE = 12000, MAX_PX = 40e6;

export const isMergeable = (e: El): e is ImageEl => e.type === "image" && !e.hidden && !e.locked;
/** Inputs in reading order: top-to-bottom rows, left-to-right within a row. */
export function readingOrder(els: ImageEl[]): ImageEl[] {
  return [...els].sort((a, b) => {
    const ba = bounds(a), bb = bounds(b);
    const dy = ba.y + ba.h / 2 - (bb.y + bb.h / 2);
    return Math.abs(dy) < Math.min(ba.h, bb.h) / 2 ? ba.x - bb.x : dy;
  });
}
export const defaultMerge = (from: string[]): ImgMerge => ({
  from, layout: "row", cols: Math.max(2, Math.ceil(Math.sqrt(from.length))), gap: 0, bg: "transparent",
  align: "center", match: "height", radius: 0, fmt: "png",
});

export function gridDims(m: ImgMerge, n: number) {
  const c = Math.max(1, Math.min(m.cols, n));
  return { c, r: Math.ceil(n / c) };
}
export function mergeLabel(m: ImgMerge, n: number, w: number, h: number) {
  const g = gridDims(m, n);
  const lay = m.layout === "row" ? "side by side" : m.layout === "col" ? "stacked" : m.layout === "grid" ? `grid ${g.c}×${g.r}` : "freestyle";
  return `Merge · ${n} image${n === 1 ? "" : "s"} · ${lay} · ${w}×${h}`;
}
/** Everything that changes the merged pixels; the editor re-renders when it changes. */
export function mergeSig(m: ImgMerge, byId: Map<string, El>) {
  const ins = m.from.map((id) => {
    const e = byId.get(id);
    if (!e || e.type !== "image" || e.hidden) return "-";
    const geo = m.layout === "free" ? `@${Math.round(e.x)},${Math.round(e.y)},${Math.round(e.w)},${Math.round(e.h)},${Math.round(e.rotation)}` : "";
    return `${id}:${e.src.length}:${e.src.slice(-24)}${geo}`;
  });
  return JSON.stringify([m.layout, m.cols, m.gap, m.bg, m.align, m.match, m.radius, m.fmt, ins]);
}

async function loadBitmap(src: string): Promise<{ img: CanvasImageSource; w: number; h: number }> {
  const blob = await (await fetch(src)).blob();
  if (blob.type !== "image/svg+xml") {
    try {
      const b = await createImageBitmap(blob);
      return { img: b, w: b.width, h: b.height };
    } catch { /* fall back to <img> */ }
  }
  const img = new Image();
  img.src = src;
  await img.decode();
  return { img, w: img.naturalWidth || 512, h: img.naturalHeight || 512 };
}
const toDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

type Item = { x: number; y: number; w: number; h: number; rot: number };
const off = (free: number, a: ImgMerge["align"]) => (a === "start" ? 0 : a === "center" ? free / 2 : free);

/** Render the merge. `inputs` are the live input cards, in `from` order (z-order is used for freestyle). */
export async function renderMerge(inputs: ImageEl[], m: ImgMerge, zOrder: string[]) {
  if (!inputs.length) throw new Error("no inputs");
  const bms = await Promise.all(inputs.map((e) => loadBitmap(e.src)));
  let items: Item[] = [];
  let W = 0, H = 0;
  if (m.layout === "free") {
    const U = unionBounds(inputs)!;
    const s = Math.max(...inputs.map((e, i) => bms[i].w / Math.max(1, e.w)));
    W = U.w * s;
    H = U.h * s;
    items = inputs.map((e) => ({ x: (e.x - U.x) * s, y: (e.y - U.y) * s, w: e.w * s, h: e.h * s, rot: e.rotation }));
  } else {
    let sz = bms.map((b) => ({ w: b.w, h: b.h }));
    if (m.match === "height") {
      const T = Math.max(...sz.map((s) => s.h));
      sz = sz.map((s) => ({ w: (s.w * T) / s.h, h: T }));
    } else if (m.match === "width") {
      const T = Math.max(...sz.map((s) => s.w));
      sz = sz.map((s) => ({ w: T, h: (s.h * T) / s.w }));
    }
    const g = m.gap;
    if (m.layout === "row") {
      H = Math.max(...sz.map((s) => s.h));
      let x = 0;
      items = sz.map((s) => {
        const it = { x, y: off(H - s.h, m.align), w: s.w, h: s.h, rot: 0 };
        x += s.w + g;
        return it;
      });
      W = x - g;
    } else if (m.layout === "col") {
      W = Math.max(...sz.map((s) => s.w));
      let y = 0;
      items = sz.map((s) => {
        const it = { x: off(W - s.w, m.align), y, w: s.w, h: s.h, rot: 0 };
        y += s.h + g;
        return it;
      });
      H = y - g;
    } else {
      const { c, r } = gridDims(m, sz.length);
      const cw = Array.from({ length: c }, (_, j) => Math.max(...sz.filter((_, i) => i % c === j).map((s) => s.w)));
      const rh = Array.from({ length: r }, (_, j) => Math.max(...sz.filter((_, i) => Math.floor(i / c) === j).map((s) => s.h)));
      const cx = cw.map((_, j) => cw.slice(0, j).reduce((a, b) => a + b + g, 0));
      const ry = rh.map((_, j) => rh.slice(0, j).reduce((a, b) => a + b + g, 0));
      items = sz.map((s, i) => {
        const col = i % c, row = Math.floor(i / c);
        return { x: cx[col] + off(cw[col] - s.w, m.align), y: ry[row] + off(rh[row] - s.h, m.align), w: s.w, h: s.h, rot: 0 };
      });
      W = cw.reduce((a, b) => a + b, 0) + g * (c - 1);
      H = rh.reduce((a, b) => a + b, 0) + g * (r - 1);
    }
  }
  // Keep the canvas within what browsers can encode.
  const f = Math.min(1, MAX_SIDE / Math.max(W, H), Math.sqrt(MAX_PX / (W * H)));
  const cw = Math.max(1, Math.round(W * f)), ch = Math.max(1, Math.round(H * f));
  const canvas = Object.assign(document.createElement("canvas"), { width: cw, height: ch });
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  const F = MERGE_FMT[m.fmt];
  const bg = m.bg === "transparent" && m.fmt === "jpeg" ? "#ffffff" : m.bg;
  if (bg !== "transparent") {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
  }
  const order = m.layout === "free" ? inputs.map((_, i) => i).sort((a, b) => zOrder.indexOf(inputs[a].id) - zOrder.indexOf(inputs[b].id)) : inputs.map((_, i) => i);
  for (const i of order) {
    const it = items[i];
    const w = it.w * f, h = it.h * f;
    ctx.save();
    ctx.translate((it.x + it.w / 2) * f, (it.y + it.h / 2) * f);
    if (it.rot) ctx.rotate((it.rot * Math.PI) / 180);
    const rr = Math.min(m.radius * f, w / 2, h / 2);
    if (rr > 0) {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, rr);
      ctx.clip();
    }
    ctx.drawImage(bms[i].img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  for (const b of bms) if ("close" in b.img) (b.img as ImageBitmap).close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, F.mime, 0.92));
  if (!blob || blob.type !== F.mime) throw new Error(`${F.label} isn't supported in this browser`);
  return { src: await toDataUrl(blob), mime: blob.type, size: blob.size, w: cw, h: ch };
}

function screenRect(el: El, v: View) {
  const b = bounds(el);
  return { x: b.x * v.zoom + v.x, y: b.y * v.zoom + v.y, w: b.w * v.zoom, h: b.h * v.zoom };
}

const seg = (on: boolean) =>
  `flex-1 whitespace-nowrap rounded-lg px-1 py-1 text-[11px] font-medium ${on ? "bg-accent text-on-accent" : "text-fg hover:bg-hover"}`;

export function MergeChrome({
  elements, selected, view, dragging, busy, onMerge, onPatch, onDownload,
}: {
  elements: El[];
  selected: string[];
  view: View;
  dragging: boolean;
  busy: Set<string>;
  onMerge: (ids: string[]) => void;
  onPatch: (id: string, patch: Partial<ImgMerge>) => void;
  onDownload: (id: string) => void;
}) {
  const W = typeof window === "undefined" ? 1000 : window.innerWidth;
  const H = typeof window === "undefined" ? 800 : window.innerHeight;
  const byId = new Map(elements.map((e) => [e.id, e]));
  const selImgs = selected.map((id) => byId.get(id)).filter((e): e is ImageEl => !!e && isMergeable(e));
  const outs = elements.filter((e): e is ImageEl & { merge: ImgMerge } => e.type === "image" && !!e.merge && !e.hidden);
  const single = selected.length === 1 ? outs.find((o) => o.id === selected[0]) : undefined;
  const liveCount = (m: ImgMerge) => m.from.filter((id) => byId.get(id)?.type === "image" && !byId.get(id)?.hidden).length;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* start: 2+ image cards selected */}
      {selImgs.length >= 2 && !dragging && (() => {
        const ub = unionBounds(selImgs)!;
        const x = (ub.x + ub.w / 2) * view.zoom + view.x;
        const y = (ub.y + ub.h) * view.zoom + view.y + 16;
        return (
          <button
            onClick={() => onMerge(selImgs.map((e) => e.id))}
            title="Combine the selected images into one"
            className="pointer-events-auto absolute flex h-8 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-black/5 bg-accent px-3.5 text-[12.5px] font-semibold text-on-accent shadow-lg hover:brightness-105"
            style={{ left: Math.min(Math.max(90, x), W - 90), top: Math.min(Math.max(70, y), H - 56) }}
          >
            <Combine size={14} strokeWidth={2.5} /> Merge images ({selImgs.length})
          </button>
        );
      })()}

      {/* wire labels */}
      {outs.map((o) => {
        const r = screenRect(o, view);
        if (r.x > W + 300 || r.y > H + 200 || r.x + r.w < -300 || r.y + r.h < -200 || !o.file) return null;
        return (
          <div
            key={o.id}
            className="absolute whitespace-nowrap rounded-xl border border-accent/50 bg-panel/95 px-2.5 py-1 text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg"
            style={{ left: r.x - 40, top: r.y + r.h / 2, transform: "translate(-100%, calc(-100% - 10px))" }}
          >
            {mergeLabel(o.merge, liveCount(o.merge), o.file.pw, o.file.ph)}
            {busy.has(o.id) && <Loader2 size={11} className="ml-1.5 inline animate-spin text-accent" />}
          </div>
        );
      })}

      {/* output controls */}
      {single && !dragging && (() => {
        const el = single;
        const m = el.merge;
        const r = screenRect(el, view);
        const n = liveCount(m);
        const free = m.layout === "free";
        const pw = Math.min(Math.max(r.w, 280), 320, W - 16);
        const PH = 340;
        // Below the card when it fits; otherwise beside it (tall merges), otherwise pinned to the bottom.
        const below = r.y + r.h + 18 <= H - PH;
        const beside = !below && r.x + r.w + 70 + pw <= W - 80;
        const left = beside ? r.x + r.w + 70 : Math.max(8, Math.min(r.x, W - pw - 84 /* clear the right tool rail */));
        const top = below ? Math.max(8, r.y + r.h + 18) : beside ? Math.min(Math.max(70, r.y), H - PH) : H - PH;
        const set = (p: Partial<ImgMerge>) => onPatch(el.id, p);
        const bgKind = m.bg === "transparent" ? "transparent" : m.bg === "#ffffff" ? "white" : m.bg === "#000000" ? "black" : "custom";
        const alignNames = m.layout === "row" ? ["Top", "Middle", "Bottom"] : m.layout === "col" ? ["Left", "Center", "Right"] : ["Start", "Center", "End"];
        const row = "mt-2 flex items-center gap-2";
        return (
          <div className="pointer-events-auto absolute rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass" style={{ left, top, width: pw }}>
            {n ? (
              <>
                <div className="flex gap-1 rounded-xl bg-hover p-0.5">
                  {LAYOUTS.map((l) => (
                    <button
                      key={l.k}
                      className={seg(m.layout === l.k)}
                      onClick={() => set({ layout: l.k, ...(m.match !== "none" && l.k !== "free" ? { match: l.k === "col" ? "width" : "height" } : {}) })}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
                {m.layout === "grid" && (
                  <label className={row}>
                    <span className="w-16 shrink-0">Columns</span>
                    <input type="range" min={1} max={Math.max(2, n)} step={1} value={Math.min(m.cols, n)} onChange={(e) => set({ cols: +e.target.value })} className="min-w-0 flex-1 accent-accent" />
                    <span className="w-8 text-right tabular-nums text-fg">{Math.min(m.cols, n)}</span>
                  </label>
                )}
                {!free && (
                  <label className={row}>
                    <span className="w-16 shrink-0">Gap</span>
                    <input type="range" min={0} max={200} step={2} value={m.gap} onChange={(e) => set({ gap: +e.target.value })} className="min-w-0 flex-1 accent-accent" />
                    <span className="w-8 text-right tabular-nums text-fg">{m.gap}</span>
                  </label>
                )}
                <label className={row}>
                  <span className="w-16 shrink-0">Corners</span>
                  <input type="range" min={0} max={200} step={2} value={m.radius} onChange={(e) => set({ radius: +e.target.value })} className="min-w-0 flex-1 accent-accent" />
                  <span className="w-8 text-right tabular-nums text-fg">{m.radius}</span>
                </label>
                {!free && (
                  <div className={row}>
                    <span className="w-16 shrink-0">Align</span>
                    <div className="flex flex-1 gap-1 rounded-xl bg-hover p-0.5">
                      {(["start", "center", "end"] as const).map((a, i) => (
                        <button key={a} className={seg(m.align === a)} onClick={() => set({ align: a })}>{alignNames[i]}</button>
                      ))}
                    </div>
                  </div>
                )}
                {!free && (
                  <div className={row}>
                    <span className="w-16 shrink-0">Match</span>
                    <div className="flex flex-1 gap-1 rounded-xl bg-hover p-0.5">
                      {(["none", "height", "width"] as const).map((k) => (
                        <button key={k} className={seg(m.match === k)} onClick={() => set({ match: k })}>{k === "none" ? "Off" : k === "height" ? "Height" : "Width"}</button>
                      ))}
                    </div>
                  </div>
                )}
                <div className={row}>
                  <span className="w-16 shrink-0">Background</span>
                  <select
                    value={bgKind}
                    onChange={(e) => {
                      const v = e.target.value;
                      set({ bg: v === "transparent" ? "transparent" : v === "white" ? "#ffffff" : v === "black" ? "#000000" : "#ffe17c" });
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-line bg-hover px-2 py-1 text-fg outline-none focus:border-accent"
                  >
                    <option value="transparent">Transparent</option>
                    <option value="white">White</option>
                    <option value="black">Black</option>
                    <option value="custom">Custom…</option>
                  </select>
                  {bgKind === "custom" && (
                    <input type="color" value={m.bg} onChange={(e) => set({ bg: e.target.value })} aria-label="Background colour" className="h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0" />
                  )}
                </div>
                <div className={row}>
                  <span className="w-16 shrink-0">Format</span>
                  <div className="flex flex-1 gap-1 rounded-xl bg-hover p-0.5">
                    {(["png", "jpeg", "webp"] as const).map((k) => (
                      <button key={k} className={seg(m.fmt === k)} onClick={() => set({ fmt: k })}>{MERGE_FMT[k].label}</button>
                    ))}
                  </div>
                </div>
                {m.fmt === "jpeg" && m.bg === "transparent" && <p className="mt-1.5 text-[10.5px]">JPG has no transparency, so the background is white.</p>}
                {free && <p className="mt-1.5 text-[10.5px]">Freestyle uses the cards' positions on the board — move them and the merge follows.</p>}
                <div className="mt-2 tabular-nums">
                  {el.file?.pw}×{el.file?.ph} · {fmtSize(el.file?.size ?? 0)}
                  {busy.has(el.id) && <Loader2 size={12} className="ml-1.5 inline animate-spin text-accent" />}
                </div>
              </>
            ) : (
              <p>All source images were deleted, so settings are locked.</p>
            )}
            <button
              onClick={() => onDownload(el.id)}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105"
            >
              <Download size={14} /> Download {MERGE_FMT[m.fmt].label}
            </button>
          </div>
        );
      })()}
    </div>
  );
}
