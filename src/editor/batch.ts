// Batch pipelines: save a chain of converter nodes as a recipe, then run many files through it.
// Image steps run in a pool of workers; files are read one at a time, outputs kept as Blobs, so memory stays low.
import { Zip, ZipDeflate, ZipPassThrough } from "fflate";
import { FORMATS, convReq, convertImage, exactPx } from "./convert";
import type { EncodeReq } from "./convert-core";
import { DOC_KINDS, docKind } from "./doccard";
import { ENH, enhanceLimit, enhanceImage } from "./enhance";
import { fxLabel } from "./fx-shared";
import { type DocKind, type El, type FxSpec, type PipeStep, type Pipeline, type Pt, uid } from "./model";

// ---------- chain → recipe ----------
/** Creator tools that make sense as a pipeline step (Palette doesn't: it makes a colour card, not a new image). */
// Icon Pack (a file set, not images) and QR Studio (no source) aren't pipeline steps either.
const pipeFx = (e: El) => e.type === "image" && !!e.fx && !["palette", "icons", "qr"].includes(e.fx.tool);
function parentOf(e: El): string | undefined {
  if (e.type === "image") return e.conv?.from ?? e.enh?.from ?? (pipeFx(e) ? e.fx!.from : undefined);
  if (e.type === "doc" && e.conv && !e.conv.srcIds && (!e.conv.op || e.conv.op === "compress" || e.conv.op === "zip" || (e.conv.op === "watermark" && !!e.conv.mark) || (e.conv.op === "headfoot" && !!e.conv.hf))) return e.conv.from;
}
function stepOf(e: El, byId: Map<string, El>): PipeStep | null {
  if (e.type === "image" && e.conv) return { op: "img", fmt: e.conv.fmt, quality: e.conv.quality, maxW: e.conv.maxW, ...(e.conv.targetKB ? { targetKB: e.conv.targetKB } : {}), ...(e.conv.minKB ? { minKB: e.conv.minKB, maxKB: e.conv.maxKB ?? null } : {}), ...(e.conv.exact ? { exact: e.conv.exact } : {}) };
  if (e.type === "image" && e.enh) return { op: "enhance", kind: e.enh.kind };
  if (e.type === "image" && e.fx && pipeFx(e)) {
    const spec = { tool: e.fx.tool, o: e.fx.o } as FxSpec;
    if (spec.tool === "mark" && spec.o.kind === "logo") {
      // The logo travels with the pipeline, so it keeps working after the card is gone.
      const L = spec.o.logo ? byId.get(spec.o.logo) : undefined;
      if (!L || L.type !== "image") return null;
      return { op: "fx", spec: { tool: "mark", o: { ...spec.o, logo: undefined, logoSrc: L.src } } };
    }
    if (spec.tool === "meta") return { op: "fx", spec: { tool: "meta", o: {} } };
    return { op: "fx", spec };
  }
  if (e.type === "doc" && e.conv?.op === "compress") return { op: "compress", quality: e.conv.q ?? 0.7, ...(e.conv.target ? { target: e.conv.target } : {}) };
  if (e.type === "doc" && e.conv?.op === "zip" && e.conv.img) return { op: "pages", ...e.conv.img };
  if (e.type === "doc" && e.conv?.op === "watermark" && e.conv.mark) return { op: "pdfmark", o: e.conv.mark };
  if (e.type === "doc" && e.conv?.op === "headfoot" && e.conv.hf) return { op: "pdfhf", o: e.conv.hf };
  if (e.type === "doc" && e.conv && !e.conv.op) return { op: "doc", fmt: e.conv.fmt };
  return null;
}
export type Chain = { input: Pipeline["input"]; steps: PipeStep[]; ids: string[] };
/**
 * The chain of converter nodes the selection describes: its last node, back to the source.
 * Selecting just the final output is enough. Null when the selection isn't a chain.
 */
