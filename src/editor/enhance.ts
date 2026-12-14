// Client-side image enhancer (AI upscale + auto enhance). Runs in a Web Worker; images never leave the device.
import { ENH_MODEL, type EnhMsg } from "./enhance-shared";
import type { EnhKind } from "./model";
import { fmtSize, type Converted } from "./convert";

export const ENH: Record<EnhKind, { label: string; short: string; scale: number; ai: boolean; suffix: string }> = {
  up2: { label: "AI Upscale 2×", short: "AI 2×", scale: 2, ai: true, suffix: "upscaled-2x" },
  up4: { label: "AI Upscale 4×", short: "AI 4×", scale: 4, ai: true, suffix: "upscaled-4x" },
  auto: { label: "Auto enhance", short: "Auto", scale: 1, ai: false, suffix: "enhanced" },
};
export const ENH_ORDER: EnhKind[] = ["up4", "up2", "auto"];

/** Largest source (in pixels) we accept, so the result fits in memory on this device. */
export function enhanceLimit(kind: EnhKind): number {
  if (!ENH[kind].ai) return 30_000_000;
  const phone = typeof window !== "undefined" && (window.innerWidth < 640 || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4);
  return phone ? 400_000 : 1_050_000;
}

export type EnhProgress = { text: string; pct: number };
export type EnhResult = Converted & { ms: number; ep?: string };

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { res: (o: EnhResult) => void; rej: (e: Error) => void; prog: (p: EnhProgress) => void; kind: EnhKind }>();

const toDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

function getWorker(): Worker {
  if (worker) return worker;
  const w = new Worker(new URL("./enhance.worker.ts", import.meta.url), { type: "module" });
  w.onmessage = async (e: MessageEvent<EnhMsg>) => {
    const m = e.data;
    const p = pending.get(m.id);
    if (!p) return;
    if ("error" in m) {
      pending.delete(m.id);
      p.rej(new Error(m.error));
    } else if ("done" in m) {
      pending.delete(m.id);
      p.res({ src: await toDataUrl(m.blob), mime: m.blob.type, size: m.blob.size, w: m.w, h: m.h, ms: m.ms, ep: m.ep });
    } else if (m.stage === "download") {
      p.prog({ text: `Downloading AI model (${fmtSize(ENH_MODEL.bytes)})…`, pct: m.pct });
    } else if (m.stage === "init") {
      p.prog({ text: "Starting AI…", pct: 0 });
    } else {
      p.prog({ text: `${ENH[p.kind].label}${m.ep ? ` · ${m.ep === "webgpu" ? "GPU" : "CPU"}` : ""}`, pct: m.pct });
    }
  };
  w.onerror = () => {
    for (const p of pending.values()) p.rej(new Error("Enhancer crashed"));
    pending.clear();
    worker = null;
  };
  return (worker = w);
}

export async function enhanceImage(src: string, kind: EnhKind, onProgress: (p: EnhProgress) => void): Promise<EnhResult> {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") throw new Error("This browser can't run the enhancer");
  const blob = await (await fetch(src)).blob();
  const bitmap = await createImageBitmap(blob);
  const w = getWorker();
  const id = ++seq;
  onProgress({ text: ENH[kind].ai ? "Preparing…" : "Enhancing…", pct: 0 });
  return new Promise<EnhResult>((res, rej) => {
    pending.set(id, { res, rej, prog: onProgress, kind });
    w.postMessage({ id, bitmap, kind }, [bitmap]);
  });
}
