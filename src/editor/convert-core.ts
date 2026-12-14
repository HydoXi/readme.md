// Shared encoder used by the converter worker (and on the main thread when workers can't draw).
/** Exact output size in pixels (centre-cropped to fill). `dpi` is written into JPEG files so they print at the intended size. */
export type ExactPx = { w: number; h: number; dpi?: number };
export type EncodeReq = {
  mime: string;
  quality: number;
  maxW: number | null;
  /** Target size mode: search quality (then pixel size) until the file is ≤ this many bytes. */
  targetBytes?: number | null;
  /** Increase size mode: raise quality (then pixel size) until the file is ≥ this many bytes… */
  minBytes?: number | null;
  /** …and still ≤ this many (optional). */
  maxBytes?: number | null;
  exact?: ExactPx | null;
};
export type EncodeOut = {
  blob: Blob;
  w: number;
  h: number;
  wasm: boolean;
  /** Quality actually used (target mode searches it). */
  quality?: number;
  /** Target mode: false when even the smallest attempt was over the target (blob is that smallest attempt). */
  reached?: boolean;
};

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Src = ImageBitmap | HTMLImageElement | HTMLCanvasElement;

function toBlob(c: AnyCanvas, mime: string, quality: number): Promise<Blob | null> {
  if ("convertToBlob" in c) return c.convertToBlob({ type: mime, quality }).catch(() => null);
  return new Promise((res) => (c as HTMLCanvasElement).toBlob(res, mime, quality));
}