export function chainFromSelection(els: El[], sel: string[]): Chain | { error: string } | null {
  if (!sel.length) return null;
  const byId = new Map(els.map((e) => [e.id, e]));
  const picked = sel.map((id) => byId.get(id)).filter((e): e is El => !!e);
  const hasSelChild = new Set(picked.map(parentOf).filter((p): p is string => !!p && sel.includes(p)));
  const leaves = picked.filter((e) => !hasSelChild.has(e.id));
  if (!picked.some((e) => parentOf(e) || stepOf(e, byId))) return null;
  if (leaves.length !== 1) return { error: "Select one chain (source → steps → output)" };
  const ids: string[] = [];
  const steps: PipeStep[] = [];
  let cur: El | undefined = leaves[0];
  while (cur) {
    ids.unshift(cur.id);
    const p = parentOf(cur);
    const s = stepOf(cur, byId);
    if (!p || !s) break;
    if (ids.length > 30) break;
    steps.unshift(s);
    cur = byId.get(p);
    if (!cur) return { error: "This chain's source is gone" };
  }
  const root = byId.get(ids[0])!;
  if (picked.some((e) => !ids.includes(e.id))) return { error: "Select one chain (source → steps → output)" };
  if (!steps.length) return null;
  if (root.type !== "image" && root.type !== "doc") return null;
  return { input: root.type === "image" ? "image" : root.file.kind, steps, ids };
}

export function stepLabel(s: PipeStep): string {
  if (s.op === "img") {
    const F = FORMATS[s.fmt];
    const ex = exactPx(s.exact);
    const size = ex ? `${ex.w}×${ex.h}px · ` : s.maxW ? `Resize ${s.maxW}px · ` : "";
    return `${size}${F.label}${s.minKB ? ` ≥ ${s.minKB} KB` : s.targetKB ? ` ≤ ${s.targetKB} KB` : F.lossy ? ` ${Math.round(s.quality * 100)}%` : ""}`;
  }
  if (s.op === "enhance") return ENH[s.kind].label;
  if (s.op === "fx") return fxLabel(s.spec);
  if (s.op === "pdfmark") return `Watermark PDF · ${s.o.kind === "text" ? `“${s.o.text.slice(0, 16)}”` : "logo"}${s.o.pos === "tile" ? " tiled" : ""}${s.o.pages.trim() ? ` · pages ${s.o.pages.trim()}` : ""}`;
  if (s.op === "pdfhf") {
    const t = [...s.o.header, ...s.o.footer].map((x) => x.trim()).filter(Boolean)[0] ?? "";
    return `Header & footer · “${t.slice(0, 18)}”${s.o.start > 1 ? ` · from page ${s.o.start}` : ""}${s.o.skipFirst ? " · skip first" : ""}`;
  }
  if (s.op === "pages") return `Page images · ${s.fmt === "png" ? "PNG" : `JPG ${Math.round(s.quality * 100)}%`} · ${s.dpi} DPI`;
  if (s.op === "compress") return s.target ? `Compress PDF ≤ ${s.target >= 1_000_000 && s.target % 1_000_000 === 0 ? `${s.target / 1_000_000} MB` : `${Math.round(s.target / 1000)} KB`}` : `Compress PDF ${Math.round(s.quality * 100)}%`;
  return `→ ${DOC_KINDS[s.fmt].label}`;
}
export const isSlow = (s: PipeStep) => s.op === "enhance" && ENH[s.kind].ai;
export const inputLabel = (i: Pipeline["input"]) => (i === "image" ? "Images" : DOC_KINDS[i].label);
export function pipelineName(c: { input: Pipeline["input"]; steps: PipeStep[] }) {
  return [inputLabel(c.input), ...c.steps.map((s) => stepLabel(s).replace(/^→ /, ""))].join(" → ");
}
/** File extension a pipeline's output has. */
function outExt(steps: PipeStep[]): string {
  const last = steps[steps.length - 1];
  if (last.op === "img") return FORMATS[last.fmt].ext;
  if (last.op === "doc") return DOC_KINDS[last.fmt].ext;
  if (last.op === "compress" || last.op === "pdfmark" || last.op === "pdfhf") return "pdf";
  if (last.op === "pages") return last.fmt === "png" ? "png" : "jpg";
  // Enhance keeps the format: find the last image format step before it, else the input's.
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i];
    if (s.op === "img") return FORMATS[s.fmt].ext;
  }
  return "png";
}

