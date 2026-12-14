// Creator tools renderer: Screen Frame, Grid & Slide, Multi Crop, Watermark, Palette.
// Pure canvas code that runs on the main thread (editor) and in the batch worker (OffscreenCanvas).
import { CROP_SIZES, FRAME_SIZES, GRADIENTS, gridCount } from "./fx-shared";
import type { CropOpts, FrameOpts, FxSpec, GridOpts, MarkOpts, PaletteOpts } from "./model";

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Src = { img: CanvasImageSource; w: number; h: number };
/** `patch` = values to merge into the step's options after a run (what was found, did it scan…). */
export type FxOut = { blob: Blob; w: number; h: number; key: string; label: string; colors?: string[]; patch?: Record<string, unknown> };
/** `srcBlob` = the source file's bytes (Metadata Cleaner, and matching the source's quality on re-encode). */
export type FxEnv = { canvas: (w: number, h: number) => AnyCanvas; srcMime: string; logo?: Src | null; srcBlob?: Blob | null };

const FONT = `"Satoshi", system-ui, -apple-system, "Segoe UI", sans-serif`;

export function toBlob(c: AnyCanvas, mime: string, quality = 0.92): Promise<Blob> {
  const p: Promise<Blob | null> = "convertToBlob" in c
    ? c.convertToBlob({ type: mime, quality }).catch(() => null)
    : new Promise((res) => (c as HTMLCanvasElement).toBlob(res, mime, quality));
  return p.then((b) => {
    if (!b) throw new Error("couldn't encode the image");
    return b;
  });
}
export function mk(env: FxEnv, w: number, h: number): { c: AnyCanvas; ctx: Ctx } {
  const c = env.canvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const ctx = c.getContext("2d") as Ctx | null;
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { c, ctx };
}
/** Photos stay JPG; everything else becomes PNG (keeps transparency). */
const outMime = (env: FxEnv) => (env.srcMime === "image/jpeg" ? "image/jpeg" : "image/png");

export async function renderFx(src: Src, spec: FxSpec, env: FxEnv): Promise<FxOut[]> {
  switch (spec.tool) {
    case "frame": return [await frame(src, spec.o, env)];
    case "grid": return grid(src, spec.o, env);
    case "crop": return crop(src, spec.o, env);
    case "mark": return [await mark(src, spec.o, env)];
    case "palette": return [await palette(src, spec.o, env)];
    case "icons": case "webset": case "meta": case "redact": {
      const dev = await import("./dev-core");
      return dev.renderDev(src, spec, env);
    }
    case "erase": {
      const m = await import("./inpaint-run");
      return [await m.eraseFx(src, spec.o, env)];
    }
    case "qr": {
      const q = await import("./qr-core");
      return [await q.renderQr(spec.o, env)];
    }
  }
}

// ---------- re-encoding at the source's quality ----------
/** libjpeg's quality from a JPEG's luminance quantisation table (≈ what the file was saved at). */
export async function jpegQuality(b: Blob): Promise<number | null> {
  const d = new Uint8Array(await b.slice(0, 256 * 1024).arrayBuffer());
  const STD = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
  if (d[0] !== 0xff || d[1] !== 0xd8) return null;
  for (let i = 2; i + 4 < d.length; ) {
    if (d[i] !== 0xff) return null;
    const m = d[i + 1], len = (d[i + 2] << 8) | d[i + 3];
    if (m === 0xdb) {
      const pq = d[i + 4] >> 4;
      let sum = 0;
      for (let k = 0; k < 64; k++) sum += pq ? (d[i + 5 + k * 2] << 8) | d[i + 6 + k * 2] : d[i + 5 + k];
      const std = STD.reduce((a, v) => a + v, 0);
      const scale = (sum * 100) / std;
      const q = scale <= 100 ? (200 - scale) / 2 : 5000 / scale;
      return Math.min(1, Math.max(0.3, q / 100));
    }
    if (m === 0xda) return null;
    i += 2 + len;
  }
  return null;
}
/**
 * Encode a re-drawn copy of the source so it stays about the source's size: JPG/WebP keep their format,
 * start at the source's own quality and step down while the result is clearly bigger than the original.
 */
