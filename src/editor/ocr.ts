// OCR PDF: scanned PDF pages / images → searchable PDF (invisible text layer) and plain text.
// Runs tesseract.js in a web worker. The OCR engine and each language's data are fetched once
// on first use and cached by the browser; the files themselves are never sent anywhere.
// Loaded lazily (only when someone runs OCR).
import { pdfOcrPages } from "./docconvert";

/** `mb`: size of the compact English model; `best`: size of the full-accuracy ("best") model. */
export const OCR_LANGS = [
  { code: "eng", label: "English", mb: 2.9, best: 15 },
  { code: "hin", label: "Hindi", mb: 1.4, best: 12 },
  { code: "ben", label: "Bengali", mb: 1.4, best: 11 },
  { code: "tam", label: "Tamil", mb: 1.4, best: 6 },
  { code: "tha", label: "Thai", mb: 0.9, best: 7.6 },
] as const;
export type OcrLang = (typeof OCR_LANGS)[number]["code"];
export const langLabel = (c: string) => OCR_LANGS.find((l) => l.code === c)?.label ?? c;
export const langsLabel = (cs: string[]) => cs.map(langLabel).join(" + ");

/** Pages read per PDF (each page is rendered at OCR_DPI and read one at a time). */
export const OCR_MAX_PAGES = 50;
/** Render resolution for PDF pages. 400 DPI keeps the small vowel signs and conjuncts of Indic scripts legible. */
const OCR_DPI = 400;
/**
 * Full-accuracy float LSTM models (tessdata_best). Used whenever a non-English language is picked:
 * the compact models garble Indic conjuncts and vowel signs far more often. English alone keeps
 * the small default model.
 */
const BEST_PATH = "https://cdn.jsdelivr.net/gh/tesseract-ocr/tessdata_best@4.1.0";

/**
 * The float "best" models crash tesseract.js-core 7.0.0's relaxed-SIMD build (missing DotProductSSE),
 * which tesseract.js picks on current Chrome. Use the plain SIMD (or non-SIMD) LSTM build for them.
 */
const CORE_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0";
const SIMD_TEST = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
function floatCore() {
  let simd = false;
  try {
    simd = WebAssembly.validate(SIMD_TEST);
  } catch {
    /* no SIMD */
  }
  return `${CORE_CDN}/tesseract-core${simd ? "-simd" : ""}-lstm.wasm.js`;
}

export type OcrResult = { pdf?: Uint8Array; text: string; pages: number; total: number; fromText: number };

/** `blob`: the binarized image Tesseract reads; `view`: the original look, for the searchable PDF. */
type Page = { blob: Blob; w: number; h: number; view?: Blob };

