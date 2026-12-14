// Document converter nodes: the yellow convert button and format menu on document cards,
// wires + labels to outputs, the output panel (download, preview, chain) and the actions.
// This module is loaded lazily: only once a document lands on the board.
import { ArrowLeft, ArrowRightLeft, AudioLines, ChartBar, Combine, Download, Droplet, FileArchive, PanelTopBottomDashed, FileText, LayoutGrid, Loader2, Minimize2, PenLine, RotateCw, ScanText, Scissors, Stamp, Trash2, TriangleAlert } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { CompressResult, SizePart, SizeReport, SplitResult } from "./doc-shared";
import type { FlattenResult } from "./pdf-flatten";
import { DOC_CH, DOC_CW, DOC_KINDS, docCount, docKind, docSize } from "./doccard";
import AudioPanel from "./audiopanel";
import OcrAreaPicker, { countAreas } from "./ocrareas";
import type { OcrAreas } from "./ocr";
import { HAND_DEFAULT, HAND_FONTS } from "./handwriting";
import { NoTextError, bytesToDataUrl, dataUrlToBytes, imagesDoc, inspect, pdfJob, pdfPageBlobs, pdfPages, pdfThumbs, previewHtml, readDoc, writeDoc, type Status } from "./docconvert";
import { type DocEl, type DocKind, type El, type HandOpts, type ImageEl, type PageImgOpts, type PdfMarkOpts, type PdfHfOpts, type View, bounds, intersects, uid, unionBounds } from "./model";
import PdfMarkPanel from "./pdfmark";
import PdfHfPanel from "./pdfhf";

export type DocApi = {
  els: () => El[];
  view: () => View;
  /** Add elements in one undo step and select `select`. */
  add: (els: El[], select: string[]) => void;
  /** Update an element without an undo step (filling in card facts). */
  patch: (id: string, patch: Partial<DocEl>) => void;
  /** Update a document card as one undo step. */
  update: (id: string, patch: Partial<DocEl>) => void;
  /** Delete elements as one undo step. */
  remove: (ids: string[]) => void;
  /** Where an output card of world size w×h goes next to `cur` (right on desktop, below on phones). */
  spot: (cur: El, w: number, h: number) => { x: number; y: number };
  /** Add outputs next to `cur`, select the first and keep them in view. */
  addOutputs: (cur: El, els: El[]) => void;
  showError: (msg: string) => void;
  showProgress: (msg: string, done: Promise<unknown>) => void;
};

// ---------- busy state (module level so it survives remounts) ----------
const busy = new Map<string, string>();
const subs = new Set<() => void>();
let snap = new Map(busy);
const emit = () => {
  snap = new Map(busy);
  subs.forEach((f) => f());
};
const setBusy = (id: string, text: string | null) => {
  if (text) busy.set(id, text);
  else busy.delete(id);
  emit();
};
const useBusy = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => snap, () => snap);
const statusFor = (id: string): Status => (s) => setBusy(id, s === "preparing" ? "Preparing converter…" : "Converting…");

type Target = DocKind | "png";
export const TARGETS: Record<DocKind, Target[]> = {
  pdf: ["epub", "txt", "md", "png"],
  epub: ["pdf", "txt", "md", "html"],
  docx: ["pdf", "html", "md", "txt"],
  md: ["pdf", "docx", "epub"],
  html: ["pdf", "docx", "epub"],
  txt: ["pdf", "docx", "epub"],
  zip: [],
};
const T_LABEL = (t: Target) => (t === "png" ? "Images" : t === "md" ? "Markdown" : DOC_KINDS[t].label);
const T_EXT = (t: Target) => (t === "png" ? "png · one per page" : `.${DOC_KINDS[t].ext}`);
const MAX_PAGES = 60;

const baseName = (n: string) => n.replace(/\.[^.]+$/, "") || "document";
const cardSize = (api: DocApi) => {
  const z = api.view().zoom;
  return { w: DOC_CW / z, h: DOC_CH / z };
};
const readFile = (f: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(f);
  });

// ---------- actions ----------
export async function addDocFiles(api: DocApi, files: File[], at?: { x: number; y: number }) {
  const v = api.view();
  const c = at ?? { x: (window.innerWidth / 2 - v.x) / v.zoom, y: (window.innerHeight / 2 - v.y) / v.zoom };
  const { w, h } = cardSize(api);
  const gap = 32 / v.zoom;
  const n = files.filter((f) => docKind(f)).length;
  // Same placement as captures: beside existing content, never on top of it. A drop on an
  // empty spot keeps the drop position.
  const visible = api.els().filter((e) => !e.hidden);
  const existing = unionBounds(visible);
  let x0 = c.x - w / 2, y0 = c.y - h / 2;
  const rowW = n * w + (n - 1) * gap;
  if (existing && (!at || visible.some((e) => intersects(bounds(e), { x: x0, y: y0, w: rowW, h })))) {
    x0 = existing.x + existing.w + 120 / v.zoom;
    y0 = existing.y;
  }
  const added: DocEl[] = [];
  const ready: Promise<unknown>[] = [];
  for (const f of files) {
    const kind = docKind(f);
    if (!kind) continue;
    try {
      const src = await readFile(f);
      added.push({
        id: uid(), type: "doc", src, rotation: 0, x: x0 + added.length * (w + gap), y: y0, w, h,
        file: { name: f.name || `document.${DOC_KINDS[kind].ext}`, mime: DOC_KINDS[kind].mime, size: f.size, kind },
      });
    } catch {
      api.showError(`Couldn't read ${f.name}`);
    }
  }
  if (!added.length) return { added, ready: Promise.resolve() };
  api.add(added, added.map((a) => a.id));
  for (const el of added) {
    if (el.file.kind !== "pdf" && el.file.kind !== "epub" && el.file.kind !== "docx") continue;
    setBusy(el.id, "Reading…");
    ready.push(
      inspect(el.file.kind, await dataUrlToBytes(el.src), statusFor(el.id))
        .then((facts) => api.patch(el.id, facts))
        .finally(() => setBusy(el.id, null)),
    );
  }
  /** `ready` settles once every card has been read (and is free for an action). */
  return { added, ready: Promise.allSettled(ready) };
}

const findDoc = (api: DocApi, id: string) => api.els().find((e): e is DocEl => e.id === id && e.type === "doc");

export async function convertDoc(api: DocApi, id: string, target: Target) {
  const src = findDoc(api, id);
  if (!src || busy.has(id)) return;
  const kind = src.file.kind;
  const status = statusFor(id);
  setBusy(id, "Converting…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    if (target === "png") {
      const { pages, total } = await pdfPages(bytes, MAX_PAGES, status, (i, n) => setBusy(id, `Rendering page ${i} of ${n}…`));
      const cur = findDoc(api, id) ?? src;
      // Same on-board height as the document card; pages in a grid, 5 per row.
      const k = cur.h / pages[0].h;
      const gw = pages[0].w * k, gh = pages[0].h * k, gap = 24 / api.view().zoom;
      const cols = Math.min(5, pages.length);
      const p0 = api.spot(cur, cols * gw + (cols - 1) * gap, Math.ceil(pages.length / cols) * (gh + gap));
      const base = baseName(cur.file.name);
      const out: ImageEl[] = pages.map((p, i) => {
        const name = `${base}-p${i + 1}.png`;
        return {
          id: uid(), type: "image", src: p.src, rotation: 0, name,
          x: p0.x + (i % cols) * (gw + gap), y: p0.y + Math.floor(i / cols) * (gh + gap * 2.5), w: p.w * k, h: p.h * k,
          file: { name, mime: "image/png", size: p.size, pw: p.w, ph: p.h },
          docPage: { from: id, page: i + 1, of: pages.length },
        };
      });
      api.addOutputs(cur, out);
      if (total > MAX_PAGES) api.showError(`Made images of the first ${MAX_PAGES} of ${total} pages`);
      return;
    }
    const doc = await readDoc(kind, bytes, src.file.name, status);
    if (!doc.chapters.some((c) => c.blocks.length)) throw new Error("No text or images found in this document");
    // A PDF's first page makes a good EPUB cover.
    if (target === "epub" && !doc.cover && src.thumb && kind === "pdf") {
      const cb = await dataUrlToBytes(src.thumb);
      const img = new Image();
      img.src = src.thumb;
      await img.decode().catch(() => null);
      doc.images["cover"] = { bytes: cb, mime: "image/jpeg", w: img.naturalWidth || 400, h: img.naturalHeight || 560 };
      doc.cover = "cover";
    }
    setBusy(id, "Converting…");
    const outBytes = await writeDoc(doc, target, status);
    const F = DOC_KINDS[target];
    const facts = await inspect(target, outBytes);
    const outSrc = await bytesToDataUrl(outBytes, F.mime);
    const cur = findDoc(api, id) ?? src;
    const name = `${baseName(cur.file.name)}.${F.ext}`;
    const count = facts.count ?? (target === "epub" ? { n: doc.chapters.length, unit: "chapter" as const } : undefined);
    const p = api.spot(cur, cur.w, cur.h);
    const el: DocEl = {
      id: uid(), type: "doc", src: outSrc, rotation: 0, x: p.x, y: p.y, w: cur.w, h: cur.h,
      file: { name, mime: F.mime, size: outBytes.length, kind: target },
      thumb: facts.thumb, count, preview: previewHtml(doc), conv: { from: id, fmt: target },
    };
    api.addOutputs(cur, [el]);
  } catch (err) {
    if (err instanceof NoTextError) {
      api.patch(id, { noText: true });
      api.showError("This PDF has no text layer (it's scanned). Try PDF → Images instead.");
    } else api.showError(`Couldn't convert to ${T_LABEL(target)}: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}

/** Image card(s) → one PDF. With several images selected, they become pages in reading order —
 *  or, with `keepOrder`, in the order of `selected` (files handed over from /images-to-pdf keep the order they were picked). */
export async function imagesToPdf(api: DocApi, id: string, selected: string[], keepOrder = false) {
  const all = api.els();
  const clicked = all.find((e): e is ImageEl => e.id === id && e.type === "image");
  if (!clicked) return;
  let imgs = selected.includes(id) ? all.filter((e): e is ImageEl => selected.includes(e.id) && e.type === "image" && !e.hidden) : [clicked];
  imgs = keepOrder
    ? imgs.sort((a, b) => selected.indexOf(a.id) - selected.indexOf(b.id))
    : imgs.sort((a, b) => (Math.abs(a.y - b.y) > Math.min(a.h, b.h) / 2 ? a.y - b.y : a.x - b.x));
  const run = (async () => {
    const doc = await imagesDoc(imgs.map((i) => ({ src: i.src, name: i.file?.name ?? i.name ?? "image" })));
    const outBytes = await writeDoc(doc, "pdf");
    const facts = await inspect("pdf", outBytes);
    const name = imgs.length > 1 ? `${baseName(imgs[0].file?.name ?? "images")}-${imgs.length}-pages.pdf` : `${baseName(imgs[0].file?.name ?? imgs[0].name ?? "image")}.pdf`;
    const cur = all.find((e) => e.id === id) ?? clicked;
    const { w, h } = cardSize(api);
    const p = api.spot(cur, w, h);
    const el: DocEl = {
      id: uid(), type: "doc", src: await bytesToDataUrl(outBytes, "application/pdf"), rotation: 0, x: p.x, y: p.y, w, h,
      file: { name, mime: "application/pdf", size: outBytes.length, kind: "pdf" },
      thumb: facts.thumb, count: facts.count, conv: { from: id, fmt: "pdf", srcIds: imgs.map((i) => i.id) },
    };
    api.addOutputs(cur, [el]);
  })();
  api.showProgress(imgs.length > 1 ? `Making a PDF from ${imgs.length} images…` : "Making a PDF…", run);
  try {
    await run;
  } catch (err) {
    api.showError(`Couldn't make the PDF: ${(err as Error)?.message || "unknown error"}`);
  }
}

// ---------- PDF toolkit ----------
const pdfMime = DOC_KINDS.pdf.mime;
/** Reading order on the board: rows top to bottom, then left to right. */
const readingOrder = <T extends DocEl>(els: T[]) => [...els].sort((a, b) => (Math.abs(a.y - b.y) > Math.min(a.h, b.h) / 2 ? a.y - b.y : a.x - b.x));
const isPdf = (e: El | undefined): e is DocEl => !!e && e.type === "doc" && e.file.kind === "pdf" && !e.hidden;
const pageCardsOf = (api: DocApi, id: string) => api.els().filter((e): e is DocEl => isPdf(e) && e.pg?.from === id);
/** A card's "family" name: page cards use their source document's name. */
const familyName = (api: DocApi, el: DocEl) => baseName((el.pg && findDoc(api, el.pg.from)?.file.name) || el.file.name.replace(/-p\d+\.pdf$/i, ".pdf"));
const pagesText = (g: number[]) => {
  const parts: string[] = [];
  for (let i = 0; i < g.length; ) {
    let j = i;
    while (j + 1 < g.length && g[j + 1] === g[j] + 1) j++;
    parts.push(j > i ? `${g[i] + 1}–${g[j] + 1}` : `${g[i] + 1}`);
    i = j + 1;
  }
  return `page${g.length === 1 ? "" : "s"} ${parts.join(", ")}`;
};