// ---------- .json export / import ----------
export function pipelineJson(p: Pipeline): Blob {
  return new Blob([JSON.stringify({ dotboard: "pipeline", v: 1, name: p.name, input: p.input, steps: p.steps }, null, 2)], { type: "application/json" });
}
const IMG_FMTS = Object.keys(FORMATS);
const DOC_FMTS = Object.keys(DOC_KINDS);
const ENH_KINDS = Object.keys(ENH);
function validStep(s: unknown): s is PipeStep {
  if (!s || typeof s !== "object") return false;
  const o = s as Record<string, unknown>;
  const q = (v: unknown) => typeof v === "number" && v > 0 && v <= 1;
  if (o.op === "img") return IMG_FMTS.includes(o.fmt as string) && q(o.quality) && (o.maxW === null || (typeof o.maxW === "number" && o.maxW > 0));
  if (o.op === "enhance") return ENH_KINDS.includes(o.kind as string);
  if (o.op === "doc") return DOC_FMTS.includes(o.fmt as string);
  if (o.op === "compress") return q(o.quality);
  if (o.op === "pdfmark") {
    const m = o.o as Record<string, unknown> | undefined;
    return !!m && (m.kind === "text" || m.kind === "logo") && typeof m.pages === "string" && typeof m.size === "number" && typeof m.opacity === "number";
  }
  if (o.op === "pdfhf") {
    const m = o.o as Record<string, unknown> | undefined;
    const row = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === "string");
    return !!m && row(m.header) && row(m.footer) && typeof m.size === "number" && typeof m.margin === "number" && typeof m.start === "number" && typeof m.color === "string";
  }
  if (o.op === "pages") return (o.fmt === "png" || o.fmt === "jpeg") && q(o.quality) && typeof o.dpi === "number" && o.dpi >= 36 && o.dpi <= 600;
  if (o.op === "fx") {
    const sp = o.spec as { tool?: unknown; o?: unknown } | undefined;
    return !!sp && ["frame", "grid", "crop", "mark", "webset", "meta", "redact", "erase"].includes(sp.tool as string) && !!sp.o && typeof sp.o === "object";
  }
  return false;
}
export async function parsePipeline(f: File): Promise<Pipeline> {
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(await f.text());
  } catch {
    throw new Error("That file isn't a pipeline (.json)");
  }
  const steps = j.steps;
  if (j.dotboard !== "pipeline" || !Array.isArray(steps) || !steps.length || steps.length > 20 || !steps.every(validStep))
    throw new Error("That file isn't a Dotboard pipeline");
  const input = j.input === "image" || DOC_FMTS.includes(j.input as string) ? (j.input as Pipeline["input"]) : null;
  if (!input) throw new Error("That file isn't a Dotboard pipeline");
  if (input === "image" ? steps.some((s) => s.op === "doc" || s.op === "compress" || s.op === "pages" || s.op === "pdfmark" || s.op === "pdfhf") : steps.some((s) => s.op === "img" || s.op === "enhance" || s.op === "fx"))
    throw new Error("That pipeline mixes image and document steps");
  if (steps.slice(0, -1).some((s) => s.op === "pages")) throw new Error("Page images must be the pipeline's last step");
  const name = typeof j.name === "string" && j.name.trim() ? j.name.trim().slice(0, 80) : pipelineName({ input, steps });
  return { id: uid(), name, input, steps, updatedAt: Date.now() };
}

/** Files from a drop, including everything inside dropped folders. Read the entries synchronously in the drop handler. */
export function dropEntries(dt: DataTransfer): () => Promise<File[]> {
  const entries = [...dt.items].map((i) => (i.kind === "file" ? i.webkitGetAsEntry?.() : null));
  const plain = [...dt.files];
  return async () => {
    if (!entries.some((e) => e?.isDirectory)) return plain;
    const out: File[] = [];
    const walk = async (e: FileSystemEntry, path: string): Promise<void> => {
      if (e.isFile) {
        const f = await new Promise<File>((res, rej) => (e as FileSystemFileEntry).file(res, rej));
        out.push(f);
        relPath.set(f, path + f.name);
      } else if (e.isDirectory) {
        const r = (e as FileSystemDirectoryEntry).createReader();
        for (;;) {
          const batch = await new Promise<FileSystemEntry[]>((res, rej) => r.readEntries(res, rej));
          if (!batch.length) break;
          for (const c of batch) await walk(c, `${path}${e.name}/`);
        }
      }
    };
    for (const e of entries) if (e) await walk(e, "");
    return out;
  };
}
const relPath = new WeakMap<File, string>();