/** Draw the source at w×h. With `cover`, the source is centre-cropped to the output's aspect ratio. */
function draw(bmp: Src, w: number, h: number, mime: string, cover: boolean, makeCanvas: (w: number, h: number) => AnyCanvas) {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d") as Ctx | null;
  if (!ctx) throw new Error("Canvas unavailable");
  // JPG has no alpha: flatten onto white instead of black.
  if (mime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingQuality = "high";
  if (cover) {
    const sw = bmp.width, sh = bmp.height;
    const k = Math.min(sw / w, sh / h);
    const cw = w * k, ch = h * k;
    ctx.drawImage(bmp, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
  } else ctx.drawImage(bmp, 0, 0, w, h);
  return { canvas, ctx };
}

async function encode(canvas: AnyCanvas, ctx: Ctx, mime: string, quality: number): Promise<{ blob: Blob; wasm: boolean }> {
  const native = await toBlob(canvas, mime, quality);
  if (native && native.type === mime) return { blob: native, wasm: false };
  // The browser can't encode this format natively (e.g. AVIF in Chrome, WebP in Safari): use a WASM codec.
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const q = Math.round(quality * 100);
  let buf: ArrayBuffer;
  if (mime === "image/webp") {
    const { default: enc } = await import("@jsquash/webp/encode");
    buf = await enc(data, { quality: q });
  } else if (mime === "image/avif") {
    const { default: enc } = await import("@jsquash/avif/encode");
    buf = await enc(data, { quality: q, speed: 8 });
  } else throw new Error(`Can't encode ${mime}`);
  return { blob: new Blob([buf], { type: mime }), wasm: true };
}

/** Write the DPI into a JPEG's JFIF header (units = dots per inch), so print tools size it correctly. */
async function withDpi(blob: Blob, dpi: number | undefined): Promise<Blob> {
  if (!dpi || blob.type !== "image/jpeg") return blob;
  const b = new Uint8Array(await blob.arrayBuffer());
  // FFD8 FFE0 len "JFIF\0" ver(2) units(1) xd(2) yd(2)
  if (b[2] !== 0xff || b[3] !== 0xe0 || String.fromCharCode(b[6], b[7], b[8], b[9]) !== "JFIF") return blob;
  const d = Math.max(1, Math.min(65535, Math.round(dpi)));
  b[13] = 1;
  b[14] = d >> 8;
  b[15] = d & 255;
  b[16] = d >> 8;
  b[17] = d & 255;
  return new Blob([b], { type: "image/jpeg" });
}

function baseSize(bmp: Src, req: EncodeReq) {
  if (req.exact) return { w: Math.max(1, Math.round(req.exact.w)), h: Math.max(1, Math.round(req.exact.h)), cover: true };
  const sw = bmp.width, sh = bmp.height;
  const s = req.maxW && req.maxW < sw ? req.maxW / sw : 1;
  return { w: Math.max(1, Math.round(sw * s)), h: Math.max(1, Math.round(sh * s)), cover: false };
}

export async function encodeBitmap(bmp: Src, req: EncodeReq, makeCanvas: (w: number, h: number) => AnyCanvas): Promise<EncodeOut> {
  if (req.minBytes && req.minBytes > 0) return encodeMin(bmp, req, req.minBytes, req.maxBytes && req.maxBytes > req.minBytes ? req.maxBytes : Infinity, makeCanvas);
  if (req.targetBytes && req.targetBytes > 0) return encodeTarget(bmp, req, req.targetBytes, makeCanvas);
  const { w, h, cover } = baseSize(bmp, req);
  const { canvas, ctx } = draw(bmp, w, h, req.mime, cover, makeCanvas);
  const out = await encode(canvas, ctx, req.mime, req.quality);
  return { blob: await withDpi(out.blob, req.exact?.dpi), w, h, wasm: out.wasm, quality: req.quality };
}

const Q_MAX = 0.92;
/** Below this quality, shrinking the pixel size looks better than more compression (unless the size is fixed). */
const Q_FLOOR = 0.4;
/** With a fixed pixel size, quality is the only lever: go this low before giving up. */
const Q_FLOOR_FIXED = 0.03;
const MIN_SIDE = 8;

/**
 * Target size: find the gentlest setting whose file is ≤ target bytes. Quality first (binary search between
 * a floor and Q_MAX); if even the floor is too big, shrink the pixel size in proportion and search again.
 * If nothing fits, return the smallest attempt with reached = false; callers must say so.
 */
async function encodeTarget(bmp: Src, req: EncodeReq, target: number, makeCanvas: (w: number, h: number) => AnyCanvas): Promise<EncodeOut> {
  const lossy = req.mime !== "image/png";
  const fixed = !!req.exact;
  let { w, h, cover } = baseSize(bmp, req);
  let smallest: EncodeOut | null = null;
  const dpi = req.exact?.dpi;
  for (let round = 0; round < 12; round++) {
    const { canvas, ctx } = draw(bmp, w, h, req.mime, cover, makeCanvas);
    const tries = new Map<number, Blob>();
    let wasm = false;
    const at = async (q: number) => {
      const k = Math.round(q * 100);
      let b = tries.get(k);
      if (!b) {
        const o = await encode(canvas, ctx, req.mime, k / 100);
        wasm = o.wasm;
        b = o.blob;
        tries.set(k, b);
        if (!smallest || b.size < smallest.blob.size) smallest = { blob: b, w, h, wasm, quality: k / 100, reached: false };
      }
      return b;
    };
    const done = async (q: number, b: Blob): Promise<EncodeOut> => ({ blob: await withDpi(b, dpi), w, h, wasm, quality: q, reached: true });
    let over: number; // size at the lowest quality tried this round
    if (lossy) {
      const hi = await at(Q_MAX);
      if (hi.size <= target) return done(Q_MAX, hi);
      const floor = fixed ? Q_FLOOR_FIXED : Q_FLOOR;
      const lo = await at(floor);
      if (lo.size <= target) {
        // Binary search on whole quality points: highest quality that still fits.
        let a = Math.round(floor * 100), z = Math.round(Q_MAX * 100);
        while (z - a > 1) {
          const m = (a + z) >> 1;
          if ((await at(m / 100)).size <= target) a = m;
          else z = m;
        }
        return done(a / 100, tries.get(a)!);
      }
      over = lo.size;
    } else {
      const b = await at(1);
      if (b.size <= target) return done(1, b);
      over = b.size;
    }
    if (fixed || (w <= MIN_SIDE && h <= MIN_SIDE)) break;
    // File size scales roughly with pixel count: shrink both sides by √(target / size), with a margin.
    const s = Math.min(0.9, Math.sqrt(target / over) * 0.95);
    const nw = Math.max(1, Math.round(w * s)), nh = Math.max(1, Math.round(h * s));
    if (Math.max(nw, nh) < MIN_SIDE) break;
    w = nw;
    h = nh;
  }
  const s = smallest as EncodeOut | null;
  if (!s) throw new Error("Couldn't encode");
  return { ...s, blob: await withDpi(s.blob, dpi) };
}

/** Increase size: never grow past this many pixels on a side, or this many pixels in total. */
const GROW_SIDE = 8000;
const GROW_PIXELS = 40_000_000;

/**
 * Increase size (forms that reject files that are too small): find the lowest quality, from the requested one
 * up to 100, whose file is ≥ min bytes and ≤ max. If even quality 100 is too small, enlarge the pixel size in
 * proportion and search again (never with a fixed pixel size). The picture gains no detail; only the file grows.
 * If nothing lands in the range, return the closest attempt with reached = false; callers must say so.
 */
async function encodeMin(bmp: Src, req: EncodeReq, min: number, max: number, makeCanvas: (w: number, h: number) => AnyCanvas): Promise<EncodeOut> {
  const lossy = req.mime !== "image/png";
  const fixed = !!req.exact;
  let { w, h, cover } = baseSize(bmp, req);
  const dpi = req.exact?.dpi;
  const q0 = lossy ? Math.min(100, Math.max(50, Math.round(req.quality * 100))) : 100;
  // Closest miss: the biggest file under min, else the smallest file over max.
  let closest: EncodeOut | null = null;
  const miss = (o: EncodeOut) => {
    const d = (x: number) => (x < min ? min - x : x - max);
    if (!closest || d(o.blob.size) < d(closest.blob.size)) closest = o;
  };
  for (let round = 0; round < 8; round++) {
    const { canvas, ctx } = draw(bmp, w, h, req.mime, cover, makeCanvas);
    const tries = new Map<number, Blob>();
    let wasm = false;
    const at = async (k: number) => {
      let b = tries.get(k);
      if (!b) {
        const o = await encode(canvas, ctx, req.mime, k / 100);
        wasm = o.wasm;
        b = o.blob;
        tries.set(k, b);
        if (b.size < min || b.size > max) miss({ blob: b, w, h, wasm, quality: k / 100, reached: false });
      }
      return b;
    };
    const done = async (k: number): Promise<EncodeOut> => ({ blob: await withDpi(tries.get(k)!, dpi), w, h, wasm, quality: k / 100, reached: true });
    const ok = (b: Blob) => b.size >= min && b.size <= max;
    const start = await at(q0);
    if (ok(start)) return done(q0);
    if (start.size > max) {
      // Already too big at this quality (e.g. after growing): highest quality that fits under max.
      if (!lossy) break;
      let a = 30, z = q0;
      if ((await at(a)).size > max) break;
      while (z - a > 1) {
        const m = (a + z) >> 1;
        if ((await at(m)).size <= max) a = m;
        else z = m;
      }
      if (ok(tries.get(a)!)) return done(a);
      break; // the range is narrower than one quality step
    }
    let top = start;
    if (lossy && q0 < 100) {
      top = await at(100);
      if (top.size >= min) {
        // Lowest quality that reaches min.
        let a = q0, z = 100;
        while (z - a > 1) {
          const m = (a + z) >> 1;
          if ((await at(m)).size >= min) z = m;
          else a = m;
        }
        if (ok(tries.get(z)!)) return done(z);
        break;
      }
    }
    if (fixed) break;
    // File size grows roughly with pixel count: enlarge both sides by √(min / size), with a margin.
    let s = Math.max(1.1, Math.sqrt(min / Math.max(1, top.size)) * 1.06);
    s = Math.min(s, GROW_SIDE / Math.max(w, h), Math.sqrt(GROW_PIXELS / (w * h)));
    if (s <= 1.01) break;
    w = Math.round(w * s);
    h = Math.round(h * s);
  }
  const c = closest as EncodeOut | null;
  if (!c) throw new Error("Couldn't encode");
  return { ...c, blob: await withDpi(c.blob, dpi) };
}
