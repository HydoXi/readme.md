import Dexie, { type Table } from "dexie";
import type { XCardLayout } from "./xcard";
import type { XResult } from "./xfetch";
import type { WebIcon } from "./webcapture";

export type Pt = { x: number; y: number };
export type ShapeKind = "rect" | "ellipse" | "triangle" | "diamond" | "star" | "hexagon";
type Meta = { name?: string; hidden?: boolean; locked?: boolean; groupId?: string };
type Box = Meta & { id: string; x: number; y: number; w: number; h: number; rotation: number };
export type ShapeEl = Box & {
  type: "shape";
  kind: ShapeKind;
  stroke: string;
  fill: string; // "none" = hollow
  strokeWidth: number;
  radius: number;
};
export type TextEl = Box & { type: "text"; text: string; fontSize: number; fontFamily: string; fontWeight?: number; color: string };
export type PenEl = Box & {
  type: "pen";
  points: number[];
  bw: number;
  bh: number;
  stroke: string;
  strokeWidth: number;
  variant?: "pen" | "highlighter";
};
export type ImgFormat = "jpeg" | "png" | "webp" | "avif";
/** Facts about the encoded file behind an uploaded/converted image (drives the converter node label). */
export type ImgFile = { name: string; mime: string; size: number; pw: number; ph: number };
/** A converter output: re-encoded from element `from` (the source node). */
/** Exact output size: w×h in px, or in cm at `dpi`. The source is centre-cropped to fill it. */
export type ImgExact = { w: number; h: number; unit: "px" | "cm"; dpi: number; preset?: "sign" | "passport" };
export type ImgConv = {
  from: string;
  fmt: ImgFormat;
  quality: number;
  maxW: number | null;
  /** Target size mode (KB, 1 KB = 1000 bytes): quality and pixel size are searched until the file fits. */
  targetKB?: number | null;
  /** Increase size mode: quality, then pixel size, go up until the file is ≥ minKB (1 KB = 1024 bytes here, so it passes
   * either way a form counts) and ≤ maxKB (1000 bytes) when set. */
  minKB?: number | null;
  maxKB?: number | null;
  exact?: ImgExact | null;
  /** Result of the last target-size search: quality used, and whether the target was reached. */
  got?: { q: number; reached: boolean } | null;
};
export type EnhKind = "up2" | "up4" | "auto";
/** An enhancer output: made from element `from`. `sw×sh` = source pixels; `done` false while it runs (or if interrupted). */
export type ImgEnh = { from: string; kind: EnhKind; sw: number; sh: number; done: boolean };
/** A PDF page rendered to an image card: wired from the document node `from`. */
export type ImgDocPage = { from: string; page: number; of: number };
export type MergeLayout = "row" | "col" | "grid" | "free";
/** An image-merger output: made from every image in `from` (in order). `bg` = "transparent" or a CSS colour. */
export type ImgMerge = {
  from: string[]; layout: MergeLayout; cols: number; gap: number; bg: string;
  align: "start" | "center" | "end"; match: "none" | "height" | "width"; radius: number; fmt: "png" | "jpeg" | "webp";
};
// ---------- creator tools (Screen Frame, Grid & Slide, Multi Crop, Watermark, Palette) ----------
export type FrameChrome = "none" | "browser-light" | "browser-dark" | "mac" | "phone";
export type FrameSize = "x" | "linkedin" | "ph" | "square" | "original";
/** `bg`: a gradient preset id, "solid", "transparent" or "blur". `pad` = % of the shorter side. */
export type FrameOpts = { bg: string; color: string; pad: number; radius: number; shadow: number; chrome: FrameChrome; size: FrameSize };
export type GridOpts = { mode: "carousel" | "grid"; slides: number; ratio: "portrait" | "square"; rows: 1 | 2 | 3 };
/** `fx`,`fy` = focal point (0–1) on the source. */
export type CropOpts = { sizes: string[]; fx: number; fy: number };
export type MarkPos = "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br" | "tile";
/** `logo` = id of the image card used as logo; `logoSrc` is filled in when saved into a pipeline. `size` = % of image width. */
export type MarkOpts = {
  kind: "text" | "logo"; text: string; color: string; logo?: string; logoSrc?: string;
  pos: MarkPos; opacity: number; size: number; rotation: number; margin: number;
};
/** Watermark PDF: same look options as the image watermark; `size` = % of page width. `pages` = "" (all) or "1-3, 5".
 * The logo comes from an image card (`logo`) or an uploaded file; `logoSrc` (data URL) is what is drawn and saved. */
