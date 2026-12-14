// Client-side image converter: images never leave the device.
import { encodeBitmap, type EncodeOut, type EncodeReq, type ExactPx } from "./convert-core";
import type { ImgConv, ImgExact, ImgFormat } from "./model";

export const FORMATS: Record<ImgFormat, { label: string; mime: string; ext: string; lossy: boolean; q: number }> = {
  jpeg: { label: "JPG", mime: "image/jpeg", ext: "jpg", lossy: true, q: 0.82 },
  png: { label: "PNG", mime: "image/png", ext: "png", lossy: false, q: 1 },
  webp: { label: "WebP", mime: "image/webp", ext: "webp", lossy: true, q: 0.8 },
  avif: { label: "AVIF", mime: "image/avif", ext: "avif", lossy: true, q: 0.6 },
};
export const FORMAT_ORDER: ImgFormat[] = ["jpeg", "png", "webp", "avif"];

export function fmtLabel(mime: string, name?: string): string {
  const f = FORMAT_ORDER.find((k) => FORMATS[k].mime === mime);
  if (f) return FORMATS[f].label;
  if (mime === "image/gif") return "GIF";
  if (mime === "image/svg+xml") return "SVG";
  const ext = name?.match(/\.([a-z0-9]+)$/i)?.[1];
  return (ext ?? mime.replace(/^image\//, "")).toUpperCase() || "Image";
}

export function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (Math.round(bytes / 1024) < 1000) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

export function dataUrlMime(src: string): string {
  return src.match(/^data:([^;,]+)/)?.[1] ?? "";
}
export function dataUrlBytes(src: string): number {
  const i = src.indexOf(",");
  if (i < 0) return 0;
  const body = src.slice(i + 1);
  if (!/;base64$/.test(src.slice(0, i))) return decodeURIComponent(body).length;
  const pad = body.endsWith("==") ? 2 : body.endsWith("=") ? 1 : 0;
  return Math.floor((body.length * 3) / 4) - pad;
}

let formatsP: Promise<ImgFormat[]> | null = null;
/** Formats this browser can produce: natively, or through the WASM codecs (WebP/AVIF). */
export function availableFormats(): Promise<ImgFormat[]> {
  return (formatsP ??= (async () => {
    const wasm = typeof WebAssembly === "object";
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const out: ImgFormat[] = [];
    for (const f of FORMAT_ORDER) {
      const b = await new Promise<Blob | null>((res) => c.toBlob(res, FORMATS[f].mime, 0.8));
      if (b?.type === FORMATS[f].mime || ((f === "webp" || f === "avif") && wasm)) out.push(f);
    }
    return out;
  })());
}

let worker: Worker | null | undefined;
let seq = 0;
const pending = new Map<number, { res: (o: EncodeOut) => void; rej: (e: Error) => void }>();
function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return (worker = null);
    worker = new Worker(new URL("./convert.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ id: number; error?: string } & EncodeOut>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.error) p.rej(new Error(e.data.error));
      else p.res(e.data);
    };
    worker.onerror = () => {
      for (const p of pending.values()) p.rej(new Error("Converter crashed"));
      pending.clear();
      worker = null;
    };
  } catch {
    worker = null;
  }
  return worker;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("Couldn't decode that image"));
    img.src = src;
  });
}

const toDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

export type Converted = { src: string; mime: string; size: number; w: number; h: number; quality?: number; reached?: boolean };

/** Exact output size in px from the node's settings (cm are converted at the chosen DPI). */
export function exactPx(e: ImgExact | null | undefined): ExactPx | null {
  if (!e || !(e.w > 0) || !(e.h > 0)) return null;
  if (e.unit === "px") return { w: Math.round(e.w), h: Math.round(e.h) };
  const dpi = e.dpi > 0 ? e.dpi : 300;
  return { w: Math.max(1, Math.round((e.w / 2.54) * dpi)), h: Math.max(1, Math.round((e.h / 2.54) * dpi)), dpi };
}

/** Encoder request for an image converter node. 1 KB = 1000 bytes, so the file passes either way a form counts. */
export function convReq(c: ImgConv): EncodeReq {
  return { mime: FORMATS[c.fmt].mime, quality: c.quality, maxW: c.maxW, targetBytes: c.targetKB ? c.targetKB * 1000 : null, minBytes: c.minKB ? c.minKB * 1024 : null, maxBytes: c.minKB && c.maxKB ? c.maxKB * 1000 : null, exact: exactPx(c.exact) };
}

/** Size presets for exact output size. */
export const EXACT_PRESETS: { id: NonNullable<ImgExact["preset"]>; label: string; size: ImgExact }[] = [
  { id: "sign", label: "Signature 140×60 px", size: { w: 140, h: 60, unit: "px", dpi: 300, preset: "sign" } },
  { id: "passport", label: "Passport photo 3.5×4.5 cm", size: { w: 3.5, h: 4.5, unit: "cm", dpi: 300, preset: "passport" } },
];
export const TARGET_KBS = [10, 20, 50, 100, 200];
/** Increase size mode: minimum sizes offered. */
export const MIN_KBS = [10, 20, 50, 100, 200];

/** Re-encode an image (data URL) to another format, off the main thread where possible. */
export async function convertImage(src: string, req: EncodeReq): Promise<Converted> {
  const blob = await (await fetch(src)).blob();
  const w = getWorker();
  let out: EncodeOut;
  if (w && blob.type !== "image/svg+xml") {
    const bitmap = await createImageBitmap(blob);
    const id = ++seq;
    out = await new Promise<EncodeOut>((res, rej) => {
      pending.set(id, { res, rej });
      w.postMessage({ id, bitmap, ...req }, [bitmap]);
    });
  } else {
    const img = await loadImage(src);
    out = await encodeBitmap(img, req, (cw, ch) => Object.assign(document.createElement("canvas"), { width: cw, height: ch }));
  }
  return { src: await toDataUrl(out.blob), mime: out.blob.type, size: out.blob.size, w: out.w, h: out.h, quality: out.quality, reached: out.reached };
}

/** Saving vs the source, e.g. "−87%" or "+12%". */
export function savings(from: number, to: number): string {
  if (!from) return "";
  const p = Math.round((1 - to / from) * 100);
  return p >= 0 ? `−${p}%` : `+${-p}%`;
}