export async function encodeLikeSource(c: AnyCanvas, env: FxEnv): Promise<Blob> {
  const m = env.srcMime;
  if (m !== "image/jpeg" && m !== "image/webp") return toBlob(c, "image/png");
  const src = env.srcBlob;
  let q = (src && m === "image/jpeg" ? await jpegQuality(src) : null) ?? 0.82;
  let out = await toBlob(c, m, q);
  if (out.type !== m) return toBlob(c, "image/png"); // browser can't encode this format
  if (!src) return out;
  const limit = src.size * 1.05;
  while (out.size > limit && q > 0.5) {
    q = Math.max(0.5, q - 0.06);
    out = await toBlob(c, m, q);
  }
  return out;
}

// ---------- Screen Frame ----------
function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function paintBg(ctx: Ctx, W: number, H: number, o: FrameOpts, src: Src, env: FxEnv) {
  if (o.bg === "transparent") return;
  if (o.bg === "solid") {
    ctx.fillStyle = o.color;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  if (o.bg === "blur") {
    // Cheap, portable blur: shrink a lot, then scale back up in two smooth steps.
    const s = Math.max(W / src.w, H / src.h);
    const tiny = mk(env, Math.max(4, W / 40), Math.max(4, H / 40));
    const tw = src.w * s / 40, th = src.h * s / 40;
    tiny.ctx.drawImage(src.img, (W / 40 - tw) / 2, (H / 40 - th) / 2, tw, th);
    const mid = mk(env, W / 8, H / 8);
    mid.ctx.drawImage(tiny.c, 0, 0, W / 8, H / 8);
    ctx.drawImage(mid.c, 0, 0, W, H);
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const g = GRADIENTS[o.bg] ?? GRADIENTS.honey;
  const a = (g.a - 90) * (Math.PI / 180);
  const len = Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a));
  const dx = (Math.cos(a) * len) / 2, dy = (Math.sin(a) * len) / 2;
  const lg = ctx.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy);
  g.stops.forEach((c, i) => lg.addColorStop(i / (g.stops.length - 1), c));
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, W, H);
}