export type PdfMarkOpts = Omit<MarkOpts, "logo"> & { pages: string; logoName?: string };
/** PDF header & footer: left / centre / right text slots per row. Text may use {page}, {total}, {date}.
 * `size` in pt, `margin` in pt from the page edge, `start` = first page that gets text (1-based), `skipFirst` leaves page 1 blank. */
export type PdfHfOpts = {
  header: [string, string, string]; footer: [string, string, string];
  size: number; color: string; margin: number; start: number; skipFirst: boolean;
};
export type PaletteOpts = { count: number; colors: string[] };
// ---------- developer & privacy tools (Icon Pack, Web Image Set, Metadata Cleaner, Screen Redact, QR Studio) ----------
/** `pad` and `radius` are % of the icon size; `bg` is ignored when `transparent`. */
export type IconOpts = { pad: number; bg: string; transparent: boolean; radius: number };
export type WebSetOpts = { widths: number[]; fmt: "webp" | "avif" | "jpeg"; quality: number };
/** `found`/`removed`/`how` are filled in after a run (what the source carried). */
export type MetaOpts = { found?: [string, string][]; removed?: string[]; how?: "lossless" | "re-encoded" };
/** Boxes are fractions (0–1) of the source size. */
export type RedactBox = { x: number; y: number; w: number; h: number };
export type RedactOpts = { boxes: RedactBox[]; style: "blur" | "pixelate" | "black"; strength: number };
/** Object remover: one brush or eraser stroke. `pts` = flat [x, y, …] as fractions (0–1) of the source; `r` = brush radius as a fraction of the source width. */
export type EraseStroke = { r: number; pts: number[]; erase?: boolean };
/** `strokes` = the mask painted on the source (eraser strokes cut it back); `brush` = the next stroke's radius (fraction of width). */
export type EraseOpts = { strokes: EraseStroke[]; brush: number; mode: "brush" | "eraser" };
export type QrKind = "url" | "text" | "wifi" | "vcard";
export type QrOpts = {
  kind: QrKind; url: string; text: string;
  wifi: { ssid: string; pass: string; sec: "WPA" | "WEP" | "nopass"; hidden: boolean };
  vcard: { name: string; org: string; phone: string; email: string; url: string };
  fg: string; bg: string; dots: "square" | "dots" | "rounded"; corners: "square" | "rounded" | "dot";
  /** id of the image card used as the centre logo; `logoSrc` when saved elsewhere. `margin` in modules. */
  logo?: string; logoSrc?: string; margin: number;
  /** Filled in after a render: did it decode back to the same payload? */
  ok?: boolean;
};
export type FxSpec =
  | { tool: "frame"; o: FrameOpts }
  | { tool: "grid"; o: GridOpts }
  | { tool: "crop"; o: CropOpts }
  | { tool: "mark"; o: MarkOpts }
  | { tool: "palette"; o: PaletteOpts }
  | { tool: "icons"; o: IconOpts }
  | { tool: "webset"; o: WebSetOpts }
  | { tool: "meta"; o: MetaOpts }
  | { tool: "redact"; o: RedactOpts }
  | { tool: "erase"; o: EraseOpts }
  | { tool: "qr"; o: QrOpts };