// ---------- running ----------
export type BatchItem = {
  name: string; inSize: number; status: "queued" | "running" | "done" | "error" | "canceled";
  /** `out`/`outName` = the (first) output; `outs` = every output (Grid & Slide and Multi Crop make several per file). */
  out?: Blob; outName?: string; outs?: { blob: Blob; name: string }[]; error?: string; step?: string;
};
/** A file on its way through the steps; `suffix` names one of several outputs (e.g. "slide-2", "ig-story"). */
type Part = { blob: Blob; suffix: string };
type ImgReq = EncodeReq | { fx: FxSpec };
const MIME_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif" };
const poolSize = () => Math.max(2, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2)));

function makeWorker(): Worker | null {
  try {
    if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return null;
    return new Worker(new URL("./batch.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return null;
  }
}
/** One-at-a-time lock (the enhancer and document converter each run one job at a time). */
function lock() {
  let tail = Promise.resolve();
  return <T>(f: () => Promise<T>) => {
    const run = tail.then(f, f);
    tail = run.then(() => undefined, () => undefined);
    return run;
  };
}
const enhLock = lock();
const docLock = lock();

export class BatchRun {
  id = uid();
  items: BatchItem[];
  files: File[];
  state: "running" | "paused" | "done" | "canceled" = "running";
  workers: number;
  zipping: string | null = null;
  private pool: (Worker | null)[] = [];
  private next = 0;
  private resume: (() => void) | null = null;
  private subs = new Set<() => void>();
  private ver = 0;
  private scheduled = false;
  private seq = 0;
  private waiting = new Map<number, { res: (v: { parts: Part[] }) => void; rej: (e: Error) => void }>();
  constructor(public pipeline: Pipeline, files: File[], public at: Pt) {
    this.files = files;
    this.items = files.map((f) => ({ name: relPath.get(f) ?? (f.webkitRelativePath || f.name), inSize: f.size, status: "queued" }));
    const docs = pipeline.input !== "image";
    this.workers = Math.min(docs ? 2 : poolSize(), files.length);
    for (let i = 0; i < this.workers; i++) this.pool.push(docs ? null : makeWorker());
    for (let i = 0; i < this.workers; i++) this.slot(i);
  }
  // Subscriptions (renders are batched to one per ~120 ms, so big runs never flood React).
  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => void this.subs.delete(f);
  };
  version = () => this.ver;
  emit(now = false) {
    if (now) {
      this.ver++;
      this.subs.forEach((f) => f());
      return;
    }
    if (this.scheduled) return;
    this.scheduled = true;
    setTimeout(() => {
      this.scheduled = false;
      this.ver++;
      this.subs.forEach((f) => f());
    }, 120);
  }
  get counts() {
    let done = 0, failed = 0, inB = 0, outB = 0;
    for (const it of this.items) {
      if (it.status === "done") {
        done++;
        inB += it.inSize;
        outB += it.outs ? it.outs.reduce((a, o) => a + o.blob.size, 0) : (it.out?.size ?? 0);
      } else if (it.status === "error") failed++;
    }
    return { done, failed, finished: done + failed + this.items.filter((i) => i.status === "canceled").length, inB, outB };
  }
  pause() {
    if (this.state === "running") this.state = "paused";
    this.emit(true);
  }
  play() {
    if (this.state !== "paused") return;
    this.state = "running";
    this.resume?.();
    this.resume = null;
    this.emit(true);
  }
  cancel() {
    if (this.state === "done" || this.state === "canceled") return;
    this.state = "canceled";
    for (const it of this.items) if (it.status === "queued" || it.status === "running") it.status = "canceled";
    for (const w of this.pool) w?.terminate();
    for (const p of this.waiting.values()) p.rej(new Error("canceled"));
    this.waiting.clear();
    this.resume?.();
    this.emit(true);
  }
  dispose() {
    this.cancel();
    this.items.forEach((i) => ((i.out = undefined), (i.outs = undefined)));
  }
  private async slot(i: number) {
    for (;;) {
      if (this.state === "paused") await new Promise<void>((r) => (this.resume = ((prev) => () => (prev?.(), r()))(this.resume)));
      if (this.state === "canceled") return;
      const n = this.next++;
      if (n >= this.items.length) break;
      const it = this.items[n];
      it.status = "running";
      this.emit();
      try {
        const parts = await this.process(this.files[n], i, it);
        if ((it.status as BatchItem["status"]) === "canceled") return;
        const base = it.name.replace(/\.[^./]+$/, "");
        const isImg = this.pipeline.input === "image";
        it.outs = parts.map((p) => ({
          blob: p.blob,
          name: `${base}${p.suffix ? `-${p.suffix}` : ""}.${(isImg && MIME_EXT[p.blob.type]) || outExt(this.pipeline.steps)}`,
        }));
        it.out = it.outs[0].blob;
        it.outName = it.outs.length > 1 ? `${base} (${it.outs.length} files)` : it.outs[0].name;
        it.status = "done";
      } catch (err) {
        if ((it.status as BatchItem["status"]) === "canceled") return;
        it.status = "error";
        it.error = (err as Error)?.message || "failed";
      }
      it.step = undefined;
      this.emit();
    }
    if (this.items.every((x) => x.status !== "queued" && x.status !== "running")) {
      if ((this.state as string) !== "canceled") this.state = "done";
      for (const w of this.pool) w?.terminate();
      this.emit(true);
    }
  }
  private async process(file: File, slot: number, it: BatchItem): Promise<Part[]> {
    const steps = this.pipeline.steps;
    const isImgPipe = this.pipeline.input === "image";
    if (isImgPipe && !file.type.startsWith("image/")) throw new Error("not an image");
    let parts: Part[] = [{ blob: file, suffix: "" }];
    let kind: DocKind | null = isImgPipe ? null : docKind(file);
    if (!isImgPipe && !kind) throw new Error("not a document");
    for (let s = 0; s < steps.length; ) {
      const step = steps[s];
      if (step.op === "img" || step.op === "fx") {
        // Consecutive image steps (convert / creator tools) go to the worker in one trip.
        const run: PipeStep[] = [];
        while (s < steps.length && (steps[s].op === "img" || steps[s].op === "fx")) run.push(steps[s++]);
        it.step = run.map(stepLabel).join(" → ");
        this.emit();
        const next: Part[] = [];
        for (const p of parts) next.push(...(await this.imgSteps(p, run as Extract<PipeStep, { op: "img" | "fx" }>[], slot)));
        parts = next;
        continue;
      }
      s++;
      it.step = stepLabel(step);
      this.emit();
      if (step.op === "pages") {
        // One image per page; the batch ZIP collects them as <name>-p01.png, <name>-p02.png, …
        if (kind !== "pdf") throw new Error("not a PDF");
        const pages: Part[] = [];
        for (const part of parts) {
          const bytes = new Uint8Array(await part.blob.arrayBuffer());
          const res = await docLock(async () => {
            const dc = await import("./docconvert");
            const { ZIP_MAX_PAGES } = await import("./docnodes");
            return dc.pdfPageBlobs(bytes, step, ZIP_MAX_PAGES);
          });
          const w = String(res.pages.length).length;
          res.pages.forEach((p, i) => pages.push({ blob: p.blob, suffix: [part.suffix, `p${String(i + 1).padStart(w, "0")}`].filter(Boolean).join("-") }));
        }
        parts = pages;
        continue;
      }
      const next: Part[] = [];
      for (const part of parts) {
        const cur = part.blob;
        next.push({ suffix: part.suffix, blob: await this.oneStep(step, cur, file, kind) });
      }
      parts = next;
      if (step.op === "doc") kind = step.fmt;
    }
    return parts;
  }
  private async oneStep(step: PipeStep, cur: Blob, file: File, kind: DocKind | null): Promise<Blob> {
    if (step.op === "img" || step.op === "fx" || step.op === "pages") throw new Error("unexpected step");
    {
      if (step.op === "enhance") {
        return await enhLock(async () => {
          const bmp = await createImageBitmap(cur);
          const px = bmp.width * bmp.height;
          bmp.close();
          if (px > enhanceLimit(step.kind)) throw new Error(`too large for ${ENH[step.kind].short}`);
          const url = URL.createObjectURL(cur);
          try {
            const r = await enhanceImage(url, step.kind, () => {});
            return await (await fetch(r.src)).blob();
          } finally {
            URL.revokeObjectURL(url);
          }
        });
      } else {
        const k = kind!;
        return await docLock(async () => {
          const dc = await import("./docconvert");
          const bytes = new Uint8Array(await cur.arrayBuffer());
          if (step.op === "pdfmark") {
            if (k !== "pdf") throw new Error("not a PDF");
            const { watermarkPdf } = await import("./pdf-watermark");
            return new Blob([(await watermarkPdf(bytes, step.o)).bytes as BlobPart], { type: DOC_KINDS.pdf.mime });
          }
          if (step.op === "pdfhf") {
            if (k !== "pdf") throw new Error("not a PDF");
            const { headFootPdf } = await import("./pdf-headfoot");
            return new Blob([(await headFootPdf(bytes, step.o)).bytes as BlobPart], { type: DOC_KINDS.pdf.mime });
          }
          if (step.op === "compress") {
            if (k !== "pdf") throw new Error("not a PDF");
            const { compressMaxPx, compressToTarget } = await import("./docnodes");
            if (step.target) return new Blob([(await compressToTarget(bytes, step.target)).bytes as BlobPart], { type: DOC_KINDS.pdf.mime });
            const res = await dc.pdfJob<{ bytes: Uint8Array }>({ kind: "compress", bytes, quality: step.quality, maxPx: compressMaxPx(step.quality) });
            const best = res.bytes.length < bytes.length ? res.bytes : bytes;
            return new Blob([best as BlobPart], { type: DOC_KINDS.pdf.mime });
          }
          const { TARGETS } = await import("./docnodes");
          if (k !== step.fmt && !TARGETS[k].includes(step.fmt)) throw new Error(`${DOC_KINDS[k].label} → ${DOC_KINDS[step.fmt].label} isn't supported`);
          const doc = await dc.readDoc(k, bytes, file.name);
          if (!doc.chapters.some((c) => c.blocks.length)) throw new Error("no text found");
          const out = await dc.writeDoc(doc, step.fmt);
          return new Blob([out as BlobPart], { type: DOC_KINDS[step.fmt].mime });
        });
      }
    }
  }
  private async imgSteps(part: Part, steps: Extract<PipeStep, { op: "img" | "fx" }>[], slot: number): Promise<Part[]> {
    const reqs: ImgReq[] = steps.map((s) => (s.op === "fx" ? { fx: s.spec } : convReq({ from: "", ...s })));
    const w = this.pool[slot];
    // SVGs (and browsers without OffscreenCanvas) are drawn on the main thread instead.
    if (!w || part.blob.type === "image/svg+xml") return mainImgSteps(part, reqs);
    const id = ++this.seq;
    return new Promise<{ parts: Part[] }>((res, rej) => {
      this.waiting.set(id, { res, rej });
      w.onmessage = (e: MessageEvent<{ id: number; parts?: Part[]; error?: string }>) => {
        const p = this.waiting.get(e.data.id);
        if (!p) return;
        this.waiting.delete(e.data.id);
        if (e.data.error || !e.data.parts?.length) p.rej(new Error(e.data.error || "couldn't encode"));
        else p.res({ parts: e.data.parts });
      };
      w.onerror = () => {
        const p = this.waiting.get(id);
        this.waiting.delete(id);
        p?.rej(new Error("worker crashed"));
        this.pool[slot] = makeWorker();
      };
      w.postMessage({ id, part, steps: reqs });
    }).then((r) => r.parts);
  }

  /** ZIP of every finished output, streamed into Blob parts so it never needs one big buffer. */
  async zip(): Promise<Blob> {
    return zipFiles(this.items.filter((i) => i.status === "done" && i.outs).flatMap((i) => i.outs!), (t) => {
      this.zipping = t;
      this.emit();
    }).finally(() => {
      this.zipping = null;
      this.emit(true);
    });
  }
}

/** ZIP of files, streamed into Blob parts so it never needs one big buffer. */
export async function zipFiles(done: { blob: Blob; name: string }[], progress: (t: string) => void = () => {}): Promise<Blob> {
  {
    const used = new Set<string>();
    const parts: Blob[] = [];
    let chunks: Uint8Array[] = [], held = 0;
    let fail: (e: Error) => void = () => {};
    let finish: () => void = () => {};
    const ended = new Promise<void>((res, rej) => ((finish = res), (fail = rej)));
    const z = new Zip((err, chunk, final) => {
      if (err) return fail(err);
      chunks.push(chunk);
      held += chunk.length;
      if (held > 16 << 20 || final) {
        parts.push(new Blob(chunks as BlobPart[]));
        chunks = [];
        held = 0;
      }
      if (final) finish();
    });
    for (const [n, it] of done.entries()) {
      progress(`Zipping ${n + 1} of ${done.length}…`);
      let name = it.name, k = 2;
      while (used.has(name.toLowerCase())) name = it.name.replace(/(\.[^.]+)?$/, ` (${k++})$1`);
      used.add(name.toLowerCase());
      const textish = /\.(txt|md|html|htm)$/i.test(name);
      const f = textish ? new ZipDeflate(name, { level: 6 }) : new ZipPassThrough(name);
      z.add(f);
      f.push(new Uint8Array(await it.blob.arrayBuffer()), true);
    }
    z.end();
    await ended;
    return new Blob(parts, { type: "application/zip" });
  }
}

/** Image steps on the main thread (SVG sources, or no OffscreenCanvas). */
async function mainImgSteps(part: Part, reqs: ImgReq[]): Promise<Part[]> {
  let parts = [part];
  for (const r of reqs) {
    const next: Part[] = [];
    for (const p of parts) {
      if ("fx" in r) {
        const { renderFx } = await import("./creator-core");
        const url = URL.createObjectURL(p.blob);
        const load = async (src: string) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          return { img, w: img.naturalWidth || 512, h: img.naturalHeight || 512 };
        };
        try {
          const src = await load(url);
          const logo = r.fx.tool === "mark" && r.fx.o.kind === "logo" && r.fx.o.logoSrc ? await load(r.fx.o.logoSrc) : null;
          const outs = await renderFx(src, r.fx, { canvas: (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }), srcMime: p.blob.type, logo, srcBlob: p.blob });
          for (const o of outs) next.push({ blob: o.blob, suffix: outs.length > 1 || r.fx.tool === "webset" ? [p.suffix, o.key].filter(Boolean).join("-") : p.suffix });
        } finally {
          URL.revokeObjectURL(url);
        }
      } else {
        const url = URL.createObjectURL(p.blob);
        try {
          const out = await convertImage(url, r);
          next.push({ blob: await (await fetch(out.src)).blob(), suffix: p.suffix });
        } finally {
          URL.revokeObjectURL(url);
        }
      }
    }
    parts = next;
  }
  return parts;
}

export function saveBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}

// ---------- open runs (module level, so they survive remounts) ----------
let runs: BatchRun[] = [];
const runSubs = new Set<() => void>();
export const batchRuns = {
  list: () => runs,
  subscribe: (f: () => void) => (runSubs.add(f), () => void runSubs.delete(f)),
  start(p: Pipeline, files: File[], at: Pt) {
    const r = new BatchRun(p, files, at);
    runs = [...runs, r];
    runSubs.forEach((f) => f());
    return r;
  },
  move(r: BatchRun, at: Pt) {
    r.at = at;
    runs = [...runs];
    runSubs.forEach((f) => f());
  },
  close(r: BatchRun) {
    r.dispose();
    runs = runs.filter((x) => x !== r);
    runSubs.forEach((f) => f());
  },
};
/** Which dropped files a pipeline can take. */
export const accepts = (p: Pipeline, f: File) => (p.input === "image" ? f.type.startsWith("image/") : !!docKind(f));