/** "1-3, 4-10, 12, 15-end" → 0-based page groups. Throws a friendly error on bad input. */
export function parseRanges(text: string, total: number): number[][] {
  const groups: number[][] = [];
  for (const raw of text.split(/[,;]+/)) {
    const tok = raw.trim().toLowerCase();
    if (!tok) continue;
    const m = tok.match(/^(\d+)(?:\s*[-–—]\s*(\d+|end)?)?$/);
    if (!m) throw new Error(`"${raw.trim()}" isn't a page or range like 1-3`);
    const a = Number(m[1]);
    const b = m[2] === undefined ? (tok.includes("-") || tok.includes("–") ? total : a) : m[2] === "end" ? total : Number(m[2]);
    if (a < 1 || b < 1 || a > total || b > total) throw new Error(`"${raw.trim()}" is outside this PDF (it has ${total} page${total === 1 ? "" : "s"})`);
    const g: number[] = [];
    for (let p = a; a <= b ? p <= b : p >= b; p += a <= b ? 1 : -1) g.push(p - 1);
    groups.push(g);
  }
  if (!groups.length) throw new Error("Type pages or ranges, like 1-3, 4-10");
  return groups;
}

async function pdfCard(bytes: Uint8Array, name: string, at: { x: number; y: number; w: number; h: number }, extra: Partial<DocEl>): Promise<DocEl> {
  const facts = await inspect("pdf", bytes);
  return {
    id: uid(), type: "doc", src: await bytesToDataUrl(bytes, pdfMime), rotation: 0, ...at,
    file: { name, mime: pdfMime, size: bytes.length, kind: "pdf" }, thumb: facts.thumb, count: facts.count, ...extra,
  };
}
/** Total page count of a PDF card (from its facts, else by reading it). */
async function pageCount(el: DocEl, bytes: Uint8Array) {
  if (el.count?.unit === "page") return el.count.n;
  return (await inspect("pdf", bytes)).count?.n ?? 0;
}