export type FxTool = FxSpec["tool"];
/** A creator-tool output made from element `from`. Cards with the same `set` are one tool run (tiles / sizes); `idx` orders them. */
export type ImgFx = FxSpec & { from: string; set: string; idx: number; key: string };
export type ImageEl = Box & { type: "image"; src: string; /** Small display copy of a huge original (valid only while viewOf === src.length); processing always uses src. */ view?: string; viewOf?: number; file?: ImgFile; conv?: ImgConv; enh?: ImgEnh; docPage?: ImgDocPage; merge?: ImgMerge; fx?: ImgFx };
export type DocKind = "pdf" | "epub" | "docx" | "md" | "html" | "txt" | "zip";
/** PDF → ZIP settings: page image format, resolution and JPG quality (0–1). */
export type PageImgOpts = { fmt: "png" | "jpeg"; dpi: number; quality: number };
/** PDF to Handwriting options. jitter: 0 = neat, 1 = slight, 2 = more. */
export type HandOpts = {
  font: "caveat" | "indie" | "kalam"; ink: "blue" | "black"; paper: "lined" | "plain" | "grid"; size: "a4" | "letter";
  jitter: 0 | 1 | 2; margin: "narrow" | "normal" | "wide";
};
/** A document converter output: made from element `from` (a document card, or image cards for Images → PDF). */
export type DocConv = {
  from: string; fmt: DocKind; srcIds?: string[];
  /** PDF toolkit outputs: merge (wired from every srcIds), split part, or compress. `note` goes on the wire label. */
  op?: "merge" | "split" | "compress" | "zip" | "ocr" | "hand" | "rotate" | "flatten" | "watermark" | "headfoot"; note?: string; srcSize?: number;
  /** Watermark: the options it was stamped with, so a pipeline can repeat it. */
  mark?: PdfMarkOpts;
  /** Header & footer: the options it was drawn with, so a pipeline can repeat it. */
  hf?: PdfHfOpts;
  /** PDF to Handwriting: the options it was written with. */
  hand?: HandOpts;
  /** OCR: languages read (tesseract codes, e.g. ["hin", "eng"]). */
  langs?: string[];
  /** PDF → ZIP: how the pages were rendered, so a pipeline can repeat it. */
  img?: PageImgOpts;
  /** Compress quality (0.3–0.9), so a pipeline can repeat it. */
  q?: number;
  /** Compress target size in bytes (target-size mode). */
  target?: number;
};
/** A PDF page card: a one-page PDF made from page `n` (1-based) of document `from`. */
export type DocPg = { from: string; n: number; of: number; rot?: number };
/** A document on the board (PDF, EPUB, DOCX, Markdown, HTML, TXT). `src` is the file as a data URL. */
export type DocEl = Box & {
  type: "doc";
  src: string;
  file: { name: string; mime: string; size: number; kind: DocKind };
  thumb?: string;
  count?: { n: number; unit: "page" | "chapter" | "image" };
  noText?: boolean;
  preview?: string;
  conv?: DocConv;
  pg?: DocPg;
};
export type IconEl = Box & {
  type: "icon";
  set: "lucide" | "material";
  icon: string;
  viewBox: string;
  body: string; // inner SVG markup using currentColor
  color: string;
};
export type LineEl = Meta & {
  id: string;
  type: "line";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
  strokeWidth: number;
  arrowStart: boolean;
  arrowEnd: boolean;
};
export type XCardEl = Box & { type: "xcard"; data: XResult; layout: XCardLayout };
export type WebMetaEl = Box & {
  type: "webmeta";
  url: string;
  host: string;
  favicon: string | null;
  titleLines: string[];
  descLines: string[];
  cw: number;
  ch: number;
};
export type WebIconsEl = Box & { type: "webicons"; host: string; icons: WebIcon[]; cw: number; ch: number };
export type WebHtmlEl = Box & { type: "webhtml"; url: string; host: string; html: string; cw: number; ch: number };
export type El = ShapeEl | TextEl | PenEl | LineEl | ImageEl | IconEl | XCardEl | WebMetaEl | WebIconsEl | WebHtmlEl | DocEl;

const SHAPE_NAMES: Record<ShapeKind, string> = {
  rect: "Rectangle", ellipse: "Ellipse", triangle: "Triangle", diamond: "Diamond", star: "Star", hexagon: "Hexagon",
};
export function elLabel(el: El): string {
  if (el.name) return el.name;
  switch (el.type) {
    case "shape": return SHAPE_NAMES[el.kind];
    case "text": return el.text.split("\n")[0].slice(0, 32) || "Text";
    case "pen": return el.variant === "highlighter" ? "Highlight" : "Drawing";
    case "line": return el.arrowEnd || el.arrowStart ? "Arrow" : "Line";
    case "image": return "Image";
    case "icon": return `Icon · ${el.icon}`;
    case "webmeta": return `Site info · ${el.host}`;
    case "webicons": return `Icons · ${el.host}`;
    case "webhtml": return `HTML · ${el.host}`;
    case "doc": return el.file.name;
    case "xcard": return el.data.kind === "post" ? `X post · @${el.data.post.author.handle}` : `X account · @${el.data.user.handle}`;
  }
}
export type View = { x: number; y: number; zoom: number };
export type Frame = { x: number; y: number; w: number; h: number; rotation: number };
export type Rect = { x: number; y: number; w: number; h: number };

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const LINE_H = 1.25;

