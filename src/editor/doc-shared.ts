// Shared shapes for the document converter (main thread ↔ worker). Types only + tiny helpers.
import type { DocKind } from "./model";

export type Run = { text: string; b?: boolean; i?: boolean; code?: boolean; href?: string };
export type Block =
  | { t: "h"; level: number; runs: Run[] }
  | { t: "p"; runs: Run[] }
  | { t: "li"; runs: Run[]; ordered: boolean; n: number; depth: number }
  | { t: "quote"; runs: Run[] }
  | { t: "pre"; text: string }
  | { t: "img"; id: string; alt?: string }
  | { t: "hr" };
export type Chapter = { title: string; blocks: Block[] };
export type DocImg = { bytes: Uint8Array; mime: "image/png" | "image/jpeg"; w: number; h: number };
/** Format-neutral document: what every reader produces and every writer consumes. */
export type Doc = {
  title: string;
  author?: string;
  chapters: Chapter[];
  images: Record<string, DocImg>;
  /** Image id used as the EPUB cover. */
  cover?: string;
  /** Images → PDF: every chapter is one image, laid out as its own page at the image's size. */
  imagePages?: boolean;
};

export type WorkerReq =
  | { id: number; op: "unzip"; bytes: Uint8Array }
  | { id: number; op: "docx"; bytes: Uint8Array }
  | { id: number; op: "markdown"; text: string }
  | { id: number; op: "write"; doc: Doc; fmt: DocKind }
  | { id: number; op: "pdf"; task: PdfTask };
/** PDF toolkit jobs (pdf-lib, in the worker). Page numbers are 0-based here. */
export type PdfTask =
  /** One output PDF per group of pages (split, extract, page cards). */
  | { kind: "split"; bytes: Uint8Array; groups: number[][] }
  /** Several PDFs (or some of their pages) → one PDF; `rot` adds a rotation in degrees. */
  | { kind: "assemble"; parts: { bytes: Uint8Array; pages?: number[]; rot?: number }[] }
  /** Re-save with object streams and re-encode embedded images as JPEG. */
  | { kind: "compress"; bytes: Uint8Array; quality: number; maxPx: number }
  /** PDF Size Analyzer: what takes up the bytes (read only). */
  | { kind: "analyze"; bytes: Uint8Array }
  /** Flatten: bake form fields, annotations and signatures into the pages. */
  | { kind: "flatten"; bytes: Uint8Array };
export type SizePart = "images" | "fonts" | "content" | "metadata" | "other";
export type SizeImage = { bytes: number; w: number; h: number; fmt: string; page: number | null };
export type SizeReport = {
  /** File size in bytes. */
  total: number;
  pages: number;
  /** Bytes per category; they add up to `total`. */
  parts: Record<SizePart, number>;
  images: { count: number; largest: SizeImage[] };
  /** Font programs embedded in the file (`files`) out of all fonts used (`count`). */
  fonts: { count: number; files: number; fileBytes: number };
  /** Files attached inside the PDF (counted in "other"). */
  attachments: number;
};
export type SplitResult = { parts: Uint8Array[]; total: number };
export type CompressResult = { bytes: Uint8Array; images: number; changed: number };
export type WorkerRes =
  | { id: number; status: "preparing" | "working" }
  | { id: number; ok: true; value: unknown }
  | { id: number; ok: false; error: string };

export const runsText = (runs: Run[]) => runs.map((r) => r.text).join("");