async function frame(src: Src, o: FrameOpts, env: FxEnv): Promise<FxOut> {
  const ar = src.h / src.w;
  // Chrome sizes as fractions of the image width.
  const isWin = o.chrome === "browser-light" || o.chrome === "browser-dark" || o.chrome === "mac";
  const fb = o.chrome === "phone" ? 0.035 : 0; // bezel
  const ft = isWin ? 0.055 : fb;
  const cwF = 1 + 2 * fb, chF = ar + ft + fb;
  const S = FRAME_SIZES[o.size];
  let W: number, H: number, iw: number;
  if (!S.w) {
    iw = Math.min(src.w, 4000);
    const cw = iw * cwF, ch = iw * chF;
    const p = (o.pad / 100) * Math.min(cw, ch);
    W = cw + 2 * p;
    H = ch + 2 * p;
  } else {
    W = S.w;
    H = S.h;
    const p = (o.pad / 100) * Math.min(W, H);
    iw = Math.max(16, Math.min((W - 2 * p) / cwF, (H - 2 * p) / chF));
  }
  W = Math.round(W);
  H = Math.round(H);
  const cw = iw * cwF, ch = iw * chF;
  const x0 = (W - cw) / 2, y0 = (H - ch) / 2;
  const { c, ctx } = mk(env, W, H);
  paintBg(ctx, W, H, o, src, env);
  let r = (o.radius * cw) / 1000;
  if (o.chrome === "phone") r = Math.max(r, Math.min(cw, ch) * 0.11);
  r = Math.min(r, cw / 2, ch / 2);
  // Shadow under the whole window.
  if (o.shadow > 0) {
    ctx.save();
    const blur = (o.shadow / 100) * 0.07 * Math.min(W, H);
    ctx.shadowColor = `rgba(0,0,0,${0.18 + o.shadow / 350})`;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = blur * 0.35;
    rr(ctx, x0, y0, cw, ch, r);
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.restore();
  }
  const ix = x0 + fb * iw, iy = y0 + ft * iw, ih = iw * ar;
  if (isWin) {
    const dark = o.chrome === "browser-dark";
    const bar = ft * iw;
    rr(ctx, x0, y0, cw, ch, r);
    ctx.fillStyle = dark ? "#2b2e33" : o.chrome === "mac" ? "#e9e7e4" : "#f2f2f4";
    ctx.fill();
    ctx.save();
    rr(ctx, x0, y0, cw, ch, r);
    ctx.clip();
    ctx.drawImage(src.img, ix, iy, iw, ih);
    ctx.restore();
    const dr = bar * 0.17;
    ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(x0 + bar * 0.62 + i * dr * 3.2, y0 + bar / 2, dr, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });
    if (o.chrome !== "mac") {
      const aw = cw * 0.46, ah = bar * 0.56;
      rr(ctx, x0 + (cw - aw) / 2, y0 + (bar - ah) / 2, aw, ah, ah / 2);
      ctx.fillStyle = dark ? "#3c4047" : "#ffffff";
      ctx.fill();
    }
    // Hairline between the bar and the page.
    ctx.fillStyle = dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.07)";
    ctx.fillRect(x0, iy - Math.max(1, bar * 0.02), cw, Math.max(1, bar * 0.02));
  } else if (o.chrome === "phone") {
    rr(ctx, x0, y0, cw, ch, r);
    ctx.fillStyle = "#111214";
    ctx.fill();
    ctx.save();
    rr(ctx, ix, iy, iw, ih, Math.max(0, r - fb * iw));
    ctx.clip();
    ctx.drawImage(src.img, ix, iy, iw, ih);
    ctx.restore();
    // Camera pill on the short edge (top in portrait, left in landscape).
    const m = Math.min(iw, ih), pl = m * 0.28, pt = m * 0.075;
    if (iw <= ih) rr(ctx, x0 + (cw - pl) / 2, iy + m * 0.03, pl, pt, pt / 2);
    else rr(ctx, ix + m * 0.03, iy + (ih - pl) / 2, pt, pl, pt / 2);
    ctx.fillStyle = "#111214";
    ctx.fill();
  } else {
    ctx.save();
    rr(ctx, ix, iy, iw, ih, r);
    ctx.clip();
    ctx.drawImage(src.img, ix, iy, iw, ih);
    ctx.restore();
  }
  return { blob: await toBlob(c, "image/png"), w: W, h: H, key: "frame", label: `Screen Frame · ${S.label}` };
}

// ---------- Grid & Slide ----------
async function grid(src: Src, o: GridOpts, env: FxEnv): Promise<FxOut[]> {
  const n = gridCount(o);
  const cols = o.mode === "carousel" ? n : 3, rows = o.mode === "carousel" ? 1 : o.rows;
  const tw = 1080, th = o.mode === "carousel" && o.ratio === "portrait" ? 1350 : 1080;
  const TW = cols * tw, TH = rows * th;
  const s = Math.max(TW / src.w, TH / src.h);
  const sx = (src.w - TW / s) / 2, sy = (src.h - TH / s) / 2;
  const mime = outMime(env);
  const outs: FxOut[] = [];
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const { c, ctx } = mk(env, tw, th);
      if (mime === "image/jpeg") {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, tw, th);
      }
      ctx.drawImage(src.img, sx + (col * tw) / s, sy + (r * th) / s, tw / s, th / s, 0, 0, tw, th);
      // Carousels post left to right; profile grids post bottom-right first (the newest post shows top-left).
      const i = r * cols + col;
      const num = o.mode === "carousel" ? i + 1 : n - i;
      const word = o.mode === "carousel" ? "slide" : "post";
      outs.push({ blob: await toBlob(c, mime), w: tw, h: th, key: `${word}-${num}`, label: `${word === "slide" ? "Slide" : "Post"} ${num} of ${n}` });
    }
  }
  return outs;
}

