// Object remover: turns brush strokes into a mask, crops the area around it, runs MI-GAN on that crop
// (in a Web Worker from the editor, inline inside the batch worker) and blends the filled area back into
// the full-resolution image. Only the crop goes through the model, so large photos stay fast.
import { type FxEnv, type FxOut, type Src, encodeLikeSource, mk } from "./creator-core";
import { fxLabel } from "./fx-shared";
import type { InpaintProgress } from "./inpaint-core";
import type { EraseOpts, EraseStroke } from "./model";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** Longest side of the crop sent to the model (the pipeline works at 512 px inside the crop's hole area). */
const MAX_SIDE = 1024;
const MODEL_MB = 27;

// ---------- status for the editor panel ----------
export type InpaintStatus = { text: string; pct: number } | null;
const listeners = new Set<(s: InpaintStatus) => void>();
export function onInpaintStatus(cb: (s: InpaintStatus) => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}
const emit = (s: InpaintStatus) => listeners.forEach((l) => l(s));
const statusOf = (p: InpaintProgress): InpaintStatus =>
  p.stage === "download" ? { text: `Downloading AI model (${MODEL_MB} MB, once)…`, pct: p.pct } : p.stage === "init" ? { text: "Starting AI…", pct: 0 } : { text: "Removing…", pct: -1 };

// ---------- model runner ----------
let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { res: (o: Uint8Array) => void; rej: (e: Error) => void }>();
function getWorker(): Worker {
  if (worker) return worker;
  const w = new Worker(new URL("./inpaint.worker.ts", import.meta.url), { type: "module" });
  w.onmessage = (e: MessageEvent<{ id: number; done?: true; out?: Uint8Array; error?: string } & Partial<InpaintProgress>>) => {
    const m = e.data;
    const p = pending.get(m.id);
    if (!p) return;
    if (m.error !== undefined) {
      pending.delete(m.id);
      p.rej(new Error(m.error));
    } else if (m.done) {
      pending.delete(m.id);
      p.res(m.out!);
    } else if (m.stage) emit(statusOf(m as InpaintProgress));
  };
  w.onerror = () => {
    for (const p of pending.values()) p.rej(new Error("The object remover crashed (out of memory?)"));
    pending.clear();
    worker = null;
  };
  return (worker = w);
}
async function runModel(rgb: Uint8Array, mask: Uint8Array, w: number, h: number): Promise<Uint8Array> {
  if (typeof window !== "undefined" && typeof Worker !== "undefined") {
    const id = ++seq;
    const wk = getWorker();
    try {
      return await new Promise<Uint8Array>((res, rej) => {
        pending.set(id, { res, rej });
        wk.postMessage({ id, rgb, mask, w, h }, [rgb.buffer, mask.buffer]);
      });
    } finally {
      if (!pending.size) emit(null);
    }
  }
  const { runMigan } = await import("./inpaint-core");
  return runMigan(rgb, mask, w, h, () => {});
}

// ---------- mask ----------
/**
 * Draw the stroke mask (opaque white = fill) into `ctx`, for the source region starting at (ox, oy) scaled by `s`.
 * `grow` = extra radius in output px (covers object edges and halos).
 */
export function drawStrokes(ctx: Ctx, strokes: EraseStroke[], W: number, H: number, s: number, ox: number, oy: number, grow: number) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = ctx.fillStyle = "#fff";
  for (const k of strokes) {
    ctx.globalCompositeOperation = k.erase ? "destination-out" : "source-over";
    const rad = Math.max(0.5, k.r * W * s + (k.erase ? -grow : grow));
    const px = (i: number) => (k.pts[i] * W - ox) * s, py = (i: number) => (k.pts[i + 1] * H - oy) * s;
    if (k.pts.length <= 2) {
      ctx.beginPath();
      ctx.arc(px(0), py(0), rad, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.lineWidth = rad * 2;
    ctx.beginPath();
    ctx.moveTo(px(0), py(0));
    for (let i = 2; i < k.pts.length; i += 2) ctx.lineTo(px(i), py(i));
    ctx.stroke();
  }
  ctx.restore();
}

export async function eraseFx(src: Src, o: EraseOpts, env: FxEnv): Promise<FxOut> {
  const W = src.w, H = src.h;
  const { c, ctx } = mk(env, W, H);
  if (env.srcMime === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.drawImage(src.img, 0, 0, W, H);
  const label = fxLabel({ tool: "erase", o });
  const done = async (): Promise<FxOut> => ({ blob: await encodeLikeSource(c, env), w: W, h: H, key: "removed", label });

  // Bounding box of everything painted (eraser strokes only ever shrink it).
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const k of o.strokes) {
    if (k.erase) continue;
    const R = k.r * W + 8;
    for (let i = 0; i + 1 < k.pts.length; i += 2) {
      const x = k.pts[i] * W, y = k.pts[i + 1] * H;
      x0 = Math.min(x0, x - R); x1 = Math.max(x1, x + R);
      y0 = Math.min(y0, y - R); y1 = Math.max(y1, y + R);
    }
  }
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
  if (!(x1 > x0 && y1 > y0)) return done();

  // Context around the hole: generous, so the model sees what to continue.
  const m = Math.max(x1 - x0, y1 - y0) * 0.75 + 48;
  const cx0 = Math.max(0, Math.floor(x0 - m)), cy0 = Math.max(0, Math.floor(y0 - m));
  const cw = Math.min(W, Math.ceil(x1 + m)) - cx0, ch = Math.min(H, Math.ceil(y1 + m)) - cy0;
  const s = Math.min(1, MAX_SIDE / Math.max(cw, ch));
  const sw = Math.max(1, Math.round(cw * s)), sh = Math.max(1, Math.round(ch * s));

  const a = mk(env, sw, sh);
  a.ctx.drawImage(c, cx0, cy0, cw, ch, 0, 0, sw, sh);
  const mm = mk(env, sw, sh);
  const GROW = 4; // model-scale px
  drawStrokes(mm.ctx, o.strokes, W, H, s, cx0, cy0, GROW);
  const px = a.ctx.getImageData(0, 0, sw, sh).data;
  const mp = mm.ctx.getImageData(0, 0, sw, sh).data;
  const n = sw * sh;
  const rgb = new Uint8Array(3 * n), mask = new Uint8Array(n);
  let holes = 0;
  for (let i = 0; i < n; i++) {
    rgb[i] = px[i * 4];
    rgb[n + i] = px[i * 4 + 1];
    rgb[2 * n + i] = px[i * 4 + 2];
    const hole = mp[i * 4 + 3] > 40;
    mask[i] = hole ? 0 : 255;
    if (hole) holes++;
  }
  if (!holes) return done();

  const out = await runModel(rgb, mask, sw, sh);
  const img = a.ctx.createImageData(sw, sh);
  for (let i = 0; i < n; i++) {
    img.data[i * 4] = out[i];
    img.data[i * 4 + 1] = out[n + i];
    img.data[i * 4 + 2] = out[2 * n + i];
    img.data[i * 4 + 3] = 255;
  }
  a.ctx.putImageData(img, 0, 0);

  // Blend back at full resolution: only the (slightly grown, feathered) hole is replaced.
  const fm = mk(env, cw, ch);
  const feather = Math.max(1.5, 1.5 / s);
  if ("filter" in fm.ctx) fm.ctx.filter = `blur(${feather.toFixed(1)}px)`;
  drawStrokes(fm.ctx, o.strokes, W, H, 1, cx0, cy0, GROW / s);
  if ("filter" in fm.ctx) fm.ctx.filter = "none";
  fm.ctx.globalCompositeOperation = "source-in";
  fm.ctx.drawImage(a.c, 0, 0, sw, sh, 0, 0, cw, ch);
  ctx.drawImage(fm.c, cx0, cy0);
  return done();
}
