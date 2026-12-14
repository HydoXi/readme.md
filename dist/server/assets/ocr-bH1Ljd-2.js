import { pdfOcrPages } from "./docconvert-CgNY0N06.js";
const OCR_LANGS = [
  { code: "eng", label: "English", mb: 2.9, best: 15 },
  { code: "hin", label: "Hindi", mb: 1.4, best: 12 },
  { code: "ben", label: "Bengali", mb: 1.4, best: 11 },
  { code: "tam", label: "Tamil", mb: 1.4, best: 6 },
  { code: "tha", label: "Thai", mb: 0.9, best: 7.6 }
];
const langLabel = (c) => OCR_LANGS.find((l) => l.code === c)?.label ?? c;
const langsLabel = (cs) => cs.map(langLabel).join(" + ");
const OCR_MAX_PAGES = 50;
const OCR_DPI = 400;
const BEST_PATH = "https://cdn.jsdelivr.net/gh/tesseract-ocr/tessdata_best@4.1.0";
const CORE_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0";
const SIMD_TEST = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
function floatCore() {
  let simd = false;
  try {
    simd = WebAssembly.validate(SIMD_TEST);
  } catch {
  }
  return `${CORE_CDN}/tesseract-core${simd ? "-simd" : ""}-lstm.wasm.js`;
}
function binarize(c) {
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const n = c.width * c.height;
  const g = new Uint8Array(n);
  const hist = new Float64Array(256);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const v = (d[j] * 299 + d[j + 1] * 587 + d[j + 2] * 114) / 1e3;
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
    if (between > best) {
      best = between;
      thr = t;
    }
  }
  if (best === 0) return;
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const v = g[i] > thr ? 255 : 0;
    d[j] = d[j + 1] = d[j + 2] = v;
    d[j + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
const UPSCALE_BELOW = 1e3;
async function imagePage(blob) {
  const bmp = await createImageBitmap(blob);
  const up = bmp.width < UPSCALE_BELOW ? 2 : 1;
  const k = Math.min(up, 5e3 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const enc = (type, q) => new Promise((res, rej) => c.toBlob((b) => b ? res(b) : rej(new Error("Couldn't read the image")), type, q));
  const view = await enc("image/jpeg", 0.92);
  binarize(c);
  const p = { blob: await enc("image/png"), w: c.width / up, h: c.height / up, view };
  c.width = c.height = 0;
  return p;
}
function cleanBengali(s) {
  return s.replace(/(^|[ \t]+)\u09F7(?![\u0980-\u09FF])/gm, "।").replace(new RegExp("(?<=[\\u0995-\\u09B9\\u09DC-\\u09DF\\u09C7])\\u09F7(?![\\u0980-\\u09FF])", "g"), "া").replace(new RegExp("(?<=[\\u09BE-\\u09C6\\u09C8-\\u09CC\\u09D7])\\u09F7(?![\\u0980-\\u09FF])", "g"), "।").replace(/[ \t]+\u0964/g, "।").normalize("NFC");
}
const COMMON = new Set("the of and to a in is it that for on was with as be by this are or at from not but have an they which you we his her he she their has its can all if so one more will no there been were our what when your about into than then them do who these may would only also some other just like how life".split(" "));
function usableTextLayer(text, images) {
  const s = text.replace(/\s+/g, "");
  if (s.length < 20) return false;
  if (images && s.length < 200) return false;
  if (/\uFFFD/.test(s)) return false;
  const letters = s.match(/[\p{L}\p{M}]/gu)?.length ?? 0;
  if (letters < s.length * 0.5) return false;
  const indic = s.match(/[\u0900-\u0DFF\u0E00-\u0E7F]/g)?.length ?? 0;
  if (indic >= letters * 0.3) {
    const loose = text.match(new RegExp("(^|[^\\p{L}\\p{M}])[\\u0900-\\u0DFF\\u0E00-\\u0E7F](?<=\\p{M})", "gmu"))?.length ?? 0;
    return loose <= Math.max(2, indic * 0.01);
  }
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  return words.length >= 5 && words.filter((w) => COMMON.has(w)).length >= words.length * 0.15;
}
async function cropBlob(blob, r) {
  const bmp = await createImageBitmap(blob);
  const sx = Math.round(r.x * bmp.width), sy = Math.round(r.y * bmp.height);
  const sw = Math.max(1, Math.min(bmp.width - sx, Math.round(r.w * bmp.width)));
  const sh = Math.max(1, Math.min(bmp.height - sy, Math.round(r.h * bmp.height)));
  const c = document.createElement("canvas");
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, sw, sh);
  bmp.close();
  const out = await new Promise((res, rej) => c.toBlob((b) => b ? res(b) : rej(new Error("Couldn't cut the area")), "image/png"));
  c.width = c.height = 0;
  return out;
}
async function composeLayer(w, h, parts) {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const page = doc.addPage([w, h]);
  for (const { r, bytes } of parts) {
    const [layer] = await doc.embedPdf(bytes, [0]);
    page.drawPage(layer, { x: r.x * w, y: h - (r.y + r.h) * h, width: r.w * w, height: r.h * h });
  }
  return await doc.save();
}
async function runOcr(input, langs, wantPdf, onProgress, areas = {}) {
  if (!langs.length) throw new Error("Pick at least one language");
  const areasOf = (i) => (areas[i] ?? []).filter((r) => r.w > 0 && r.h > 0);
  let slots;
  let total;
  if (input.pdf) {
    const r = await pdfOcrPages(input.pdf, OCR_DPI, OCR_MAX_PAGES, (p, text2, images) => areasOf(p - 1).length > 0 || !usableTextLayer(text2, images), binarize, (i, n) => onProgress(`Preparing page ${i} of ${n}…`));
    slots = r.pages.map((p) => p.page ? { page: p.page } : { text: p.text });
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
      const parts = [];
      for (const rc of rs) parts.push({ r: rc, page: await imagePage(await cropBlob(imgs[i], rc)) });
      slots.push(rs.length ? { page, parts } : { page });
    }
    total = slots.length;
  }
  if (!slots.length) throw new Error("Nothing to read");
  const texts = slots.map((s) => s.text ?? "");
  const layers = slots.map(() => null);
  const todo = slots.map((s, i) => s.page ? i : -1).filter((i) => i >= 0);
  if (todo.length) {
    onProgress("Loading the OCR engine…");
    const T = await import("tesseract.js");
    const createWorker = T.createWorker ?? T.default.createWorker;
    const best = langs.some((l) => l !== "eng");
    let cur = 0;
    let langStep = 0;
    const worker = await createWorker(langs, 1, {
      ...best ? { langPath: BEST_PATH, gzip: false, corePath: floatCore() } : {},
      logger: (m) => {
        if (m.status === "recognizing text") onProgress(`Reading page ${cur} of ${todo.length} · ${Math.round(m.progress * 100)}%`);
        else if (m.status === "loading language traineddata") {
          const l = OCR_LANGS.find((x) => x.code === langs[Math.min(langs.length - 1, Math.floor(langStep))]);
          onProgress(`Loading ${l?.label ?? "language"} data${l ? ` (about ${best ? l.best : l.mb} MB, downloaded once)` : ""}…`);
          langStep = m.progress * langs.length;
        } else if (m.status === "loading tesseract core") onProgress("Loading the OCR engine (about 4 MB, downloaded once)…");
      }
    });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: "3", preserve_interword_spaces: "1" });
      for (let k = 0; k < todo.length; k++) {
        const i = todo[k];
        cur = k + 1;
        onProgress(`Reading page ${cur} of ${todo.length}…`);
        const read = async (blob) => {
          const r = await worker.recognize(blob, { pdfTextOnly: true, rotateAuto: true }, { text: true, pdf: wantPdf });
          let t = (r.data.text ?? "").trim();
          if (langs.includes("ben")) t = cleanBengali(t);
          return { t, pdf: wantPdf ? new Uint8Array(r.data.pdf) : null };
        };
        const parts = slots[i].parts;
        if (parts?.length) {
          const got = [];
          const ts = [];
          for (let a = 0; a < parts.length; a++) {
            onProgress(`Reading page ${cur} of ${todo.length} · area ${a + 1} of ${parts.length}…`);
            const x = await read(parts[a].page.blob);
            if (x.t) ts.push(x.t);
            if (x.pdf) got.push({ r: parts[a].r, bytes: x.pdf });
          }
          texts[i] = ts.join("\n\n");
          if (wantPdf) layers[i] = await composeLayer(slots[i].page.w, slots[i].page.h, got);
        } else {
          const x = await read(slots[i].page.blob);
          texts[i] = x.t;
          if (wantPdf) layers[i] = x.pdf;
        }
      }
    } finally {
      await worker.terminate().catch(() => {
      });
    }
  }
  if (!texts.some((t) => t.length)) throw new Error(`No ${langsLabel(langs)} text found. Check the language, or try a sharper scan`);
  const text = (texts.length > 1 ? texts.map((t, i) => `--- Page ${i + 1} ---

${t}`) : texts).join("\n\n") + "\n";
  let pdf;
  if (wantPdf) {
    onProgress("Building the searchable PDF…");
    pdf = await buildPdf(input.pdf, slots, layers, input.pdf ? OCR_DPI : 96);
  }
  return { pdf, text, pages: slots.length, total, fromText: slots.length - todo.length };
}
async function buildPdf(original, slots, layers, dpi) {
  if (original && !layers.some(Boolean)) return original;
  const { PDFDocument, degrees } = await import("pdf-lib");
  if (original) {
    try {
      const doc2 = await PDFDocument.load(original, { updateMetadata: false });
      for (let i = 0; i < layers.length && i < doc2.getPageCount(); i++) {
        const bytes = layers[i];
        if (!bytes) continue;
        const page = doc2.getPage(i);
        const [layer] = await doc2.embedPdf(bytes, [0]);
        const box = page.getCropBox();
        const rot = (page.getRotation().angle % 360 + 360) % 360;
        const side = rot === 90 || rot === 270;
        const width = side ? box.height : box.width, height = side ? box.width : box.height;
        const off = { 0: [0, 0], 90: [box.width, 0], 180: [box.width, box.height], 270: [0, box.height] }[rot] ?? [0, 0];
        page.drawPage(layer, { x: box.x + off[0], y: box.y + off[1], width, height, rotate: degrees(rot) });
      }
      return await doc2.save();
    } catch {
    }
  }
  const doc = await PDFDocument.create();
  for (let i = 0; i < layers.length; i++) {
    const p = slots[i].page;
    const bytes = layers[i];
    if (!p || !bytes) continue;
    const w = p.w * 72 / dpi, h = p.h * 72 / dpi;
    const page = doc.addPage([w, h]);
    const img = p.view ? await doc.embedJpg(new Uint8Array(await p.view.arrayBuffer())) : await doc.embedPng(new Uint8Array(await p.blob.arrayBuffer()));
    page.drawImage(img, { x: 0, y: 0, width: w, height: h });
    const [layer] = await doc.embedPdf(bytes, [0]);
    page.drawPage(layer, { x: 0, y: 0, width: w, height: h });
  }
  return await doc.save();
}
export {
  OCR_LANGS,
  OCR_MAX_PAGES,
  cleanBengali,
  langLabel,
  langsLabel,
  runOcr
};