/** PDF card → one page card per page, wired to the source. */
export async function expandPages(api: DocApi, id: string) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  const existing = pageCardsOf(api, id);
  if (existing.length) {
    api.add([], existing.map((e) => e.id));
    api.showError("This PDF's pages are already on the board (selected)");
    return;
  }
  const status = statusFor(id);
  setBusy(id, "Reading pages…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    const { thumbs, total } = await pdfThumbs(bytes, MAX_PAGES, status, (i, n) => setBusy(id, `Page ${i} of ${n}…`));
    setBusy(id, "Making page cards…");
    const { parts } = await pdfJob<SplitResult>({ kind: "split", bytes, groups: thumbs.map((_, i) => [i]) }, status);
    const cur = findDoc(api, id) ?? src;
    const w = cur.w * 0.62, h = cur.h * 0.62, gap = 28 / api.view().zoom;
    const cols = Math.min(6, parts.length), rows = Math.ceil(parts.length / cols);
    const p0 = api.spot(cur, cols * w + (cols - 1) * gap, rows * h + (rows - 1) * gap * 1.6);
    const base = baseName(cur.file.name);
    const out: DocEl[] = [];
    for (const [i, part] of parts.entries()) {
      out.push({
        id: uid(), type: "doc", src: await bytesToDataUrl(part, pdfMime), rotation: 0,
        x: p0.x + (i % cols) * (w + gap), y: p0.y + Math.floor(i / cols) * (h + gap * 1.6), w, h,
        file: { name: `${base}-p${i + 1}.pdf`, mime: pdfMime, size: part.length, kind: "pdf" },
        thumb: thumbs[i], count: { n: 1, unit: "page" }, pg: { from: id, n: i + 1, of: total },
      });
    }
    api.addOutputs(cur, out);
    if (total > MAX_PAGES) api.showError(`Made cards for the first ${MAX_PAGES} of ${total} pages`);
  } catch (err) {
    api.showError(`Couldn't read the pages: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}

/** Rotate a page card 90° clockwise. */
export async function rotatePage(api: DocApi, id: string) {
  const el = findDoc(api, id);
  if (!el?.pg || busy.has(id)) return;
  setBusy(id, "Rotating…");
  try {
    const out = await pdfJob<Uint8Array>({ kind: "assemble", parts: [{ bytes: await dataUrlToBytes(el.src), rot: 90 }] }, statusFor(id));
    const facts = await inspect("pdf", out);
    api.update(id, { src: await bytesToDataUrl(out, pdfMime), file: { ...el.file, size: out.length }, thumb: facts.thumb ?? el.thumb, pg: { ...el.pg, rot: ((el.pg.rot ?? 0) + 90) % 360 } });
  } catch (err) {
    api.showError(`Couldn't rotate: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}

/** Rotate every page of a PDF card by 90°, 180° or 270° clockwise → one new rotated PDF, wired to the source. */
export async function rotatePdf(api: DocApi, id: string, deg: 90 | 180 | 270) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  setBusy(id, "Rotating pages…");
  try {
    const out = await pdfJob<Uint8Array>({ kind: "assemble", parts: [{ bytes: await dataUrlToBytes(src.src), rot: deg }] }, statusFor(id));
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const name = `${baseName(cur.file.name)}-rotated.pdf`;
    const el = await pdfCard(out, name, { x: p.x, y: p.y, w: cur.w, h: cur.h }, { conv: { from: id, fmt: "pdf", op: "rotate", note: deg === 180 ? "180°" : `${deg}° clockwise`, srcSize: cur.file.size } });
    api.addOutputs(cur, [el]);
  } catch (err) {
    api.showError(`Couldn't rotate the PDF: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
/** Flatten a PDF card: form fields, annotations and signatures drawn into the pages → one new PDF, wired to the source. */
export async function flattenPdfCard(api: DocApi, id: string) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  setBusy(id, "Flattening…");
  try {
    const r = await pdfJob<FlattenResult>({ kind: "flatten", bytes: await dataUrlToBytes(src.src) }, statusFor(id));
    if (!r.drawn && !r.fields && !r.dropped) {
      api.showError(r.xfa ? "This is an XFA form, which Dotboard can't flatten. Print it to PDF from Adobe Reader first" : "Nothing to flatten: this PDF has no form fields, comments or signatures");
      return;
    }
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const name = `${baseName(cur.file.name)}-flattened.pdf`;
    const marks = r.drawn - Math.min(r.drawn, r.fields);
    const note = [r.fields ? plural(r.fields, "field") : "", marks ? plural(marks, "mark") : ""].filter(Boolean).join(" + ") || "annotations removed";
    const el = await pdfCard(r.bytes, name, { x: p.x, y: p.y, w: cur.w, h: cur.h }, { conv: { from: id, fmt: "pdf", op: "flatten", note, srcSize: cur.file.size } });
    api.addOutputs(cur, [el]);
    if (r.sigFields) api.showError("Note: a digital signature isn't valid after flattening. Its visible stamp is kept");
  } catch (err) {
    api.showError(`Couldn't flatten the PDF: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
/** Watermark a PDF card: text or logo on every (or selected) page → one new PDF, wired to the source. */
export async function watermarkPdfCard(api: DocApi, id: string, o: PdfMarkOpts) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  setBusy(id, "Adding watermark…");
  try {
    const { watermarkPdf } = await import("./pdf-watermark");
    const r = await watermarkPdf(await dataUrlToBytes(src.src), o);
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const name = `${baseName(cur.file.name)}-watermarked.pdf`;
    const what = o.kind === "text" ? `“${o.text.trim().slice(0, 18)}”` : "Logo";
    const note = `${what}${o.pos === "tile" ? " tiled" : ""} · ${r.marked === r.total ? `all ${plural(r.total, "page")}` : `${r.marked} of ${r.total} pages`}`;
    const el = await pdfCard(r.bytes, name, { x: p.x, y: p.y, w: cur.w, h: cur.h }, { conv: { from: id, fmt: "pdf", op: "watermark", note, srcSize: cur.file.size, mark: o } });
    api.addOutputs(cur, [el]);
  } catch (err) {
    api.showError(`Couldn't watermark the PDF: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
/** Header & footer on a PDF card: left / centre / right text per row → one new PDF, wired to the source. */
export async function headFootPdfCard(api: DocApi, id: string, o: PdfHfOpts) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  setBusy(id, "Adding header & footer…");
  try {
    const { headFootPdf } = await import("./pdf-headfoot");
    const r = await headFootPdf(await dataUrlToBytes(src.src), o);
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const name = `${baseName(cur.file.name)}-header-footer.pdf`;
    const rows = [o.header.some((t) => t.trim()) && "Header", o.footer.some((t) => t.trim()) && "footer"].filter(Boolean).join(" + ");
    const note = `${rows.charAt(0).toUpperCase() + rows.slice(1)} · ${r.done === r.total ? `all ${plural(r.total, "page")}` : `${r.done} of ${r.total} pages`}`;
    const el = await pdfCard(r.bytes, name, { x: p.x, y: p.y, w: cur.w, h: cur.h }, { conv: { from: id, fmt: "pdf", op: "headfoot", note, srcSize: cur.file.size, hf: o } });
    api.addOutputs(cur, [el]);
  } catch (err) {
    api.showError(`Couldn't add the header & footer: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}
let headFootRequest: string | null = null;
/** Open Header & footer on a PDF card (tool-page handoff). */
export function requestHeadFoot(id: string) {
  headFootRequest = id;
  emit();
}
let watermarkRequest: string | null = null;
/** Open Watermark on a PDF card (tool-page handoff). */
export function requestWatermark(id: string) {
  watermarkRequest = id;
  emit();
}
let flattenRequest: string | null = null;
/** Open Flatten on a PDF card (tool-page handoff). */
export function requestFlatten(id: string) {
  flattenRequest = id;
  emit();
}
let rotateRequest: string | null = null;
/** Open Rotate all pages on a PDF card (tool-page handoff). */
export function requestRotate(id: string) {
  rotateRequest = id;
  emit();
}

/** PDF cards and/or page cards → one PDF, in reading order on the board. */
export async function mergePdfs(api: DocApi, ids: string[]) {
  const inputs = readingOrder(api.els().filter((e): e is DocEl => isPdf(e) && ids.includes(e.id)));
  if (inputs.length < 2) return;
  const run = (async () => {
    const parts = await Promise.all(inputs.map(async (e) => ({ bytes: await dataUrlToBytes(e.src) })));
    const out = await pdfJob<Uint8Array>({ kind: "assemble", parts });
    const fam = new Set(inputs.map((e) => familyName(api, e)));
    const name = fam.size === 1 ? `${[...fam][0]}-edited.pdf` : `${familyName(api, inputs[0])}-merged.pdf`;
    // Goes to the right of the rightmost input.
    const cur = inputs.reduce((a, b) => (b.x + b.w > a.x + a.w ? b : a));
    const { w, h } = cardSize(api);
    const el = await pdfCard(out, name, { ...api.spot(cur, w, h), w, h }, {
      conv: { from: inputs[0].id, fmt: "pdf", op: "merge", srcIds: inputs.map((e) => e.id), srcSize: inputs.reduce((a, e) => a + e.file.size, 0) },
    });
    api.addOutputs(cur, [el]);
  })();
  api.showProgress(`Merging ${inputs.length} PDFs…`, run);
  try {
    await run;
  } catch (err) {
    api.showError(`Couldn't merge: ${(err as Error)?.message || "unknown error"}`);
  }
}

export type SplitMode = "every" | "ranges" | "extract";
/** Split a PDF card: every page, by ranges (one output per range) or extract pages (one output). */
export async function splitPdf(api: DocApi, id: string, mode: SplitMode, text: string) {
  const src = findDoc(api, id);
  if (!src || busy.has(id)) return false;
  const status = statusFor(id);
  setBusy(id, "Splitting…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    const total = await pageCount(src, bytes);
    if (!total) throw new Error("Couldn't count this PDF's pages");
    let groups: number[][];
    if (mode === "every") {
      if (total < 2) throw new Error("This PDF has only one page");
      groups = Array.from({ length: Math.min(total, MAX_PAGES) }, (_, i) => [i]);
    } else {
      groups = parseRanges(text, total);
      if (mode === "extract") groups = [groups.flat()];
    }
    const { parts } = await pdfJob<SplitResult>({ kind: "split", bytes, groups }, status);
    const cur = findDoc(api, id) ?? src;
    const { w, h } = cardSize(api);
    const gap = 28 / api.view().zoom;
    const cols = Math.min(5, parts.length), rows = Math.ceil(parts.length / cols);
    const p0 = api.spot(cur, cols * w + (cols - 1) * gap, rows * h + (rows - 1) * gap * 3);
    const base = baseName(cur.file.name);
    const out: DocEl[] = [];
    for (const [i, part] of parts.entries()) {
      setBusy(id, `Part ${i + 1} of ${parts.length}…`);
      const g = groups[i];
      const tag = mode === "extract" ? "extract" : g.length === 1 ? `p${g[0] + 1}` : `p${g[0] + 1}-${g[g.length - 1] + 1}`;
      out.push(
        await pdfCard(part, `${base}-${tag}.pdf`, { x: p0.x + (i % cols) * (w + gap), y: p0.y + Math.floor(i / cols) * (h + gap * 3), w, h }, {
          conv: { from: id, fmt: "pdf", op: "split", note: pagesText(g) },
        }),
      );
    }
    api.addOutputs(cur, out);
    if (mode === "every" && total > MAX_PAGES) api.showError(`Split off the first ${MAX_PAGES} of ${total} pages`);
    return true;
  } catch (err) {
    api.showError(`Couldn't split: ${(err as Error)?.message || "unknown error"}`);
    return false;
  } finally {
    setBusy(id, null);
  }
}

/** Longest image side for a quality setting (0.3–0.9). */
export const compressMaxPx = (q: number) => (q >= 0.8 ? 2400 : q >= 0.6 ? 1800 : q >= 0.45 ? 1400 : 1000);
/** Target-size presets in KB (1 KB = 1000 bytes, so the result also passes a 1024-byte check). */
export const COMPRESS_TARGETS_KB = [100, 200, 500, 1000];
export const targetLabel = (bytes: number) => (bytes >= 1_000_000 && bytes % 1_000_000 === 0 ? `${bytes / 1_000_000} MB` : `${Math.round(bytes / 1000)} KB`);
/** Target search settings: t=0 is gentle, t=1 is the floor (images ~500 px at JPEG 15%). */
const targetSettings = (t: number) => ({ quality: Math.round((0.82 - 0.67 * t) * 100) / 100, maxPx: Math.round(2400 * Math.pow(500 / 2400, t)) });
export type TargetResult = { bytes: Uint8Array; fits: boolean; already: boolean; quality: number; maxPx: number; images: number; changed: number };
/**
 * Aim for a size: binary search image quality + scale for the gentlest settings that land at or
 * under `target` bytes. When even the floor is too big, returns the smallest result with fits=false.
 */
export async function compressToTarget(bytes: Uint8Array, target: number, onPass?: (n: number) => void): Promise<TargetResult> {
  if (bytes.length <= target) return { bytes, fits: true, already: true, quality: 1, maxPx: 0, images: 0, changed: 0 };
  let pass = 0;
  let smallest: TargetResult | null = null;
  const attempt = async (t: number) => {
    const s = targetSettings(t);
    onPass?.(++pass);
    const r = await pdfJob<CompressResult>({ kind: "compress", bytes, ...s });
    const out = r.bytes.length < bytes.length ? r.bytes : bytes;
    const res: TargetResult = { bytes: out, fits: out.length <= target, already: false, ...s, images: r.images, changed: r.changed };
    if (!smallest || out.length < smallest.bytes.length) smallest = res;
    return res;
  };
  const gentle = await attempt(0);
  if (gentle.fits) return gentle;
  let best = await attempt(1);
  if (!best.fits) return smallest!;
  let lo = 0, hi = 1;
  for (let i = 0; i < 5; i++) {
    const mid = (lo + hi) / 2;
    const r = await attempt(mid);
    if (r.fits) {
      hi = mid;
      best = r;
    } else lo = mid;
  }
  return best;
}

/** Basic compression: object streams + re-encoded, downscaled images. Honest about small savings.
 *  With `target` (bytes) it aims for that size instead and says so when it can't get there. */
export async function compressPdf(api: DocApi, id: string, quality: number, target?: number) {
  const src = findDoc(api, id);
  if (!src || busy.has(id)) return;
  setBusy(id, target ? `Aiming for ${targetLabel(target)}…` : "Compressing…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    let out: Uint8Array, note: string, q = quality;
    if (target) {
      const r = await compressToTarget(bytes, target, (n) => setBusy(id, `Aiming for ${targetLabel(target)} · pass ${n}…`));
      out = r.bytes;
      q = r.quality;
      note = r.already
        ? `already under ${targetLabel(target)}`
        : r.fits
          ? `under ${targetLabel(target)} · images ${Math.round(r.quality * 100)}%, ≤${r.maxPx} px`
          : `Smallest we could get: ${docSize(out.length)}`;
      if (!r.fits) api.showError(`Couldn't reach ${targetLabel(target)}. Smallest we could get: ${docSize(out.length)}${r.images ? "" : " (no images to shrink)"}`);
    } else {
      const res = await pdfJob<CompressResult>({ kind: "compress", bytes, quality, maxPx: compressMaxPx(quality) }, (s) => setBusy(id, s === "preparing" ? "Preparing…" : "Compressing…"));
      // Never hand back something bigger: keep the original if re-saving didn't help.
      const smaller = res.bytes.length < bytes.length;
      out = smaller ? res.bytes : bytes;
      note = !smaller
        ? "already compact, no savings"
        : res.changed
          ? `${res.changed} image${res.changed === 1 ? "" : "s"} shrunk`
          : res.images
            ? "images already compact"
            : "no images to shrink";
    }
    const cur = findDoc(api, id) ?? src;
    const p = api.spot(cur, cur.w, cur.h);
    const el = await pdfCard(out, `${baseName(cur.file.name)}-compressed.pdf`, { ...p, w: cur.w, h: cur.h }, {
      conv: { from: id, fmt: "pdf", op: "compress", note, srcSize: bytes.length, q, ...(target ? { target } : {}) },
    });
    api.addOutputs(cur, [el]);
  } catch (err) {
    api.showError(`Couldn't compress: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}

// ---------- PDF → ZIP ----------
/** Pages rendered by PDF → ZIP (each one is a full-size image held in memory until zipped). */
export const ZIP_MAX_PAGES = 100;
export const ZIP_DPIS = [72, 150, 300];
export const ZIP_DEFAULT: PageImgOpts = { fmt: "png", dpi: 150, quality: 0.85 };
export const zipOptsLabel = (o: PageImgOpts) => `${o.fmt === "png" ? "PNG" : `JPG ${Math.round(o.quality * 100)}%`} · ${o.dpi} DPI`;
const pageName = (base: string, i: number, n: number, fmt: PageImgOpts["fmt"]) =>
  `${base}-p${String(i + 1).padStart(String(n).length, "0")}.${fmt === "png" ? "png" : "jpg"}`;

/** PDF → images of every page (PNG/JPG at a chosen DPI) → one ZIP card wired to the PDF. */
export async function pdfToZip(api: DocApi, id: string, o: PageImgOpts, download = false) {
  const src = findDoc(api, id);
  if (!src || busy.has(id) || src.file.kind !== "pdf") return;
  setBusy(id, "Rendering pages…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    const { pages, total } = await pdfPageBlobs(bytes, o, ZIP_MAX_PAGES, statusFor(id), (i, n) => setBusy(id, `Rendering page ${i} of ${n}…`));
    if (!pages.length) throw new Error("This PDF has no pages");
    const cur = findDoc(api, id) ?? src;
    const base = baseName(cur.file.name);
    const { zipFiles } = await import("./batch");
    const zip = await zipFiles(pages.map((p, i) => ({ blob: p.blob, name: pageName(base, i, pages.length, o.fmt) })), (t) => setBusy(id, t));
    const zbytes = new Uint8Array(await zip.arrayBuffer());
    const pos = api.spot(cur, cur.w, cur.h);
    const el: DocEl = {
      id: uid(), type: "doc", src: await bytesToDataUrl(zbytes, DOC_KINDS.zip.mime), rotation: 0, x: pos.x, y: pos.y, w: cur.w, h: cur.h,
      file: { name: `${base}-${o.fmt === "png" ? "png" : "jpg"}.zip`, mime: DOC_KINDS.zip.mime, size: zbytes.length, kind: "zip" },
      thumb: cur.thumb, count: { n: pages.length, unit: "image" },
      conv: { from: id, fmt: "zip", op: "zip", img: o, srcSize: bytes.length, note: total > pages.length ? `first ${pages.length} of ${total} pages` : undefined },
    };
    api.addOutputs(cur, [el]);
    if (total > pages.length) api.showError(`Made images of the first ${pages.length} of ${total} pages`);
    if (download) await downloadDoc(el);
    return el;
  } catch (err) {
    api.showError(`Couldn't make the ZIP: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}

// ---------- PDF Size Analyzer ----------
/** Reports by card id; `size` guards against a card whose file changed since. */
const sizeReports = new Map<string, { size: number; r?: SizeReport; err?: string }>();
let sizeRequest: string | null = null;
/** Open the size analyzer on a PDF card (from outside the chrome, e.g. a tool-page handoff). */
export function requestAnalyze(id: string) {
  sizeRequest = id;
  emit();
}
let audioRequest: string | null = null;
/** Open PDF to Audio on a document card (tool-page handoff). */
export function requestAudio(id: string) {
  audioRequest = id;
  emit();
}
export async function analyzeSize(api: DocApi, id: string) {
  const src = findDoc(api, id);
  if (!src || src.file.kind !== "pdf" || busy.has(id)) return;
  const have = sizeReports.get(id);
  if (have && have.size === src.file.size) return;
  setBusy(id, "Analyzing size…");
  try {
    const r = await pdfJob<SizeReport>({ kind: "analyze", bytes: await dataUrlToBytes(src.src) }, (s) => setBusy(id, s === "preparing" ? "Preparing…" : "Analyzing size…"));
    sizeReports.set(id, { size: src.file.size, r });
  } catch (err) {
    sizeReports.set(id, { size: src.file.size, err: (err as Error)?.message || "unknown error" });
  } finally {
    setBusy(id, null);
  }
}
const SIZE_PARTS: { k: SizePart; label: string; color: string }[] = [
  { k: "images", label: "Images", color: "#f59f00" },
  { k: "fonts", label: "Fonts", color: "#4c6ef5" },
  { k: "content", label: "Page content", color: "#12b886" },
  { k: "metadata", label: "Metadata", color: "#e64980" },
  { k: "other", label: "Other", color: "#adb5bd" },
];
const ANALYZE_TARGETS_KB = [100, 200, 500, 1000, 2000, 5000];
/** One-click compress target: the smallest preset the images could plausibly shrink to, under the file's size. */
function suggestTarget(r: SizeReport) {
  const reach = (r.total - r.parts.images + r.parts.images * 0.15) * 1.1;
  const under = ANALYZE_TARGETS_KB.map((kb) => kb * 1000).filter((b) => b < r.total * 0.9);
  if (!under.length) return 0;
  return under.find((b) => b >= reach) ?? under[under.length - 1];
}
/** Whole percent, never rounded up to 100 while other parts still exist. */
const pctOf = (n: number, r: SizeReport) => {
  if (!r.total || n <= 0) return 0;
  const p = Math.round((n / r.total) * 100);
  return n < r.total ? Math.min(99, p) : 100;
};
const pctLabel = (n: number, r: SizeReport) => (n > 0 && r.total && n / r.total < 0.005 ? "<1%" : `${pctOf(n, r)}%`);
function sizeTips(r: SizeReport, target: number): string[] {
  const p = (k: SizePart) => pctOf(r.parts[k], r);
  const tips: string[] = [];
  if (r.images.count && p("images") >= 40)
    tips.push(`Images are ${p("images")}% of this PDF. Try Compress PDF → target size${target ? ` (${targetLabel(target)})` : ""}: it shrinks the images and leaves text sharp.`);
  else if (r.images.count && p("images") >= 15) tips.push(`Images are ${p("images")}%. Compress PDF can trim them, but expect a smaller saving.`);
  if (p("fonts") >= 25)
    tips.push(`Fonts are ${p("fonts")}%${r.fonts.files ? `, from ${plural(r.fonts.files, "embedded font file")}` : ""}. Compress PDF doesn't change fonts. If you made this PDF, export it again with fewer fonts or with "subset fonts" turned on.`);
  if (p("content") >= 40)
    tips.push(`Page content (text and drawings) is ${p("content")}%. Detailed vector drawings, charts or maps are heavy, and compressing images won't help much. Splitting the PDF or making images of busy pages can.`);
  if (p("metadata") >= 10) tips.push(`Metadata is ${p("metadata")}%. That's often edit history saved by the app that made the PDF.`);
  if (r.attachments >= r.total * 0.1) tips.push(`Files attached inside the PDF take ${docSize(r.attachments)} (in Other).`);
  if (!tips.length && r.total <= 100_000) tips.push("This PDF is already under 100 KB.");
  if (!tips.length) tips.push("No single part stands out. Compress PDF may still trim it a little.");
  return tips;
}

// ---------- OCR ----------
export type OcrWant = "pdf" | "txt" | "both" | "docx";
const OCR_LANG_KEY = "dotboard-ocr-langs";
const OCR_CODES = ["eng", "hin", "ben", "tam", "tha"];
export const OCR_LANG_OPTS = [
  { code: "eng", label: "English" },
  { code: "hin", label: "Hindi" },
  { code: "ben", label: "Bengali" },
  { code: "tam", label: "Tamil" },
  { code: "tha", label: "Thai" },
];
export function savedOcrLangs(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(OCR_LANG_KEY) ?? "[]");
    const ok = Array.isArray(v) ? v.filter((c) => OCR_CODES.includes(c)) : [];
    return ok.length ? ok : ["eng"];
  } catch {
    return ["eng"];
  }
}
const saveOcrLangs = (l: string[]) => {
  try {
    localStorage.setItem(OCR_LANG_KEY, JSON.stringify(l));
  } catch {
    /* private mode */
  }
};
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** An image card asked for OCR: DocChrome opens its OCR menu on it. */
let ocrRequest: string | null = null;
export function requestOcr(id: string) {
  ocrRequest = id;
  emit();
}

/** Scanned PDF card or image card → searchable PDF and/or .txt card(s), wired to the source. */
export async function ocrDoc(api: DocApi, id: string, langs: string[], want: OcrWant, areas: OcrAreas = {}) {
  const src = api.els().find((e): e is DocEl | ImageEl => e.id === id && (e.type === "image" || (e.type === "doc" && e.file.kind === "pdf")));
  if (!src || busy.has(id) || !langs.length) return;
  saveOcrLangs(langs);
  setBusy(id, "Starting OCR…");
  try {
    const bytes = await dataUrlToBytes(src.src);
    const { runOcr, langsLabel } = await import("./ocr");
    const input = src.type === "doc" ? { pdf: bytes } : { images: [new Blob([bytes as BlobPart], { type: src.file?.mime ?? "image/png" })] };
    const r = await runOcr(input, langs, want === "pdf" || want === "both", (m) => setBusy(id, m), areas);
    const cur = api.els().find((e) => e.id === id) ?? src;
    const name = src.type === "doc" ? src.file.name : (src.file?.name ?? src.name ?? "image");
    const base = baseName(name);
    const { w, h } = cardSize(api);
    const nAreas = Object.values(areas).reduce((n, a) => n + a.length, 0);
    const note = r.fromText === r.pages
      ? `${plural(r.pages, "page")} · PDF's own text, no OCR needed`
      : `${plural(r.pages, "page")} · ${langsLabel(langs)}${r.fromText ? ` · ${r.fromText} from PDF text` : ""}${nAreas ? ` · ${plural(nAreas, "area")}` : ""}`;
    const out: DocEl[] = [];
    const p = api.spot(cur, w, h);
    const gap = 40 / api.view().zoom;
    if (r.pdf) {
      const facts = await inspect("pdf", r.pdf).catch(() => ({}) as Partial<DocEl>);
      out.push({
        id: uid(), type: "doc", src: await bytesToDataUrl(r.pdf, pdfMime), rotation: 0, x: p.x, y: p.y, w, h,
        file: { name: `${base}-ocr.pdf`, mime: pdfMime, size: r.pdf.length, kind: "pdf" },
        thumb: facts.thumb ?? (src.type === "doc" ? src.thumb : undefined), count: facts.count,
        conv: { from: id, fmt: "pdf", op: "ocr", langs, note, srcSize: bytes.length },
      });
    }
    if (want === "docx") {
      // Image to Word: the recognised text as an editable .docx, one paragraph per text block, line breaks kept.
      setBusy(id, "Writing the Word document…");
      const doc = await readDoc("txt", new TextEncoder().encode(r.text), `${base}.txt`);
      const db = await writeDoc(doc, "docx");
      out.push({
        id: uid(), type: "doc", src: await bytesToDataUrl(db, DOC_KINDS.docx.mime), rotation: 0, x: p.x, y: p.y, w, h,
        file: { name: `${base}.docx`, mime: DOC_KINDS.docx.mime, size: db.length, kind: "docx" },
        preview: previewHtml(doc), conv: { from: id, fmt: "docx", op: "ocr", langs, note, srcSize: bytes.length },
      });
    }
    if (want === "txt" || want === "both") {
      const tb = new TextEncoder().encode(r.text);
      const preview = r.text.split(/\n{2,}/).slice(0, 80).map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`).join("");
      out.push({
        id: uid(), type: "doc", src: await bytesToDataUrl(tb, DOC_KINDS.txt.mime), rotation: 0, x: p.x, y: p.y + (out.length ? h + gap : 0), w, h,
        file: { name: `${base}.txt`, mime: DOC_KINDS.txt.mime, size: tb.length, kind: "txt" },
        preview, conv: { from: id, fmt: "txt", op: "ocr", langs, note, srcSize: bytes.length },
      });
    }
    api.addOutputs(cur, out);
    if (r.total > r.pages) api.showError(`Read the first ${r.pages} of ${r.total} pages. Split the PDF to read the rest`);
    return out;
  } catch (err) {
    api.showError(`OCR failed: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}

// ---------- PDF to Handwriting ----------
/** The text a card would be written with, read once per card (and edited in the menu). */
const handTexts = new Map<string, { size: number; text: string }>();
export async function readHandText(api: DocApi, id: string) {
  const src = findDoc(api, id);
  if (!src) return "";
  const hit = handTexts.get(id);
  if (hit && hit.size === src.file.size) return hit.text;
  const { docText } = await import("./handwriting");
  const text = await docText(src.file.kind, await dataUrlToBytes(src.src), src.file.name);
  handTexts.set(id, { size: src.file.size, text });
  return text;
}

/** Document card → its text written in a handwriting font, as a PDF card wired to the source. */
export async function handwriteDoc(api: DocApi, id: string, opts?: HandOpts, text?: string) {
  const src = findDoc(api, id);
  if (!src || busy.has(id) || src.file.kind === "zip") return;
  setBusy(id, "Reading text…");
  try {
    const t = text ?? (await readHandText(api, id));
    if (!t.trim()) throw new Error(src.noText ? "this PDF has no text layer (it's scanned). Run OCR first, then write the OCR text" : "there's no text in this file");
    const hw = await import("./handwriting");
    const o = opts ?? hw.handDefaultFor(t);
    setBusy(id, "Loading font…");
    const r = await hw.renderHandwriting(t, o, (i) => setBusy(id, `Writing page ${i}…`));
    const cur = findDoc(api, id) ?? src;
    const base = baseName(cur.file.name);
    const facts = await inspect("pdf", r.pdf).catch(() => ({}) as Partial<DocEl>);
    const { w, h } = cardSize(api);
    const pos = api.spot(cur, w, h);
    const el: DocEl = {
      id: uid(), type: "doc", src: await bytesToDataUrl(r.pdf, pdfMime), rotation: 0, x: pos.x, y: pos.y, w, h,
      file: { name: `${base}-handwritten.pdf`, mime: pdfMime, size: r.pdf.length, kind: "pdf" },
      thumb: facts.thumb, count: facts.count ?? { n: r.pages, unit: "page" },
      conv: { from: id, fmt: "pdf", op: "hand", hand: o, note: hw.handLabel(o), srcSize: src.file.size },
    };
    api.addOutputs(cur, [el]);
    if (r.truncated) api.showError(`Wrote the first ${r.pages} pages. Split the text to write the rest`);
    return el;
  } catch (err) {
    api.showError(`Couldn't write it by hand: ${(err as Error)?.message || "unknown error"}`);
  } finally {
    setBusy(id, null);
  }
}

export async function downloadDoc(el: DocEl) {
  const blob = new Blob([(await dataUrlToBytes(el.src)) as BlobPart], { type: el.file.mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = el.file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

// ---------- chrome ----------
const GOLD = "var(--ui-doc-tint)";
const BTN_OFF = 26;
function screenRect(el: El, v: View) {
  const b = bounds(el);
  return { x: b.x * v.zoom + v.x, y: b.y * v.zoom + v.y, w: b.w * v.zoom, h: b.h * v.zoom };
}
type SRect = { x: number; y: number; w: number; h: number };
function wire(src: El, out: El, v: View) {
  return wireRect(screenRect(src, v), screenRect(out, v));
}
function wireRect(a: SRect, b: SRect) {
  // Outputs below the source (e.g. a row of split parts) get a wire into their top edge, so it doesn't cut through siblings.
  if ((b.x < a.x + a.w + BTN_OFF && b.y > a.y + a.h) || b.y > a.y + a.h + 40) {
    const x0 = a.x + a.w / 2, y0 = a.y + a.h + 14;
    const x3 = b.x + Math.min(b.w / 2, 40), y3 = b.y - 34;
    const dy = Math.max(24, Math.abs(y3 - y0) / 2);
    return { d: `M${x0},${y0}C${x0},${y0 + dy} ${x3},${y3 - dy} ${x3},${y3}`, end: { x: x3, y: y3 }, mid: { x: (x0 + x3) / 2, y: (y0 + y3) / 2 }, vertical: true };
  }
  // Further along a row (other cards likely in between): arc over the row into the card's top edge.
  if (b.x - (a.x + a.w + BTN_OFF) > b.w * 1.5 && b.y < a.y + a.h && b.y + b.h > a.y) {
    const x0 = a.x + a.w * 0.3, y0 = a.y - 14;
    const x3 = b.x + Math.min(b.w / 2, 40), y3 = b.y - 14;
    const top = Math.min(y0, y3) - 30 - Math.min(40, Math.abs(x3 - x0) / 20);
    return { d: `M${x0},${y0}C${x0},${top} ${x3},${top} ${x3},${y3}`, end: { x: x3, y: y3 }, mid: { x: (x0 + x3) / 2, y: 0.75 * top + 0.25 * ((y0 + y3) / 2) }, vertical: false };
  }
  const x0 = a.x + a.w + BTN_OFF, y0 = a.y + a.h / 2;
  const x3 = b.x, y3 = b.y + b.h / 2;
  const dx = Math.max(40, Math.abs(x3 - x0) / 2);
  const x1 = x0 + dx, x2 = x3 - dx;
  return { d: `M${x0},${y0}C${x1},${y0} ${x2},${y3} ${x3},${y3}`, end: { x: x3, y: y3 }, mid: { x: (x0 + 3 * x1 + 3 * x2 + x3) / 8, y: (y0 + y3) / 2 }, vertical: false };
}
const kindLabel = (el: El) => (el.type === "doc" ? DOC_KINDS[el.file.kind].label : "Image");


type Link = { key: string; w: ReturnType<typeof wire>; label?: { head: string; lines: string[] }; faint?: boolean; box?: SRect };
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

type MenuMode = "convert" | "split" | "compress" | "zip" | "ocr" | "size" | "hand" | "audio" | "rotate" | "flatten" | "watermark" | "headfoot";

export default function DocChrome({ elements, selected, view, dragging, color, api }: { elements: El[]; selected: string[]; view: View; dragging: boolean; color: string; api: DocApi }) {
  const busyMap = useBusy();
  const [menu, setMenuRaw] = useState<string | null>(null);
  const [mode, setMode] = useState<MenuMode>("convert");
  const [zopts, setZopts] = useState<PageImgOpts>(ZIP_DEFAULT);
  const [splitMode, setSplitMode] = useState<SplitMode>("ranges");
  const [ranges, setRanges] = useState("");
  const [quality, setQuality] = useState(70);
  const [cmode, setCmode] = useState<"quality" | "target">("quality");
  const [preset, setPreset] = useState<number | "custom">(100);
  const [customKB, setCustomKB] = useState("150");
  const customVal = Math.round(Number(customKB));
  const targetBytes = preset === "custom" ? (customVal >= 10 ? customVal * 1000 : 0) : preset * 1000;
  const setMenu = (id: string | null, m: MenuMode = "convert") => {
    setMenuRaw(id);
    setMode(m);
    setAreaPick(false);
  };
  const [ocrLangs, setOcrLangs] = useState<string[]>(savedOcrLangs);
  const [ocrWant, setOcrWant] = useState<OcrWant>("both");
  // "Select area to read": boxes drawn on this card's pages (whole page when empty).
  const [ocrAreas, setOcrAreas] = useState<{ id: string; areas: OcrAreas }>({ id: "", areas: {} });
  const [areaPick, setAreaPick] = useState(false);
  // An image card's "OCR" item opens this menu on the image.
  const ocrReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ocrRequest, () => null);
  useEffect(() => {
    if (!ocrReq) return;
    ocrRequest = null;
    setOcrLangs(savedOcrLangs());
    setMenu(ocrReq, "ocr");
  }, [ocrReq]);
  // Size analyzer: open it on request (tool page handoff), and analyze the card when it opens.
  const sizeReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => sizeRequest, () => null);
  useEffect(() => {
    if (!sizeReq) return;
    sizeRequest = null;
    setMenu(sizeReq, "size");
  }, [sizeReq]);
  const audioReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => audioRequest, () => null);
  useEffect(() => {
    if (!audioReq) return;
    audioRequest = null;
    setMenu(audioReq, "audio");
  }, [audioReq]);
  const [rotDeg, setRotDeg] = useState<90 | 180 | 270>(90);
  const rotateReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => rotateRequest, () => null);
  useEffect(() => {
    if (!rotateReq) return;
    rotateRequest = null;
    setMenu(rotateReq, "rotate");
  }, [rotateReq]);
  const flattenReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => flattenRequest, () => null);
  useEffect(() => {
    if (!flattenReq) return;
    flattenRequest = null;
    setMenu(flattenReq, "flatten");
  }, [flattenReq]);
  const markReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => watermarkRequest, () => null);
  useEffect(() => {
    if (!markReq) return;
    watermarkRequest = null;
    setMenu(markReq, "watermark");
  }, [markReq]);
  const hfReq = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => headFootRequest, () => null);
  useEffect(() => {
    if (!hfReq) return;
    headFootRequest = null;
    setMenu(hfReq, "headfoot");
  }, [hfReq]);
  useEffect(() => {
    if (menu && mode === "size") void analyzeSize(api, menu);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu, mode, busyMap.has(menu ?? "")]);
  // PDF to Handwriting: options + the card's text (editable; typed or pasted text works too).
  const [hopts, setHopts] = useState<HandOpts>(HAND_DEFAULT);
  const [htext, setHtext] = useState<string | null>(null);
  useEffect(() => {
    if (!menu || mode !== "hand") return;
    let live = true;
    setHtext(null);
    readHandText(api, menu)
      .then((t) => {
        if (!live) return;
        setHtext(t);
        if (/[\u0900-\u097F]/.test(t)) setHopts((o) => ({ ...o, font: "kalam" }));
      })
      .catch(() => live && setHtext(""));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu, mode]);
  const [preview, setPreview] = useState(true);
  const byId = new Map(elements.map((e) => [e.id, e]));
  const docs = elements.filter((e): e is DocEl => e.type === "doc" && !e.hidden);
  const W = window.innerWidth, H = window.innerHeight;
  const menuDoc = menu ? docs.find((d) => d.id === menu) : undefined;
  const menuImg = menu && mode === "ocr" && !menuDoc ? elements.find((e): e is ImageEl => e.id === menu && e.type === "image" && !e.hidden) : undefined;
  const menuNode = menuDoc;
  const single = selected.length === 1 ? docs.find((d) => d.id === selected[0]) : undefined;
  const selPdfs = docs.filter((d) => d.file.kind === "pdf" && selected.includes(d.id));
  const pageCount = new Map<string, number>();
  for (const d of docs) if (d.pg) pageCount.set(d.pg.from, (pageCount.get(d.pg.from) ?? 0) + 1);

  // Wires: converter outputs, PDF toolkit outputs (merge: one wire per input), page cards,
  // and page 1 of a PDF → images run. Each group gets one label.
  const links: Link[] = [];
  const labelled = new Set<string>();
  for (const o of elements) {
    if (o.hidden) continue;
    if (o.type === "image" && o.docPage?.page === 1) {
      const src = byId.get(o.docPage.from);
      if (src && !src.hidden)
        links.push({ key: o.id, w: wire(src, o, view), label: { head: `${kindLabel(src)} → PNG`, lines: [plural(o.docPage.of, "page")] } });
    } else if (o.type === "doc" && o.pg) {
      const src = byId.get(o.pg.from);
      if (!src || src.hidden) continue;
      // Page grids get one bundled wire (below); a page's own wire shows only while it's selected.
      if (selected.includes(o.id)) links.push({ key: o.id, w: wire(src, o, view), faint: true });
      if (labelled.has(o.pg.from)) continue;
      labelled.add(o.pg.from);
      const pages = docs.filter((d) => d.pg?.from === o.pg!.from);
      const rs = pages.map((d) => screenRect(d, view));
      const pad = 12;
      const x0 = Math.min(...rs.map((r) => r.x)) - pad, y0 = Math.min(...rs.map((r) => r.y)) - pad;
      const box = { x: x0, y: y0, w: Math.max(...rs.map((r) => r.x + r.w)) + pad - x0, h: Math.max(...rs.map((r) => r.y + r.h)) + pad - y0 };
      const n = pages.length;
      links.push({
        key: `grid-${o.pg.from}`, w: wireRect(screenRect(src, view), box), box,
        label: { head: "PDF → Pages", lines: [n === o.pg.of ? plural(n, "page") : `${n} of ${plural(o.pg.of, "page")}`] },
      });
    } else if (o.type === "doc" && o.conv) {
      const c = o.conv;
      if (c.op === "merge" && c.srcIds) {
        const srcs = c.srcIds.map((sid) => byId.get(sid)).filter((s): s is El => !!s && !s.hidden);
        // Label the wire from the input nearest the output, so it sits in open space rather than over other inputs.
        const dist = (s: El) => {
          const b = bounds(s);
          return Math.hypot(b.x - o.x, b.y - o.y);
        };
        const near = srcs.reduce<El | undefined>((a, s) => (!a || dist(s) < dist(a) ? s : a), undefined);
        for (const src of srcs) {
          links.push({
            key: `${o.id}-${src.id}`, w: wire(src, o, view),
            label: src === near ? { head: "Merge → PDF", lines: [[plural(c.srcIds.length, "input"), docCount(o.count)].filter(Boolean).join(" · "), docSize(o.file.size)] } : undefined,
          });
        }
        continue;
      }
      if (c.op === "split") {
        // One label per split: the parts sit side by side, so per-wire labels would overlap.
        const src = byId.get(c.from);
        if (!src || src.hidden) continue;
        const parts = elements.filter((e): e is DocEl => e.type === "doc" && !e.hidden && e.conv?.op === "split" && e.conv.from === c.from);
        const first = parts[0] === o;
        const lines = parts.slice(0, 4).map((p) => `${p.conv?.note ?? ""} · ${docSize(p.file.size)}`);
        if (parts.length > 4) lines.push(`+${parts.length - 4} more`);
        links.push({ key: o.id, w: wire(src, o, view), label: first ? { head: `Split → ${plural(parts.length, "PDF")}`, lines } : undefined });
        continue;
      }
      const src = byId.get(c.from);
      if (!src || src.hidden) continue;
      let head: string, lines: string[];
      if (c.op === "ocr") {
        // PDF + text from one run sit stacked: one label (on the PDF's wire) covers both.
        const twin = elements.find((e): e is DocEl => e !== o && e.type === "doc" && !e.hidden && e.conv?.op === "ocr" && e.conv.from === c.from && e.conv.fmt !== c.fmt);
        if (twin && c.fmt === "txt") {
          links.push({ key: o.id, w: wire(src, o, view) });
          continue;
        }
        head = twin ? "OCR → PDF + Text" : `OCR → ${c.fmt === "pdf" ? "Searchable PDF" : c.fmt === "docx" ? "Word" : "Text"}`;
        lines = [c.note ?? "", twin ? `PDF ${docSize(o.file.size)} · TXT ${docSize(twin.file.size)}` : `${DOC_KINDS[c.fmt].label} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "flatten") {
        head = "Flatten PDF";
        lines = [c.note ?? "", `${docCount(o.count)} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "watermark") {
        head = "Watermark PDF";
        lines = [c.note ?? "", `${docCount(o.count)} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "headfoot") {
        head = "Header & footer";
        lines = [c.note ?? "", `${docCount(o.count)} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "rotate") {
        head = "Rotate PDF";
        lines = [`All pages ${c.note ?? ""}`, `${docCount(o.count)} · ${docSize(o.file.size)}`];
      } else if (c.op === "hand") {
        head = `${kindLabel(src)} → Handwriting`;
        lines = [c.note ?? "", `${docCount(o.count)} · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "zip") {
        head = "PDF → ZIP";
        lines = [[plural(o.count?.n ?? 0, "image"), c.img ? zipOptsLabel(c.img) : ""].filter(Boolean).join(" · "), c.note ?? "", `ZIP · ${docSize(o.file.size)}`].filter(Boolean);
      } else if (c.op === "compress") {
        const before = c.srcSize ?? 0;
        const pct = before ? Math.round((1 - o.file.size / before) * 100) : 0;
        head = c.target ? `Compress PDF → ${targetLabel(c.target)}` : "Compress PDF";
        lines = [`${docSize(before)} → ${docSize(o.file.size)}${pct > 0 ? ` · −${pct}%` : ""}`, pct > 0 && pct < 10 && !c.target ? `${c.note} · small saving` : (c.note ?? "")].filter(Boolean);
      } else if (c.srcIds && src.type === "image") {
        const total = c.srcIds.reduce((a, i) => {
          const e = byId.get(i);
          return a + (e?.type === "image" ? (e.file?.size ?? 0) : 0);
        }, 0);
        head = `${c.srcIds.length > 1 ? "Images" : "Image"} → PDF`;
        lines = [`${plural(c.srcIds.length, "image")} · ${docSize(total)} → ${docSize(o.file.size)}`];
      } else {
        head = `${kindLabel(src)} → ${DOC_KINDS[c.fmt].label}`;
        const cnt = src.type === "doc" ? docCount(src.count) : "";
        lines = [[cnt, `${docSize(src.type === "doc" ? src.file.size : 0)} → ${docSize(o.file.size)}`].filter(Boolean).join(" · ")];
      }
      links.push({ key: o.id, w: wire(src, o, view), label: { head, lines } });
    }
  }

  const tools = menuNode?.file.kind === "pdf";
  const hasPages = !!menuNode && (pageCount.get(menuNode.id) ?? 0) > 0;
  const runMenu = (f: () => unknown) => {
    setMenu(null);
    f();
  };
  const itemCls = "flex h-10 w-full items-center justify-between rounded-xl px-2.5 text-sm text-fg hover:bg-accent hover:text-on-accent";
  const chip = (on: boolean) => `flex-1 rounded-lg px-1.5 py-1.5 text-[12px] font-medium ${on ? "bg-accent text-on-accent" : "border border-line text-fg hover:bg-hover"}`;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full" pointerEvents="none">
        {links.map(({ key, w, faint, box }) => (
          <g key={key} opacity={faint ? 0.55 : 1}>
            {box && <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={14} fill={color} fillOpacity={0.04} stroke={color} strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="6 6" />}
            <path d={w.d} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={faint ? 4 : 6} strokeLinecap="round" />
            <path d={w.d} fill="none" stroke={color} strokeWidth={faint ? 1.75 : 2.5} strokeLinecap="round" className="wire-flow" />
            <circle cx={w.end.x} cy={w.end.y} r={faint ? 3.5 : 4.5} fill={color} />
          </g>
        ))}
      </svg>

      {/* wire labels: "PDF → EPUB · 24 pages · 1.8 MB → 640 KB" */}
      {links.map(({ key, w, label }) =>
        label ? (
          <div
            key={key}
            className="absolute whitespace-nowrap rounded-xl border border-accent/50 bg-panel/95 px-2.5 py-1 text-center text-[11px] font-medium leading-tight tabular-nums text-fg shadow-lg"
            style={{ left: w.mid.x, top: w.mid.y, transform: w.vertical ? "translate(14px, -50%)" : "translate(-50%, calc(-100% - 10px))" }}
          >
            <div className="font-semibold">{label.head}</div>
            {label.lines.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        ) : null,
      )}

      {docs.map((el) => {
        const r = screenRect(el, view);
        if (r.x > W + 300 || r.y > H + 200 || r.x + r.w < -300 || r.y + r.h < -200) return null;
        const b = busyMap.get(el.id);
        // Page cards only show their convert button when selected, to keep page grids calm.
        const showConvert = !el.locked && el.file.kind !== "zip" && (!el.pg || selected.includes(el.id));
        return (
          <div key={el.id}>
            {r.w >= 56 && b && (
              <div className="absolute flex items-center gap-1.5 whitespace-nowrap text-[11px] leading-5 text-muted" style={{ left: r.x, top: r.y - 24 }}>
                <Loader2 size={12} className="animate-spin text-hl-ink" />
                <span className="font-medium text-fg">{b}</span>
              </div>
            )}
            {el.file.kind === "pdf" && !el.pg && !el.locked && !b && r.w >= 70 && (
              <button
                title="Show this PDF's pages as cards"
                onClick={() => expandPages(api, el.id)}
                className="pointer-events-auto absolute flex h-6 items-center gap-1 rounded-full node-btn px-2 text-[11px] font-semibold text-doc hover:brightness-105"
                style={{ left: r.x + r.w, top: r.y - 30, transform: "translateX(-100%)", background: GOLD }}
              >
                <LayoutGrid size={12} strokeWidth={2.5} /> Pages
              </button>
            )}
            {showConvert && (
              <button
                aria-label="Convert document"
                title="Convert document"
                onClick={() => setMenu(menu === el.id ? null : el.id)}
                disabled={!!b}
                className="pointer-events-auto absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full node-btn text-doc transition-transform hover:scale-110 disabled:opacity-60 disabled:hover:scale-100"
                style={{ left: r.x + r.w + BTN_OFF, top: r.y + r.h / 2, background: GOLD }}
              >
                {b ? <Loader2 size={15} className="animate-spin" /> : <ArrowRightLeft size={15} strokeWidth={2.5} />}
              </button>
            )}
          </div>
        );
      })}
      {/* OCR progress on image cards */}
      {elements.map((el) => {
        if (el.type !== "image" || el.hidden) return null;
        const b = busyMap.get(el.id);
        if (!b) return null;
        const r = screenRect(el, view);
        return (
          <div key={`busy-${el.id}`} className="absolute flex items-center gap-1.5 whitespace-nowrap text-[11px] leading-5 text-muted" style={{ left: r.x, top: r.y - 24 }}>
            <Loader2 size={12} className="animate-spin text-hl-ink" />
            <span className="font-medium text-fg">{b}</span>
          </div>
        );
      })}

      {/* merge: several PDF / page cards selected */}
      {selPdfs.length >= 2 && !dragging && (() => {
        const rs = selPdfs.map((d) => screenRect(d, view));
        const x0 = Math.min(...rs.map((r) => r.x)), x1 = Math.max(...rs.map((r) => r.x + r.w));
        const y0 = Math.min(...rs.map((r) => r.y));
        const left = Math.min(Math.max(90, (x0 + x1) / 2), W - 90);
        // Clear of the cards' "Pages" chips and the rotate handle.
        const top = Math.max(64, y0 - 84);
        return (
          <button
            onClick={() => mergePdfs(api, selPdfs.map((d) => d.id))}
            className="pointer-events-auto absolute flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full node-btn px-3.5 py-1.5 text-sm font-semibold text-doc hover:brightness-105"
            style={{ left, top, background: GOLD }}
          >
            <Combine size={15} strokeWidth={2.5} /> Merge {selPdfs.length} into PDF
          </button>
        );
      })()}

      {/* output panel: download + preview (+ rotate / delete on page cards) */}
      {single && !dragging && !busyMap.has(single.id) && (() => {
        const el = single;
        const r = screenRect(el, view);
        const pw = Math.min(Math.max(r.w, 236), 300, W - 16);
        const left = Math.max(8, Math.min(r.x, W - pw - 84 /* clear the right tool rail */));
        const isPdf = el.file.kind === "pdf";
        const top = Math.min(r.y + r.h + 18, H - (preview && el.preview ? 330 : el.pg ? 150 : 110) - (isPdf ? (el.pg ? 176 : 216) : 48));
        const K = DOC_KINDS[el.file.kind];
        const act = "flex items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm font-medium text-fg hover:border-accent hover:bg-accent hover:text-on-accent";
        return (
          <div className="pointer-events-auto absolute rounded-2xl border border-line bg-panel/95 p-3 text-xs text-muted shadow-soft backdrop-blur ed-glass" style={{ left, top, width: pw }}>
            <div className="truncate tabular-nums">
              <span className="font-semibold text-fg">{el.pg ? `Page ${el.pg.n} of ${el.pg.of}` : K.label}</span> · {docSize(el.file.size)}
              {!el.pg && el.count && ` · ${docCount(el.count)}`}
              {el.pg?.rot ? ` · rotated ${el.pg.rot}°` : ""}
            </div>
            {el.noText && !el.pg && (
              <p className="mt-1.5 flex gap-1.5 text-warn">
                <TriangleAlert size={13} className="mt-px shrink-0" /> This PDF has no text layer (it's scanned). Use OCR to make it searchable.
              </p>
            )}
            {preview && el.preview && (
              <div
                className="doc-preview mt-2 max-h-[220px] overflow-auto rounded-xl bg-white p-3 text-[12px] leading-relaxed text-[#171e19] select-text [&_blockquote]:border-l-2 [&_blockquote]:pl-2 [&_blockquote]:italic [&_h1]:mb-1 [&_h1]:text-[15px] [&_h1]:font-bold [&_h2]:mb-1 [&_h2]:text-[13.5px] [&_h2]:font-bold [&_h3]:font-semibold [&_p]:mb-1.5 [&_pre]:overflow-x-auto [&_pre]:bg-[#f1f3f5] [&_pre]:p-1.5 [&_pre]:text-[10.5px] [&_.pv-img]:text-[#868e96]"
                onWheel={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                dangerouslySetInnerHTML={{ __html: el.preview }}
              />
            )}
            <div className="mt-2.5 flex gap-2">
              <button onClick={() => downloadDoc(el)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105">
                <Download size={14} /> Download
              </button>
              {el.preview && (
                <button onClick={() => setPreview(!preview)} className="flex items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-sm text-fg hover:bg-hover">
                  <FileText size={14} /> {preview ? "Hide" : "Preview"}
                </button>
              )}
            </div>
            {el.file.kind === "zip" && (
              <p className="mt-1.5 text-[10.5px] leading-snug">
                {el.conv?.img ? `${zipOptsLabel(el.conv.img)} · ` : ""}one image per page. Save the chain as a pipeline to batch many PDFs.
              </p>
            )}
            {!el.locked && el.file.kind !== "zip" && (
              <>
                <div className="mt-2.5 text-[10.5px] font-medium uppercase tracking-wide text-muted">{isPdf ? "PDF actions" : "Actions"}</div>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {isPdf && !el.pg && (
                    <button onClick={() => expandPages(api, el.id)} title="Show this PDF's pages as cards" className={act}>
                      <LayoutGrid size={14} /> Pages
                    </button>
                  )}
                  <button onClick={() => setMenu(el.id)} title="Convert to another format" className={act}>
                    <ArrowRightLeft size={14} /> Convert
                  </button>
                  {isPdf && !el.pg && (
                    <button onClick={() => setMenu(el.id, "split")} title="Split into several PDFs" className={act}>
                      <Scissors size={14} /> Split
                    </button>
                  )}
                  {isPdf && !el.pg && (
                    <button onClick={() => setMenu(el.id, "rotate")} title="Rotate every page of this PDF" className={act}>
                      <RotateCw size={14} /> Rotate
                    </button>
                  )}
                  {isPdf && !el.pg && (
                    <button onClick={() => setMenu(el.id, "flatten")} title="Bake form fields, comments and signatures into the pages" className={act}>
                      <Stamp size={14} /> Flatten
                    </button>
                  )}
                  {isPdf && !el.pg && (
                    <button onClick={() => setMenu(el.id, "watermark")} title="Stamp text or a logo on every page" className={act}>
                      <Droplet size={14} /> Watermark
                    </button>
                  )}
                  {isPdf && !el.pg && (
                    <button onClick={() => setMenu(el.id, "headfoot")} title="Add page numbers, a title or a date at the top and bottom of every page" className={`${act} col-span-2`}>
                      <PanelTopBottomDashed size={14} /> Header & footer
                    </button>
                  )}
                  {isPdf && (
                    <button onClick={() => setMenu(el.id, "compress")} title="Make the PDF smaller" className={act}>
                      <Minimize2 size={14} /> Compress
                    </button>
                  )}
                  {isPdf && (
                    <button onClick={() => setMenu(el.id, "zip")} title="Every page as an image, in one ZIP" className={act}>
                      <FileArchive size={14} /> To ZIP
                    </button>
                  )}
                  {isPdf && (
                    <button onClick={() => setMenu(el.id, "ocr")} title="Read the text of a scanned PDF" className={act}>
                      <ScanText size={14} /> OCR
                    </button>
                  )}
                  <button onClick={() => setMenu(el.id, "hand")} title="Write the text in a handwriting font, as a PDF" className={act}>
                    <PenLine size={14} /> Handwriting
                  </button>
                  <button onClick={() => setMenu(el.id, "audio")} title="Read the text aloud, or save it as an audio file" className={act}>
                    <AudioLines size={14} /> Audio
                  </button>
                  {isPdf && (
                    <button onClick={() => setMenu(el.id, "size")} title="See what makes this PDF heavy" className={`${act} col-span-2`}>
                      <ChartBar size={14} /> Size analyzer
                    </button>
                  )}
                </div>
                {isPdf && !el.pg && <p className="mt-1.5 text-[10.5px] leading-snug">Shift-click several PDFs to merge them.</p>}
              </>
            )}
            {el.pg && (
              <div className="mt-2 flex gap-2">
                <button onClick={() => rotatePage(api, el.id)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm text-fg hover:bg-hover">
                  <RotateCw size={14} /> Rotate
                </button>
                <button onClick={() => api.remove([el.id])} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-1.5 text-sm text-fg hover:bg-hover">
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            )}
            {el.pg && <p className="mt-2 text-[10.5px] leading-snug">Drag pages to reorder, then select them and Merge.</p>}
          </div>
        );
      })()}

      {/* OCR menu: languages + output (PDF cards and image cards) */}
      {mode === "ocr" && (menuNode || menuImg) && (() => {
        const node = (menuNode ?? menuImg)!;
        const r = screenRect(node, view);
        const mw = 272, mh = 390;
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), H - mh - 8);
        const toggle = (c: string) => setOcrLangs((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c].slice(-3)));
        const areas = ocrAreas.id === node.id ? ocrAreas.areas : {};
        const nAreas = countAreas(areas);
        return (
          <>
            {areaPick && (
              <OcrAreaPicker
                node={node}
                initial={areas}
                onCancel={() => setAreaPick(false)}
                onDone={(a) => {
                  setOcrAreas({ id: node.id, areas: a });
                  setAreaPick(false);
                }}
              />
            )}
            <div className="pointer-events-auto fixed inset-0" onPointerDown={() => setMenu(null)} />
            <div className="pointer-events-auto absolute rounded-2xl border border-line bg-panel p-2.5 shadow-soft" style={{ left, top, width: mw }} role="dialog" aria-label="OCR">
              <div className="flex items-center gap-1 pb-1.5">
                {menuNode && (
                  <button aria-label="Back" onClick={() => setMode("convert")} className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg">
                    <ArrowLeft size={14} />
                  </button>
                )}
                <span className="px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">{menuNode ? "OCR PDF" : "OCR image"}</span>
              </div>
              <div className="px-0.5 pb-1 text-[12px] text-fg">Languages on the page</div>
              <div className="flex flex-wrap gap-1.5">
                {OCR_LANG_OPTS.map((l) => (
                  <button key={l.code} aria-pressed={ocrLangs.includes(l.code)} onClick={() => toggle(l.code)} className={`${chip(ocrLangs.includes(l.code))} flex-none px-2.5`}>
                    {l.label}
                  </button>
                ))}
              </div>
              <div className="mt-2.5 px-0.5 pb-1 text-[12px] text-fg">Output</div>
              <div className="flex gap-1.5">
                <button onClick={() => setOcrWant("pdf")} className={chip(ocrWant === "pdf")}>Searchable PDF</button>
                <button onClick={() => setOcrWant("txt")} className={chip(ocrWant === "txt")}>Text</button>
                <button onClick={() => setOcrWant("both")} className={chip(ocrWant === "both")}>Both</button>
                <button onClick={() => setOcrWant("docx")} className={chip(ocrWant === "docx")}>Word</button>
              </div>
              <div className="mt-2.5 px-0.5 pb-1 text-[12px] text-fg">Area to read</div>
              <div className="flex gap-1.5">
                <button onClick={() => setOcrAreas({ id: node.id, areas: {} })} className={chip(!nAreas)}>Whole page</button>
                <button onClick={() => setAreaPick(true)} className={chip(nAreas > 0)}>{nAreas ? `${nAreas} area${nAreas > 1 ? "s" : ""} · Edit` : "Select areas…"}</button>
              </div>
              <p className="mt-2 px-0.5 text-[11px] leading-snug text-muted">
                Pick up to 3. The first run downloads the OCR engine (about 4 MB) and each language (about 1–3 MB) once; your file stays on this device.
                {menuNode ? " Reads up to 50 pages, one at a time." : ""}
              </p>
              <button
                disabled={!ocrLangs.length}
                onClick={() => runMenu(() => ocrDoc(api, node.id, ocrLangs, ocrWant, areas))}
                className="mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50"
              >
                Run OCR
              </button>
            </div>
          </>
        );
      })()}

      {/* PDF Size Analyzer: what takes up the space, with a one-click Compress → target size */}
      {menuNode && mode === "size" && (() => {
        const r = screenRect(menuNode, view);
        const mw = 300, mh = 470;
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
        const rec = sizeReports.get(menuNode.id);
        const rep = rec && rec.size === menuNode.file.size ? rec : undefined;
        const rp = rep?.r;
        const target = rp ? suggestTarget(rp) : 0;
        return (
          <>
            <div className="pointer-events-auto fixed inset-0" onPointerDown={() => setMenu(null)} />
            <div
              className="pointer-events-auto absolute max-h-[calc(100vh-16px)] overflow-y-auto rounded-2xl border border-line bg-panel p-2.5 shadow-soft"
              style={{ left, top, width: mw }}
              role="dialog"
              aria-label="PDF size analyzer"
              onWheel={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-1 pb-1.5">
                <button aria-label="Back" onClick={() => setMode("convert")} className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg">
                  <ArrowLeft size={14} />
                </button>
                <span className="px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">PDF size analyzer</span>
              </div>
              {!rep && (
                <div className="flex items-center gap-2 px-1 py-3 text-[12px] text-muted">
                  <Loader2 size={14} className="animate-spin" /> Reading what's inside…
                </div>
              )}
              {rep?.err && <p className="px-1 py-2 text-[12px] text-warn">Couldn't analyze this PDF: {rep.err}</p>}
              {rp && (
                <>
                  <div className="px-0.5 text-[12px] tabular-nums text-fg">
                    <span className="font-semibold">{docSize(rp.total)}</span> · {plural(rp.pages, "page")}
                  </div>
                  <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-hover" role="img" aria-label={SIZE_PARTS.map((s) => `${s.label} ${pctLabel(rp.parts[s.k], rp)}`).join(", ")}>
                    {SIZE_PARTS.map((s) => (rp.parts[s.k] > 0 ? <div key={s.k} style={{ width: `${(rp.parts[s.k] / rp.total) * 100}%`, background: s.color }} /> : null))}
                  </div>
                  <div className="mt-2 space-y-0.5">
                    {SIZE_PARTS.map((s) => {
                      const extra =
                        s.k === "images" ? (rp.images.count ? ` · ${rp.images.count}` : " · none")
                          : s.k === "fonts" ? (rp.fonts.count ? ` · ${rp.fonts.count}${rp.fonts.files ? `, ${rp.fonts.files} embedded (${docSize(rp.fonts.fileBytes)})` : ", none embedded"}` : "")
                            : s.k === "content" ? " · text & drawings" : "";
                      return (
                        <div key={s.k} className="flex items-center gap-2 px-0.5 text-[12px] tabular-nums">
                          <span className="h-2.5 w-2.5 flex-none rounded-sm" style={{ background: s.color }} />
                          <span className="min-w-0 flex-1 truncate text-fg">
                            {s.label}
                            <span className="text-muted">{extra}</span>
                          </span>
                          <span className="text-muted">{docSize(rp.parts[s.k])}</span>
                          <span className="w-9 text-right font-semibold text-fg">{pctLabel(rp.parts[s.k], rp)}</span>
                        </div>
                      );
                    })}
                  </div>
                  {rp.images.largest.length > 0 && (
                    <>
                      <div className="mt-2.5 px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">Largest images</div>
                      <div className="mt-1 space-y-0.5">
                        {rp.images.largest.slice(0, 4).map((im, i) => (
                          <div key={i} className="flex items-center gap-2 px-0.5 text-[12px] tabular-nums">
                            <span className="w-12 flex-none text-fg">{im.page ? `Page ${im.page}` : "—"}</span>
                            <span className="min-w-0 flex-1 truncate text-muted">
                              {im.w && im.h ? `${im.w}×${im.h}` : ""} {im.fmt}
                            </span>
                            <span className="font-semibold text-fg">{docSize(im.bytes)}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  <div className="mt-2.5 space-y-1.5">
                    {sizeTips(rp, target).map((t, i) => (
                      <p key={i} className="rounded-lg bg-accent/15 px-2 py-1.5 text-[11.5px] leading-snug text-fg">{t}</p>
                    ))}
                  </div>
                  <button
                    onClick={() => runMenu(() => (target ? compressPdf(api, menuNode.id, 0.7, target) : compressPdf(api, menuNode.id, 0.7)))}
                    className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105"
                  >
                    <Minimize2 size={14} /> {target ? `Compress to ${targetLabel(target)}` : "Compress PDF"}
                  </button>
                  <button
                    onClick={() => {
                      setCmode("target");
                      setMode("compress");
                    }}
                    className="mt-1.5 w-full rounded-xl border border-line py-1.5 text-[12.5px] text-fg hover:bg-hover"
                  >
                    Other sizes…
                  </button>
                  <p className="mt-1.5 px-0.5 text-[10.5px] leading-snug text-muted">Sizes are as stored in the file; small parts are estimated. Read on this device.</p>
                </>
              )}
            </div>
          </>
        );
      })()}

      {/* PDF to Handwriting: text (editable) + font, ink, paper, size, jitter, margins */}
      {menuNode && mode === "hand" && (() => {
        const r = screenRect(menuNode, view);
        const mw = 310, mh = 560;
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
        const set = (p: Partial<HandOpts>) => setHopts({ ...hopts, ...p });
        const row = (label: string, items: [string, boolean, () => void][]) => (
          <>
            <div className="mt-2 px-0.5 pb-1 text-[12px] text-fg">{label}</div>
            <div className="flex gap-1.5">
              {items.map(([t, on, f]) => (
                <button key={t} aria-pressed={on} onClick={f} className={chip(on)}>
                  {t}
                </button>
              ))}
            </div>
          </>
        );
        return (
          <>
            <div className="pointer-events-auto fixed inset-0" onPointerDown={() => setMenu(null)} />
            <div
              className="pointer-events-auto absolute max-h-[calc(100vh-16px)] overflow-y-auto rounded-2xl border border-line bg-panel p-2.5 shadow-soft"
              style={{ left, top, width: mw }}
              role="dialog"
              aria-label="PDF to Handwriting"
              onWheel={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-1 pb-1.5">
                <button aria-label="Back" onClick={() => setMode("convert")} className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg">
                  <ArrowLeft size={14} />
                </button>
                <span className="px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">{kindLabel(menuNode)} to Handwriting</span>
              </div>
              <div className="px-0.5 pb-1 text-[12px] text-fg">Text to write</div>
              {htext === null ? (
                <div className="flex h-24 items-center gap-2 rounded-lg border border-line px-2.5 text-[12px] text-muted">
                  <Loader2 size={14} className="animate-spin" /> Reading the text…
                </div>
              ) : (
                <textarea
                  value={htext}
                  onChange={(e) => setHtext(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  rows={5}
                  placeholder={menuNode.noText ? "This PDF is scanned, so it has no text to read. Type or paste the text here, or run OCR first." : "Type or paste text here"}
                  className="w-full resize-y rounded-lg border border-line bg-transparent px-2.5 py-1.5 text-[12.5px] leading-snug text-fg outline-none focus:border-accent"
                />
              )}
              <div className="mt-1 px-0.5 pb-1 text-[12px] text-fg">Font</div>
              <div className="grid grid-cols-3 gap-1.5">
                {HAND_FONTS.map((f) => (
                  <button key={f.id} aria-pressed={hopts.font === f.id} onClick={() => set({ font: f.id })} className={`${chip(hopts.font === f.id)} leading-tight`}>
                    {f.label}
                    <span className="block text-[10px] opacity-70">{f.note}</span>
                  </button>
                ))}
              </div>
              {row("Ink", [
                ["Blue", hopts.ink === "blue", () => set({ ink: "blue" })],
                ["Black", hopts.ink === "black", () => set({ ink: "black" })],
              ])}
              {row("Paper", [
                ["Lined", hopts.paper === "lined", () => set({ paper: "lined" })],
                ["Plain", hopts.paper === "plain", () => set({ paper: "plain" })],
                ["Grid", hopts.paper === "grid", () => set({ paper: "grid" })],
              ])}
              {row("Page size", [
                ["A4", hopts.size === "a4", () => set({ size: "a4" })],
                ["Letter", hopts.size === "letter", () => set({ size: "letter" })],
              ])}
              {row("Natural wobble", [
                ["Neat", hopts.jitter === 0, () => set({ jitter: 0 })],
                ["Slight", hopts.jitter === 1, () => set({ jitter: 1 })],
                ["More", hopts.jitter === 2, () => set({ jitter: 2 })],
              ])}
              {row("Margins", [
                ["Narrow", hopts.margin === "narrow", () => set({ margin: "narrow" })],
                ["Normal", hopts.margin === "normal", () => set({ margin: "normal" })],
                ["Wide", hopts.margin === "wide", () => set({ margin: "wide" })],
              ])}
              <p className="mt-2 px-0.5 text-[11px] leading-snug text-muted">
                Kalam also writes Hindi and other Devanagari text. Each page is drawn as an image, so the PDF can't be searched. Up to 60 pages; written on this device.
              </p>
              <button
                disabled={!htext?.trim()}
                onClick={() => runMenu(() => handwriteDoc(api, menuNode.id, hopts, htext ?? undefined))}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50"
              >
                <PenLine size={14} /> Write it out
              </button>
            </div>
          </>
        );
      })()}

      {/* PDF to Audio: listen (browser voices) or make a WAV on this device */}
      {menuNode && mode === "audio" && (() => {
        const r = screenRect(menuNode, view);
        const mw = 330, mh = 560;
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
        return (
          <>
            <div className="pointer-events-auto fixed inset-0" onPointerDown={() => setMenu(null)} />
            <AudioPanel key={menuNode.id} el={menuNode} left={left} top={top} width={mw} onBack={() => setMode("convert")} onOcr={() => setMode("ocr")} />
          </>
        );
      })()}

      {/* Watermark PDF: text / logo, position, size, opacity, rotation, pages */}
      {menuNode && mode === "watermark" && (() => {
        const r = screenRect(menuNode, view);
        const mw = 300, mh = 470;
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
        return (
          <>
            <div className="pointer-events-auto fixed inset-0" onPointerDown={() => setMenu(null)} />
            <PdfMarkPanel key={menuNode.id} el={menuNode} elements={elements} left={left} top={top} width={mw} onBack={() => setMode("convert")} onRun={(o) => runMenu(() => watermarkPdfCard(api, menuNode.id, o))} />
          </>
        );
      })()}

      {/* Header & footer: left / centre / right slots, size, colour, margin, start page */}
      {menuNode && mode === "headfoot" && (() => {
        const r = screenRect(menuNode, view);
        const mw = 320, mh = 430;
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), Math.max(8, H - mh - 8));
        return (
          <>
            <div className="pointer-events-auto fixed inset-0" onPointerDown={() => setMenu(null)} />
            <PdfHfPanel key={menuNode.id} el={menuNode} left={left} top={top} width={mw} onBack={() => setMode("convert")} onRun={(o) => runMenu(() => headFootPdfCard(api, menuNode.id, o))} />
          </>
        );
      })()}

      {/* format menu + PDF tools */}
      {menuNode && mode !== "ocr" && mode !== "size" && mode !== "hand" && mode !== "audio" && mode !== "watermark" && mode !== "headfoot" && (() => {
        const r = screenRect(menuNode, view);
        const targets = TARGETS[menuNode.file.kind].filter((t) => !menuNode.noText || t === "png");
        const total = menuNode.count?.unit === "page" ? menuNode.count.n : 0;
        const mw = mode === "convert" ? 220 : 260;
        const mh =
          mode === "split" ? 250 : mode === "rotate" ? 190 : mode === "flatten" ? 200 : mode === "compress" ? (cmode === "target" ? 280 : 245) : mode === "zip" ? (zopts.fmt === "jpeg" ? 300 : 245)
            : 44 + (targets.length + (menuNode.noText ? 0 : 1)) * 40 + (menuNode.noText ? 52 : 0) + (tools && !menuNode.noText ? 34 : 0) + (tools ? 30 + (menuNode.pg ? 0 : 200) + 160 + (hasPages ? 40 : 0) : 0);
        const bx = r.x + r.w + BTN_OFF;
        const left = bx + 24 + mw > W - 84 ? Math.max(8, bx - 24 - mw) : bx + 24;
        const top = Math.min(Math.max(8, r.y + r.h / 2 - mh / 2), H - mh - 8);
        const back = (title: string) => (
          <div className="flex items-center gap-1 px-1 pb-1.5">
            <button aria-label="Back" onClick={() => setMode("convert")} className="rounded-lg p-1 text-muted hover:bg-hover hover:text-fg">
              <ArrowLeft size={14} />
            </button>
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted">{title}</span>
          </div>
        );
        return (
          <>
            <div className="pointer-events-auto fixed inset-0" onPointerDown={() => setMenu(null)} />
            <div className="pointer-events-auto absolute rounded-2xl border border-line bg-panel p-1.5 shadow-soft" style={{ left, top, width: mw }} role="menu">
              {mode === "convert" && (
                <>
                  <div className="px-2 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">Convert to</div>
                  {menuNode.noText && <p className="px-2 pb-1.5 text-[11px] leading-snug text-warn">This PDF has no text layer (it's scanned). Run OCR to read its text.</p>}
                  {menuNode.noText && (
                    <button role="menuitem" onClick={() => setMode("ocr")} className={itemCls}>
                      OCR… <span className="text-[11px] opacity-60">searchable PDF, .txt</span>
                    </button>
                  )}
                  {targets.map((t) => (
                    <button key={t} role="menuitem" onClick={() => runMenu(() => convertDoc(api, menuNode.id, t))} className={itemCls}>
                      {T_LABEL(t)}
                      <span className="text-[11px] opacity-60">{T_EXT(t)}</span>
                    </button>
                  ))}
                  {!menuNode.noText && (
                    <button role="menuitem" onClick={() => setMode("hand")} className={itemCls}>
                      Handwriting… <span className="text-[11px] opacity-60">handwritten PDF</span>
                    </button>
                  )}
                  {!menuNode.noText && (
                    <button role="menuitem" onClick={() => setMode("audio")} className={itemCls}>
                      Audio… <span className="text-[11px] opacity-60">listen, .wav</span>
                    </button>
                  )}
                  {tools && !menuNode.noText && <p className="px-2 pb-0.5 pt-1 text-[10.5px] leading-snug text-muted">Keeps text, headings and images, not the exact layout.</p>}
                  {tools && (
                    <>
                      <div className="mt-1.5 border-t border-line px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wide text-muted">PDF tools</div>
                      {!menuNode.pg && (
                        <>
                          <button role="menuitem" onClick={() => runMenu(() => expandPages(api, menuNode.id))} className={itemCls}>
                            Pages <span className="text-[11px] opacity-60">page cards</span>
                          </button>
                          <button role="menuitem" onClick={() => setMode("split")} className={itemCls}>
                            Split… <span className="text-[11px] opacity-60">pages, ranges</span>
                          </button>
                          <button role="menuitem" onClick={() => setMode("rotate")} className={itemCls}>
                            Rotate all pages… <span className="text-[11px] opacity-60">90°, 180°</span>
                          </button>
                          <button role="menuitem" onClick={() => setMode("flatten")} className={itemCls}>
                            Flatten… <span className="text-[11px] opacity-60">lock forms</span>
                          </button>
                          <button role="menuitem" onClick={() => setMode("watermark")} className={itemCls}>
                            Watermark… <span className="text-[11px] opacity-60">text, logo</span>
                          </button>
                          <button role="menuitem" onClick={() => setMode("headfoot")} className={itemCls}>
                            Header & footer… <span className="text-[11px] opacity-60">page numbers</span>
                          </button>
                        </>
                      )}
                      <button role="menuitem" onClick={() => setMode("compress")} className={itemCls}>
                        Compress… <span className="text-[11px] opacity-60">smaller file</span>
                      </button>
                      <button role="menuitem" onClick={() => setMode("zip")} className={itemCls}>
                        PDF to ZIP… <span className="text-[11px] opacity-60">page images</span>
                      </button>
                      <button role="menuitem" onClick={() => setMode("size")} className={itemCls}>
                        Size analyzer… <span className="text-[11px] opacity-60">what's heavy</span>
                      </button>
                      {!menuNode.noText && (
                        <button role="menuitem" onClick={() => setMode("ocr")} className={itemCls}>
                          OCR… <span className="text-[11px] opacity-60">scanned pages</span>
                        </button>
                      )}
                      {hasPages && (
                        <button role="menuitem" onClick={() => runMenu(() => mergePdfs(api, readingOrder(docs.filter((d) => d.pg?.from === menuNode.id)).map((d) => d.id)))} className={itemCls}>
                          Rebuild from pages <span className="text-[11px] opacity-60">board order</span>
                        </button>
                      )}
                    </>
                  )}
                </>
              )}
              {mode === "flatten" && (
                <div className="p-1">
                  {back("Flatten PDF")}
                  <p className="px-0.5 text-[11px] leading-snug text-muted">
                    Filled form fields, comments, highlights, stamps and drawn signatures become part of the page, so nobody can change them.
                  </p>
                  <p className="mt-1.5 px-0.5 text-[11px] leading-snug text-muted">Links keep working. You get one new PDF; the original stays as it is.</p>
                  <button
                    onClick={() => runMenu(() => flattenPdfCard(api, menuNode.id))}
                    className="mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105"
                  >
                    Flatten PDF
                  </button>
                </div>
              )}
              {mode === "rotate" && (
                <div className="p-1">
                  {back("Rotate all pages")}
                  <div className="flex gap-1.5">
                    {([90, 180, 270] as const).map((d) => (
                      <button key={d} aria-pressed={rotDeg === d} onClick={() => setRotDeg(d)} className={chip(rotDeg === d)}>
                        {d}°
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 px-0.5 text-[11px] leading-snug text-muted">
                    {rotDeg === 90 ? "A quarter turn clockwise." : rotDeg === 180 ? "Upside-down pages the right way up." : "A quarter turn counter-clockwise."}{" "}
                    {total > 1 ? `All ${total} pages turn` : total === 1 ? "The page turns" : "Every page turns"}, and you get one new PDF.
                  </p>
                  <button
                    onClick={() => runMenu(() => rotatePdf(api, menuNode.id, rotDeg))}
                    className="mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105"
                  >
                    Rotate all pages {rotDeg}°
                  </button>
                </div>
              )}
              {mode === "split" && (
                <div className="p-1">
                  {back("Split PDF")}
                  <div className="flex gap-1.5">
                    <button onClick={() => setSplitMode("every")} className={chip(splitMode === "every")}>Every page</button>
                    <button onClick={() => setSplitMode("ranges")} className={chip(splitMode === "ranges")}>Ranges</button>
                    <button onClick={() => setSplitMode("extract")} className={chip(splitMode === "extract")}>Extract</button>
                  </div>
                  <p className="mt-2 px-0.5 text-[11px] leading-snug text-muted">
                    {splitMode === "every"
                      ? `One PDF per page${total ? ` (${plural(Math.min(total, MAX_PAGES), "file")})` : ""}.`
                      : splitMode === "ranges"
                        ? "One PDF per range, e.g. 1-3, 4-10"
                        : "One PDF with just these pages, e.g. 2, 5, 7-9"}
                  </p>
                  {splitMode !== "every" && (
                    <input
                      autoFocus
                      value={ranges}
                      onChange={(e) => setRanges(e.target.value)}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === "Enter") runMenu(() => splitPdf(api, menuNode.id, splitMode, ranges));
                      }}
                      placeholder={splitMode === "ranges" ? (total > 3 ? `1-3, 4-${total}` : "1-3, 4-10") : "2, 5, 7-9"}
                      className="mt-2 w-full rounded-lg border border-line bg-transparent px-2.5 py-1.5 text-sm text-fg outline-none focus:border-accent"
                    />
                  )}
                  {total > 0 && <p className="mt-1.5 px-0.5 text-[11px] text-muted">This PDF has {plural(total, "page")}.</p>}
                  <button
                    onClick={() => runMenu(() => splitPdf(api, menuNode.id, splitMode, ranges))}
                    className="mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105"
                  >
                    Split
                  </button>
                </div>
              )}
              {mode === "compress" && (
                <div className="p-1">
                  {back("Compress PDF")}
                  <div className="mb-2 flex gap-1.5">
                    <button onClick={() => setCmode("quality")} className={chip(cmode === "quality")}>Quality</button>
                    <button onClick={() => setCmode("target")} className={chip(cmode === "target")}>Target size</button>
                  </div>
                  {cmode === "quality" ? (
                    <>
                      <label className="flex items-center justify-between px-0.5 text-[12px] text-fg">
                        Image quality <span className="tabular-nums font-semibold">{quality}%</span>
                      </label>
                      <input type="range" min={30} max={90} step={5} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="mt-1.5 w-full accent-accent" />
                      <p className="mt-1.5 px-0.5 text-[11px] leading-snug text-muted">
                        Images re-saved as JPEG, at most {compressMaxPx(quality / 100)} px. Text and vectors are untouched, so text-only PDFs shrink very little.
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-1.5">
                        {COMPRESS_TARGETS_KB.map((kb) => (
                          <button key={kb} onClick={() => setPreset(kb)} className={chip(preset === kb)}>
                            {targetLabel(kb * 1000)}
                          </button>
                        ))}
                        <button onClick={() => setPreset("custom")} className={chip(preset === "custom")}>Custom</button>
                      </div>
                      {preset === "custom" && (
                        <label className="mt-2 flex items-center gap-2 text-[12px] text-fg">
                          <input
                            autoFocus
                            inputMode="numeric"
                            value={customKB}
                            onChange={(e) => setCustomKB(e.target.value.replace(/[^\d]/g, ""))}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === "Enter" && targetBytes) runMenu(() => compressPdf(api, menuNode.id, 0.7, targetBytes));
                            }}
                            className="w-full rounded-lg border border-line bg-transparent px-2.5 py-1.5 text-sm text-fg outline-none focus:border-accent"
                          />
                          KB
                        </label>
                      )}
                      <p className="mt-1.5 px-0.5 text-[11px] leading-snug text-muted">
                        {menuNode.file.size <= targetBytes
                          ? `This PDF is already under ${targetLabel(targetBytes)}.`
                          : "Lowers image quality and size step by step until the PDF fits. Text-only PDFs may not get that small."}
                      </p>
                    </>
                  )}
                  <button
                    disabled={cmode === "target" && !targetBytes}
                    onClick={() => runMenu(() => (cmode === "target" ? compressPdf(api, menuNode.id, 0.7, targetBytes) : compressPdf(api, menuNode.id, quality / 100)))}
                    className="mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105 disabled:opacity-50"
                  >
                    {cmode === "target" && targetBytes ? `Compress to ${targetLabel(targetBytes)}` : "Compress"}
                  </button>
                </div>
              )}
              {mode === "zip" && (
                <div className="p-1">
                  {back("PDF to ZIP")}
                  <div className="px-0.5 pb-1 text-[12px] text-fg">Image format</div>
                  <div className="flex gap-1.5">
                    <button onClick={() => setZopts({ ...zopts, fmt: "png" })} className={chip(zopts.fmt === "png")}>PNG</button>
                    <button onClick={() => setZopts({ ...zopts, fmt: "jpeg" })} className={chip(zopts.fmt === "jpeg")}>JPG</button>
                  </div>
                  <div className="mt-2.5 px-0.5 pb-1 text-[12px] text-fg">Resolution</div>
                  <div className="flex gap-1.5">
                    {ZIP_DPIS.map((d) => (
                      <button key={d} onClick={() => setZopts({ ...zopts, dpi: d })} className={chip(zopts.dpi === d)}>
                        {d} DPI
                      </button>
                    ))}
                  </div>
                  {zopts.fmt === "jpeg" && (
                    <>
                      <label className="mt-2.5 flex items-center justify-between px-0.5 text-[12px] text-fg">
                        JPG quality <span className="tabular-nums font-semibold">{Math.round(zopts.quality * 100)}%</span>
                      </label>
                      <input type="range" min={40} max={95} step={5} value={Math.round(zopts.quality * 100)} onChange={(e) => setZopts({ ...zopts, quality: Number(e.target.value) / 100 })} className="mt-1.5 w-full accent-accent" />
                    </>
                  )}
                  <p className="mt-1.5 px-0.5 text-[11px] leading-snug text-muted">
                    One {zopts.fmt === "png" ? "PNG" : "JPG"} per page{total ? ` (${plural(Math.min(total, ZIP_MAX_PAGES), "image")})` : ""}, in one ZIP. 150 DPI suits screens, 300 DPI suits print.
                  </p>
                  <button
                    onClick={() => runMenu(() => pdfToZip(api, menuNode.id, zopts, true))}
                    className="mt-2.5 w-full rounded-xl bg-accent py-1.5 text-sm font-semibold text-on-accent hover:brightness-105"
                  >
                    Make ZIP
                  </button>
                </div>
              )}
            </div>
          </>
        );
      })()}
    </div>
  );
}