/** Grayscale + Otsu threshold: pure black text on pure white, which Tesseract reads most reliably. */
function binarize(c: HTMLCanvasElement) {
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const n = c.width * c.height;
  const g = new Uint8Array(n);
  const hist = new Float64Array(256);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const v = (d[j] * 299 + d[j + 1] * 587 + d[j + 2] * 114) / 1000;
    g[i] = v;
    hist[g[i]]++;
  }
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];
  let sumB = 0, wB = 0, best = 0, thr = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB, mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) { best = between; thr = t; }
  }
  // A blank or nearly blank page has no real split; leave it alone.
  if (best === 0) return;
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const v = g[i] > thr ? 255 : 0;
    d[j] = d[j + 1] = d[j + 2] = v;
    d[j + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/** Images narrower than this are enlarged 2× before OCR: small glyphs lose vowel signs and conjuncts. */
const UPSCALE_BELOW = 1000;

/** Any image → binarized PNG page (flattened on white), at most 5000 px on the long side. */
async function imagePage(blob: Blob): Promise<Page> {
  const bmp = await createImageBitmap(blob);
  const up = bmp.width < UPSCALE_BELOW ? 2 : 1;
  const k = Math.min(up, 5000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const enc = (type: string, q?: number) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't read the image"))), type, q));
  const view = await enc("image/jpeg", 0.92);
  binarize(c);
  // Page size in the searchable PDF stays that of the original image, not the enlarged one.
  const p = { blob: await enc("image/png"), w: c.width / up, h: c.height / up, view };
  c.width = c.height = 0;
  return p;
}

/**
 * Bengali post-OCR fixes. Tesseract often reads the vowel sign "া" at a word end as the
 * Bengali currency numerator "৷" (U+09F7), which looks the same. A "৷" standing on its own
 * is a sentence-ending danda, so it becomes "।", and the danda never has a space before it.
 */
export function cleanBengali(s: string) {
  return s
    .replace(/(^|[ \t]+)\u09F7(?![\u0980-\u09FF])/gm, "\u0964")
    // After a bare consonant it's almost always a misread "া" (after "ে" that makes "ো");
    // after any other vowel sign the word is already complete, so it's a sentence-end danda.
    .replace(/(?<=[\u0995-\u09B9\u09DC-\u09DF\u09C7])\u09F7(?![\u0980-\u09FF])/g, "\u09BE")
    .replace(/(?<=[\u09BE-\u09C6\u09C8-\u09CC\u09D7])\u09F7(?![\u0980-\u09FF])/g, "\u0964")
    .replace(/[ \t]+\u0964/g, "\u0964")
    .normalize("NFC"); // "ে" + "া" → "ো", so search and copy see the proper character
}

// Very common English words. Old non-Unicode Bengali/Hindi fonts (SutonnyMJ, Kruti Dev…) give
// a text layer of Latin gibberish; real English text is full of these words, gibberish isn't.
const COMMON = new Set("the of and to a in is it that for on was with as be by this are or at from not but have an they which you we his her he she their has its can all if so one more will no there been were our what when your about into than then them do who these may would only also some other just like how life".split(" "));

/**
 * True when a PDF page's own text layer is real text that beats OCR: enough of it, mostly letters,
 * and either well-formed Indic/Thai Unicode or English-looking Latin text.
 */
function usableTextLayer(text: string, images: boolean) {
  const s = text.replace(/\s+/g, "");
  if (s.length < 20) return false;
  // A scanned page with a small typed header or stamp still needs OCR.
  if (images && s.length < 200) return false;
  if (/\uFFFD/.test(s)) return false;
  const letters = s.match(/[\p{L}\p{M}]/gu)?.length ?? 0;
  if (letters < s.length * 0.5) return false;
  const indic = s.match(/[\u0900-\u0DFF\u0E00-\u0E7F]/g)?.length ?? 0;
  if (indic >= letters * 0.3) {
    // Broken font maps put vowel signs before their consonant (e.g. "ি" at a word start).
    const loose = text.match(/(^|[^\p{L}\p{M}])[\u0900-\u0DFF\u0E00-\u0E7F](?<=\p{M})/gmu)?.length ?? 0;
    return loose <= Math.max(2, indic * 0.01);
  }
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  return words.length >= 5 && words.filter((w) => COMMON.has(w)).length >= words.length * 0.15;
}

/** An area to read, as fractions (0–1) of the page as displayed. */
export type OcrRect = { x: number; y: number; w: number; h: number };
/** Areas per page (0-based page index). A page with no areas is read whole. */
export type OcrAreas = Record<number, OcrRect[]>;

/** Cut `r` out of an image blob, as a PNG. */
async function cropBlob(blob: Blob, r: OcrRect) {
  const bmp = await createImageBitmap(blob);
  const sx = Math.round(r.x * bmp.width), sy = Math.round(r.y * bmp.height);
  const sw = Math.max(1, Math.min(bmp.width - sx, Math.round(r.w * bmp.width)));
  const sh = Math.max(1, Math.min(bmp.height - sy, Math.round(r.h * bmp.height)));
  const c = document.createElement("canvas");
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, sw, sh);
  bmp.close();
  const out = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't cut the area"))), "image/png"));
  c.width = c.height = 0;
  return out;
}

/** One page-sized text layer made of each area's layer, placed where the area sits on the page. */
async function composeLayer(w: number, h: number, parts: { r: OcrRect; bytes: Uint8Array }[]) {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const page = doc.addPage([w, h]);
  for (const { r, bytes } of parts) {
    const [layer] = await doc.embedPdf(bytes, [0]);
    page.drawPage(layer, { x: r.x * w, y: h - (r.y + r.h) * h, width: r.w * w, height: r.h * h });
  }
  return await doc.save();
}

/**
 * Read the text of a PDF (`pdf`) or of images (`images`, one page each).
 * `areas`: read only these parts of a page, in the order given (the whole page when a page has none).
 * PDF pages that already carry a real text layer use that text as is (exact, and in whatever
 * script it is written); only image-only pages are OCR'd.
 * `wantPdf`: also build a searchable PDF: the original PDF with an invisible text layer on each
 * OCR'd page (or, for images, a PDF of the images with the text layer).
 */
export async function runOcr(
  input: { pdf?: Uint8Array; images?: Blob[] },
  langs: string[],
  wantPdf: boolean,
  onProgress: (msg: string) => void,
  areas: OcrAreas = {},
): Promise<OcrResult> {
  if (!langs.length) throw new Error("Pick at least one language");
  const areasOf = (i: number) => (areas[i] ?? []).filter((r) => r.w > 0 && r.h > 0);
  // One slot per page: either text from the PDF's own text layer, or a page image to OCR.
  // `parts`: the page's selected areas, each cut out and prepared on its own.
  let slots: { text?: string; page?: Page; parts?: { r: OcrRect; page: Page }[] }[];
  let total: number;
  if (input.pdf) {
    // A page with selected areas is always OCR'd, even if it has its own text layer.
    const r = await pdfOcrPages(input.pdf, OCR_DPI, OCR_MAX_PAGES, (p, text, images) => areasOf(p - 1).length > 0 || !usableTextLayer(text, images), binarize, (i, n) => onProgress(`Preparing page ${i} of ${n}…`));
    slots = r.pages.map((p) => (p.page ? { page: p.page } : { text: p.text }));
    total = r.total;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i], rs = areasOf(i);
      if (!s.page || !rs.length) continue;
      s.parts = [];
      for (const rc of rs) s.parts.push({ r: rc, page: await imagePage(await cropBlob(s.page.blob, rc)) });
    }
  } else {
    slots = [];
    const imgs = input.images ?? [];
    for (let i = 0; i < imgs.length; i++) {
      const page = await imagePage(imgs[i]);
      const rs = areasOf(i);
      const parts: { r: OcrRect; page: Page }[] = [];
      // Cut from the original image, so small areas get enlarged and thresholded on their own.
      for (const rc of rs) parts.push({ r: rc, page: await imagePage(await cropBlob(imgs[i], rc)) });
      slots.push(rs.length ? { page, parts } : { page });
    }
    total = slots.length;
  }
  if (!slots.length) throw new Error("Nothing to read");

  const texts: string[] = slots.map((s) => s.text ?? "");
  const layers: (Uint8Array | null)[] = slots.map(() => null);
  const todo = slots.map((s, i) => (s.page ? i : -1)).filter((i) => i >= 0);
  if (todo.length) {
    onProgress("Loading the OCR engine…");
    const T = (await import("tesseract.js")) as unknown as typeof import("tesseract.js") & { default?: typeof import("tesseract.js") };
    const createWorker = T.createWorker ?? T.default!.createWorker;
    const best = langs.some((l) => l !== "eng");
    let cur = 0;
    let langStep = 0;
    const worker = await createWorker(langs, 1 /* LSTM only */, {
      ...(best ? { langPath: BEST_PATH, gzip: false, corePath: floatCore() } : {}),
      logger: (m: { status: string; progress: number }) => {
        if (m.status === "recognizing text") onProgress(`Reading page ${cur} of ${todo.length} · ${Math.round(m.progress * 100)}%`);
        else if (m.status === "loading language traineddata") {
          const l = OCR_LANGS.find((x) => x.code === langs[Math.min(langs.length - 1, Math.floor(langStep))]);
          onProgress(`Loading ${l?.label ?? "language"} data${l ? ` (about ${best ? l.best : l.mb} MB, downloaded once)` : ""}…`);
          langStep = m.progress * langs.length;
        } else if (m.status === "loading tesseract core") onProgress("Loading the OCR engine (about 4 MB, downloaded once)…");
      },
    });
    try {
      // Fully automatic layout analysis (handles columns, headings and stray blocks), keep spacing.
      await worker.setParameters({ tessedit_pageseg_mode: "3" as never, preserve_interword_spaces: "1" });
      for (let k = 0; k < todo.length; k++) {
        const i = todo[k];
        cur = k + 1;
        onProgress(`Reading page ${cur} of ${todo.length}…`);
        // rotateAuto: measure the skew of the text lines and straighten the page before reading.
        const read = async (blob: Blob) => {
          const r = await worker.recognize(blob, { pdfTextOnly: true, rotateAuto: true }, { text: true, pdf: wantPdf });
          let t = (r.data.text ?? "").trim();
          if (langs.includes("ben")) t = cleanBengali(t);
          return { t, pdf: wantPdf ? new Uint8Array(r.data.pdf as unknown as ArrayLike<number>) : null };
        };
        const parts = slots[i].parts;
        if (parts?.length) {
          // Selected areas only, in the order they were drawn; each area's text layer goes back to its spot.
          const got: { r: OcrRect; bytes: Uint8Array }[] = [];
          const ts: string[] = [];
          for (let a = 0; a < parts.length; a++) {
            onProgress(`Reading page ${cur} of ${todo.length} · area ${a + 1} of ${parts.length}…`);
            const x = await read(parts[a].page.blob);
            if (x.t) ts.push(x.t);
            if (x.pdf) got.push({ r: parts[a].r, bytes: x.pdf });
          }
          texts[i] = ts.join("\n\n");
          if (wantPdf) layers[i] = await composeLayer(slots[i].page!.w, slots[i].page!.h, got);
        } else {
          const x = await read(slots[i].page!.blob);
          texts[i] = x.t;
          if (wantPdf) layers[i] = x.pdf;
        }
      }
    } finally {
      await worker.terminate().catch(() => {});
    }
  }
  if (!texts.some((t) => t.length)) throw new Error(`No ${langsLabel(langs)} text found. Check the language, or try a sharper scan`);

  const text = (texts.length > 1 ? texts.map((t, i) => `--- Page ${i + 1} ---\n\n${t}`) : texts).join("\n\n") + "\n";
  let pdf: Uint8Array | undefined;
  if (wantPdf) {
    onProgress("Building the searchable PDF…");
    pdf = await buildPdf(input.pdf, slots, layers, input.pdf ? OCR_DPI : 96);
  }
  return { pdf, text, pages: slots.length, total, fromText: slots.length - todo.length };
}