export function rot(p: Pt, c: Pt, deg: number): Pt {
  if (!deg) return { x: p.x, y: p.y };
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  return { x: c.x + dx * cos - dy * sin, y: c.y + dx * sin + dy * cos };
}

export function bounds(el: El): Rect {
  if (el.type === "line") {
    const x = Math.min(el.x1, el.x2);
    const y = Math.min(el.y1, el.y2);
    return { x, y, w: Math.abs(el.x2 - el.x1), h: Math.abs(el.y2 - el.y1) };
  }
  const c = { x: el.x + el.w / 2, y: el.y + el.h / 2 };
  const pts = [
    [el.x, el.y],
    [el.x + el.w, el.y],
    [el.x + el.w, el.y + el.h],
    [el.x, el.y + el.h],
  ].map(([x, y]) => rot({ x, y }, c, el.rotation));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function unionBounds(els: El[]): Rect | null {
  if (!els.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const el of els) {
    const b = bounds(el);
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w);
    y1 = Math.max(y1, b.y + b.h);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export const intersects = (a: Rect, b: Rect) =>
  a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;

export function moveEl(el: El, dx: number, dy: number): El {
  if (el.type === "line") return { ...el, x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy };
  return { ...el, x: el.x + dx, y: el.y + dy };
}

let ctx: CanvasRenderingContext2D | null = null;
export function measureText(text: string, fontSize: number, fontFamily: string, fontWeight = 400) {
  ctx ??= document.createElement("canvas").getContext("2d");
  const lines = text.split("\n");
  let w = fontSize * 0.5;
  if (ctx) {
    ctx.font = `${fontWeight} ${fontSize}px "${fontFamily}", sans-serif`;
    for (const l of lines) w = Math.max(w, ctx.measureText(l).width);
  }
  return { w: Math.ceil(w) + 2, h: lines.length * fontSize * LINE_H };
}

/** Scale elements inside a (possibly rotated) frame around a local anchor. */
export function scaleEls(els: El[], f: Frame, anchor: Pt, sx: number, sy: number): El[] {
  const c = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
  const map = (p: Pt) => {
    const l = rot(p, c, -f.rotation);
    return rot({ x: anchor.x + (l.x - anchor.x) * sx, y: anchor.y + (l.y - anchor.y) * sy }, c, f.rotation);
  };
  return els.map((el) => {
    if (el.type === "line") {
      const a = map({ x: el.x1, y: el.y1 });
      const b = map({ x: el.x2, y: el.y2 });
      return { ...el, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    }
    const nc = map({ x: el.x + el.w / 2, y: el.y + el.h / 2 });
    if (el.type === "text") {
      const fontSize = Math.max(4, el.fontSize * Math.abs(sy));
      const m = measureText(el.text, fontSize, el.fontFamily, el.fontWeight);
      return { ...el, fontSize, w: m.w, h: m.h, x: nc.x - m.w / 2, y: nc.y - m.h / 2 };
    }
    const w = Math.max(1, el.w * Math.abs(sx));
    const h = Math.max(1, el.h * Math.abs(sy));
    return { ...el, w, h, x: nc.x - w / 2, y: nc.y - h / 2 };
  });
}

export function rotateEls(els: El[], c: Pt, delta: number): El[] {
  return els.map((el) => {
    if (el.type === "line") {
      const a = rot({ x: el.x1, y: el.y1 }, c, delta);
      const b = rot({ x: el.x2, y: el.y2 }, c, delta);
      return { ...el, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    }
    const nc = rot({ x: el.x + el.w / 2, y: el.y + el.h / 2 }, c, delta);
    return { ...el, x: nc.x - el.w / 2, y: nc.y - el.h / 2, rotation: (((el.rotation + delta) % 360) + 360) % 360 };
  });
}

export function shapePoints(kind: ShapeKind, w: number, h: number): Pt[] | null {
  let unit: Pt[];
  switch (kind) {
    case "triangle":
      unit = [{ x: 0.5, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
      break;
    case "diamond":
      unit = [{ x: 0.5, y: 0 }, { x: 1, y: 0.5 }, { x: 0.5, y: 1 }, { x: 0, y: 0.5 }];
      break;
    case "hexagon":
      unit = [
        { x: 0.25, y: 0 }, { x: 0.75, y: 0 }, { x: 1, y: 0.5 },
        { x: 0.75, y: 1 }, { x: 0.25, y: 1 }, { x: 0, y: 0.5 },
      ];
      break;
    case "star": {
      const raw: Pt[] = [];
      for (let i = 0; i < 10; i++) {
        const a = ((-90 + i * 36) * Math.PI) / 180;
        const r = i % 2 ? 0.42 : 1;
        raw.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      const minX = Math.min(...raw.map((p) => p.x)), maxX = Math.max(...raw.map((p) => p.x));
      const minY = Math.min(...raw.map((p) => p.y)), maxY = Math.max(...raw.map((p) => p.y));
      unit = raw.map((p) => ({ x: (p.x - minX) / (maxX - minX), y: (p.y - minY) / (maxY - minY) }));
      break;
    }
    default:
      return null;
  }
  return unit.map((p) => ({ x: p.x * w, y: p.y * h }));
}

export function roundedPath(pts: Pt[], r: number): string {
  const f = (p: Pt) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  if (r <= 0) return "M" + pts.map(f).join("L") + "Z";
  const n = pts.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const p = pts[i], prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n];
    const d1 = Math.hypot(prev.x - p.x, prev.y - p.y);
    const d2 = Math.hypot(next.x - p.x, next.y - p.y);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    const a = { x: p.x + ((prev.x - p.x) * rr) / d1, y: p.y + ((prev.y - p.y) * rr) / d1 };
    const b = { x: p.x + ((next.x - p.x) * rr) / d2, y: p.y + ((next.y - p.y) * rr) / d2 };
    d += `${i === 0 ? "M" : "L"}${f(a)}Q${f(p)} ${f(b)}`;
  }
  return d + "Z";
}

export function penPath(el: PenEl): string {
  const sx = el.w / (el.bw || 1);
  const sy = el.h / (el.bh || 1);
  const p: [number, number][] = [];
  for (let i = 0; i < el.points.length; i += 2) p.push([el.points[i] * sx, el.points[i + 1] * sy]);
  if (!p.length) return "";
  const f = (q: [number, number]) => `${q[0].toFixed(2)},${q[1].toFixed(2)}`;
  if (p.length === 1) return `M${f(p[0])}l0.01,0`;
  let d = `M${f(p[0])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const mid: [number, number] = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    d += `Q${f(p[i])} ${f(mid)}`;
  }
  return d + `L${f(p[p.length - 1])}`;
}

/** Build a pen element from world-space points. */
export function penFromWorld(base: Omit<PenEl, "x" | "y" | "w" | "h" | "points" | "bw" | "bh">, world: number[]): PenEl {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < world.length; i += 2) {
    x0 = Math.min(x0, world[i]);
    x1 = Math.max(x1, world[i]);
    y0 = Math.min(y0, world[i + 1]);
    y1 = Math.max(y1, world[i + 1]);
  }
  const points = world.map((v, i) => (i % 2 ? v - y0 : v - x0));
  const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
  return { ...base, x: x0, y: y0, w: bw, h: bh, bw, bh, points };
}

// ---------- persistence ----------
export type Project = { id: string; name: string; elements: El[]; view: View; updatedAt: number };

/** One step of a saved pipeline (a recipe made from a chain of converter nodes). */
export type PipeStep =
  | { op: "img"; fmt: ImgFormat; quality: number; maxW: number | null; targetKB?: number | null; minKB?: number | null; maxKB?: number | null; exact?: ImgExact | null }
  | { op: "enhance"; kind: EnhKind }
  | { op: "doc"; fmt: DocKind }
  | { op: "compress"; quality: number; target?: number }
  /** PDF → one image per page (PNG/JPG); the batch ZIP collects them. Always the last step. */
  | ({ op: "pages" } & PageImgOpts)
  | { op: "fx"; spec: FxSpec }
  /** Watermark every (or selected) PDF page. */
  | { op: "pdfmark"; o: PdfMarkOpts }
  /** Header & footer text on PDF pages. */
  | { op: "pdfhf"; o: PdfHfOpts };
export type Pipeline = { id: string; name: string; input: "image" | DocKind; steps: PipeStep[]; updatedAt: number };

class DotboardDB extends Dexie {
  projects!: Table<Project, string>;
  pipelines!: Table<Pipeline, string>;
  constructor() {
    super("dotboard");
    this.version(1).stores({ projects: "id, updatedAt" });
    this.version(2).stores({ projects: "id, updatedAt", pipelines: "id, updatedAt" });
  }
}
let _db: DotboardDB | null = null;
export const db = () => (_db ??= new DotboardDB());
