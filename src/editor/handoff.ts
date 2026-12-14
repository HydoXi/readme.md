// Landing page → editor handoff: the file a visitor drops on the landing page waits in IndexedDB
// (never uploaded) until /app reads it once, places it on the board and clears it.
// Plain IndexedDB on purpose, so the landing page doesn't pull in the editor's database code.

export type HandoffTool =
  | "compress" | "convert" | "upscale" | "pdf" | "docs"
  // Tool pages: merge PDFs, split every page, PDF → page cards (rotate), convert to EPUB / PDF, images → one PDF.
  | "merge" | "split" | "pages" | "to-epub" | "to-pdf" | "images-pdf"
  // PDF → page images in one ZIP (PNG, 150 DPI).
  | "to-zip"
  // PDF → Rotate all pages (90° / 180° / 270°) → one rotated PDF.
  | "rotate"
  // PDF → Flatten panel (forms, comments, signatures baked into the pages).
  | "flatten"
  // PDF → Watermark panel (text or logo on every page).
  | "watermark"
  // PDF → Header & footer panel (page numbers, title, date).
  | "headfoot"
  // Scanned PDF / image → OCR (searchable PDF + .txt).
  | "ocr"
  // Image / scanned PDF → OCR → editable Word (.docx).
  | "ocr-docx"
  // PDF → size analyzer (what makes it heavy).
  | "size"
  // PDF / DOCX / TXT (or typed text, handed over as a .txt) → handwritten PDF.
  | "hand"
  // PDF / DOCX / TXT → PDF to Audio panel (listen or make a WAV).
  | "audio"
  // Image → Metadata Cleaner card.
  | "meta"
  // Image → Object Remover card (paint over what to remove).
  | "erase"
  // Image → just placed on the board (e.g. a YouTube thumbnail from /youtube-thumbnail-downloader).
  | "place";
export type Handoff = {
  file: File;
  /** Every file, for multi-file tools (merge, images-pdf). `file` is the first one. */
  files?: File[];
  tool: HandoffTool;
  /** Output format for compress/convert ("jpeg" | "png" | "webp" | "avif"). */
  fmt?: "jpeg" | "png" | "webp" | "avif";
  /** 0–1 quality for compress. */
  quality?: number;
  /** AI upscale factor. */
  scale?: 2 | 4;
  /** Target in KB (1 KB = 1000 bytes): /app runs Compress PDF, or the image converter's target size mode, to this size. */
  targetKB?: number;
  /** Increase size: the image converter raises quality / pixel size until the file is ≥ minKB (and ≤ maxKB). */
  minKB?: number;
  maxKB?: number;
  /** Image target size: exact output size (px, or cm at a DPI), e.g. a signature or passport photo. */
  exact?: { w: number; h: number; unit: "px" | "cm"; dpi: number; preset?: "sign" | "passport" };
  /** OCR languages (tesseract codes, e.g. ["hin", "eng"]). */
  langs?: string[];
  at: number;
};

const DB = "dotboard-handoff";
const STORE = "pending";
const KEY = "next";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result as T);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      }),
  );
}

export const saveHandoff = (h: Omit<Handoff, "at">) => run<void>("readwrite", (s) => s.put({ ...h, at: Date.now() }, KEY));

/** Read the pending handoff (if any, and under 10 minutes old) and clear it. */
export async function takeHandoff(): Promise<Handoff | null> {
  const h = await run<Handoff | undefined>("readonly", (s) => s.get(KEY));
  if (!h) return null;
  await run<void>("readwrite", (s) => s.delete(KEY));
  return Date.now() - h.at < 10 * 60_000 && h.file ? h : null;
}