/** Put each OCR'd page's invisible text layer over the original PDF page (or over the page image). */
async function buildPdf(original: Uint8Array | undefined, slots: { page?: Page }[], layers: (Uint8Array | null)[], dpi: number) {
  // Every page had its own text: the original is already searchable.
  if (original && !layers.some(Boolean)) return original;
  const { PDFDocument, degrees } = await import("pdf-lib");
  if (original) {
    try {
      const doc = await PDFDocument.load(original, { updateMetadata: false });
      for (let i = 0; i < layers.length && i < doc.getPageCount(); i++) {
        const bytes = layers[i];
        if (!bytes) continue; // page already has its own text
        const page = doc.getPage(i);
        const [layer] = await doc.embedPdf(bytes, [0]);
        const box = page.getCropBox();
        const rot = (((page.getRotation().angle % 360) + 360) % 360) as 0 | 90 | 180 | 270;
        // The layer matches the page as displayed; undo the page's /Rotate so it lines up.
        const side = rot === 90 || rot === 270;
        const width = side ? box.height : box.width, height = side ? box.width : box.height;
        const off = { 0: [0, 0], 90: [box.width, 0], 180: [box.width, box.height], 270: [0, box.height] }[rot] ?? [0, 0];
        page.drawPage(layer, { x: box.x + off[0], y: box.y + off[1], width, height, rotate: degrees(rot) });
      }
      return await doc.save();
    } catch {
      // Encrypted or damaged PDF: fall back to a new PDF made from the page images.
    }
  }
  const doc = await PDFDocument.create();
  for (let i = 0; i < layers.length; i++) {
    const p = slots[i].page;
    const bytes = layers[i];
    if (!p || !bytes) continue;
    const w = (p.w * 72) / dpi, h = (p.h * 72) / dpi;
    const page = doc.addPage([w, h]);
    const img = p.view ? await doc.embedJpg(new Uint8Array(await p.view.arrayBuffer())) : await doc.embedPng(new Uint8Array(await p.blob.arrayBuffer()));
    page.drawImage(img, { x: 0, y: 0, width: w, height: h });
    const [layer] = await doc.embedPdf(bytes, [0]);
    page.drawPage(layer, { x: 0, y: 0, width: w, height: h });
  }
  return await doc.save();
}