// ---------- Multi Crop ----------
/** The source region for an aspect ratio, as big as possible and centred on the focal point. */
export function cropRect(sw: number, sh: number, a: number, fx: number, fy: number) {
  let cw = sw, ch = sw / a;
  if (ch > sh) {
    ch = sh;
    cw = sh * a;
  }
  const x = Math.min(Math.max(0, fx * sw - cw / 2), sw - cw);
  const y = Math.min(Math.max(0, fy * sh - ch / 2), sh - ch);
  return { x, y, w: cw, h: ch };
}
async function crop(src: Src, o: CropOpts, env: FxEnv): Promise<FxOut[]> {
  const sizes = CROP_SIZES.filter((s) => o.sizes.includes(s.k));
  if (!sizes.length) throw new Error("tick at least one size");
  const mime = outMime(env);
  const outs: FxOut[] = [];
  for (const s of sizes) {
    const r = cropRect(src.w, src.h, s.w / s.h, o.fx, o.fy);
    const { c, ctx } = mk(env, s.w, s.h);
    if (mime === "image/jpeg") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, s.w, s.h);
    }
    ctx.drawImage(src.img, r.x, r.y, r.w, r.h, 0, 0, s.w, s.h);
    outs.push({ blob: await toBlob(c, mime), w: s.w, h: s.h, key: s.k, label: `${s.label} · ${s.w}×${s.h}` });
  }
  return outs;
}

// ---------- Watermark ----------
async function mark(src: Src, o: MarkOpts, env: FxEnv): Promise<FxOut> {
  const W = src.w, H = src.h;
  const mime = outMime(env);
  const { c, ctx } = mk(env, W, H);
  if (mime === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.drawImage(src.img, 0, 0, W, H);
  const mw = Math.max(4, (o.size / 100) * W);
  let mh: number;
  let draw: (cx: number, cy: number) => void;
  if (o.kind === "logo") {
    const L = env.logo;
    if (!L) throw new Error("pick an image card as the logo");
    mh = (mw * L.h) / L.w;
    draw = (cx, cy) => ctx.drawImage(L.img, cx - mw / 2, cy - mh / 2, mw, mh);
  } else {
    const text = o.text.trim() || "©";
    ctx.font = `700 100px ${FONT}`;
    const tw = Math.max(1, ctx.measureText(text).width);
    const fs = (mw / tw) * 100;
    ctx.font = `700 ${fs}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = o.color;
    mh = fs * 1.1;
    draw = (cx, cy) => ctx.fillText(text, cx, cy);
  }
  ctx.globalAlpha = o.opacity;
  const rad = (o.rotation * Math.PI) / 180;
  if (o.pos === "tile") {
    const D = Math.hypot(W, H);
    const stepX = mw * 1.7, stepY = Math.max(mh * 2.6, mw * 0.45);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(rad);
    let row = 0;
    for (let y = -D / 2; y <= D / 2 + stepY; y += stepY, row++) {
      for (let x = -D / 2 - (row % 2 ? stepX / 2 : 0); x <= D / 2 + stepX; x += stepX) draw(x, y);
    }
    ctx.restore();
  } else {
    // Keep the rotated mark's bounding box inside the margin.
    const m = (o.margin / 100) * Math.min(W, H);
    const bw = Math.abs(mw * Math.cos(rad)) + Math.abs(mh * Math.sin(rad)), bh = Math.abs(mw * Math.sin(rad)) + Math.abs(mh * Math.cos(rad));
    const col = o.pos[1], rowC = o.pos[0];
    const cx = col === "l" ? m + bw / 2 : col === "c" ? W / 2 : W - m - bw / 2;
    const cy = rowC === "t" ? m + bh / 2 : rowC === "m" ? H / 2 : H - m - bh / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rad);
    draw(0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  return { blob: await encodeLikeSource(c, env), w: W, h: H, key: "mark", label: "Watermark" };
}

// ---------- Palette ----------
export const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
/** k-means (k-means++ start, fixed seed so the same image gives the same palette). Sorted by how much of the image each colour covers. */
export function extractColors(data: Uint8ClampedArray, k: number): { hex: string; share: number }[] {
  const px: number[] = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] >= 128) px.push(data[i], data[i + 1], data[i + 2]);
  const n = px.length / 3;
  if (!n) return [{ hex: "#000000", share: 1 }];
  let seed = 1234567;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const d2 = (i: number, c: number[]) => (px[i * 3] - c[0]) ** 2 + (px[i * 3 + 1] - c[1]) ** 2 + (px[i * 3 + 2] - c[2]) ** 2;
  const cents: number[][] = [];
  const first = Math.floor(rnd() * n);
  cents.push([px[first * 3], px[first * 3 + 1], px[first * 3 + 2]]);
  const dist = new Float64Array(n).fill(Infinity);
  while (cents.length < k) {
    let sum = 0;
    const last = cents[cents.length - 1];
    for (let i = 0; i < n; i++) {
      dist[i] = Math.min(dist[i], d2(i, last));
      sum += dist[i];
    }
    if (!sum) break;
    let t = rnd() * sum, j = 0;
    for (; j < n - 1; j++) if ((t -= dist[j]) <= 0) break;
    cents.push([px[j * 3], px[j * 3 + 1], px[j * 3 + 2]]);
  }
  const asg = new Int32Array(n);
  for (let it = 0; it < 14; it++) {
    const acc = cents.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < cents.length; c++) {
        const d = d2(i, cents[c]);
        if (d < bd) (bd = d), (best = c);
      }
      asg[i] = best;
      const a = acc[best];
      a[0] += px[i * 3];
      a[1] += px[i * 3 + 1];
      a[2] += px[i * 3 + 2];
      a[3]++;
    }
    acc.forEach((a, c) => a[3] && (cents[c] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]));
  }
  const counts = cents.map(() => 0);
  for (let i = 0; i < n; i++) counts[asg[i]]++;
  return cents
    .map((c, i) => ({ hex: hex(c[0], c[1], c[2]), share: counts[i] / n }))
    .filter((c) => c.share > 0)
    .sort((a, b) => b.share - a.share);
}
const lum = (h: string) => {
  const v = parseInt(h.slice(1), 16);
  return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
};
async function palette(src: Src, o: PaletteOpts, env: FxEnv): Promise<FxOut> {
  const s = Math.min(1, 160 / Math.max(src.w, src.h));
  const sm = mk(env, src.w * s, src.h * s);
  sm.ctx.drawImage(src.img, 0, 0, sm.c.width, sm.c.height);
  const cols = extractColors(sm.ctx.getImageData(0, 0, sm.c.width, sm.c.height).data, o.count).map((c) => c.hex);
  const W = 1200, band = 130, H = 520;
  const { c, ctx } = mk(env, W, H);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  const cw = W / cols.length;
  cols.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.floor(i * cw), 0, Math.ceil(cw) + 1, H - band);
    ctx.fillStyle = "#171e19";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.min(30, cw / 4.6)}px ${FONT}`;
    ctx.fillText(col.toUpperCase(), i * cw + cw / 2, H - band + 50);
    const v = parseInt(col.slice(1), 16);
    ctx.fillStyle = "#6b716d";
    ctx.font = `500 ${Math.min(19, cw / 7.5)}px ${FONT}`;
    ctx.fillText(`${v >> 16}, ${(v >> 8) & 255}, ${v & 255}`, i * cw + cw / 2, H - band + 88);
    ctx.fillStyle = lum(col) > 0.6 ? "rgba(0,0,0,0.45)" : "rgba(255,255,255,0.7)";
    ctx.font = `600 ${Math.min(22, cw / 6)}px ${FONT}`;
    ctx.fillText(String(i + 1), i * cw + cw / 2, 36);
  });
  return { blob: await toBlob(c, "image/png"), w: W, h: H, key: "palette", label: `Palette · ${cols.length} colours`, colors: cols };
}
